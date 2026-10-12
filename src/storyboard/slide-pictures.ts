// A deck's slide pictures, sized for the models that read them. The server keeps each picture as it is in the
// deck (often a 2 MB full-slide PNG) with the storyboard's sources; there is no image library on the server, so
// the page scales it down here to the long edge a model reads at, and its JPEG takes the original's place.
import type { PresentationAttachment } from './types.ts';

/** The long edge a vision model reads a picture at; anything larger is scaled down by it anyway. */
const LONG_EDGE = 1568;
/** A picture this small, and no larger than LONG_EDGE, is sent as it is. */
const SMALL_BYTES = 450_000;

async function fitted(src: string): Promise<string> {
  const blob = await fetch(`/${src}`).then(r => { if (!r.ok) throw new Error(`${src}: ${r.status}`); return r.blob(); });
  const bitmap = await createImageBitmap(blob);
  const k = Math.min(1, LONG_EDGE / Math.max(bitmap.width, bitmap.height));
  if (k === 1 && blob.size <= SMALL_BYTES) { bitmap.close(); return src; }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k); canvas.height = Math.round(bitmap.height * k);
  const c = canvas.getContext('2d')!;
  // Transparent areas print as white, as they do on a slide.
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not encode the picture.')), 'image/jpeg', 0.86));
  const res = await fetch(`/api/storyboards-new/presentation/picture?src=${encodeURIComponent(src)}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: jpeg });
  if (!res.ok) throw new Error(`${src}: ${res.status} ${await res.text().catch(() => '')}`.trim());
  return ((await res.json()) as { path: string }).path;
}

/**
 * The presentation with every slide picture swapped for one sized for a model. A picture that cannot be scaled
 * keeps the original, which the jobs still read.
 */
export async function fitSlidePictures(p: PresentationAttachment): Promise<PresentationAttachment> {
  const done = new Map<string, Promise<string>>();
  const fit = (src: string) => {
    if (!done.has(src)) done.set(src, fitted(src).catch(e => { console.warn(`Slide picture ${src} kept as it is: ${(e as Error).message}`); return src; }));
    return done.get(src)!;
  };
  const slides = await Promise.all(p.slides.map(async s => s.pictures?.length ? { ...s, pictures: await Promise.all(s.pictures.map(src => fit(src))) } : s));
  return { ...p, slides };
}

/** A presentation's pictures in slide order, each once (a deck often repeats one across slides). */
export const pictureList = (p: PresentationAttachment) => [...new Set(p.slides.flatMap(s => s.pictures ?? []))];

/** How many pictures a presentation has, across its slides. */
export const pictureCount = (p: PresentationAttachment) => p.slides.reduce((n, s) => n + (s.pictures?.length ?? 0), 0);
