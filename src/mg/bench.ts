// A component, or some of a scene's nodes, drawn on its own and timed (docs/motion-graph-plan.md, MG-07 and MG-16's
// cost check): how long each frame takes to draw in this browser, and a strip of what it draws. Each frame is flushed
// (one pixel read back) before the clock stops, so the time is what the frame costs, not what was queued. A node's cost
// is its scene's frames with it drawn less the same frames with nothing drawn, which leaves the look's background out.
import { evaluate } from './evaluate.ts';
import { paintFlat, type CompiledComponents } from './flat.ts';
import type { Timing } from './time.ts';
import type { ComponentDef, FrameState, LayerState, Sequence, Value } from './types.ts';

/** Lets the page breathe between frames being measured, and says how far it is. */
const breathe = (i: number, n: number, onProgress?: (done: number) => void) => i % 8 === 7 ? new Promise<void>(r => { onProgress?.(i / n); setTimeout(r, 0); }) : null;

export const W = 1600, H = 900;
export interface Stats { mean: number; median: number; p95: number; max: number }
export interface Shot { label: string; url: string }
export interface BenchResult {
  frames: number;
  /** Milliseconds a frame: drawing what was asked for. */
  draw: Stats;
  /** For nodes: the same frames with nothing drawn (the background and the camera), and evaluating the graph. */
  base?: Stats;
  evaluate?: Stats;
  /** The first frame, which pays for fonts, pictures and caches warming. */
  first: number;
  strip: Shot[];
}

export function stats(xs: number[]): Stats {
  const s = [...xs].sort((a, b) => a - b), at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
  return { mean: s.reduce((a, b) => a + b, 0) / Math.max(1, s.length), median: at(.5), p95: at(.95), max: s.at(-1) ?? 0 };
}
const flush = (c: CanvasRenderingContext2D) => { c.getImageData(0, 0, 1, 1); };
const thumb = (c: CanvasRenderingContext2D, label: string): Shot => {
  const k = document.createElement('canvas');
  k.width = 320; k.height = 180;
  k.getContext('2d')!.drawImage(c.canvas, 0, 0, k.width, k.height);
  return { label, url: k.toDataURL('image/jpeg', .82) };
};
const clear = (c: CanvasRenderingContext2D) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); };

/** Whether any of the nodes is drawn in a frame: there, and not faded out or before its entrance. */
function shows(frame: FrameState, only: Set<string>) {
  const seen = (l: LayerState): boolean => (only.has(l.id) || only.has(l.id.split('/')[0])) && l.at.a > .01 && (l.ch.in ?? 1) > .01 || l.children.some(seen);
  return frame.layers.some(seen);
}

/** Nodes of a scene drawn alone where they are in it, every frame at `fps` over the scene, timed against nothing drawn. */
export async function benchNodes(c: CanvasRenderingContext2D, { seq, timing, defs, made, duration, only, fps = 30, shots = 8, onProgress }: {
  seq: Sequence; timing: Timing; defs: Record<string, ComponentDef>; made: CompiledComponents; duration: number; only: Set<string>; fps?: number; shots?: number; onProgress?: (done: number) => void;
}): Promise<BenchResult> {
  const times = Array.from({ length: Math.max(1, Math.floor(duration * fps)) }, (_, i) => i / fps);
  const draw: number[] = [], base: number[] = [], ev: number[] = [], visible: number[] = [];
  let first = 0;
  const none = new Set<string>();
  for (const [i, t] of times.entries()) {
    await breathe(i, times.length, onProgress);
    let a = performance.now();
    const frame = evaluate(seq, t, { timing, defs });
    ev.push(performance.now() - a);
    if (shows(frame, only)) visible.push(t);
    clear(c); a = performance.now();
    made.frame(c, t, duration, k => paintFlat(k, frame, made, { only: none }));
    flush(c); base.push(performance.now() - a);
    clear(c); a = performance.now();
    made.frame(c, t, duration, k => paintFlat(k, frame, made, { only }));
    flush(c);
    const ms = performance.now() - a;
    if (i === 0) first = ms; else draw.push(ms);
  }
  // what it draws: evenly over the time it is on screen
  const span = visible.length ? [visible[0], visible.at(-1)!] : [0, duration];
  const strip = Array.from({ length: shots }, (_, i) => span[0] + (span[1] - span[0]) * (shots > 1 ? i / (shots - 1) : 0)).map(t => {
    const frame = evaluate(seq, t, { timing, defs });
    clear(c); made.frame(c, t, duration, k => paintFlat(k, frame, made, { only }));
    return thumb(c, `${t.toFixed(2)} s`);
  });
  return { frames: times.length, draw: stats(draw), base: stats(base), evaluate: stats(ev), first, strip };
}

/** A component's drawing placed in the frame: its box fitted to most of it, at most 2.5× (as on its specimen sheet). */
export function placeBox(c: CanvasRenderingContext2D, box: [number, number, number, number]) {
  const [bx, by, bw, bh] = box, k = Math.min(2.5, (W * .8) / Math.max(1, bw), (H * .8) / Math.max(1, bh));
  c.translate(W / 2 - (bx + bw / 2) * k, H / 2 - (by + bh / 2) * k); c.scale(k, k);
}
/** A component's sweep: at rest, then each channel from 0 to 1 (a number channel to 2), `steps` frames each. */
export function sweep(def: ComponentDef, steps = 30): { label: string; ch: Record<string, number> }[] {
  const rest = Object.fromEntries(Object.entries(def.channels).map(([k, s]) => [k, k === 'in' ? 1 : s.default]));
  return [
    ...Array.from({ length: steps }, () => ({ label: 'at rest', ch: rest })),
    ...Object.entries(def.channels).flatMap(([k, s]) => Array.from({ length: steps }, (_, i) => {
      const v = (s.kind === 'number' ? 2 : 1) * i / (steps - 1);
      return { label: `${k} ${v.toFixed(2)}`, ch: { ...rest, [k]: v } };
    })),
  ];
}
/** A component drawn on its own through its sweep, every draw timed; the strip shows it at rest and each channel at its end. */
export type Draw = CompiledComponents['components'][string];
export async function benchComponent(c: CanvasRenderingContext2D, { draw, def, params, box, made, steps = 30, onProgress }: {
  draw: Draw; def: ComponentDef; params: Record<string, Value>; box: [number, number, number, number]; made: CompiledComponents; steps?: number; onProgress?: (done: number) => void;
}): Promise<BenchResult> {
  const frames = sweep(def, steps), ms: number[] = [];
  let first = 0;
  const one = (ch: Record<string, number>, t: number) => { clear(c); c.save(); placeBox(c, box); draw(c, params, ch, { t }); c.restore(); };
  for (const [i, f] of frames.entries()) {
    await breathe(i, frames.length, onProgress);
    const a = performance.now();
    one(f.ch, i / 30); flush(c);
    const d = performance.now() - a;
    if (i === 0) first = d; else ms.push(d);
  }
  // the strip on the look's background, as the scene would show it
  const ends = [frames[0], ...Object.keys(def.channels).map((_, k) => frames[(k + 2) * steps - 1])];
  const strip = ends.map(f => {
    clear(c);
    // (mid-way through a minute's scene, past the transition in, as the specimen sheet draws it)
    made.frame(c, 30, 60, k => { k.save(); placeBox(k, box); draw(k, params, f.ch, { t: 0 }); k.restore(); });
    return thumb(c, f.label);
  });
  return { frames: frames.length, draw: stats(ms), first, strip };
}
