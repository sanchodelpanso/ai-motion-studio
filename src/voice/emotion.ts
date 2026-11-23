// How a sentence is directed: a leading `[emotion:gentle, warm]` in its words, and which take of them it is: `[seed:482913]`
// (the voice engine speaks the same words, direction and seed as the same audio; no seed is a fresh draw every time). The voice engines that take a written
// direction (VoxCPM2 through VoiceStudio) are sent it as the direction and never read it aloud; every other engine
// leaves it out. speakable() drops it, so what is spoken, aligned and captioned is the words alone.

/** The moods offered, in the order they are written when more than one is chosen (so a mix has one name, and one preview). */
export const EMOTIONS = [
  'gentle', 'warm', 'inviting', 'unhurried', 'calm', 'tender', 'reassuring', 'intimate',
  'curious', 'wondering', 'thoughtful', 'playful', 'wry',
  'confident', 'serious', 'urgent', 'excited', 'awed',
] as const;

/** The leading tags of a sentence, in either order: `[emotion:…]` and `[seed:…]`. */
export const LEADING_TAGS = /^\s*(?:\[(?:emotion|seed):[^\]]*\]\s*)+/i;

const order = (name: string) => { const i = (EMOTIONS as readonly string[]).indexOf(name); return i < 0 ? EMOTIONS.length : i; };
/** Moods in their written order, each once; any the list does not know come after, as they were. */
export const normaliseEmotions = (list: string[]): string[] =>
  [...new Set(list.map(e => e.trim().toLowerCase()).filter(Boolean))].map((e, i) => ({ e, i })).sort((a, b) => order(a.e) - order(b.e) || a.i - b.i).map(x => x.e);

/** A take number to speak with: six digits, easy to read out and to type back. */
export const newSeed = () => 100000 + Math.floor(Math.random() * 900000);

/** The moods a sentence's words are directed with, the take it asks for (none: any), and the words without the tags. */
export function parseEmotion(text: string): { emotions: string[]; seed?: number; words: string } {
  const m = LEADING_TAGS.exec(text);
  if (!m) return { emotions: [], words: text };
  const moods = /\[emotion:([^\]]*)\]/i.exec(m[0]), seed = /\[seed:\s*(\d{1,10})\s*\]/i.exec(m[0]);
  return { emotions: normaliseEmotions((moods?.[1] ?? '').split(',')), ...(seed && { seed: Number(seed[1]) }), words: text.slice(m[0].length) };
}

/** The words with these moods and this take as their tags; none, no tag. */
export const withEmotion = (words: string, emotions: string[], seed?: number): string => {
  const list = normaliseEmotions(emotions), w = words.replace(LEADING_TAGS, '').trimStart();
  return `${list.length ? `[emotion:${list.join(', ')}] ` : ''}${seed !== undefined ? `[seed:${seed}] ` : ''}${w}`;
};

/** What the engine is told: the moods as one written direction ('' when there are none). */
export const directionOf = (text: string): string => parseEmotion(text).emotions.join(', ');
/** The take a sentence asks for, if it names one. */
export const seedOf = (text: string): number | undefined => parseEmotion(text).seed;

// ---- the library of previews: one fixed phrase, every mix that makes sense (not every subset: there are 262,144) ----

/** What every preview says, whatever the sentence: the same words in every mix, so only the delivery differs. */
export const SAMPLE_PHRASE = 'Suppose I give you 2 different lists of numbers or maybe 2 different functions.';

/** Moods that sit together: a mix is made inside a family, or across the pairs below. */
export const SOFT = ['gentle', 'warm', 'inviting', 'unhurried', 'calm', 'tender', 'reassuring', 'intimate'];
export const CURIOUS = ['curious', 'wondering', 'thoughtful', 'playful', 'wry', 'awed'];
export const STRONG = ['confident', 'serious', 'urgent', 'excited'];
const CROSS_STRONG: [string, string][] = [
  ['confident', 'warm'], ['confident', 'calm'], ['confident', 'reassuring'], ['confident', 'curious'], ['confident', 'wry'], ['confident', 'inviting'],
  ['serious', 'calm'], ['serious', 'thoughtful'], ['serious', 'unhurried'], ['serious', 'intimate'],
  ['urgent', 'serious'], ['urgent', 'curious'], ['urgent', 'confident'],
  ['excited', 'warm'], ['excited', 'playful'], ['excited', 'awed'], ['excited', 'curious'], ['excited', 'inviting'],
];
const choose = (list: string[], n: number): string[][] => n === 0 ? [[]] : list.flatMap((x, i) => choose(list.slice(i + 1), n - 1).map(rest => [x, ...rest]));

/**
 * The mixes previewed: a short set, not every combination. Chosen 2026-11-23 from 42 candidates spoken four times each
 * (scripts/emotion-select.py): a mix is kept when its takes differ from the others beyond what shuffling the labels
 * gives (unhurried, gentle, tender, awed, wry, curious + playful, gentle + reassuring, unhurried + playful, serious), with
 * no direction as the reference, and spread over the soft, curious and strong families. The differences are small: one
 * take cannot be told from another mix's by the numbers, so the previews are for the ear.
 */
const CURATED: string[][] = [[], ['gentle'], ['unhurried'], ['tender'], ['gentle', 'reassuring'], ['unhurried', 'playful'], ['awed'], ['wry'], ['curious', 'playful'], ['serious']];
export function previewMixes(limit = 200): string[][] { return CURATED.slice(0, limit).map(normaliseEmotions); }

/** The groups the mixes are browsed by, in the order shown. */
export const MIX_CATEGORIES = ['Single moods', 'Soft', 'Curious', 'Strong', 'Soft + curious', 'Strong + softer'] as const;
export type MixCategory = typeof MIX_CATEGORIES[number];

/** Which group a mix belongs to: by the families its moods come from. */
export function mixCategory(list: string[]): MixCategory {
  if (list.length < 2) return 'Single moods';
  const has = (f: string[]) => list.some(e => f.includes(e));
  if (has(STRONG)) return 'Strong + softer';
  if (has(SOFT) && has(CURIOUS)) return 'Soft + curious';
  return has(CURIOUS) ? 'Curious' : 'Soft';
}
