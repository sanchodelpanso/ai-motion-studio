// Rewords the sentences the creator asked about in the Editor: dragged shorter (Finding.shorten, the seconds it should
// run) or commented on (Finding.reword, "Nvidia is said too often"), or both. One model call rewrites them all, a
// shortened one at a character budget from its own pace in this voice (src/storyboard/shorten.ts). Only their words
// change: each keeps its part id and place, and the scene's pauses, beats and pictures are left as they are. The
// rewrites go straight into the plan as one revision, undone from the plan's history. The changed sentences are spoken
// again with the board's voice and measured, and a shortened one still more than 10% over its time gets one more try.
// The comments are then resolved, and voice-synced scenes follow their new words (tools/voice-sync.ts, which the voice
// run calls when it is done).
import { CODEX_DEFAULT_MODEL } from '../src/agents/codex.ts';
import { GEMINI_DEFAULT_MODEL } from '../src/agents/gemini.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { extractJson, sceneForPrompt } from '../src/storyboard/generate.ts';
import { boardVoiceScript, narrationClipId } from '../src/storyboard/narration.ts';
import { SHORTEN_SYSTEM, readShortenReply, shortenBudget, shortenRequest, type ShortenLine } from '../src/storyboard/shorten.ts';
import { isPause, type Finding, type StoryboardDoc } from '../src/storyboard/types.ts';
import type { SpokenClip } from '../src/voice/api.ts';
import { engineOf } from '../src/voice/engines.ts';
import { pickClips, speakable } from '../src/voice/script.ts';
import { during } from './activity.ts';
import { afterVoiceRun } from './edit-commit.ts';
import { fail } from './http.ts';
import { reviseByHand } from './plan-regenerate.ts';
import { changeFindings, clientFor } from './plan-review.ts';
import { readStoryboard } from './storyboard-store.ts';
import { DEFAULT_VOICE, boardVoiceDir, readVoiceManifest, startVoiceJob, voiceJobStatus, voiceProblems } from './voice.ts';
import { measuredVoiceRun } from './voice-timing.ts';
import { readSyncStore, resyncBoard } from './voice-sync.ts';

/** Engines this can speak with unasked: local ones. ElevenLabs spends credits and the mic needs the narrator. */
const LOCAL = ['kokoro', 'qwen', 'silero', 'xtts'];
const r2 = (n: number) => Math.round(n * 100) / 100;

export interface Shortened { scene: string; part: string; was: string; say: string; asked: number | null; notes: number; before: number; after: number | null; tries: number }

/** The open asks of the Editor on one sentence: a length, comments, or both. */
const asksOf = (doc: StoryboardDoc) => {
  const by = new Map<string, { scene: string; part: string; shorten?: Finding; notes: Finding[] }>();
  for (const f of doc.review?.findings ?? []) {
    const part = f.shorten?.part ?? f.reword?.part;
    if (!part || f.resolved || f.scenes?.length !== 1) continue;
    const id = narrationClipId(f.scenes[0], part), ask = by.get(id) ?? { scene: f.scenes[0], part, notes: [] };
    if (f.shorten) ask.shorten = f; else ask.notes.push(f);
    by.set(id, ask);
  }
  return by;
};

/** The sentences the open asks are about, each with its neighbours, its comments, its budget and the words it keeps. */
export async function linesOf(doc: StoryboardDoc): Promise<ShortenLine[]> {
  const manifest = await readVoiceManifest(boardVoiceDir(doc.id)), store = await readSyncStore(doc.id), numbers = doc.voice?.numbers ?? true;
  return [...asksOf(doc)].flatMap(([id, f]) => {
    const scene = doc.scenes.find(s => s.id === f.scene);
    const spoken = scene?.narration.filter(n => !isPause(n)) ?? [], i = spoken.findIndex(n => n.id === f.part), n = spoken[i];
    if (!scene || !n || isPause(n)) return [];
    const clip = manifest?.clips.find(c => c.id === narrationClipId(scene.id, n.id) && c.text === speakable(n.say, { numbers }));
    const seconds = clip?.seconds ?? n.say.split(/\s+/).length / 2.4;
    // Each word an animation lands on, in its phrase ("nearly [one] percent"), so it keeps the meaning it lands with.
    const words = n.say.split(/\s+/).filter(Boolean);
    const keep = (store?.scenes[scene.id]?.anchors ?? []).filter(a => a.part === n.id && !a.lost && words[a.word])
      .map(a => [words[a.word - 1], `[${words[a.word]}]`, words[a.word + 1]].filter(Boolean).join(' '));
    const prev = spoken[i - 1], next = spoken[i + 1];
    const asked = f.shorten?.shorten!.seconds;
    // A comment's replies are part of what it asks.
    const notes = f.notes.map(x => [x.text, ...(x.replies ?? []).map(r => r.text)].join(' '));
    return [{
      id, findings: [...(f.shorten ? [f.shorten.id] : []), ...f.notes.map(x => x.id)], scene: scene.id, part: n.id, title: scene.title, say: n.say,
      seconds: r2(seconds), keep: [...new Set(keep)],
      ...(asked !== undefined && { asked, limit: shortenBudget(n.say, clip ?? { text: '', seconds }, asked, numbers) }),
      ...(notes.length && { notes, passage: spoken.map(x => isPause(x) ? '' : x.say).join(' ') }),
      ...(prev && !isPause(prev) && { before: prev.say }), ...(next && !isPause(next) && { after: next.say }),
    }];
  });
}

/** Who rewrites: the engine, model and effort chosen in the top bar. */
export interface RewriteEngine { engine: ShotEngine; model: string; effort?: string }

/** One model call for all the lines, on the engine chosen in the top bar (else the one the board was planned with). */
export async function rewrite(doc: StoryboardDoc, lines: ShortenLine[], chosen?: RewriteEngine) {
  const engine: ShotEngine = chosen?.engine ?? (doc.guidance?.engine as ShotEngine | undefined) ?? 'claude';
  const model = chosen?.model ?? doc.guidance?.model ?? (engine === 'codex' ? CODEX_DEFAULT_MODEL : engine === 'gemini' ? GEMINI_DEFAULT_MODEL : engine === 'ollama' ? 'qwen3:8b' : 'opus');
  const effort = chosen ? chosen.effort : doc.guidance?.effort ?? (engine === 'ollama' ? undefined : 'medium');
  const reply = await clientFor(engine, effort).chat({
    model,
    messages: [{ role: 'system', content: SHORTEN_SYSTEM }, { role: 'user', content: shortenRequest(doc.title, lines) }],
    temperature: .4, numCtx: 32768, numPredict: 4000,
  });
  return readShortenReply(extractJson(reply.content), lines);
}

/** The rewrites put into the plan as one revision: each sentence reworded where it is, keeping its part id. */
async function apply(board: string, doc: StoryboardDoc, lines: ShortenLine[], says: Map<string, string>, round: number) {
  const change: Record<string, { narration: ReturnType<typeof sceneForPrompt>['narration'] }> = {};
  for (const id of new Set(lines.map(l => l.scene))) {
    const scene = doc.scenes.find(s => s.id === id)!, mine = lines.filter(l => l.scene === id);
    change[id] = { narration: sceneForPrompt(scene).narration.map(n => { const l = mine.find(x => x.part === n.id); return l && 'say' in n ? { ...n, say: says.get(l.id)! } : n; }) };
  }
  const of = (n: number) => `${n} ${n === 1 ? 'sentence' : 'sentences'}`, short = lines.filter(l => l.asked !== undefined).length, noted = lines.filter(l => l.notes?.length).length;
  const note = round > 1 ? `Shortened further ${of(lines.length)} dragged shorter in the Editor`
    : [short && `shortened ${of(short)} dragged shorter`, noted && `reworded ${of(noted)} by comments`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) + ' in the Editor';
  return (await reviseByHand(board, { revision: doc.review?.revision ?? 0, note, change })).doc;
}

/** The given sentences spoken again with the board's voice, laid out and synced; resolves when the run is done. */
function speak(doc: StoryboardDoc, ids: string[]) {
  const problems = voiceProblems(engineOf(doc.voice));
  if (problems.length) return Promise.reject(new Error(problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ')));
  const script = boardVoiceScript(doc), clips = pickClips(script.clips, ids);
  const { voice, speed, fit, numbers, engine, instructions, model, eleven } = doc.voice ?? { voice: DEFAULT_VOICE, speed: 1, fit: undefined, numbers: true, engine: undefined, instructions: undefined, model: undefined, eleven: undefined };
  return new Promise<void>((resolve, reject) => {
    const job = startVoiceJob(doc.id, { script, clips, voice, speed, fit, numbers, engine, instructions, model, eleven, timing: measuredVoiceRun(doc) },
      () => { const last = voiceJobStatus().last; if (last?.id === job.id && last.error) reject(new Error(`Speaking the rewritten sentences: ${last.error}`)); else resolve(); },
      undefined, () => afterVoiceRun(doc.id));
  });
}

/** Runs every open shorten and sentence comment of the board (see the top of this file). */
export function shortenSentences(board: string, engine?: RewriteEngine) {
  return during(board, 'Rewriting sentences', async () => {
    let doc = await readStoryboard(board);
    let lines = await linesOf(doc);
    const asked = lines;
    if (!lines.length) throw fail(400, 'No sentence is waiting to be rewritten: drag a sentence shorter or comment on one in the Editor first.');
    const voiced = LOCAL.includes(engineOf(doc.voice)), numbers = doc.voice?.numbers ?? true;
    const results = new Map<string, Shortened>();
    for (let round = 1; round <= 2 && lines.length; round++) {
      const says = await rewrite(doc, lines, engine);
      doc = await apply(board, doc, lines, says, round);
      if (voiced) await speak(doc, lines.map(l => narrationClipId(l.scene, l.part)));
      const clips = new Map(((await readVoiceManifest(boardVoiceDir(board)))?.clips ?? []).map(c => [c.id, c] as [string, SpokenClip]));
      doc = await readStoryboard(board);
      const again: ShortenLine[] = [];
      for (const l of lines) {
        const say = says.get(l.id)!, clip = clips.get(narrationClipId(l.scene, l.part));
        const after = voiced && clip && clip.text === speakable(say, { numbers }) ? r2(clip.seconds) : null, first = results.get(l.id);
        results.set(l.id, { scene: l.scene, part: l.part, was: first?.was ?? l.say, say, asked: l.asked ?? null, notes: first?.notes ?? l.notes?.length ?? 0, before: first?.before ?? l.seconds, after, tries: round });
        // Only the length is tried again; the comments were done the first time.
        if (l.asked !== undefined && after !== null && after > l.asked * 1.1) {
          const { notes: _, passage: __, ...line } = l;
          again.push({ ...line, say, seconds: after, limit: shortenBudget(say, clip!, l.asked, numbers), tried: { say, seconds: after } });
        }
      }
      lines = again;
    }
    for (const l of asked) {
      const r = results.get(l.id)!;
      const how = r.after === null ? (r.asked !== null ? `asked ${r.asked} s; speak it again in the Voice tab` : 'speak it again in the Voice tab')
        : r.asked !== null ? `it runs ${r.after.toFixed(1)} s (asked ${r.asked} s, it ran ${r.before.toFixed(1)} s)` : `it runs ${r.after.toFixed(1)} s (it ran ${r.before.toFixed(1)} s)`;
      for (const id of l.findings) await changeFindings(board, { resolve: { id, why: `${r.asked !== null ? 'Shortened' : 'Reworded'} to "${r.say}": ${how}.`.slice(0, 2000) } });
    }
    const synced = await resyncBoard(board);
    return { doc: await readStoryboard(board), lines: [...results.values()], voiced, lost: synced.lost };
  });
}
