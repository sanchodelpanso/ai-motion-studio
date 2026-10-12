// The pictures of the presentation a storyboard was planned from, read for a model: the planner reads them as
// source material (a deck's words are often inside its pictures), and the visual director and whoever draws the
// video's things read them as the subject itself, the things as the audience knows them.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { PresentationAttachment } from '../src/storyboard/types.ts';
import { readSource } from './board-sources.ts';
import { imageType } from './mesh-store.ts';
import { SCENES_DIR } from './scene-store.ts';

/** As many as one request carries comfortably. */
export const MAX_SLIDE_PICTURES = 16;
/** Larger than this, a picture was not scaled by the page and is more than a request should carry. */
const MAX_PICTURE_BYTES = 4_500_000;

export interface SlidePictures {
  /** Base64, in slide order. */
  images: string[];
  /** The slide each image is from, by number, in the same order. */
  slides: number[];
}

export async function slidePictures(p: PresentationAttachment | undefined, max = MAX_SLIDE_PICTURES): Promise<SlidePictures> {
  const out: SlidePictures = { images: [], slides: [] }, seen = new Set<string>();
  for (const s of p?.slides ?? []) for (const src of s.pictures ?? []) {
    if (out.images.length >= max || seen.has(src)) continue;
    seen.add(src);
    const bytes = await readSource(src);
    if (!bytes || bytes.length > MAX_PICTURE_BYTES) continue;
    out.images.push(bytes.toString('base64'));
    out.slides.push(s.number);
  }
  return out;
}

/** A deck's pictures looked through for a look, at most: the look takes a few of the ones a model can read. */
const MAX_DECK_SOURCES = 64;

/**
 * A few of a deck's pictures kept as a look's own, among the style references (scenes/refs/…) where every look's
 * pictures live: spread evenly over the deck, so the look is read from its whole run of slides and not its opening
 * ones. Each is named by its content, so a deck read twice keeps one copy.
 */
export async function deckLookRefs(sources: string[], max: number): Promise<string[]> {
  const taken = await deckPictures(sources, max);
  const dir = path.join(SCENES_DIR, 'refs');
  if (taken.length) await mkdir(dir, { recursive: true });
  const refs: string[] = [];
  for (const { bytes, ext } of taken) {
    const file = `deck-${createHash('sha1').update(bytes).digest('hex').slice(0, 16)}.${ext}`;
    if (!existsSync(path.join(dir, file))) await writeFile(path.join(dir, file), bytes);
    if (!refs.includes(`refs/${file}`)) refs.push(`refs/${file}`);
  }
  return refs;
}

/** Up to `max` of a deck's pictures that a model can read, spread evenly from its first to its last. */
export async function deckPictures(sources: string[], max: number): Promise<{ bytes: Buffer; ext: string }[]> {
  const readable: { bytes: Buffer; ext: string }[] = [];
  for (const src of [...new Set(sources)].slice(0, MAX_DECK_SOURCES)) {
    const bytes = await readSource(src), type = bytes && imageType(bytes);
    if (bytes && type && bytes.length <= MAX_PICTURE_BYTES) readable.push({ bytes, ext: type === 'image/jpeg' ? 'jpg' : type.slice(6) });
  }
  const n = readable.length;
  return n <= max ? readable : max === 1 ? [readable[0]] : Array.from({ length: max }, (_, i) => readable[Math.round(i * (n - 1) / (max - 1))]);
}

/** "pictures 1–2 are slide 1, picture 3 is slide 2…": which attached picture is which slide, counted from `first`. */
export function slidePictureKey(slides: number[], first = 1): string {
  const groups: { slide: number; from: number; to: number }[] = [];
  slides.forEach((slide, i) => { const g = groups.at(-1); if (g?.slide === slide) g.to = first + i; else groups.push({ slide, from: first + i, to: first + i }); });
  return groups.map(g => `${g.from === g.to ? `picture ${g.from}` : `pictures ${g.from}–${g.to}`}: slide ${g.slide}`).join('; ');
}
