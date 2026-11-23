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
export interface EmotionLibrary { phrase: string; total: number; ready: EmotionPreview[]; building: { done: number; total: number; current: string } | null; error?: string }

type Settings = { engine: 'voicestudio'; voice?: string; speed: number; model?: string; instructions?: string };
const settingsOf = (doc: StoryboardDoc): Settings => {
  if (!doc.voice || engineOf(doc.voice) !== 'voicestudio') throw fail(400, 'Directions are for a VoiceStudio voice: choose one for this board in Voice-over.');
  return { engine: 'voicestudio', voice: doc.voice.voice, speed: doc.voice.speed, model: doc.voice.model, instructions: doc.voice.instructions };
};
/** One library per voice, engine and speed: the sample is the same, so only these change what it sounds like. */
const libraryKey = (s: Settings) => createHash('sha256').update(JSON.stringify([1, s.voice, s.model, s.speed, SAMPLE_PHRASE])).digest('hex').slice(0, 24);
const indexFile = (key: string) => path.join(RENDERS_DIR, 'voice-previews', 'emotion-library', `${key}.json`);
const nameOf = (list: string[]) => list.length ? list.join(' · ') : 'no direction';

let writing: Promise<unknown> = Promise.resolve();
async function readIndex(key: string): Promise<EmotionPreview[]> {
  try { const list = JSON.parse(await readFile(indexFile(key), 'utf8')); return Array.isArray(list) ? list : []; } catch { return []; }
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

/** The sample in one mix (none: as it is), kept; heard again it costs nothing. */
export async function makeEmotionPreview(doc: StoryboardDoc, emotions: string[]): Promise<EmotionPreview> {
  const s = settingsOf(doc), list = normaliseEmotions(emotions);
  const p = await previewVoice(s, { text: withEmotion(SAMPLE_PHRASE, list), board: doc.id });
  const entry = { key: p.key, url: p.url, seconds: p.seconds, emotions: list };
  await keep(libraryKey(s), entry);
  return entry;
}

interface Build { lib: string; done: number; total: number; current: string; error?: string; stopped: boolean }
let build: Build | null = null, lastError: { lib: string; error: string } | null = null;

export async function emotionLibrary(doc: StoryboardDoc): Promise<EmotionLibrary> {
  const s = settingsOf(doc), lib = libraryKey(s);
  return {
    phrase: SAMPLE_PHRASE, total: previewMixes().length, ready: await readIndex(lib),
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
