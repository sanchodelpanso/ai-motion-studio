// Pictures a scene shows: an `image` plane, a `texture` on a part, the source of a `mosaic`. Each file is
// decoded once per page and shared; every use makes its own texture from it, so each can crop or repeat
// the picture its own way.
import * as THREE from 'three';

export const pictureUrl = (src: string) => `/scenes/${src.replace(/^\.?\/+/, '').split('/').map(encodeURIComponent).join('/')}`;

const decoded = new Map<string, Promise<HTMLImageElement>>();

export function loadPicture(src: string): Promise<HTMLImageElement> {
  let pending = decoded.get(src);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`could not load ${pictureUrl(src)}`));
      img.src = pictureUrl(src);
    });
    // A failed load is not remembered, so fixing the file and reloading the scene tries again.
    pending.catch(() => decoded.delete(src));
    decoded.set(src, pending);
  }
  return pending;
}

export function pictureTexture(img: HTMLImageElement) {
  const texture = new THREE.Texture(img);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/** A part of a picture, as fractions of its width and height from the top left. */
export interface Region { x0: number; y0: number; x1: number; y1: number }
export const WHOLE: Region = { x0: 0, y0: 0, x1: 1, y1: 1 };

/** The `crop` prop as a region: corners in any order, kept inside the picture, never empty. */
export function regionOf(crop: unknown): Region {
  if (!Array.isArray(crop) || crop.length < 2) return WHOLE;
  const [[ax, ay], [bx, by]] = crop as [number, number][];
  const c = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
  const x0 = c(Math.min(ax, bx)), x1 = c(Math.max(ax, bx)), y0 = c(Math.min(ay, by)), y1 = c(Math.max(ay, by));
  return x1 - x0 < 1e-3 || y1 - y0 < 1e-3 ? WHOLE : { x0, y0, x1, y1 };
}

/** Height over width of a region of the picture. */
export const regionRatio = (img: HTMLImageElement, r: Region) => (img.naturalHeight * (r.y1 - r.y0)) / Math.max(1, img.naturalWidth * (r.x1 - r.x0));

/** Show just this region of the picture on the texture. Texture v runs bottom to top. */
export function showRegion(texture: THREE.Texture, r: Region) {
  texture.repeat.set(r.x1 - r.x0, r.y1 - r.y0);
  texture.offset.set(r.x0, 1 - r.y1);
}

/** The region averaged down to cols × rows, as RGBA bytes, row by row from the top left. */
export function samplePicture(img: HTMLImageElement, cols: number, rows: number, r: Region = WHOLE): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Halving step by step averages every pixel into its cell; one big jump would sample a few and alias.
  let source: CanvasImageSource = img;
  let x = r.x0 * img.naturalWidth, y = r.y0 * img.naturalHeight, w = (r.x1 - r.x0) * img.naturalWidth, h = (r.y1 - r.y0) * img.naturalHeight;
  while (w / 2 > cols && h / 2 > rows) {
    const half = document.createElement('canvas');
    half.width = Math.max(cols, Math.round(w / 2));
    half.height = Math.max(rows, Math.round(h / 2));
    const hctx = half.getContext('2d')!;
    hctx.imageSmoothingQuality = 'high';
    hctx.drawImage(source, x, y, w, h, 0, 0, half.width, half.height);
    source = half; x = 0; y = 0; w = half.width; h = half.height;
  }
  ctx.drawImage(source, x, y, w, h, 0, 0, cols, rows);
  return ctx.getImageData(0, 0, cols, rows).data;
}

/**
 * A piece of the scene's geometry whose picture arrives later. `loading` settles when it has (or failed), so
 * a renderer can wait for it before capturing a frame.
 */
export class PictureSlot {
  private src = '';
  loading: Promise<unknown> = Promise.resolve();

  constructor(private onPicture: (img: HTMLImageElement | null, src: string) => void, private label: string) {}

  set(src: string) {
    if (src === this.src) return;
    this.src = src;
    if (!src) { this.loading = Promise.resolve(); this.onPicture(null, ''); return; }
    this.loading = loadPicture(src).then(img => {
      if (this.src === src) this.onPicture(img, src);
    }, error => {
      if (this.src !== src) return;
      console.warn(`${this.label}: ${(error as Error).message}`);
      this.onPicture(null, src);
    });
  }
}
