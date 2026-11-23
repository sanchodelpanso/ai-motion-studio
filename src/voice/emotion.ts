// How a sentence is directed: a leading `[emotion:whisper]` in its words. A direction is sent to VoiceStudio as `instruct`
// and never read aloud; speakable() drops the tag, so what is spoken, aligned and captioned is the words alone.
//
// Measured on the v3 voice (scripts/emotion-words.py): of 30 direction words only "slow" (pace) and whispering move the
// delivery beyond the takes' own variation; every mood word is noise. So the controls offered are the ones that work.

/** The directions a sentence can take, by the name written in its tag, and what the engine is told for each. */
export const DIRECTIONS: Record<string, string> = {
  whisper: 'whispering softly, very quiet',
};

const TAG = /^\s*\[emotion:([^\]]*)\]\s*/i;

/** Names lower-cased, each once, in the order given. */
export const normaliseEmotions = (list: string[]): string[] => [...new Set(list.map(e => e.trim().toLowerCase()).filter(Boolean))];

/** The directions a sentence's words carry, and the words without the tag. */
export function parseEmotion(text: string): { emotions: string[]; words: string } {
  const m = TAG.exec(text);
  return m ? { emotions: normaliseEmotions(m[1].split(',')), words: text.slice(m[0].length) } : { emotions: [], words: text };
}

/** The words with these directions as their tag; none, no tag. */
export const withEmotion = (words: string, emotions: string[]): string => {
  const list = normaliseEmotions(emotions), w = words.replace(TAG, '').trimStart();
  return list.length ? `[emotion:${list.join(', ')}] ${w}` : w;
};

/** What the engine is told: the directions it follows as one written direction ('' for none; names it does not follow are left out). */
export const directionOf = (text: string): string => parseEmotion(text).emotions.map(e => DIRECTIONS[e]).filter(Boolean).join(', ');

/** The names in a tag that do something. */
export const knownEmotions = (list: string[]): string[] => list.filter(e => e in DIRECTIONS);
