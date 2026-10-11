// The pictures of the presentation a storyboard was planned from, read for a model: the planner reads them as
// source material (a deck's words are often inside its pictures), and the visual director and whoever draws the
// video's things read them as the subject itself, the things as the audience knows them.
import type { PresentationAttachment } from '../src/storyboard/types.ts';
import { readSource } from './board-sources.ts';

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

/** "pictures 1–2 are slide 1, picture 3 is slide 2…": which attached picture is which slide, counted from `first`. */
export function slidePictureKey(slides: number[], first = 1): string {
  const groups: { slide: number; from: number; to: number }[] = [];
  slides.forEach((slide, i) => { const g = groups.at(-1); if (g?.slide === slide) g.to = first + i; else groups.push({ slide, from: first + i, to: first + i }); });
  return groups.map(g => `${g.from === g.to ? `picture ${g.from}` : `pictures ${g.from}–${g.to}`}: slide ${g.slide}`).join('; ');
}
