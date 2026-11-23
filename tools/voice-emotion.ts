// Previews of one sentence spoken with a direction (`[emotion:whisper]`) or without: each is a kept voice preview
// (renders/voice-previews/<key>/) and is listed under the board by the sentence's words, so hearing it again costs nothing.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { engineOf } from '../src/voice/engines.ts';
import { normaliseEmotions, withEmotion } from '../src/voice/emotion.ts';
import { fail } from './http.ts';
import { boardVoiceDir, previewVoice } from './voice.ts';

export interface EmotionPreview { key: string; url: string; seconds: number; emotions: string[] }
type Entry = EmotionPreview & { voice: string; words: string };

const file = (board: string) => path.join(boardVoiceDir(board), 'emotion-sentences.json');
const wordsKey = (words: string) => createHash('sha256').update(words.trim()).digest('hex').slice(0, 16);
/** What changes how it sounds: the voice, its engine and speed. */
const voiceKey = (doc: StoryboardDoc) => `${doc.voice?.voice}|${doc.voice?.model}|${doc.voice?.speed}`;
let writing: Promise<unknown> = Promise.resolve();

async function read(board: string): Promise<Entry[]> {
  try { const list = JSON.parse(await readFile(file(board), 'utf8')); return Array.isArray(list) ? list : []; } catch { return []; }
}
const studio = (doc: StoryboardDoc) => {
  if (!doc.voice || engineOf(doc.voice) !== 'voicestudio') throw fail(400, 'Directions are for a VoiceStudio voice: choose one for this board in Voice-over.');
  return doc.voice;
};

/** The mixes already spoken on these words, in the board's voice. */
export async function emotionPreviews(doc: StoryboardDoc, words: string): Promise<EmotionPreview[]> {
  studio(doc);
  return (await read(doc.id)).filter(e => e.words === wordsKey(words) && e.voice === voiceKey(doc)).map(({ voice: _v, words: _w, ...p }) => p);
}

/** These words spoken with these directions (none: as they are), kept; asked again, it costs nothing. */
export async function makeEmotionPreview(doc: StoryboardDoc, emotions: string[], words: string): Promise<EmotionPreview> {
  const v = studio(doc), list = normaliseEmotions(emotions);
  const p = await previewVoice({ engine: 'voicestudio', voice: v.voice, speed: v.speed, model: v.model, instructions: v.instructions }, { text: withEmotion(words, list), board: doc.id });
  const entry: EmotionPreview = { key: p.key, url: p.url, seconds: p.seconds, emotions: list };
  const step = writing.then(async () => {
    const all = (await read(doc.id)).filter(x => x.key !== entry.key);
    await mkdir(path.dirname(file(doc.id)), { recursive: true });
    await writeFile(file(doc.id), JSON.stringify([...all, { ...entry, voice: voiceKey(doc), words: wordsKey(words) }]));
  });
  writing = step.catch(() => undefined);
  await step;
  return entry;
}
