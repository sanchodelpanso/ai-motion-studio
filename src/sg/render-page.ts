// A page with no interface that draws for tools (the scene graph converter): Playwright opens it and calls
// window.__sg — a rewrite's frames, the original raw canvas scene's frames, and a sheet of both side by side.
// Fonts are loaded first, so frames are what the Rewrite workspace shows.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource-variable/source-serif-4';
import '@fontsource/roboto-condensed/700.css';
import { loadFonts } from '../fonts.ts';
import { evaluate } from './evaluate.ts';
import { loadLookFaces } from './fonts.ts';
import { measureIn, paintFrame } from './paint.ts';
import type { Kit, SceneDoc, Theme } from './types.ts';
import { loadAssetImages } from '../storyboard/asset-images.ts';
import type { StoryAsset } from '../storyboard/types.ts';

interface SgPage {
  ready: boolean;
  render(doc: SceneDoc, theme: Theme, kit: Kit, times: number[], width?: number): { frames: string[]; warnings: string[]; errors: string[] };
  reference(source: string, d: number, times: number[], width?: number): string[];
  /**
   * Stills of a raw canvas scene with the video's pictures loaded for pic(): a PNG and a JPEG at full size and a JPEG
   * `width` wide of each moment, or why a moment could not be drawn (the chat's sketches, stills and look at a scene).
   */
  still(source: string, d: number, times: number[], width?: number, assets?: StoryAsset[]): Promise<{ png: string; jpeg: string; full: string; error?: string }[]>;
  /** Pictures (URLs on this server) as JPEGs `width` wide, for a model to look at: null for one that does not load. */
  shrink(srcs: string[], width?: number): Promise<(string | null)[]>;
  /** A part of a picture (a data: URL or a URL on this server), [x, y, w, h] in percent of it, as a JPEG at most `width` wide. */
  crop(src: string, rect: [number, number, number, number], width?: number): Promise<string>;
  sheet(rows: { label: string; frames: string[] }[], heads: string[], width?: number): Promise<string>;
  /** How far apart two frames are: the mean difference per channel (0–255), on a 160 × 90 copy of each. */
  diff(a: string, b: string): Promise<number>;
  /** The share of pixels (0–1) that differ clearly between two frames, on a 320 × 180 copy: what one draws over the other. */
  changed(a: string, b: string): Promise<number>;
}
declare global { interface Window { __sg?: SgPage } }

await loadFonts();
await loadLookFaces();

const canvasOf = (width: number) => { const cv = document.createElement('canvas'); cv.width = width; cv.height = Math.round(width * 9 / 16); return cv; };

window.__sg = {
  ready: true,
  render(doc, theme, kit, times, width = 960) {
    const cv = canvasOf(width), c = cv.getContext('2d')!, warnings = new Set<string>(), errors: string[] = [];
    measureIn(theme);
    const frames = times.map(t => {
      c.setTransform(width / 1600, 0, 0, width / 1600, 0, 0); c.save();
      try { const fr = evaluate(doc, theme, t, kit); fr.warnings.forEach(w => warnings.add(w)); paintFrame(c, fr, doc, theme); }
      catch (e) { errors.push(`at ${t.toFixed(2)} s: ${(e as Error).message}`); }
      c.restore();
      return cv.toDataURL('image/jpeg', 0.85);
    });
    return { frames, warnings: [...warnings], errors };
  },
  reference(source, d, times, width = 960) {
    const made = new Function(source)() as { frame(c: CanvasRenderingContext2D, s: number, d: number): void };
    const cv = canvasOf(width), c = cv.getContext('2d')!;
    return times.map(t => { c.setTransform(width / 1600, 0, 0, width / 1600, 0, 0); c.save(); made.frame(c, t, d); c.restore(); return cv.toDataURL('image/jpeg', 0.85); });
  },
  async still(source, d, times, width = 960, assets = []) {
    await loadAssetImages({ assets });
    let made: { frame(c: CanvasRenderingContext2D, s: number, d: number): void } | null = null, error = '';
    try { made = new Function(source)(); } catch (e) { error = (e as Error).message; }
    const full = canvasOf(1600), c = full.getContext('2d')!, small = canvasOf(width), k = small.getContext('2d')!;
    return times.map(t => {
      let why = error;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1600, 900); c.save();
      try { made?.frame(c, t, d); } catch (e) { why = `at ${t} s: ${(e as Error).message}`; }
      c.restore();
      k.drawImage(full, 0, 0, small.width, small.height);
      return { png: full.toDataURL('image/png'), jpeg: small.toDataURL('image/jpeg', 0.85), full: full.toDataURL('image/jpeg', 0.9), ...(why && { error: why }) };
    });
  },
  shrink(srcs, width = 768) {
    return Promise.all(srcs.map(src => new Promise<string | null>(done => {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement('canvas'), k = Math.min(1, width / im.naturalWidth);
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        cv.getContext('2d')!.drawImage(im, 0, 0, cv.width, cv.height);
        done(cv.toDataURL('image/jpeg', 0.82));
      };
      im.onerror = () => done(null);
      im.src = src;
    })));
  },
  crop(src, [x, y, w, h], width = 1200) {
    return new Promise<string>((done, fail) => {
      const im = new Image();
      im.onload = () => {
        const sx = im.naturalWidth * x / 100, sy = im.naturalHeight * y / 100, sw = Math.max(1, im.naturalWidth * w / 100), sh = Math.max(1, im.naturalHeight * h / 100);
        const k = Math.min(1, width / sw), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
        cv.getContext('2d')!.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
        done(cv.toDataURL('image/jpeg', 0.9));
      };
      im.onerror = () => fail(new Error('The picture did not load.'));
      im.src = src;
    });
  },
  async diff(a, b) {
    const load = (src: string) => new Promise<HTMLImageElement>((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src.startsWith('data:') ? src : `data:image/jpeg;base64,${src}`; });
    const px = async (src: string) => { const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; const c = cv.getContext('2d', { willReadFrequently: true })!; c.drawImage(await load(src), 0, 0, 160, 90); return c.getImageData(0, 0, 160, 90).data; };
    const [x, y] = await Promise.all([px(a), px(b)]);
    let sum = 0, n = 0;
    for (let i = 0; i < x.length; i += 4) { sum += Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]); n += 3; }
    return sum / n;
  },
  async changed(a, b) {
    const load = (src: string) => new Promise<HTMLImageElement>((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src.startsWith('data:') ? src : `data:image/jpeg;base64,${src}`; });
    const px = async (src: string) => { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const c = cv.getContext('2d', { willReadFrequently: true })!; c.drawImage(await load(src), 0, 0, 320, 180); return c.getImageData(0, 0, 320, 180).data; };
    const [x, y] = await Promise.all([px(a), px(b)]);
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 60) n++;
    return n / (x.length / 4);
  },
  async sheet(rows, heads, width = 640) {
    const h = Math.round(width * 9 / 16), gap = 16, top = 56, label = 40, cols = Math.max(...rows.map(r => r.frames.length));
    const cv = document.createElement('canvas'); cv.width = cols * width + (cols + 1) * gap; cv.height = top + rows.length * (h + label + gap) + gap;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = '#f2f2f2'; c.font = '600 26px "DM Sans Variable", sans-serif'; c.textBaseline = 'middle';
    heads.forEach((t, k) => c.fillText(t, gap + k * (width + gap), top / 2));
    const load = (src: string) => new Promise<HTMLImageElement>((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src; });
    for (const [i, r] of rows.entries()) {
      const y = top + i * (h + label + gap);
      c.fillStyle = '#bdbdbd'; c.font = '500 22px "DM Sans Variable", sans-serif'; c.fillText(r.label, gap, y + label / 2);
      for (const [k, f] of r.frames.entries()) c.drawImage(await load(f), gap + k * (width + gap), y + label, width, h);
    }
    return cv.toDataURL('image/jpeg', 0.88);
  },
};
