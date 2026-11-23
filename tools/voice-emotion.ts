// Previews of one sentence spoken with different directions (`[emotion:gentle, warm]`): each mix is spoken once, kept
// as a voice preview (renders/voice-previews/<key>/), and listed under the board so it can be heard again for nothing.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { engineOf } from '../src/voice/engines.ts';
import { normaliseEmotions, withEmotion } from '../src/voice/emotion.ts';
import { fail } from './http.ts';
import { boardVoiceDir, previewVoice } from './voice.ts';

export interface EmotionPreview { key: string; url: string; seconds: number; emotions: string[]; words: string; voice: string; model: string; at: number }

const indexFile = (board: string) => path.join(boardVoiceDir(board), 'emotion-previews.json');
let writing: Promise<unknown> = Promise.resolve();

async function readIndex(board: string): Promise<EmotionPreview[]> {
  try { const list = JSON.parse(await readFile(indexFile(board), 'utf8')); return Array.isArray(list) ? list : []; } catch { return []; }
}
const same = (a: string, b: string) => a.trim() === b.trim();

/** The previews kept for these words in the board's voice, oldest first. */
export async function emotionPreviews(doc: StoryboardDoc, words: string): Promise<EmotionPreview[]> {
  const voice = doc.voice?.voice ?? '', model = doc.voice?.model ?? '';
  return (await readIndex(doc.id)).filter(p => same(p.words, words) && p.voice === voice && p.model === model).sort((a, b) => a.at - b.at);
}

/** These words spoken in the board's voice with these moods (none: as they are); kept, and the same mix heard again costs nothing. */
export async function makeEmotionPreview(doc: StoryboardDoc, words: string, emotions: string[]): Promise<EmotionPreview> {
  if (!doc.voice || engineOf(doc.voice) !== 'voicestudio') throw fail(400, 'Directions are for a VoiceStudio voice: choose one for this board in Voice-over.');
  const list = normaliseEmotions(emotions), text = withEmotion(words, list);
  const p = await previewVoice({ engine: 'voicestudio', voice: doc.voice.voice, speed: doc.voice.speed, model: doc.voice.model, instructions: doc.voice.instructions }, { text, board: doc.id });
  const entry: EmotionPreview = { key: p.key, url: p.url, seconds: p.seconds, emotions: list, words, voice: doc.voice.voice ?? '', model: doc.voice.model ?? '', at: Date.now() };
  const step = writing.then(async () => {
    const all = (await readIndex(doc.id)).filter(x => x.key !== entry.key);
    await mkdir(path.dirname(indexFile(doc.id)), { recursive: true });
    await writeFile(indexFile(doc.id), JSON.stringify([...all, entry], null, 1));
  });
  writing = step.catch(() => undefined);
  await step;
  return entry;
}
