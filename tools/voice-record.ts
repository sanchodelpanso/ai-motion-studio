// The narrator's own recordings (src/voice/recording.ts): every take of a line kept in the board's voice-over folder,
// recordings/<clip id>/take-<n>.wav with takes.json beside them, and the take in use placed as that line's clip when
// the voice-over is built with the `mic` engine (tools/voice.ts). Nothing here touches the storyboard itself.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { MAX_SCENE_TAKE_SECONDS, splitSceneTake, type SceneSplit } from '../src/voice/scene-take.ts';
import { MAX_TAKE_SECONDS, peakOf, placeRecording, speechBounds, takeFileName, takeInUse, type RecordedTake, type Recordings, type TakeEdit } from '../src/voice/recording.ts';
import { fail } from './http.ts';
import { decodeWav, encodeWav } from './wav.ts';

export const CLIP_ID = /^[a-z0-9][a-z0-9_-]{0,150}$/i;
export const recordingsDir = (voiceDir: string) => path.join(voiceDir, 'recordings');
const indexFile = (voiceDir: string) => path.join(recordingsDir(voiceDir), 'takes.json');
export const takePath = (voiceDir: string, clip: string, take: number) => path.join(recordingsDir(voiceDir), clip, takeFileName(take));

export async function readRecordings(voiceDir: string): Promise<Recordings> {
  return readFile(indexFile(voiceDir), 'utf8').then(text => JSON.parse(text) as Recordings, () => ({ lines: {} }));
}

/** One change to a board's takes at a time, each from what the one before it wrote. */
const queues = new Map<string, Promise<unknown>>();
function change(voiceDir: string, fn: (r: Recordings) => Promise<Recordings>): Promise<Recordings> {
  const run = (queues.get(voiceDir) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const next = await fn(await readRecordings(voiceDir));
    await mkdir(recordingsDir(voiceDir), { recursive: true });
    await writeFile(`${indexFile(voiceDir)}.tmp`, `${JSON.stringify(next, null, 2)}\n`);
    await rename(`${indexFile(voiceDir)}.tmp`, indexFile(voiceDir));
    return next;
  });
  queues.set(voiceDir, run);
  run.finally(() => { if (queues.get(voiceDir) === run) queues.delete(voiceDir); }).catch(() => undefined);
  return run;
}

const validTrim = (trim: unknown, seconds: number): trim is [number, number] => Array.isArray(trim) && trim.length === 2
  && trim.every(v => typeof v === 'number' && Number.isFinite(v)) && trim[0] >= 0 && trim[1] <= seconds + 0.001 && trim[1] - trim[0] >= 0.1;

/** A new take of a line, read with these words: it becomes the one in use, trimmed to where its speech is. */
export async function addTake(voiceDir: string, clip: string, text: string, wav: Buffer): Promise<{ recordings: Recordings; take: RecordedTake }> {
  if (!CLIP_ID.test(clip)) throw fail(400, 'Not a voice-over line.');
  if (!text.trim() || text.length > 4000) throw fail(400, 'Say which words the take reads.');
  let pcm;
  try { pcm = decodeWav(wav); } catch (e) { throw fail(400, (e as Error).message); }
  const seconds = pcm.samples.length / pcm.rate;
  if (seconds < 0.3) throw fail(400, 'The take is too short to keep.');
  if (seconds > MAX_TAKE_SECONDS) throw fail(400, `A take can run ${MAX_TAKE_SECONDS} seconds at most. Record long lines in parts.`);
  let added!: RecordedTake;
  const recordings = await change(voiceDir, async r => {
    const line = r.lines[clip] ?? { takes: [] };
    const take = Math.max(-1, ...line.takes.map(t => t.take)) + 1, now = Date.now();
    await mkdir(path.dirname(takePath(voiceDir, clip, take)), { recursive: true });
    await writeFile(takePath(voiceDir, clip, take), wav);
    added = { take, seconds: +seconds.toFixed(3), recorded: now, edited: now, text, trim: speechBounds(pcm.samples, pcm.rate) ?? [0, +seconds.toFixed(3)], peak: +peakOf(pcm.samples).toFixed(4) };
    return { ...r, lines: { ...r.lines, [clip]: { use: take, takes: [...line.takes, added] } } };
  });
  return { recordings, take: added };
}

/**
 * A scene read in one take: kept whole (recordings/scenes/<scene>/<when>.wav), then cut into its lines, each a new take
 * of its line, in use (src/voice/scene-take.ts). `align` finds the lines' words in the whole take; `marks` are when
 * the narrator began each line after the first.
 */
export async function addSceneTake(voiceDir: string, scene: string, lines: { clip: string; text: string }[], wav: Buffer,
  { marks, align }: { marks?: number[]; align?(file: string, lines: string[]): Promise<([number, number] | null)[][] | undefined> } = {}): Promise<{ recordings: Recordings; split: SceneSplit; takes: { clip: string; take: number }[] }> {
  if (!CLIP_ID.test(scene) || !lines.length || lines.some(l => !CLIP_ID.test(l.clip))) throw fail(400, 'Say which lines the take reads.');
  let pcm;
  try { pcm = decodeWav(wav); } catch (e) { throw fail(400, (e as Error).message); }
  const seconds = pcm.samples.length / pcm.rate;
  if (seconds < 0.3 * lines.length) throw fail(400, 'The take is too short for the lines it reads.');
  if (seconds > MAX_SCENE_TAKE_SECONDS) throw fail(400, `A take of a whole section can run ${MAX_SCENE_TAKE_SECONDS / 60} minutes at most.`);
  const file = path.join(recordingsDir(voiceDir), 'scenes', scene, `${Date.now()}.wav`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, wav);
  const words = await align?.(file, lines.map(l => l.text)).catch(() => undefined);
  let split: SceneSplit;
  try { split = splitSceneTake(pcm.samples, pcm.rate, lines.length, { words, marks }); } catch (e) { throw fail(422, (e as Error).message); }
  let recordings!: Recordings;
  const takes: { clip: string; take: number }[] = [];
  for (const [i, [from, to]] of split.lines.entries()) {
    const part = pcm.samples.slice(Math.round(from * pcm.rate), Math.round(to * pcm.rate));
    const added = await addTake(voiceDir, lines[i].clip, lines[i].text, encodeWav({ rate: pcm.rate, samples: part }));
    recordings = added.recordings; takes.push({ clip: lines[i].clip, take: added.take.take });
  }
  return { recordings, split, takes };
}

/** Picks a take, sets its trim, puts it aside or back, or keeps it for the line's words as they are now. */
export function editTake(voiceDir: string, edit: TakeEdit): Promise<Recordings> {
  return change(voiceDir, async r => {
    const line = r.lines[edit.clip], found = line?.takes.find(t => t.take === edit.take);
    if (!line || !found) throw fail(404, 'No such take.');
    if (edit.trim !== undefined && !validTrim(edit.trim, found.seconds)) throw fail(400, 'Keep at least a tenth of a second of the take.');
    if (edit.text !== undefined && (typeof edit.text !== 'string' || !edit.text.trim() || edit.text.length > 4000)) throw fail(400, 'Say which words the take reads.');
    const changed = edit.trim !== undefined || edit.text !== undefined;
    const take: RecordedTake = {
      ...found, ...(edit.trim && { trim: [+edit.trim[0].toFixed(3), +edit.trim[1].toFixed(3)] as [number, number] }), ...(edit.text !== undefined && { text: edit.text }),
      ...(edit.discarded !== undefined && { discarded: edit.discarded || undefined }), ...(changed && { edited: Date.now() }),
    };
    if (!take.discarded) delete take.discarded;
    // Putting aside the take in use leaves the newest kept one playing.
    const use = edit.use ? edit.take : edit.discarded && line.use === edit.take ? undefined : line.use;
    return { ...r, lines: { ...r.lines, [edit.clip]: { ...(use !== undefined && { use }), takes: line.takes.map(t => t.take === edit.take ? take : t) } } };
  });
}

/**
 * Writes the take in use for a line with these words, as it is placed, to `out`: or `converted`, that take already
 * heard in another voice and placed (tools/voice-convert.ts).
 */
export async function placeTake(voiceDir: string, recordings: Recordings, clip: string, text: string, out: string, converted?: string): Promise<{ seconds: number; take: RecordedTake }> {
  const take = takeInUse(recordings.lines[clip], text);
  if (!take) throw fail(400, `The line "${text.slice(0, 60)}" has no take recorded for its words.`);
  const file = takePath(voiceDir, clip, take.take);
  if (!existsSync(file)) throw fail(404, `Take ${take.take + 1} of "${text.slice(0, 60)}" is missing from ${path.dirname(file)}.`);
  if (converted) {
    const bytes = await readFile(converted), pcm = decodeWav(bytes);
    await writeFile(out, bytes);
    return { seconds: +(pcm.samples.length / pcm.rate).toFixed(3), take };
  }
  const pcm = decodeWav(await readFile(file)), placed = placeRecording(pcm.samples, pcm.rate, take.trim);
  await writeFile(out, encodeWav({ rate: pcm.rate, samples: placed.samples }));
  return { seconds: +(placed.samples.length / pcm.rate).toFixed(3), take };
}
