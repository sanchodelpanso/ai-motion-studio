// A Short voiced as a loop (src/storyboard/shorts-loop.ts): its picture stays, the model writes a closing line that
// runs into the opening one, and the board's voice speaks the two as one sentence. That take is cut between its two
// halves where the words are found in it (tools/voice-align.ts): the first half ends the Short, the second opens it, so
// the voice carries across the replay. Each new line must fit the time the picture gives it; narration is never
// stretched: several takes are spoken, the best fitting one kept, and the model writes again when none fits.
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import type { ChatMessage } from '../src/agents/ollama.ts';
import { LOOP_BLEND, cutTo, loopKey, type LoopVoice, type ShortLoop } from '../src/storyboard/shorts-loop.ts';
import { cuesOnShort, segmentStarts, shortDuration, type ShortPlan, type ShortSegment, type ShortsLoopRequest } from '../src/storyboard/shorts.ts';
import { engineOf } from '../src/voice/engines.ts';
import { speakable } from '../src/voice/script.ts';
import { currentProgram } from './cut-program.ts';
import { fail } from './http.ts';
import { askJson, changeShort, readShorts, type RunContext } from './shorts.ts';
import { scriptCues } from './video-export.ts';
import { alignLines } from './voice-align.ts';
import { studioCatalog } from './voice-voicestudio.ts';
import { boardVoiceDir, runVoice, voiceProblems } from './voice.ts';
import { decodeWav, type Pcm } from './wav.ts';

/** Where a Short's loop is spoken, inside its board's voice-over folder (so the player and the mix find it there). */
export const loopFolder = (id: string) => `shorts/${id}`;
export const loopDir = (board: string, id: string) => path.join(boardVoiceDir(board), loopFolder(id));

/** Takes spoken of the sentence over the seam and of each other line; times the model writes before it gives up. */
const SEAM_TAKES = 3, LINE_TAKES = 2, TRIES = 3;
/** The most lines besides the first and last reworded, the most closing lines replaced, and the longest the last picture plays on for the closing words (inside its scene). */
const MAX_REWORDED = 4, MAX_CLOSING = 3, PLAY_ON = 1.2;
/** The room kept before the next line, and the longest pause left at the seam on either side. */
const GAP = 0.08, TAIL = 0.12, HEAD = 0.06;
/** The most of the first picture left out when the new opening is quicker than the old, and the longest pause kept after it. */
const MAX_LEAD = 2, PAUSE = 0.4;

interface Line { n: number; clip: string; at: number; seconds: number; text: string }

/** The voice-over's sentences as the Short plays them, on its own timeline. */
async function linesOf(board: string, cut: Awaited<ReturnType<typeof currentProgram>>, segments: ShortSegment[]): Promise<Line[]> {
  const cues = cuesOnShort(await scriptCues(board, cut, 0, cut.play.duration), segments), starts = segmentStarts(segments);
  const lines = segments.flatMap((g, i) => cut.program.clips.filter(c => c.start < g.to - 0.2 && c.start + c.length > g.from + 0.2).map(c => {
    const at = starts[i] + Math.max(0, c.start - g.from), end = starts[i] + Math.min(g.to, c.start + c.length) - g.from;
    return { clip: c.clip, at, seconds: end - at, text: cues.filter(q => (q.start + q.end) / 2 >= at && (q.start + q.end) / 2 < end).map(q => q.text).join(' ') };
  }));
  return lines.filter(l => l.text && l.seconds > 0.2).sort((a, b) => a.at - b.at).map((l, i) => ({ ...l, n: i + 1 }));
}

const SYSTEM = `You turn a finished YouTube Short into a seamless loop by rewriting a few of its spoken lines. The picture does not change. The Short's last words must run straight into its first words as ONE sentence, so that when it replays the listener does not notice where it ended. Return one JSON object only:
{"opening": "...", "closing": "...", "closesFrom": 0, "lines": [{"n": 0, "say": "..."}], "why": "..."}

opening: replaces line 1. It must hook alone, heard first with nothing before it (a question, a surprising number, a sharp claim), and also complete the closing. Keep line 1's words when they already do both.
closing: replaces line closesFrom and every line after it (the last 1 to ${MAX_CLOSING} lines). It still lands the Short's payoff, then ends unfinished, with no full stop, on words the opening completes: "closing opening" read together must be one natural, grammatical sentence, true and meaning something ("…and that is exactly why" + "the cheapest model in the world scared Wall Street."). Never a bolt-on such as "which brings us back to" or "watch again", never a repeat of the opening's own words, and no new claim the Short does not support.
lines: other lines reworded only where the loop needs it (at most ${MAX_REWORDED}; usually none). Line numbers as listed, never line 1 or a line from closesFrom on.
The picture keeps showing what each line was about: a new line names what its old line named, at the same point in it.
Each line has a most-letters budget, counted with spaces: keep under it. Fill at least two thirds of it. Same voice as the rest: plain, spoken English; numbers as the Short says them. Never open on a definition or on "This is not X".
why: one sentence on how the loop joins.`;

interface Written { opening: string; closing: string; closesFrom: number; lines: { n: number; say: string }[]; why: string }
function readWriting(value: unknown, lines: Line[]): Written | null {
  if (!value || typeof value !== 'object') return null;
  const o = value as Record<string, unknown>, text = (v: unknown) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  const opening = text(o.opening), closing = text(o.closing).replace(/[\s.…,;:—–-]+$/, ''), closesFrom = Number(o.closesFrom);
  if (!opening || !closing || opening.length > 400 || closing.length > 600 || !Number.isInteger(closesFrom) || closesFrom <= Math.max(1, lines.length - MAX_CLOSING) || closesFrom > lines.length) return null;
  const reworded = (Array.isArray(o.lines) ? o.lines : []).flatMap(l => {
    const n = Number((l as { n?: unknown })?.n), say = text((l as { say?: unknown })?.say);
    return Number.isInteger(n) && n > 1 && n < closesFrom && say && say.length <= 400 && say !== lines[n - 1].text ? [{ n, say }] : [];
  });
  return { opening, closing, closesFrom, lines: reworded.filter((l, i) => reworded.findIndex(x => x.n === l.n) === i).slice(0, MAX_REWORDED), why: text(o.why).slice(0, 600) };
}

const secondsOf = (p: Pcm) => p.samples.length / p.rate;
/** How loud speech is in dB: its level over the parts that are not silence. */
function loudness({ samples, rate }: Pcm, from = 0, to = samples.length / rate): number | null {
  let sum = 0, n = 0;
  for (let i = Math.round(from * rate); i < Math.min(samples.length, Math.round(to * rate)); i++) if (Math.abs(samples[i]) > 0.01) { sum += samples[i] ** 2; n++; }
  return n ? 10 * Math.log10(sum / n) : null;
}
/** The quietest 10 ms between `a` and `b`. */
function quietest({ samples, rate }: Pcm, a: number, b: number): number {
  const w = Math.round(rate * 0.005);
  let best = (a + b) / 2, low = Infinity;
  for (let i = Math.round(a * rate); i <= b * rate; i += w) {
    let e = 0;
    for (let k = -w; k < w; k++) e += (samples[i + k] ?? 0) ** 2;
    if (e < low) { low = e; best = i / rate; }
  }
  return best;
}

/**
 * The loop of a Short, written, spoken and kept on it; switched on. The sentence over the seam is spoken whole, so its
 * tone carries across the replay.
 */
export async function makeLoop(board: string, request: ShortsLoopRequest, ctx: RunContext): Promise<number> {
  const plan = (await readShorts(board)).shorts.find(p => p.id === request.id);
  if (!plan) throw fail(404, 'That Short is gone. Reload the page.');
  const cut = await currentProgram(board), doc = cut.doc, voice = doc.voice, engine = engineOf(voice);
  if (!voice || engine === 'mic' || engine === 'elevenlabs') throw fail(409, engine === 'elevenlabs' ? 'A loop is spoken several times over to fit, so it is not made with ElevenLabs, which bills every take. Pick a local voice in Voice-over.'
    : 'This board\'s voice is the narrator\'s own recordings, which cannot speak new lines. Pick a voice engine in Voice-over.');
  if (engine === 'voicestudio') await studioCatalog(true);
  const problems = voiceProblems(engine);
  if (problems.length) throw fail(503, problems.map(p => `${p.message}${p.fix ? ` Run: ${p.fix}` : ''}`).join(' '));
  const { segments } = plan, duration = shortDuration(segments), lines = await linesOf(board, cut, segments);
  if (lines.length < 3) throw fail(409, 'A loop needs at least three spoken lines in the Short, so there is something between its first and last.');

  // How long the last picture may play on for the closing words: never into the next scene.
  const last = segments[segments.length - 1], scene = doc.scenes.find(s => last.to > s.start + 0.01 && last.to <= s.end + 0.01);
  const playOn = Math.max(0, Math.min(PLAY_ON, (scene?.end ?? last.to) - last.to, doc.duration - last.to));
  const rate = lines.reduce((n, l) => n + l.text.length, 0) / lines.reduce((n, l) => n + l.seconds, 0);
  /** The time a line has until the next one starts (the last one: until the picture ends). */
  const roomOf = (l: Line) => l.n < lines.length ? lines[l.n].at - (l.n === 1 ? 0 : l.at) - GAP : duration - l.at;
  const letters = (seconds: number) => Math.floor(seconds * rate);
  const prompt = [
    request.note?.trim() && `THE CREATOR'S NOTE: ${request.note.trim()}`,
    `SHORT: "${plan.title}", ${duration.toFixed(1)} s, from "${doc.title}".`,
    `LINES (number, when, most letters, words):\n${lines.map(l => `${l.n} | ${l.at.toFixed(1)}–${(l.at + l.seconds).toFixed(1)} s | ${letters(roomOf(l))} | ${l.text}`).join('\n')}`,
    `CLOSING'S MOST LETTERS, by where it closes from: ${lines.slice(Math.max(1, lines.length - MAX_CLOSING)).map(l => `line ${l.n}: ${letters(duration - l.at)}`).join('; ')}.`,
    plan.why && `WHY THIS MOMENT: ${plan.why}`,
  ].filter(Boolean).join('\n\n');

  const out = loopDir(board, plan.id), dir = boardVoiceDir(board);
  await mkdir(out, { recursive: true });
  const staging = await mkdtemp(path.join(out, '.loop-'));
  const messages: ChatMessage[] = [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }];
  let missed = '';
  try {
    for (let attempt = 1; attempt <= TRIES; attempt++) {
      ctx.step(attempt === 1 ? `Writing the loop of “${plan.title}”…` : `Writing the loop again (${missed})…`);
      const written = readWriting(await askJson(ctx, request, messages, v => !!readWriting(v, lines), 'loop (an opening, a closing and closesFrom among the last lines)'), lines)!;
      const closeLine = lines[written.closesFrom - 1], openRoom = roomOf(lines[0]), closeRoom = duration - closeLine.at + playOn;

      ctx.step(`Speaking the loop of “${plan.title}”…`);
      const seam = `${written.closing} ${written.opening}`, take = path.join(staging, `try-${attempt}`);
      const clips = [
        ...Array.from({ length: SEAM_TAKES }, (_, k) => ({ id: `seam-${k}`, title: plan.title, start: 0, text: seam })),
        ...written.lines.flatMap(l => Array.from({ length: LINE_TAKES }, (_, k) => ({ id: `line-${l.n}-${k}`, title: plan.title, start: 0, text: l.say }))),
      ];
      const { voice: name, speed, numbers, instructions, model } = voice;
      const spoken = await runVoice({ engine, voice: name, speed, numbers, instructions, model, cloneFrom: dir, out: take, name: 'loop', clean: voice.clean, signal: ctx.signal,
        script: { title: plan.title, format: 'narration', clips } });
      if (ctx.signal.aborted) throw new Error('Stopped.');
      const wavOf = async (id: string) => { const c = spoken.clips.find(x => x.id === id); return c ? { file: path.join(take, c.file), pcm: decodeWav(await readFile(path.join(take, c.file))) } : null; };

      ctx.step(`Finding the seam of “${plan.title}”…`);
      const say = (t: string) => speakable(t, { numbers: numbers ?? true });
      const seams: { file: string; pcm: Pcm; end: number; start: number; closing: number; opening: number }[] = [];
      for (let k = 0; k < SEAM_TAKES; k++) {
        const s = await wavOf(`seam-${k}`), words = s && await alignLines(s.file, [say(written.closing), say(written.opening)], { signal: ctx.signal });
        const tail = words?.[0].filter(Boolean).at(-1)?.[1], head = words?.[1].find(Boolean)?.[0];
        if (!s || tail === undefined || head === undefined) continue;
        // Cut in the quietest moment between the two words; a long pause there is shortened on both sides of it.
        const at = quietest(s.pcm, tail, Math.max(head, tail + 0.02)), end = Math.min(at, tail + TAIL), start = Math.max(at, head - HEAD);
        seams.push({ ...s, end, start, closing: end, opening: secondsOf(s.pcm) - start });
      }
      if (!seams.length) throw new Error('The words of the sentence over the loop could not be found in its recording. Try again.');
      const over = (s: (typeof seams)[number]) => Math.max(0, s.opening - openRoom) + Math.max(0, s.closing - closeRoom);
      // Of those that fit, the one whose closing ends nearest the picture's own end.
      const best = [...seams].sort((a, b) => over(a) - over(b) || Math.abs(duration - closeLine.at - a.closing) - Math.abs(duration - closeLine.at - b.closing))[0];
      const misses: string[] = [];
      if (best.opening > openRoom) misses.push(`the opening took ${best.opening.toFixed(1)} s of its ${openRoom.toFixed(1)} s (${written.opening.length} letters): cut it to ${Math.floor(written.opening.length * openRoom / best.opening * 0.95)}`);
      if (best.closing > closeRoom) misses.push(`the closing took ${best.closing.toFixed(1)} s of its ${closeRoom.toFixed(1)} s (${written.closing.length} letters): cut it to ${Math.floor(written.closing.length * closeRoom / best.closing * 0.95)}`);
      else if (best.closing < (duration - closeLine.at) * 0.5) misses.push(`the closing took only ${best.closing.toFixed(1)} s of ${(duration - closeLine.at).toFixed(1)} s, so its picture would be cut short: close from a later line or say more`);
      const reworded: { line: Line; say: string; file: string; pcm: Pcm }[] = [];
      for (const l of written.lines) {
        const line = lines[l.n - 1], takes = (await Promise.all(Array.from({ length: LINE_TAKES }, (_, k) => wavOf(`line-${l.n}-${k}`)))).filter(x => !!x).sort((a, b) => secondsOf(a.pcm) - secondsOf(b.pcm));
        if (!takes.length) continue;
        const room = roomOf(line), fits = takes.filter(t => secondsOf(t.pcm) <= room).at(-1) ?? takes[0];
        if (secondsOf(fits.pcm) > room) misses.push(`line ${l.n} took ${secondsOf(fits.pcm).toFixed(1)} s of its ${room.toFixed(1)} s: shorten it or keep the old line`);
        reworded.push({ line, say: l.say, ...fits });
      }
      if (misses.length) {
        missed = misses[0].split(':')[0];
        messages.push({ role: 'assistant', content: JSON.stringify(written) }, { role: 'user', content: `Spoken, it does not fit the picture: ${misses.join('; ')}. Return the whole JSON object again.` });
        continue;
      }

      // As loud as the lines kept around it.
      const levels = await Promise.all(lines.map(async l => { const c = cut.program.clips.find(x => x.clip === l.clip); return c ? loudness(decodeWav(await readFile(path.join(dir, c.file)))) : null; }));
      const kept = levels.filter(v => v !== null).sort((a, b) => a - b), level = kept.length ? kept[kept.length >> 1] : null;
      const gainOf = (p: Pcm, from?: number, to?: number) => { const own = loudness(p, from, to); return level === null || own === null ? 0 : +Math.max(-6, Math.min(6, level - own)).toFixed(2); };
      const stamp = Date.now().toString(36), put = async (from: string, name: string) => { await rename(from, path.join(out, name)); return `${loopFolder(plan.id)}/${name}`; };
      // One level for the whole sentence, so it does not step at the seam.
      const seamGain = gainOf(best.pcm), seamFile = await put(best.file, `seam-${stamp}.wav`), end = closeLine.at + best.closing;
      // The opening is quicker said mid-sentence: the picture starts that much later, so line 2 comes as soon after it as it did.
      const first = segments[0], pause = Math.min(PAUSE, Math.max(GAP, lines[1].at - lines[0].at - lines[0].seconds)), spare = lines[1].at - best.opening - pause;
      const lead = spare > 0.1 ? Math.round(Math.max(0, Math.min(spare, MAX_LEAD, first.to - first.from - 1)) * 1000) / 1000 : 0, cutEnd = cutTo(segments, end);
      const spokenLines: LoopVoice[] = [
        { role: 'opening', at: 0, seconds: best.opening, text: written.opening, file: seamFile, srcIn: best.start, gain: seamGain },
        { role: 'closing', at: closeLine.at - lead, seconds: best.closing, text: written.closing, file: seamFile, srcIn: 0, gain: seamGain },
      ];
      for (const r of reworded) spokenLines.push({ role: 'line', at: r.line.at - lead, seconds: secondsOf(r.pcm), text: r.say, file: await put(r.file, `line-${r.line.n}-${stamp}.wav`), srcIn: 0, gain: gainOf(r.pcm) });
      const loop: ShortLoop = {
        on: true, blend: plan.loop?.blend ?? LOOP_BLEND, segments: cutEnd.map((g, i) => i ? g : { ...g, from: Math.round((g.from + lead) * 1000) / 1000 }), lead, voice: spokenLines,
        mute: ([[0, lines[1].at - 0.02], [closeLine.at - 0.02, end + 1], ...reworded.map(r => [r.line.at - 0.02, lines[r.line.n].at - 0.02])] as [number, number][]).map(([a, b]) => [Math.max(0, a - lead), b - lead]),
        key: loopKey(segments, cut.program), ...(written.why && { why: written.why }), created: Date.now(),
      };
      await changeShort(board, plan.id, p => ({ ...p, loop }));
      const used = new Set(spokenLines.map(v => path.basename(v.file)));
      for (const f of await readdir(out)) if (f.endsWith('.wav') && !used.has(f)) await rm(path.join(out, f), { force: true });
      return 1;
    }
    throw new Error(`The loop did not fit the picture after ${TRIES} tries (${missed}). Try again, or give the Short a longer first or last line.`);
  } finally { await rm(staging, { recursive: true, force: true }); }
}

/** Whether a Short that had a loop needs it voiced again: its cut or its narration changed since. */
export const loopStale = (before: ShortPlan, after: ShortPlan) => !!before.loop && JSON.stringify(before.segments) !== JSON.stringify(after.segments);

/** The files of a loop are there to play. */
export const loopVoiced = (board: string, loop: ShortLoop) => loop.voice.every(v => existsSync(path.join(boardVoiceDir(board), v.file)));
