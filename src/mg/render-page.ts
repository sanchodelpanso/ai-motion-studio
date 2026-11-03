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
import { paintPlaceholder } from './placeholder.ts';
import type { Window } from './time.ts';
import type { ComponentDef, Sequence, Value } from './types.ts';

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
/** A component drawn on its own (MG-07's component check): at rest as each node has it, and every channel at 0, ½ and 1. */
export interface SpecimenInput {
  /** The look's components compiled with this type's code in it (componentsSource). */
  components: string;
  type: string;
  def: ComponentDef;
  /** The nodes that place it: their params and boxes. */
  samples: { label: string; params: Record<string, Value>; box: [number, number, number, number] }[];
  assets: StoryAsset[];
}
export interface SpecimenResult {
  /** The sheet, a PNG data URL. */
  sheet: string;
  /** Specimens that threw, and why. */
  errors: string[];
  /** Specimens drawn twice that came out different: it reads something besides its params and channels. */
  impure: string[];
  /** Specimens that change with the ambient clock alone. */
  readsTime: string[];
}
interface MgPage {
  ready: boolean; parity(input: ParityInput): Promise<ParityFrame[]>; frames(input: FramesInput): Promise<Frame[]>; specimens(input: SpecimenInput): Promise<SpecimenResult>;
}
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
  async specimens({ components, type, def, samples, assets }) {
    await loadAssetImages({ assets });
    const compiled = compileComponents(components), draw = compiled.components[type];
    if (!draw) return { sheet: '', errors: [`No function draw for ${type} in its code.`], impure: [], readsTime: [] };
    const rest = Object.fromEntries(Object.entries(def.channels).map(([k, c]) => [k, k === 'in' ? 1 : c.default]));
    const base = samples[0] ?? { label: type, params: {}, box: [-def.size[0] / 2, -def.size[1] / 2, def.size[0], def.size[1]] as [number, number, number, number] };
    // The specimens: each node at rest, then each channel stepped from 0 to 1 (a number channel to 2), the rest at rest.
    const rows: { label: string; cells: { label: string; params: Record<string, Value>; box: SpecimenInput['samples'][number]['box']; ch: Record<string, number> }[] }[] = [
      { label: 'at rest', cells: (samples.length ? samples : [base]).slice(0, 4).map(n => ({ label: n.label, params: n.params, box: n.box, ch: rest })) },
      ...Object.entries(def.channels).map(([k, c]) => ({
        label: k, cells: (c.kind === 'number' ? [0, .5, 1, 2] : [0, .5, 1]).map(v => ({ label: `${k} ${v}`, params: base.params, box: base.box, ch: { ...rest, [k]: v } })),
      })),
    ];
    const CW = 400, CH = 225, GAP = 10, LABEL = 22, cols = Math.max(...rows.map(r => r.cells.length));
    const sheet = document.createElement('canvas');
    sheet.width = 130 + cols * (CW + GAP); sheet.height = rows.length * (CH + LABEL + GAP) + GAP;
    const sc = sheet.getContext('2d')!;
    sc.fillStyle = '#16181c'; sc.fillRect(0, 0, sheet.width, sheet.height);
    const full = canvas(), a = canvas(), b = canvas();
    const errors: string[] = [], impure: string[] = [], readsTime: string[] = [];
    const place = (c: CanvasRenderingContext2D, box: SpecimenInput['samples'][number]['box']) => {
      const [bx, by, bw, bh] = box, k = Math.min(2.5, (W * .8) / Math.max(1, bw), (H * .8) / Math.max(1, bh));
      c.translate(W / 2 - (bx + bw / 2) * k, H / 2 - (by + bh / 2) * k); c.scale(k, k);
    };
    const alone = (c: CanvasRenderingContext2D, cell: typeof rows[number]['cells'][number], t: number) => {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.save(); place(c, cell.box); draw(c, cell.params, cell.ch, { t }); c.restore();
    };
    rows.forEach((row, r) => {
      const y = GAP + r * (CH + LABEL + GAP);
      sc.fillStyle = '#e9eaec'; sc.font = '600 15px "DM Mono", monospace'; sc.textBaseline = 'middle'; sc.fillText(row.label, 12, y + LABEL + CH / 2);
      row.cells.forEach((cell, i) => {
        const x = 130 + i * (CW + GAP);
        sc.fillStyle = '#9aa2ad'; sc.font = '500 13px "DM Mono", monospace'; sc.fillText(cell.label, x, y + LABEL / 2);
        try {
          full.setTransform(1, 0, 0, 1, 0, 0); full.clearRect(0, 0, W, H);
          compiled.frame(full, 30, 60, k => { place(k, cell.box); draw(k, cell.params, cell.ch, { t: 0 }); });
          sc.drawImage(full.canvas, x, y + LABEL, CW, CH);
          // the box it says it draws in
          sc.save(); sc.strokeStyle = '#ffffff30'; sc.setLineDash([4, 4]);
          const [bx, by, bw, bh] = cell.box, k = Math.min(2.5, (W * .8) / Math.max(1, bw), (H * .8) / Math.max(1, bh)) * CW / W;
          void bx; void by;
          sc.strokeRect(x + CW / 2 - bw / 2 * k, y + LABEL + CH / 2 - bh / 2 * k, bw * k, bh * k); sc.restore();
          if (row.label === 'at rest' || cell.label.endsWith(' 0.5')) {
            alone(a, cell, 0); alone(b, cell, 0);
            if (compare(pixels(a), pixels(b)).differ) impure.push(cell.label);
            alone(b, cell, 7.3);
            if (compare(pixels(a), pixels(b)).differ) readsTime.push(cell.label);
          }
        } catch (e) {
          errors.push(`${cell.label}: ${(e as Error).message}`);
          sc.fillStyle = '#ff8f7a'; sc.fillText((e as Error).message.slice(0, 48), x + 8, y + LABEL + CH / 2);
        }
      });
    });
    return { sheet: sheet.toDataURL('image/png'), errors, impure, readsTime };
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
        compiled.frame(c, t, d, x => paintFlat(x, frame, compiled, { missing: paintPlaceholder }));
      } catch (e) { error = (e as Error).message; }
      c.restore();
      k.drawImage(c.canvas, 0, 0, out.width, out.height);
      return { t, jpeg: out.toDataURL('image/jpeg', .88), ...(error && { error }) };
    });
  },
};
import './render3d-page.ts';
