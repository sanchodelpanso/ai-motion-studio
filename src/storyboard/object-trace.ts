// The objects scan's trace: a scene run, at moments through it, on its code with every named function marked (the
// API marks it: tools/objects/scan.ts instrumentScene), on a context that notes what each call paints and how. What
// the parse cannot see is seen here: the size each thing is drawn at, whether it casts a shadow, its colours, fonts and
// radii as they come out on the frame, and the moment to take its picture from. Pictures are drawn the same way, with
// only the one function's painting let through.
import { animaticSource } from './animatic.ts';
import { TRACE_H, TRACE_W, traceContext, type Span, type TraceView } from './draw-trace.ts';
import type { FnTrace, TraceCode } from './object-scan.ts';

interface Scene { draw(c: CanvasRenderingContext2D, s: number, d: number): void; palette?: { bg?: string } }

// Marked code calls these as it loads too (a constant worked out by a function): outside a trace they do nothing.
const hooks = globalThis as Record<string, unknown>;
hooks.__in ??= () => '';
hooks.__out ??= () => undefined;
hooks.__run ??= (_k: number, f: () => unknown) => f();

/** The last few marked scenes, compiled: a scene's code is large, and its pictures are drawn from it one by one. */
const compiled = new Map<string, Scene | null>();
function compile(t: TraceCode): Scene | null {
  const { source } = animaticSource(t.style, t.code, 'cut');
  if (!compiled.has(source)) {
    let made: Scene | null = null;
    try { made = new Function(source)() as Scene; } catch (e) { console.warn('[object-trace] does not compile', e); }
    if (compiled.size >= 4) compiled.delete(compiled.keys().next().value!);
    compiled.set(source, made);
  }
  return compiled.get(source)!;
}

/** Draw a frame of the marked scene on `c`, each call a span named by its mark; the spans it painted. */
function run(scene: Scene, c: CanvasRenderingContext2D, s: number, d: number, view: TraceView): Span[] {
  const tracer = traceContext(c, view), counts = new Map<number, number>();
  const g = hooks, before = { i: g.__in, o: g.__out, r: g.__run };
  const enter = (k: number) => { const call = (counts.get(k) ?? 0) + 1; counts.set(k, call); const id = `${k}#${call}`; tracer.open(id, String(k), call); return id; };
  g.__in = enter;
  g.__out = (id: string) => tracer.close(id);
  g.__run = (k: number, f: () => unknown) => { const id = enter(k); try { return f(); } finally { tracer.close(id); } };
  try { scene.draw(tracer.ctx, s, d); }
  finally { g.__in = before.i; g.__out = before.o; g.__run = before.r; }
  return tracer.spans();
}

/**
 * The moments a scene is looked at: 24 evenly through it, its first and last instants, and each beat once landed,
 * so a thing on screen for a second or only at the ends is seen.
 */
export const traceTimes = (d: number, moments: number[] = []) => [...new Set([.05, ...Array.from({ length: 24 }, (_, k) => d * (k + .5) / 24), Math.max(0, d - .05), ...moments]
  .filter(t => t >= 0 && t <= d).map(t => Math.round(t * 100) / 100))].sort((a, b) => a - b);

const idle = () => new Promise(r => setTimeout(r, 0));
const middle = (xs: [number, number][]) => [...xs].sort((a, b) => a[0] * a[1] - b[0] * b[1])[xs.length >> 1];

/**
 * Trace a marked scene: every function's calls over its moments, by function id. A moment that throws stops it, with
 * what it threw. Yields to the page between frames.
 */
export async function traceScene(t: TraceCode, times = traceTimes(t.seconds, t.moments)): Promise<{ fns: Record<string, FnTrace>; error?: string }> {
  const scene = compile(t);
  if (!scene) return { fns: {}, error: 'The scene does not compile with its functions marked.' };
  const canvas = Object.assign(document.createElement('canvas'), { width: TRACE_W, height: TRACE_H }), c = canvas.getContext('2d')!;
  type Acc = { calls: number; shadow: number; sizes: [number, number][]; steady: [number, number][]; colours: Set<string>; fonts: Set<string>; radii: Set<number>; best: { t: number; box: FnTrace['best']['box']; area: number; steady: boolean } | null };
  const acc = new Map<string, Acc>();
  let error: string | undefined;
  for (const at of times) {
    let spans: Span[];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, TRACE_W, TRACE_H);
    try { spans = run(scene, c, at, t.seconds, { notes: true }); } catch (e) { error = `At ${at} s: ${(e as Error).message.split('\n')[0]}`; break; }
    for (const s of spans) {
      const id = t.ids[Number(s.name)];
      if (!id) continue;
      const a = acc.get(id) ?? { calls: 0, shadow: 0, sizes: [], steady: [], colours: new Set(), fonts: new Set(), radii: new Set(), best: null };
      acc.set(id, a);
      const [x, y, w, h] = s.bounds, px: [number, number] = [Math.round(w * TRACE_W), Math.round(h * TRACE_H)];
      const steady = s.alpha >= .95 && x >= -.002 && y >= -.002 && x + w <= 1.002 && y + h <= 1.002 && px[0] >= 2 && px[1] >= 2;
      a.calls++;
      if (s.look?.shadow) a.shadow++;
      for (const v of s.look?.colours ?? []) if (a.colours.size < 16) a.colours.add(v);
      for (const v of s.look?.fonts ?? []) if (a.fonts.size < 16) a.fonts.add(v);
      for (const v of s.look?.radii ?? []) if (a.radii.size < 16) a.radii.add(v);
      if (a.sizes.length < 400) a.sizes.push(px);
      if (steady && a.steady.length < 400) a.steady.push(px);
      const area = px[0] * px[1];
      // Its picture: the largest call drawn whole, else the largest at all.
      if (!a.best || (steady && !a.best.steady) || (steady === a.best.steady && area > a.best.area)) a.best = { t: at, box: s.bounds, area, steady };
    }
    await idle();
  }
  const fns: Record<string, FnTrace> = {};
  for (const [id, a] of acc) {
    const sizes = a.steady.length ? a.steady : a.sizes, byArea = [...sizes].sort((p, q) => p[0] * p[1] - q[0] * q[1]);
    fns[id] = {
      calls: a.calls, size: middle(sizes), min: byArea[0], max: byArea.at(-1)!, shadow: Math.round(a.shadow / a.calls * 100) / 100,
      colours: [...a.colours], fonts: [...a.fonts].sort(), radii: [...a.radii].sort((p, q) => p - q),
      best: { t: a.best!.t, box: a.best!.box.map(v => Math.round(v * 1e4) / 1e4) as FnTrace['best']['box'] },
    };
  }
  return { fns, ...(error && { error }) };
}

/**
 * A function's picture: the scene at `at` with only that function's painting let through, cut to `box` (fractions of
 * the frame) with a margin, on the look's paper, fitted into w × h. Null when the scene does not draw.
 */
export function pictureOf(t: TraceCode, id: string, at: number, box: FnTrace['best']['box'], w = 240, h = 150): HTMLCanvasElement | null {
  const scene = compile(t), k = t.ids.indexOf(id);
  if (!scene || k < 0) return null;
  const frame = Object.assign(document.createElement('canvas'), { width: TRACE_W, height: TRACE_H }), c = frame.getContext('2d')!;
  try { run(scene, c, at, t.seconds, { solo: new Set([String(k)]) }); } catch { return null; }
  const out = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 }), o = out.getContext('2d')!;
  o.fillStyle = String(scene.palette?.bg ?? '#fff');
  o.fillRect(0, 0, out.width, out.height);
  const m = 12, bx = box[0] * TRACE_W - m, by = box[1] * TRACE_H - m, bw = box[2] * TRACE_W + 2 * m, bh = box[3] * TRACE_H + 2 * m;
  const k2 = Math.min(out.width / bw, out.height / bh, 4);
  o.drawImage(frame, bx, by, bw, bh, (out.width - bw * k2) / 2, (out.height - bh * k2) / 2, bw * k2, bh * k2);
  return out;
}
