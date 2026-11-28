// A page with no interface that draws 3D sequences for tools (MG-19's proof): Playwright opens mg3d-render.html and
// calls window.__mg3d.frames with a 3D look's style, its components' code, a sequence and the moments to draw; each
// comes back as a JPEG, with how long it took to draw.
import { cameraCuts, cutPlaying, throughCut } from './camcuts.ts';
import { evaluate } from './evaluate.ts';
import { KIT_DEFS } from './kit.ts';
import * as THREE from 'three';
import type { SpecimenResult } from './render-page.ts';
import { Renderer3D, compile3D, look3dSource, modelsLoading, modelsReady } from './render3d.ts';
import type { Overlay3D } from './source3d.ts';
import { footprints, planOf, type Plan3D } from './plan3d.ts';
import { forgetPrints, measurePrints, recordPrints, type CoveredWord, type ShownWord } from './crossings.ts';
import { ownOf, type OwnFrame } from './own.ts';
import { attentionOf, type Attention } from './attention.ts';
import { annotate, type AnnotateInput } from './annotate.ts';
import { focusPlan, type FocusReport } from './focus.ts';
import { paintFocus3d } from './focus-view.ts';
import { overlapPlan, type OverlapReport } from './overlap.ts';
import { paintOverlap3d } from './overlap-view.ts';
import { solveTiming } from './time.ts';
import { loadAssetImages } from '../storyboard/asset-images.ts';
import type { StoryAsset } from '../storyboard/types.ts';
import type { ComponentCode, ComponentDef, LayerState, Sequence, Value, View3D } from './types.ts';

export interface Frames3DInput {
  style: string; labels?: string; codes: ComponentCode[]; seq: Sequence; defs: Record<string, ComponentDef>; times: number[]; width?: number; height?: number;
  /** The board's pictures, so components print real logos as the players do. */
  assets?: StoryAsset[];
  /** Its clips laid and solved on the voice, as the players solve them; left out, solved without the voice. */
  laid?: [string, [number, number]][]; solved?: [string, [number, number]][];
  /** The scene's own canvas code over the picture. */
  overlay?: Overlay3D;
  /** Also say where each node shows in each frame (frame px). */
  rects?: boolean;
  /** Also the plan from straight above of each frame (plan3d.ts): parts' footprints, overlaps, overhangs, measured. */
  plan?: boolean;
  /** The frame in frame px, [width, height] (StoryboardDoc.frame): 1600 × 900 when left out. */
  frame?: [number, number];
  /** Also measure each frame's words (crossings.ts): a line running through one, two over each other, one cut by the frame's edge. */
  crossings?: boolean;
  /** Also every word each frame shows (crossings.ts measurePrints): its text, box in frame px and whose print it is. */
  words?: boolean;
  /** Instead of a picture, each frame as a 48 px wide grid of its brightness (0–255): what a review compares frame to
   *  frame to find where nothing a viewer sees changes (tools/motion/watch.ts). */
  sig?: boolean;
  /** Send back only this area of each frame, [x, y, w, h] as fractions of it: a close-up, drawn at `width` and cut out. */
  crop?: [number, number, number, number];
  /**
   * Also each frame's owner map and attention map (own.ts, attention.ts; docs/staging-checks/1-measures.md): who shows
   * in every cell and how much of each node shows, is cut off or is covered and by whom, and where the picture's weight
   * sits. motion: seconds before each moment drawn too, for what moves (0.2); foot: each node's outline on the ground;
   * pairs: [a, b] node pairs whose distance in the picture is measured (a name and what it names).
   */
  own?: boolean | { long?: number; pad?: number; motion?: number; foot?: boolean; pairs?: [string, string][] };
  /**
   * Each frame in one of the player's checking views instead of as it plays, with what the view marks measured: "focus"
   * (focus-view.ts: its colour taken out, what the voice is on filled in, what it has left behind hatched; Frame3D.focus),
   * "overlap" (overlap-view.ts: the frame inside a margin of the world, what hides part of another thing and what the
   * frame's edge cuts; Frame3D.overlap). A camera cut plays unmarked.
   */
  view?: 'focus' | 'overlap';
}
/** A frame's owner map with its attention, and each node's outline on the ground when asked (foot). */
export type FrameOwn = OwnFrame & { attention?: Attention; foot?: Record<string, [number, number][]> };
export interface Frame3D { t: number; jpeg: string; ms: number; error?: string; nodes?: { id: string; type: string; rect: [number, number, number, number]; off?: true }[]; plan?: Plan3D; crossings?: string[]; words?: ShownWord[]; covered?: CoveredWord[]; sig?: number[]; own?: FrameOwn; focus?: FocusReport; overlap?: OverlapReport }
/** A 3D component on its own (MG-07's check, in 3D): each node at rest, and every channel at 0, ½ and 1, seen from three-quarters. */
export interface Specimen3DInput { style: string; codes: ComponentCode[]; type: string; def: ComponentDef; samples: { label: string; params: Record<string, Value> }[] }
declare global { interface Window { __mg3d?: { ready: boolean; frames(input: Frames3DInput): Promise<Frame3D[]>; specimens(input: Specimen3DInput): Promise<SpecimenResult>; annotate(input: AnnotateInput): Promise<string> } } }

window.__mg3d = {
  ready: true,
  async frames({ style, labels, codes, seq, defs, times, width = 1600, height = 900, assets, laid, solved, overlay, rects, plan, frame = [1600, 900], crossings: crossing, words: wording, sig, crop, own, view }) {
    const crossings = crossing || wording;
    const ownO = own ? (own === true ? {} : own) : null;
    if (assets) await loadAssetImages({ assets });
    // what every print prints, recorded from before the parts are built (they print as they build)
    if (crossings) recordPrints(true);
    const canvas = document.createElement('canvas'), out = document.createElement('canvas');
    canvas.width = out.width = width; canvas.height = out.height = height;
    const timing = laid && solved ? { laid: new Map(laid), solved: new Map(solved), dropped: [] } : solveTiming(seq);
    const r = new Renderer3D(canvas, compile3D(look3dSource(style, codes, labels, overlay)), frame), all = { ...KIT_DEFS, ...defs };
    const c = out.getContext('2d')!, cuts = cameraCuts(seq, timing), beats = view === 'focus' ? focusPlan(seq, timing) : null, fits = view === 'overlap' ? overlapPlan(seq, timing) : null;
    await document.fonts?.ready;
    try {
      const shots: Frame3D[] = [];
      for (const t of times) {
        const a = performance.now();
        try {
          // the world, and the kit's labels over it; drawn again once the models it asked for have loaded
          c.setTransform(width / frame[0], 0, 0, height / frame[1], 0, 0);
          forgetPrints(out);
          const state = evaluate(seq, t, { timing, defs: all });
          // a camera cut inside the take plays through its transition (Sequence.cuts): the last frame in the old place under it
          const cut = cutPlaying(cuts, t), paint = (k: CanvasRenderingContext2D) => r.draw(k, state);
          // the composition measures' frame a moment before, for what moves (drawn first: the world is left at t)
          const measureOwn = !!ownO && !cut;
          let earlier: HTMLCanvasElement | null = null;
          if (measureOwn && ownO!.motion && !cutPlaying(cuts, Math.max(0, t - ownO!.motion))) {
            earlier = document.createElement('canvas'); earlier.width = width; earlier.height = height;
            const e = earlier.getContext('2d')!; e.setTransform(width / frame[0], 0, 0, height / frame[1], 0, 0);
            r.draw(e, evaluate(seq, Math.max(0, t - ownO!.motion), { timing, defs: all }));
            if (modelsLoading()) { await modelsReady(); r.draw(e, evaluate(seq, Math.max(0, t - ownO!.motion), { timing, defs: all })); }
          }
          const draw = () => {
            if (!cut) { paint(c); return; }
            const img = document.createElement('canvas'); [img.width, img.height] = frame;
            r.draw(img.getContext('2d')!, evaluate(seq, cut.from, { timing, defs: all }));
            const sky = r.scene.background as { getHexString?(): string } | null;
            throughCut(c, cut, t - cut.t, img, paint, sky?.getHexString ? `#${sky.getHexString()}` : '#000', frame);
          };
          draw();
          if (modelsLoading()) { await modelsReady(); c.setTransform(width / frame[0], 0, 0, height / frame[1], 0, 0); draw(); }
          r.renderer.getContext().finish();
          const ms = performance.now() - a;
          let planned: Plan3D | undefined;
          if (plan) try { planned = planOf(r); } catch (e) { planned = { jpeg: '', text: `The plan from above failed: ${(e as Error).message}` }; }
          let crossed: string[] | undefined, shown: ShownWord[] | undefined, covered: CoveredWord[] | undefined;
          if (crossings) try { const m = measurePrints(r, frame, { canvas: out, scale: frame[0] / width }); crossed = m.crossings; if (wording) { shown = m.words; covered = m.covered; } } catch (e) { crossed = [`(the words could not be measured: ${(e as Error).message})`]; }
          // the owner map and the attention map: drawn after the picture is taken, the world left as the picture had it
          let owned: FrameOwn | undefined;
          if (measureOwn) {
            try {
              const plate = document.createElement('canvas'); plate.width = width; plate.height = height;
              const pc = plate.getContext('2d')!; pc.setTransform(width / frame[0], 0, 0, height / frame[1], 0, 0);
              r.plate(pc);
              const map = ownOf(r, state, { long: ownO!.long, pad: ownO!.pad, pairs: ownO!.pairs });
              owned = { ...map.frame, attention: attentionOf(out, plate, earlier, map, frame), ...(ownO!.foot && { foot: footprints(r) }) };
            } catch (e) { owned = { grid: [0, 0], pad: 0, nodes: [], free: 0, skipped: [`the owner map failed: ${(e as Error).message}`] }; }
          }
          // a checking view, in place of the picture once everything else is measured from it
          let marked: FocusReport | undefined, fitted: OverlapReport | undefined;
          if ((beats || fits) && !cut) {
            c.setTransform(width / frame[0], 0, 0, height / frame[1], 0, 0);
            if (beats) marked = paintFocus3d(c, r, state, beats.at(t), beats); else fitted = paintOverlap3d(c, r, state, fits!);
          }
          shots.push({ t, ms, jpeg: sig ? '' : crop ? cropped(out, crop) : out.toDataURL('image/jpeg', .9), ...(rects && { nodes: r.nodes(state) }), ...(planned && { plan: planned }), ...(crossed && crossing && { crossings: crossed }), ...(shown && { words: shown }), ...(covered && { covered }), ...(sig && { sig: brightness(out) }), ...(owned && { own: owned }), ...(marked && { focus: marked }), ...(fitted && { overlap: fitted }) });
        } catch (e) { shots.push({ t, ms: 0, jpeg: '', error: (e as Error).message }); }
      }
      return shots;
    } finally { r.dispose(); if (crossings) recordPrints(false); }
  },
  annotate: (input: AnnotateInput) => annotate(input),
  async specimens({ style, codes, type, def, samples }) {
    const CW = 400, CH = 225, GAP = 10, LABEL = 22;
    const canvas = document.createElement('canvas'); canvas.width = CW * 2; canvas.height = CH * 2;
    const r = new Renderer3D(canvas, compile3D(look3dSource(style, codes)));
    const rest = Object.fromEntries(Object.entries(def.channels).map(([k, c]) => [k, k === 'in' ? 1 : c.default]));
    const full = Object.fromEntries(Object.entries(def.channels).map(([k, c]) => [k, c.kind === 'number' ? Math.max(1, c.default) : 1]));
    const base = samples[0] ?? { label: type, params: {} };
    const rows = [
      { label: 'at rest', cells: (samples.length ? samples : [base]).slice(0, 4).map(n => ({ label: n.label, params: n.params, ch: { ...full, ...rest, ...Object.fromEntries(Object.keys(def.channels).filter(k => k !== 'in').map(k => [k, 1])) } })) },
      ...Object.entries(def.channels).map(([k, c]) => ({ label: k, cells: (c.kind === 'number' ? [0, .5, 1, 2] : [0, .5, 1]).map(v => ({ label: `${k} ${v}`, params: base.params, ch: { ...full, [k]: v } })) })),
    ];
    const layer = (params: Record<string, Value>, ch: Record<string, number>): LayerState => ({ id: 'it', type, about: '', box: [0, 0, 0, 0], params, ch, at: { x: 0, y: 0, z: 0, sc: 1, rot: 0, rx: 0, rz: 0, a: 1 }, space: 'world', composite: false, children: [] });
    // each node seen whole: the camera fitted to it at rest, from three-quarters above
    const fit = (params: Record<string, Value>): View3D => {
      r.frame({ t: 0, view: [800, 450, 1], layers: [layer(params, full)] });
      const o = r.objectOf('it'), b = o ? new THREE.Box3().setFromObject(o) : new THREE.Box3();
      const c = b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3()), size = b.isEmpty() ? Math.max(...def.size, 4) : b.getSize(new THREE.Vector3()).length();
      const d = new THREE.Vector3(1, .95, 1.25).normalize().multiplyScalar(size * 1.45 + 6);
      return [c.x + d.x, c.y + d.y, c.z + d.z, c.x, c.y, c.z, 30];
    };
    const draw = (params: Record<string, Value>, ch: Record<string, number>, view: View3D, t: number) => {
      r.frame({ t, view: [800, 450, 1], view3d: view, layers: [layer(params, ch)] });
      const k = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      k.canvas.width = CW; k.canvas.height = CH; k.drawImage(canvas, 0, 0, CW, CH);
      return k;
    };
    const same = (a: CanvasRenderingContext2D, b: CanvasRenderingContext2D) => { const x = a.getImageData(0, 0, CW, CH).data, y = b.getImageData(0, 0, CW, CH).data; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
    const cols = Math.max(...rows.map(x => x.cells.length)), sheet = document.createElement('canvas');
    sheet.width = 130 + cols * (CW + GAP); sheet.height = rows.length * (CH + LABEL + GAP) + GAP;
    const sc = sheet.getContext('2d')!;
    sc.fillStyle = '#16181c'; sc.fillRect(0, 0, sheet.width, sheet.height);
    const errors: string[] = [], impure: string[] = [], readsTime: string[] = [];
    try {
      rows.forEach((row, ri) => {
        const y = GAP + ri * (CH + LABEL + GAP);
        sc.fillStyle = '#e9eaec'; sc.font = '600 15px monospace'; sc.textBaseline = 'middle'; sc.fillText(row.label, 12, y + LABEL + CH / 2);
        row.cells.forEach((cell, i) => {
          const x = 130 + i * (CW + GAP);
          sc.fillStyle = '#9aa2ad'; sc.font = '500 13px monospace'; sc.fillText(cell.label, x, y + LABEL / 2);
          try {
            const view = fit(cell.params), a = draw(cell.params, cell.ch, view, 0);
            sc.drawImage(a.canvas, x, y + LABEL);
            if (ri === 0 || cell.label.endsWith(' 0.5')) {
              if (!same(a, draw(cell.params, cell.ch, view, 0))) impure.push(cell.label);
              if (!same(a, draw(cell.params, cell.ch, view, 7.3))) readsTime.push(cell.label);
            }
          } catch (e) {
            errors.push(`${cell.label}: ${(e as Error).message}`);
            sc.fillStyle = '#ff8f7a'; sc.fillText((e as Error).message.slice(0, 48), x + 8, y + LABEL + CH / 2);
          }
        });
      });
    } finally { r.dispose(); }
    return { sheet: sheet.toDataURL('image/png'), errors, impure, readsTime };
  },
};

/** An area of a drawn frame, [x, y, w, h] as fractions of it, as a JPEG at the size it was drawn. */
function cropped(src: HTMLCanvasElement, [x, y, w, h]: [number, number, number, number]) {
  const sx = Math.max(0, Math.round(x * src.width)), sy = Math.max(0, Math.round(y * src.height));
  const sw = Math.max(8, Math.min(src.width - sx, Math.round(w * src.width))), sh = Math.max(8, Math.min(src.height - sy, Math.round(h * src.height)));
  const k = document.createElement('canvas'); k.width = sw; k.height = sh;
  k.getContext('2d')!.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  return k.toDataURL('image/jpeg', .9);
}

/** A frame as a 48 px wide grid of its brightness, 0–255 (Frames3DInput.sig). */
function brightness(src: HTMLCanvasElement): number[] {
  const k = document.createElement('canvas'); k.width = 48; k.height = Math.max(1, Math.round(48 * src.height / src.width));
  const g = k.getContext('2d')!; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, k.width, k.height);
  const d = g.getImageData(0, 0, k.width, k.height).data, out: number[] = [];
  for (let i = 0; i < d.length; i += 4) out.push(Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]));
  return out;
}
