// How a sentence is directed: a leading `[emotion:gentle, warm]` in its words. The voice engines that take a written
// direction (VoxCPM2 through VoiceStudio) are sent it as the direction and never read it aloud; every other engine
// leaves it out. speakable() drops it, so what is spoken, aligned and captioned is the words alone.

/** The moods offered, in the order they are written when more than one is chosen (so a mix has one name, and one preview). */
export const EMOTIONS = [
  'gentle', 'warm', 'inviting', 'unhurried', 'calm', 'tender', 'reassuring', 'intimate',
  'curious', 'wondering', 'thoughtful', 'playful', 'wry',
  'confident', 'serious', 'urgent', 'excited', 'awed',
] as const;

const TAG = /^\s*\[emotion:([^\]]*)\]\s*/i;

const order = (name: string) => { const i = (EMOTIONS as readonly string[]).indexOf(name); return i < 0 ? EMOTIONS.length : i; };
/** Moods in their written order, each once; any the list does not know come after, as they were. */
export const normaliseEmotions = (list: string[]): string[] =>
  [...new Set(list.map(e => e.trim().toLowerCase()).filter(Boolean))].map((e, i) => ({ e, i })).sort((a, b) => order(a.e) - order(b.e) || a.i - b.i).map(x => x.e);

/** The moods a sentence's words are directed with, and the words without the tag. */
export function parseEmotion(text: string): { emotions: string[]; words: string } {
  const m = TAG.exec(text);
  return m ? { emotions: normaliseEmotions(m[1].split(',')), words: text.slice(m[0].length) } : { emotions: [], words: text };
}

/** The words with these moods as their tag; no moods, no tag. */
export const withEmotion = (words: string, emotions: string[]): string => {
  const list = normaliseEmotions(emotions), w = words.replace(TAG, '').trimStart();
  return list.length ? `[emotion:${list.join(', ')}] ${w}` : w;
};

/** What the engine is told: the moods as one written direction ('' when there are none). */
export const directionOf = (text: string): string => parseEmotion(text).emotions.join(', ');
