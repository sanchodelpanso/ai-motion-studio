// The emotion library: one fixed phrase spoken in every mix of moods that makes sense (previewMixes, at most 200), in the
// board's VoiceStudio voice. Each is a kept voice preview (renders/voice-previews/<key>/); what is made is listed in one
// file per voice, so any sentence of any board in that voice hears the same mixes, and a build can stop and go on.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { engineOf } from '../src/voice/engines.ts';
import { SAMPLE_PHRASE, normaliseEmotions, previewMixes, withEmotion } from '../src/voice/emotion.ts';
import { RENDERS_DIR } from './paths.ts';
import { fail } from './http.ts';
import { cancelVoiceJob, previewVoice } from './voice.ts';

export interface EmotionPreview { key: string; url: string; seconds: number; emotions: string[] }
export interface EmotionLibrary { phrase: string; total: number; ready: EmotionPreview[]; /** With `words`: the mixes already spoken on them. */ sentence?: EmotionPreview[]; building: { done: number; total: number; current: string } | null; error?: string }

type Settings = { engine: 'voicestudio'; voice?: string; speed: number; model?: string; instructions?: string };
const settingsOf = (doc: StoryboardDoc): Settings => {
  if (!doc.voice || engineOf(doc.voice) !== 'voicestudio') throw fail(400, 'Directions are for a VoiceStudio voice: choose one for this board in Voice-over.');
  return { engine: 'voicestudio', voice: doc.voice.voice, speed: doc.voice.speed, model: doc.voice.model, instructions: doc.voice.instructions };
};
/** One library per voice, engine and speed: the sample is the same, so only these change what it sounds like. */
const libraryKey = (s: Settings) => createHash('sha256').update(JSON.stringify([1, s.voice, s.model, s.speed, SAMPLE_PHRASE])).digest('hex').slice(0, 24);
const indexFile = (key: string) => path.join(RENDERS_DIR, 'voice-previews', 'emotion-library', `${key}.json`);
const wordsKey = (words: string) => createHash('sha256').update(words.trim()).digest('hex').slice(0, 16);
const sentenceFile = (board: string) => path.join(RENDERS_DIR, 'voice', board, 'emotion-sentences.json');
type SentenceEntry = EmotionPreview & { lib: string; words: string; /** The take it was spoken as; none: before takes were named. */ seed?: number };
async function readSentences(board: string): Promise<SentenceEntry[]> {
  try { const list = JSON.parse(await readFile(sentenceFile(board), 'utf8')); return Array.isArray(list) ? list : []; } catch { return []; }
}
const nameOf = (list: string[]) => list.length ? list.join(' · ') : 'no direction';

let writing: Promise<unknown> = Promise.resolve(), asking = 0;
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
async function readIndex(key: string): Promise<EmotionPreview[]> {
  try { const list = JSON.parse(await readFile(indexFile(key), 'utf8')); return Array.isArray(list) ? list : []; } catch { return []; }
}
/** What the library holds: the mixes of the current set (others made before it was cut down stay on disk, unlisted). */
async function readSet(key: string): Promise<EmotionPreview[]> {
  const inSet = new Set(previewMixes().map(m => m.join(',')));
  return (await readIndex(key)).filter(p => inSet.has(p.emotions.join(',')));
}
const keep = (key: string, entry: EmotionPreview) => {
  const step = writing.then(async () => {
    const all = (await readIndex(key)).filter(x => x.key !== entry.key);
    await mkdir(path.dirname(indexFile(key)), { recursive: true });
    await writeFile(indexFile(key), JSON.stringify([...all, entry]));
  });
  writing = step.catch(() => undefined);
  return step;
};

/**
 * The sample in one mix (none: as it is), kept in the library; heard again it costs nothing. With `words` (a sentence of
 * the video, not yet saved in this mix) those are spoken instead: kept as a preview too, so asking again is instant,
 * but not listed in the library.
 */
export async function makeEmotionPreview(doc: StoryboardDoc, emotions: string[], words?: string, seed?: number): Promise<EmotionPreview> {
  const s = settingsOf(doc), list = normaliseEmotions(emotions), text = withEmotion(words ?? SAMPLE_PHRASE, list, words === undefined ? undefined : seed);
  let p;
  if (words === undefined) p = await previewVoice(s, { text, board: doc.id });
  else {
    // Asked for while the library is being built or another voice job runs: the build lets this go first, and it waits its turn.
    asking++;
    try {
      for (let waited = 0; ; waited += 400) {
        try { p = await previewVoice(s, { text, board: doc.id }); break; }
        catch (e) { if ((e as { status?: number }).status !== 409 || waited >= 60_000) throw e; await sleep(400); }
      }
    } finally { asking--; }
  }
  const entry = { key: p.key, url: p.url, seconds: p.seconds, emotions: list };
  if (words === undefined) await keep(libraryKey(s), entry);
  else {
    const step = writing.then(async () => {
      const all = (await readSentences(doc.id)).filter(x => x.key !== entry.key);
      await mkdir(path.dirname(sentenceFile(doc.id)), { recursive: true });
      await writeFile(sentenceFile(doc.id), JSON.stringify([...all, { ...entry, lib: libraryKey(s), words: wordsKey(words), ...(seed !== undefined && { seed }) }]));
    });
    writing = step.catch(() => undefined);
    await step;
  }
  return entry;
}

interface Build { lib: string; done: number; total: number; current: string; error?: string; stopped: boolean }
let build: Build | null = null, lastError: { lib: string; error: string } | null = null;

export async function emotionLibrary(doc: StoryboardDoc, words?: string, seed?: number): Promise<EmotionLibrary> {
  const s = settingsOf(doc), lib = libraryKey(s);
  return {
    phrase: SAMPLE_PHRASE, total: previewMixes().length, ready: await readSet(lib),
    ...(words && { sentence: (await readSentences(doc.id)).filter(x => x.lib === lib && x.words === wordsKey(words) && x.seed === seed).map(({ lib: _l, words: _w, seed: _s, ...e }) => e) }),
    building: build && build.lib === lib ? { done: build.done, total: build.total, current: build.current } : null,
    ...(lastError?.lib === lib && !build && { error: lastError.error }),
  };
}

/** Speaks every mix not made yet, one after another, in the background; stopping keeps what is made. */
export function buildEmotionLibrary(doc: StoryboardDoc): void {
  const s = settingsOf(doc), lib = libraryKey(s);
  if (build) throw fail(409, 'Previews are being made already.');
  const run: Build = { lib, done: 0, total: 0, current: '', stopped: false };
  build = run; lastError = null;
  void (async () => {
    try {
      const have = new Set((await readIndex(lib)).map(p => p.emotions.join(',')));
      const todo = previewMixes().filter(m => !have.has(m.join(',')));
      run.total = todo.length;
      for (const mix of todo) {
        while (asking > 0 && !run.stopped) await sleep(300);
        if (run.stopped) break;
        run.current = nameOf(mix);
        await makeEmotionPreview(doc, mix);
        run.done++;
      }
    } catch (e) { if (!run.stopped) lastError = { lib, error: (e as Error).message }; }
    finally { build = null; }
  })();
}

export function stopEmotionLibrary(): boolean {
  if (!build) return false;
  build.stopped = true;
  cancelVoiceJob(true);
  return true;
}
