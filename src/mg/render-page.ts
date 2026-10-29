// A page with no interface that draws for tools (the motion graph's parity check, MG-17 phase 0): Playwright opens
// it and calls window.__mg. It draws a scene's legacy drawing and its motion graph at the same moments, full size,
// and compares them pixel by pixel. Fonts and the video's pictures are loaded first, as the Animatic has them.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/dm-sans';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource-variable/source-serif-4';
import '@fontsource/roboto-condensed/700.css';
import { loadFonts } from '../fonts.ts';
import { loadLookFaces } from '../sg/fonts.ts';
import { loadAssetImages } from '../storyboard/asset-images.ts';
import type { AnimaticScene } from '../storyboard/animatic.ts';
import type { StoryAsset } from '../storyboard/types.ts';
import { evaluate } from './evaluate.ts';
import { compileComponents, paintFlat } from './flat.ts';
import type { Window } from './time.ts';
import type { ComponentDef, Sequence } from './types.ts';

export interface ParityInput {
  /** The scene as it plays today: animaticSource(style, code, transition).source. */
  legacy: string;
  /** The look's components: componentsSource(style, codes, shared, transition). */
  components: string;
  seq: Sequence;
  defs: Record<string, ComponentDef>;
  laid: [string, Window][];
  solved: [string, Window][];
  /** The scene's length, and the moments to compare. */
  d: number;
  times: number[];
  assets: StoryAsset[];
}
export interface ParityFrame {
  t: number;
  /** Pixels that differ in any channel, of 1600 × 900. */
  differ: number;
  /** The largest difference in one channel (0–255). */
  max: number;
  /** Pixels that differ between two draws of the legacy scene itself: what is not deterministic. */
  noise: number;
  legacy: string;
  graph: string;
  /** Where they differ, in red over a faint copy of the legacy frame; only when they do. */
  diff?: string;
  error?: string;
}
/** A sequence's frames on their own: a scene made in the motion graph, with no drawing to compare it with. */
export type FramesInput = Omit<ParityInput, 'legacy'> & { width?: number };
export interface Frame { t: number; jpeg: string; error?: string }
interface MgPage { ready: boolean; parity(input: ParityInput): Promise<ParityFrame[]>; frames(input: FramesInput): Promise<Frame[]> }
declare global { interface Window { __mg?: MgPage } }

await loadFonts();
await loadLookFaces();

const W = 1600, H = 900;
const canvas = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv.getContext('2d', { willReadFrequently: true })!; };
const pixels = (c: CanvasRenderingContext2D) => c.getImageData(0, 0, W, H).data;
function compare(x: Uint8ClampedArray, y: Uint8ClampedArray) {
  let differ = 0, max = 0;
  const at: number[] = [];
  for (let i = 0; i < x.length; i += 4) {
    const m = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]), Math.abs(x[i + 3] - y[i + 3]));
    if (m) { differ++; at.push(i); if (m > max) max = m; }
  }
  return { differ, max, at };
}

window.__mg = {
  ready: true,
  async parity({ legacy, components, seq, defs, laid, solved, d, times, assets }) {
    await loadAssetImages({ assets });
    const scene = new Function(legacy)() as AnimaticScene, compiled = compileComponents(components);
    const timing = { laid: new Map(laid), solved: new Map(solved), dropped: [] };
    const a = canvas(), b = canvas(), again = canvas();
    const draw = (c: CanvasRenderingContext2D, fn: (c: CanvasRenderingContext2D) => void) => {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.save(); fn(c); c.restore();
    };
    return times.map(t => {
      let error: string | undefined;
      draw(a, c => scene.frame(c, t, d));
      draw(again, c => scene.frame(c, t, d));
      try {
        const frame = evaluate(seq, t, { timing, defs });
        draw(b, c => compiled.frame(c, t, d, k => paintFlat(k, frame, compiled)));
      } catch (e) { error = (e as Error).message; }
      const pa = pixels(a), { differ, max, at } = compare(pa, pixels(b)), noise = compare(pa, pixels(again)).differ;
      let diff: string | undefined;
      if (differ) {
        const m = canvas();
        m.globalAlpha = .25; m.drawImage(a.canvas, 0, 0); m.globalAlpha = 1;
        const img = m.getImageData(0, 0, W, H);
        for (const i of at) { img.data[i] = 255; img.data[i + 1] = 0; img.data[i + 2] = 0; img.data[i + 3] = 255; }
        m.putImageData(img, 0, 0);
        diff = m.canvas.toDataURL('image/png');
      }
      return { t, differ, max, noise, legacy: a.canvas.toDataURL('image/jpeg', .9), graph: b.canvas.toDataURL('image/jpeg', .9), ...(diff && { diff }), ...(error && { error }) };
    });
  },
  async frames({ components, seq, defs, laid, solved, d, times, assets, width = W }) {
    await loadAssetImages({ assets });
    const compiled = compileComponents(components), timing = { laid: new Map(laid), solved: new Map(solved), dropped: [] };
    const c = canvas(), out = document.createElement('canvas');
    out.width = width; out.height = Math.round(width * H / W);
    const k = out.getContext('2d')!;
    return times.map(t => {
      let error: string | undefined;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.save();
      try {
        const frame = evaluate(seq, t, { timing, defs });
        compiled.frame(c, t, d, x => paintFlat(x, frame, compiled));
      } catch (e) { error = (e as Error).message; }
      c.restore();
      k.drawImage(c.canvas, 0, 0, out.width, out.height);
      return { t, jpeg: out.toDataURL('image/jpeg', .88), ...(error && { error }) };
    });
  },
};
