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
/**
 * A part held up to the creator's picture: the area of the picture it is drawn from, the part at rest at the same
 * height, and the two laid over each other, each under a grid of tenths, with the main colours of each.
 */
export interface CompareInput {
  /** The look's components compiled with this type's code in it (componentsSource). */
  components: string;
  type: string;
  def: ComponentDef;
  /** The node whose params and box it is drawn with. */
  sample: { label: string; params: Record<string, Value>; box: [number, number, number, number] };
  assets: StoryAsset[];
  /** The picture as a data URL, the area of it to hold the part to ([x0, y0, x1, y1] as fractions; whole when left out), and its name. */
  picture: string; area?: [number, number, number, number]; label: string;
}
export interface CompareResult {
  /** The three panels and the colours, a JPEG data URL. */
  image: string;
  /** The main colours of each, as hex with their share of it, most first. */
  palette: { picture: string[]; part: string[] };
  /** Width over height of the area, and of what the part draws at rest. */
  aspect: { picture: number; part: number };
  error?: string;
}
interface MgPage {
  ready: boolean; parity(input: ParityInput): Promise<ParityFrame[]>; frames(input: FramesInput): Promise<Frame[]>; specimens(input: SpecimenInput): Promise<SpecimenResult>; compare(input: CompareInput): Promise<CompareResult>;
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

/** A box fitted into the middle 80% of the frame (at most 2.5 times), as the specimens draw a part. */
function place(c: CanvasRenderingContext2D, box: [number, number, number, number]) {
  const [bx, by, bw, bh] = box, k = Math.min(2.5, (W * .8) / Math.max(1, bw), (H * .8) / Math.max(1, bh));
  c.translate(W / 2 - (bx + bw / 2) * k, H / 2 - (by + bh / 2) * k); c.scale(k, k);
}
const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, '0');
/** The main colours of some pixels (opaque ones), as hex with their share, most first, none nearer than `apart` to another. */
function mainColours(px: Uint8ClampedArray, n = 8, apart = 30): string[] {
  const bins = new Map<number, [number, number, number, number]>(), step = px.length > 4_000_000 ? 8 : 4;
  let total = 0;
  for (let i = 0; i < px.length; i += step) {
    if (px[i + 3] < 200) continue;
    const key = ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3), b = bins.get(key);
    if (b) { b[0]++; b[1] += px[i]; b[2] += px[i + 1]; b[3] += px[i + 2]; } else bins.set(key, [1, px[i], px[i + 1], px[i + 2]]);
    total++;
  }
  const picked: [number, number, number, number][] = [];
  for (const [count, r, g, b] of [...bins.values()].sort((x, y) => y[0] - x[0])) {
    if (picked.length >= n || count < total * .008) break;
    const c: [number, number, number] = [r / count, g / count, b / count];
    if (picked.some(q => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < apart)) continue;
    picked.push([...c, count]);
  }
  return picked.map(([r, g, b, count]) => `#${hex2(r)}${hex2(g)}${hex2(b)} ${Math.round(count / Math.max(1, total) * 100)}%`);
}
/** A grid of tenths over a panel, its middle lines stronger. */
function tenths(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  c.save();
  for (let i = 1; i < 10; i++) {
    for (const [col, off] of [['rgba(0,0,0,.28)', 1], [i === 5 ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.38)', 0]] as const) {
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
      c.moveTo(Math.round(x + w * i / 10) + .5 + off, y); c.lineTo(Math.round(x + w * i / 10) + .5 + off, y + h);
      c.moveTo(x, Math.round(y + h * i / 10) + .5 + off); c.lineTo(x + w, Math.round(y + h * i / 10) + .5 + off);
      c.stroke();
    }
  }
  c.restore();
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
  async compare({ components, type, def, sample, assets, picture, area, label }) {
    const none = (error: string): CompareResult => ({ image: '', palette: { picture: [], part: [] }, aspect: { picture: 0, part: 0 }, error });
    await loadAssetImages({ assets });
    const draw = compileComponents(components).components[type];
    if (!draw) return none(`No function draw for ${type} in its code.`);
    const img = new Image();
    img.src = picture;
    try { await img.decode(); } catch { return none('The picture could not be read.'); }
    const [ax0, ay0, ax1, ay1] = area ?? [0, 0, 1, 1], iw = img.naturalWidth, ih = img.naturalHeight;
    const sx = Math.round(ax0 * iw), sy = Math.round(ay0 * ih), sw = Math.max(1, Math.round((ax1 - ax0) * iw)), sh = Math.max(1, Math.round((ay1 - ay0) * ih));
    // the part at rest alone on a clear frame, then cut to what it draws
    const rest = Object.fromEntries(Object.entries(def.channels).map(([k, c]) => [k, k === 'in' ? 1 : c.default]));
    const part = canvas();
    part.setTransform(1, 0, 0, 1, 0, 0); part.clearRect(0, 0, W, H); part.save();
    try { place(part, sample.box); draw(part, sample.params, rest, { t: 0, box: sample.box }); } catch (e) { part.restore(); return none(`${sample.label}: ${(e as Error).message}`); }
    part.restore();
    const px = pixels(part);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return none(`${type} draws nothing at rest.`);
    const pw = x1 - x0 + 1, ph = y1 - y0 + 1;
    // the area at a common height (narrower when it is very wide), and the part at that height
    const PH0 = 440, wA = Math.min(620, Math.round(PH0 * sw / sh)), hA = Math.round(wA * sh / sw), wB = Math.max(40, Math.round(hA * pw / ph));
    const crop = document.createElement('canvas');
    crop.width = wA; crop.height = hA;
    const cc = crop.getContext('2d', { willReadFrequently: true })!;
    cc.drawImage(img, sx, sy, sw, sh, 0, 0, wA, hA);
    const cpx = cc.getImageData(0, 0, wA, hA).data;
    // the part's backdrop: the colour round the edge of the area, so they are seen against the same ground
    let br = 0, bg = 0, bb = 0, bn = 0;
    for (let x = 0; x < wA; x += 2) for (const y of [0, hA - 1]) { const i = (y * wA + x) * 4; br += cpx[i]; bg += cpx[i + 1]; bb += cpx[i + 2]; bn++; }
    for (let y = 0; y < hA; y += 2) for (const x of [0, wA - 1]) { const i = (y * wA + x) * 4; br += cpx[i]; bg += cpx[i + 1]; bb += cpx[i + 2]; bn++; }
    const ground = `rgb(${Math.round(br / bn)},${Math.round(bg / bn)},${Math.round(bb / bn)})`;
    const palette = { picture: mainColours(cpx), part: mainColours(px.subarray((y0 * W) * 4, ((y1 + 1) * W) * 4)) };
    const M = 16, TOP = 30, SW = 26, ROWS = 2, PAL = ROWS * (SW + 22) + 8, wC = wA;
    const out = document.createElement('canvas');
    out.width = M + wA + M + wB + M + wC + M; out.height = TOP + hA + PAL + M;
    const o = out.getContext('2d')!;
    o.fillStyle = '#16181c'; o.fillRect(0, 0, out.width, out.height);
    const xa = M, xb = xa + wA + M, xc = xb + wB + M;
    o.drawImage(crop, xa, TOP);
    o.fillStyle = ground; o.fillRect(xb, TOP, wB, hA);
    o.drawImage(part.canvas, x0, y0, pw, ph, xb, TOP, wB, hA);
    // laid over: the part fitted to the area, at half strength
    o.drawImage(crop, xc, TOP);
    const k = Math.min(wC / pw, hA / ph), ow = pw * k, oh = ph * k;
    o.save(); o.globalAlpha = .55; o.drawImage(part.canvas, x0, y0, pw, ph, xc + (wC - ow) / 2, TOP + (hA - oh) / 2, ow, oh); o.restore();
    for (const [x, w] of [[xa, wA], [xb, wB], [xc, wC]]) tenths(o, x, TOP, w, hA);
    o.fillStyle = '#e9eaec'; o.font = '600 14px "DM Mono", monospace'; o.textBaseline = 'middle';
    const pct = (v: number) => Math.round(v * 100);
    o.fillText(`${label}: x ${pct(ax0)}–${pct(ax1)}%, y ${pct(ay0)}–${pct(ay1)}%`.slice(0, Math.max(12, Math.floor(wA / 8.6))), xa, TOP / 2);
    o.fillText(`${type} at rest`.slice(0, Math.max(6, Math.floor(wB / 8.6))), xb, TOP / 2);
    o.fillText('laid over', xc, TOP / 2);
    // the main colours under the area and under the part, with their hex
    const swatches = (cols: string[], x: number, w: number) => {
      const per = Math.max(1, Math.floor(w / 78)), y = TOP + hA + 8;
      cols.slice(0, per * ROWS).forEach((c, i) => {
        const cx = x + (i % per) * 78, cy = y + Math.floor(i / per) * (SW + 22), [hex, share] = c.split(' ');
        o.fillStyle = hex; o.fillRect(cx, cy, SW, SW); o.strokeStyle = '#ffffff40'; o.strokeRect(cx + .5, cy + .5, SW - 1, SW - 1);
        o.fillStyle = '#c9ccd1'; o.font = '500 11px "DM Mono", monospace'; o.fillText(hex, cx, cy + SW + 9); o.fillText(share, cx + SW + 4, cy + SW / 2);
      });
    };
    swatches(palette.picture, xa, wA); swatches(palette.part, xb, Math.max(wB, wC + M + wB));
    return { image: out.toDataURL('image/jpeg', .9), palette, aspect: { picture: Math.round(sw / sh * 100) / 100, part: Math.round(pw / ph * 100) / 100 } };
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
