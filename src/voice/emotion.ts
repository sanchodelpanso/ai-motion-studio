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
 * The mixes previewed, most useful first, never more than `limit`: no direction; each mood; pairs inside a family and
 * across soft × curious; the pairs of strong with a softer or curious mood; then triples (and the four the board's
 * first sentence used) that build on gentle, warm, curious or thoughtful. The same list every time.
 */
export function previewMixes(limit = 200): string[][] {
  const out: string[][] = [[]], seen = new Set<string>(['']);
  const add = (list: string[]) => { const m = normaliseEmotions(list), k = m.join(','); if (!seen.has(k) && out.length < limit) { seen.add(k); out.push(m); } };
  for (const e of EMOTIONS) add([e]);
  for (const f of [SOFT, CURIOUS, STRONG]) choose(f, 2).forEach(add);
  for (const s of SOFT) for (const c of CURIOUS) add([s, c]);
  CROSS_STRONG.forEach(add);
  add(['gentle', 'warm', 'inviting', 'unhurried']); add(['gentle', 'warm', 'calm', 'unhurried']); add(['warm', 'tender', 'intimate', 'gentle']);
  for (const t of choose(SOFT, 3)) if (t.includes('gentle') || t.includes('warm')) add(t);
  for (const t of choose(CURIOUS, 3)) if (t.includes('curious') || t.includes('thoughtful')) add(t);
  for (const s of ['gentle', 'warm']) for (const p of choose(CURIOUS, 2)) if (p.includes('curious') || p.includes('thoughtful')) add([s, ...p]);
  return out;
}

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
