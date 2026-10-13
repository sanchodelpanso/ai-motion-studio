// A logo cut out of its background, on the page: the server has no image library, the page has a canvas. The
// background is the colour along the picture's edges; it is cleared from the edges inwards ("around": the logo's
// own areas of that colour stay, such as the white inside a letter), or everywhere it appears ("everywhere": the
// counters of letters too, and any part of the logo in that colour). The edge of the cut is softened, and the
// picture is trimmed to the logo with a little room around it.

export type CutMode = 'around' | 'everywhere';
export interface CutOut { blob: Blob; url: string; width: number; height: number; already: boolean }

/** The long side a cut-out is made at: enough for any frame. */
const MAX_EDGE = 2048;
/** How far a colour may be from the background's and still be background (0–255, per channel). */
const TOLERANCE = 34;
/** Past this far it is the logo; between, the edge is part see-through. */
const FEATHER = TOLERANCE * 2.4;

async function picture(src: string): Promise<ImageBitmap> {
  const res = await fetch(`/${src}`);
  if (!res.ok) throw new Error(`The picture could not be read (${res.status}).`);
  return createImageBitmap(await res.blob());
}

export async function cutOutBackground(src: string, mode: CutMode = 'around'): Promise<CutOut> {
  const bitmap = await picture(src);
  const k = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * k)), h = Math.max(1, Math.round(bitmap.height * k));
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const image = c.getImageData(0, 0, w, h), px = image.data;

  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
  const already = edge.filter(i => px[i * 4 + 3] < 250).length > edge.length / 2;

  if (!already) {
    const median = (ch: number) => { const v = edge.map(i => px[i * 4 + ch]).sort((a, b) => a - b); return v[v.length >> 1]; };
    const bg = [median(0), median(1), median(2)];
    const dist = (i: number) => Math.max(Math.abs(px[i * 4] - bg[0]), Math.abs(px[i * 4 + 1] - bg[1]), Math.abs(px[i * 4 + 2] - bg[2]));
    if (edge.filter(i => dist(i) < TOLERANCE).length < edge.length * 0.6) {
      throw new Error('Its background is not one plain colour, so it cannot be cut out here. Redraw it as an SVG, or upload a cut-out.');
    }
    const clear = new Uint8Array(w * h);
    if (mode === 'everywhere') for (let i = 0; i < w * h; i++) clear[i] = dist(i) < TOLERANCE ? 1 : 0;
    else {
      const stack = edge.filter(i => dist(i) < TOLERANCE);
      stack.forEach(i => { clear[i] = 1; });
      while (stack.length) {
        const i = stack.pop()!, x = i % w;
        for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
          if (n >= 0 && n < w * h && !clear[n] && dist(n) < TOLERANCE) { clear[n] = 1; stack.push(n); }
        }
      }
    }
    for (let i = 0; i < w * h; i++) {
      if (clear[i]) { px[i * 4 + 3] = 0; continue; }
      // Beside the cut, a colour close to the background's is the anti-aliased edge: part see-through.
      const x = i % w, near = (x > 0 && clear[i - 1]) || (x < w - 1 && clear[i + 1]) || (i >= w && clear[i - w]) || (i + w < w * h && clear[i + w]);
      if (near) { const d = dist(i); if (d < FEATHER) px[i * 4 + 3] = Math.round(px[i * 4 + 3] * (d - TOLERANCE / 2) / (FEATHER - TOLERANCE / 2)); }
    }
    c.putImageData(image, 0, 0);
  }

  // Trimmed to what is left, with 2% room around it.
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error('Nothing would be left of the picture: its logo is the background\'s colour. Try "Around the logo", or redraw it as an SVG.');
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const out = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
  out.getContext('2d')!.drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  const blob = await new Promise<Blob>((resolve, reject) => out.toBlob(b => b ? resolve(b) : reject(new Error('Could not make the PNG.')), 'image/png'));
  return { blob, url: URL.createObjectURL(blob), width: out.width, height: out.height, already };
}
