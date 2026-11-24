// Rewrites the narration by what the creator asked in the Editor: sentences dragged shorter (Finding.shorten, the
// seconds it should run) and comments on sentences (Finding.reword, "Nvidia is said too often", "connect this and the
// next better"). One model call gets the whole narration with every open ask where it was written, and may change the
// sentences near an ask: reword them, merge two (one reworded, the other taken out) or take one out
// (src/storyboard/shorten.ts holds it to that). No sentence is added or moved; a reworded one keeps its part id and
// place; pauses are kept, and a cue on a sentence taken out lands where it was (sentencesOut). It all goes into the
// plan as one revision, undone from the plan's history. The changed sentences are spoken again with the board's voice
// and measured, and a dragged-shorter one still more than 10% over its time gets one more try, alone. The asks are then
// resolved with what was done, and voice-synced scenes follow their new words (tools/voice-sync.ts).
import { CODEX_DEFAULT_MODEL } from '../src/agents/codex.ts';
import { MLX_DEFAULT_MODEL } from '../src/agents/mlx.ts';
import { GEMINI_DEFAULT_MODEL } from '../src/agents/gemini.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { extractJson, sceneForPrompt } from '../src/storyboard/generate.ts';
import { boardVoiceScript, narrationClipId, voiceSource } from '../src/storyboard/narration.ts';
import {
  NARRATION_SYSTEM, SHORTEN_SYSTEM, editableAround, narrationRequest, readNarrationReply, readShortenReply, shortenBudget, shortenRequest,
  type NarrationEdit, type ScriptScene, type ShortenLine,
} from '../src/storyboard/shorten.ts';
import { isPause, type Finding, type StoryboardDoc, type StoryScene } from '../src/storyboard/types.ts';
import type { SpokenClip, VoiceManifest } from '../src/voice/api.ts';
import { engineOf } from '../src/voice/engines.ts';
import { pickClips, speakable } from '../src/voice/script.ts';
import { during } from './activity.ts';
import { afterVoiceRun } from './edit-commit.ts';
import { fail } from './http.ts';
import { reviseByHand } from './plan-regenerate.ts';
import { changeFindings, clientFor } from './plan-review.ts';
import { relay, sentencesOut } from './remove-sentences.ts';
import { readStoryboard } from './storyboard-store.ts';
import { DEFAULT_VOICE, boardVoiceDir, readVoiceManifest, startVoiceJob, voiceJobStatus, voiceProblems } from './voice.ts';
import { studioCatalog } from './voice-voicestudio.ts';
import { measuredVoiceRun } from './voice-timing.ts';
import { readSyncStore, resyncBoard, type SyncStore } from './voice-sync.ts';

/** Engines this can speak with unasked: local ones. ElevenLabs spends credits and the mic needs the narrator. */
const LOCAL = ['kokoro', 'qwen', 'silero', 'xtts', 'voicestudio'];
const r2 = (n: number) => Math.round(n * 100) / 100;
type Narration = ReturnType<typeof sceneForPrompt>['narration'];

/** A sentence that changed: before and after, the seconds it was asked to run (null if not dragged shorter), how many
 *  comments it had, how long it ran and runs now (null when it waits to be spoken), and the tries it took. */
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

/** What a sentence is to the voice: the clip spoken for it as it reads now (if any), how long it runs, and each word an
 *  animation lands on, in its phrase ("nearly [one] percent"), so it keeps the meaning it lands with. */
function sentenceOf(doc: StoryboardDoc, manifest: VoiceManifest | null, store: SyncStore | null, scene: StoryScene, part: string, say: string) {
  const numbers = doc.voice?.numbers ?? true;
  const clip = manifest?.clips.find(c => c.id === narrationClipId(scene.id, part) && c.text === speakable(say, { numbers }));
  const seconds = clip?.seconds ?? say.split(/\s+/).length / 2.4, words = say.split(/\s+/).filter(Boolean);
  const keep = (store?.scenes[scene.id]?.anchors ?? []).filter(a => a.part === part && !a.lost && words[a.word])
    .map(a => [words[a.word - 1], `[${words[a.word]}]`, words[a.word + 1]].filter(Boolean).join(' '));
  return { clip, seconds: r2(seconds), keep: [...new Set(keep)] };
}

/** The whole narration as the model is given it: every sentence, those near an ask editable, each ask where it was written. */
export async function scriptOf(doc: StoryboardDoc): Promise<{ scenes: ScriptScene[]; asks: ReturnType<typeof asksOf> }> {
  const manifest = await readVoiceManifest(boardVoiceDir(doc.id)), store = await readSyncStore(doc.id), numbers = doc.voice?.numbers ?? true;
  const asks = asksOf(doc), spoken = (s: StoryScene) => s.narration.filter(n => !isPause(n));
  const order = doc.scenes.flatMap(s => spoken(s).map(n => narrationClipId(s.id, n.id)));
  const editable = editableAround(order, new Set([...asks.keys()].filter(id => order.includes(id))));
  const scenes = doc.scenes.map(s => ({
    id: s.id, title: s.title,
    lines: spoken(s).map(n => {
      const id = narrationClipId(s.id, n.id), ask = asks.get(id), say = isPause(n) ? '' : n.say;
      if (!editable.has(id)) return { id, say };
      const { clip, seconds, keep } = sentenceOf(doc, manifest, store, s, n.id, say), asked = ask?.shorten?.shorten!.seconds;
      // A comment's replies are part of what it asks.
      const notes = (ask?.notes ?? []).map(x => [x.text, ...(x.replies ?? []).map(r => r.text)].join(' '));
      return {
        id, say, editable: true, keep, ...(notes.length && { notes }),
        ...(asked !== undefined && { asked, limit: shortenBudget(say, clip ?? { text: '', seconds }, asked, numbers) }),
      };
    }),
  })).filter(s => s.lines.length);
  return { scenes, asks };
}

/** Who rewrites: the engine, model and effort chosen in the top bar. */
export interface RewriteEngine { engine: ShotEngine; model: string; effort?: string }

/** One model call, on the engine chosen in the top bar (else the one the board was planned with). */
async function ask(doc: StoryboardDoc, system: string, request: string, chosen: RewriteEngine | undefined, numPredict: number) {
  const engine: ShotEngine = chosen?.engine ?? (doc.guidance?.engine as ShotEngine | undefined) ?? 'claude';
  const model = chosen?.model ?? doc.guidance?.model ?? (engine === 'codex' ? CODEX_DEFAULT_MODEL : engine === 'gemini' ? GEMINI_DEFAULT_MODEL : engine === 'ollama' ? MLX_DEFAULT_MODEL : 'opus');
  const effort = chosen ? chosen.effort : doc.guidance?.effort ?? (engine === 'ollama' ? undefined : 'medium');
  const reply = await clientFor(engine, effort).chat({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: request }], temperature: .4, numCtx: 65536, numPredict });
  return extractJson(reply.content);
}

/** The narration edit put into the plan as one revision: sentences taken out (their cues moved) and reworded in place. */
async function applyEdit(board: string, doc: StoryboardDoc, edit: NarrationEdit, note: string) {
  const change: Record<string, Record<string, unknown>> = edit.remove.size ? sentencesOut(doc, [...edit.remove]).change : {};
  for (const id of new Set([...edit.say.keys()].map(c => c.slice(0, c.lastIndexOf('__'))))) {
    const scene = doc.scenes.find(s => s.id === id)!, narration = (change[id]?.narration as Narration | undefined) ?? sceneForPrompt(scene).narration;
    change[id] = { ...change[id], narration: narration.map(n => { const say = edit.say.get(narrationClipId(id, n.id)); return say && 'say' in n ? { ...n, say } : n; }) };
  }
  return (await reviseByHand(board, { revision: doc.review?.revision ?? 0, note: note.slice(0, 1000), change })).doc;
}

/** What stops the board's voice from speaking right now (empty when nothing does). */
const voiceStopped = (doc: StoryboardDoc) => voiceProblems(engineOf(doc.voice)).map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' ');

/** The sentences of `scenes` with no voice as the plan has them now. A reworded sentence that carried two sentences is
 *  split by the plan into two parts and the new one has no clip; while any sentence of a scene is unspoken the whole scene
 *  drops out of the voice track (src/storyboard/voice-timing.ts matchingClips), so these are spoken with the rest. */
function unspokenIn(doc: StoryboardDoc, manifest: VoiceManifest | null, scenes: Set<string>) {
  const numbers = doc.voice?.numbers ?? true;
  return boardVoiceScript(doc).clips
    .filter(c => scenes.has(c.id.slice(0, c.id.lastIndexOf('__'))) && !manifest?.clips.some(m => m.id === c.id && m.text === speakable(c.text, { numbers })))
    .map(c => c.id);
}

/** The given sentences spoken again with the board's voice, laid out and synced; resolves when the run is done. */
function speak(doc: StoryboardDoc, ids: string[]) {
  const stopped = voiceStopped(doc);
  if (stopped) return Promise.reject(new Error(stopped));
  const script = boardVoiceScript(doc), clips = pickClips(script.clips, ids);
  const { voice, speed, fit, numbers, engine, instructions, model, eleven } = doc.voice ?? { voice: DEFAULT_VOICE, speed: 1, fit: undefined, numbers: true, engine: undefined, instructions: undefined, model: undefined, eleven: undefined };
  return new Promise<void>((resolve, reject) => {
    const job = startVoiceJob(doc.id, { script, clips, voice, speed, fit, numbers, engine, instructions, model, eleven, timing: measuredVoiceRun(doc) },
      () => { const last = voiceJobStatus().last; if (last?.id === job.id && last.error) reject(new Error(`Speaking the rewritten sentences: ${last.error}`)); else resolve(); },
      undefined, () => afterVoiceRun(doc.id));
  });
}

const of = (n: number) => `${n} ${n === 1 ? 'sentence' : 'sentences'}`;

/** Runs every open ask of the Editor on the board's narration (see the top of this file). */
export async function shortenSentences(board: string, engine?: RewriteEngine) {
  // A request with nothing to do is refused before it counts as work on the board.
  if (!asksOf(await readStoryboard(board)).size) throw fail(400, 'No sentence is waiting to be rewritten: drag a sentence shorter or comment on one in the Editor first.');
  return during(board, 'Rewriting the narration', async () => {
    let doc = await readStoryboard(board);
    if (voiceSource(doc) !== 'narration') throw fail(400, 'Only a board laid out from its narration is rewritten here.');
    const { scenes, asks } = await scriptOf(doc);
    const voiced = LOCAL.includes(engineOf(doc.voice)), numbers = doc.voice?.numbers ?? true;
    // A voice that cannot speak is found out now, before the plan changes: a rewrite that failed at speaking left the
    // sentences reworded and their comments open, and the next try found nothing left to change.
    if (voiced) {
      if (engineOf(doc.voice) === 'voicestudio') await studioCatalog();
      const stopped = voiceStopped(doc);
      if (stopped) throw fail(503, `The rewritten sentences are spoken again right after, and the voice is not ready. ${stopped}`);
    }
    const manifest = await readVoiceManifest(boardVoiceDir(board)), store = await readSyncStore(board);
    const sceneOf = (id: string) => doc.scenes.find(s => s.id === id.slice(0, id.lastIndexOf('__')))!;
    const lineOf = new Map(scenes.flatMap(s => s.lines.map(l => [l.id, l] as [string, typeof l])));

    // The whole narration at once.
    const edit = readNarrationReply(await ask(doc, NARRATION_SYSTEM, narrationRequest(doc.title, scenes), engine, 16_000), scenes);
    if (!edit.say.size && !edit.remove.size) throw fail(502, 'The model changed nothing. Write the comments more plainly, or try another engine in the top bar.');
    const noted = [...asks.values()].filter(a => a.notes.length).length, dragged = [...asks.values()].filter(a => a.shorten).length;
    doc = await applyEdit(board, doc, edit, `Rewrote the narration by ${[noted && `comments on ${of(noted)}`, dragged && `${of(dragged)} dragged shorter`].filter(Boolean).join(' and ')} in the Editor: ${of(edit.say.size)} reworded${edit.remove.size ? `, ${edit.remove.size} taken out` : ''}`);
    // The plan is changed by now: a voice that fails here must not leave the comments open, or a second try would find
    // the sentences already reworded and change nothing. They are settled as "speak it again in the Voice tab".
    let speakError: string | undefined;
    try {
      if (voiced && edit.say.size) {
        const scenesOf = new Set([...edit.say.keys(), ...edit.remove].map(id => id.slice(0, id.lastIndexOf('__'))));
        await speak(doc, [...new Set([...edit.say.keys(), ...unspokenIn(doc, manifest, scenesOf)])]);
      }
      else if (edit.remove.size) await relay(doc);
    } catch (e) { speakError = (e as Error).message; }

    // A dragged-shorter sentence still too long gets one more try, alone.
    const results = new Map<string, Shortened>();
    const measure = async () => new Map(((await readVoiceManifest(boardVoiceDir(board)))?.clips ?? []).map(c => [c.id, c] as [string, SpokenClip]));
    let clips = await measure();
    doc = await readStoryboard(board);
    const again: ShortenLine[] = [];
    for (const [id, say] of edit.say) {
      const line = lineOf.get(id)!, clip = clips.get(id), part = id.slice(id.lastIndexOf('__') + 2);
      const after = voiced && clip && clip.text === speakable(say, { numbers }) ? r2(clip.seconds) : null;
      const before = sentenceOf(doc, manifest, store, sceneOf(id), part, line.say).seconds;
      results.set(id, { scene: sceneOf(id).id, part, was: line.say, say, asked: line.asked ?? null, notes: line.notes?.length ?? 0, before, after, tries: 1 });
      if (line.asked === undefined || after === null || after <= line.asked * 1.1) continue;
      const s = sceneOf(id), spoken = s.narration.filter(n => !isPause(n)), i = spoken.findIndex(n => n.id === part), prev = spoken[i - 1], next = spoken[i + 1];
      again.push({
        id, scene: s.id, part, title: s.title, say, seconds: after, asked: line.asked, limit: shortenBudget(say, clip!, line.asked, numbers), tried: { say, seconds: after },
        keep: sentenceOf(doc, manifest, store, s, part, say).keep, ...(prev && !isPause(prev) && { before: prev.say }), ...(next && !isPause(next) && { after: next.say }),
      });
    }
    if (again.length) {
      const says = readShortenReply(await ask(doc, SHORTEN_SYSTEM, shortenRequest(doc.title, again), engine, 4000), again);
      doc = await applyEdit(board, doc, { say: says, remove: new Set(), done: new Map(), refused: [] }, `Shortened further ${of(again.length)} dragged shorter in the Editor`);
      if (voiced) await speak(doc, again.map(l => l.id));
      clips = await measure();
      for (const l of again) {
        const say = says.get(l.id)!, clip = clips.get(l.id), r = results.get(l.id)!;
        results.set(l.id, { ...r, say, after: clip && clip.text === speakable(say, { numbers }) ? r2(clip.seconds) : null, tries: 2 });
      }
    }

    // Every ask settled with what was done for it.
    for (const [id, a] of asks) {
      const r = results.get(id), done = edit.done.get(id);
      const how = edit.remove.has(id) ? 'Taken out'
        : r ? `${r.asked !== null ? 'Shortened' : 'Reworded'} to "${r.say}"${r.after === null ? ' (speak it again in the Voice tab)' : r.asked !== null ? `: it runs ${r.after.toFixed(1)} s (asked ${r.asked} s, it ran ${r.before.toFixed(1)} s)` : ''}`
        : 'Left as it was';
      const why = `${how}${done ? `. ${done}` : ''}.`.slice(0, 2000);
      for (const f of [...(a.shorten ? [a.shorten] : []), ...a.notes]) await changeFindings(board, { resolve: { id: f.id, why } });
    }
    const synced = await resyncBoard(board);
    return {
      doc: await readStoryboard(board), lines: [...results.values()], voiced: voiced && !speakError, ...(speakError && { speakError }), lost: synced.lost,
      removed: [...edit.remove].map(id => ({ scene: id.slice(0, id.lastIndexOf('__')), part: id.slice(id.lastIndexOf('__') + 2), was: lineOf.get(id)?.say ?? '' })),
    };
  });
}
