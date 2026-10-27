// Where a scene's code draws, measured by running it. A model reads code and names the things a scene draws; it never
// guesses pixels. The page, which has a real canvas, runs the scene on a context that notes the bounds of everything
// painted, and spans (a function call, a stretch of lines) collect the union of what is painted while they are open.
// So a candidate object is a box on the frame because its code was run, and a box the creator drags can snap to the
// drawing call that fits it best.
import { functionNames, type Placement } from './canvas-objects.ts';
import { compileThumbnail } from './thumbnail.ts';

/** x, y, width, height as fractions of the canvas, as FrameNode.bounds. */
export type Box = [number, number, number, number];
/** One call of a function, or one stretch of lines, and what was painted while it ran. */
export interface Span { id: string; name: string; call: number; bounds: Box; parent: string | null; /** The most opaque it painted, 0..1: under 1 it is fading. */ alpha: number; /** How it painted, when the view asks for notes. */ look?: SpanLook }
/**
 * How a span painted: whether anything painted while it was open cast a shadow, and what it painted itself (not the
 * spans inside it): fill and stroke colours, font sizes on the frame, corner radii on the frame.
 */
export interface SpanLook { shadow: boolean; colours: string[]; fonts: string[]; radii: number[] }
/** Something to measure: a function's every call (`fn`), or lines of the scene's code (`lines`, 1-based, inclusive). Its spans are named `id`. */
export interface Target { id: string; fn?: string; lines?: [number, number] }

/** The frame the scene is measured on. */
export const TRACE_W = 1600, TRACE_H = 900;

type Rect = [number, number, number, number]; // x0, y0, x1, y1 in canvas pixels

const joined = (a: Rect | null, b: Rect): Rect => a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b;
const meet = (a: Rect, b: Rect): Rect => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const hull = (xs: number[], ys: number[]): Rect => [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];

export interface Tracer {
  /** The context to draw on: it does what the real one does, and notes where it paints. */
  ctx: CanvasRenderingContext2D;
  open(id: string, name?: string, call?: number): void;
  close(id: string): void;
  /** Every span opened, with the bounds of what was painted in it; those that painted nothing are left out. */
  spans(): Span[];
}

/**
 * A context over `c` that adds the device-space bounds of what each drawing operation paints to every open span.
 * Path points are taken through the transform in effect as each is added; a stroke is widened by half its line;
 * text is measured; what a clip cuts off is not counted; a draw with globalAlpha 0 paints nothing.
 */
const PAINTS = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'putImageData']);

export interface TraceView {
  /** Where the frame is on the canvas, in its pixels (the whole canvas by default): bounds are fractions of it. */
  area?: { x: number; y: number; w: number; h: number };
  /** Spans by name whose painting is left out: they are still measured. */
  hide?: Set<string>;
  /** Only what these spans paint is painted: the thing on its own. */
  solo?: Set<string>;
  /** Note how each span paints (its look): shadows, colours, fonts, radii. */
  notes?: boolean;
}

/** A note set kept small: a thing painted with a hundred colours is told by its first few. */
const NOTE_MAX = 16;
const note = (set: Set<string>, v: string) => { if (set.size < NOTE_MAX) set.add(v); };

export function traceContext(c: CanvasRenderingContext2D, view: TraceView = {}): Tracer {
  const A = view.area ?? { x: 0, y: 0, w: c.canvas.width || TRACE_W, h: c.canvas.height || TRACE_H }, W = A.w, H = A.h;
  let path: [number, number][] = [];
  let clip: Rect | null = null;
  const saved: (Rect | null)[] = [];
  type Rec = { id: string; name: string; call: number; box: Rect | null; parent: string | null; alpha: number; shadow: boolean; colours: Set<string>; fonts: Set<string>; radii: Set<string> };
  const recs = new Map<string, Rec>();
  const stack: Rec[] = [];
  // Whether what is painted now is left out of the picture (it is measured all the same).
  const silent = () => (!!view.hide?.size && stack.some(s => view.hide!.has(s.name))) || (!!view.solo && !stack.some(s => view.solo!.has(s.name)));

  const at = (x: number, y: number): [number, number] => {
    const m = c.getTransform();
    return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
  };
  const scale = () => { const m = c.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; };
  const add = (...p: [number, number][]) => { path.push(...p); };
  const corners = (x: number, y: number, w: number, h: number) => [at(x, y), at(x + w, y), at(x, y + h), at(x + w, y + h)];
  const casts = () => !/^(transparent|rgba\([^)]*,\s*0\))$/.test(String(c.shadowColor)) && (c.shadowBlur > 0 || c.shadowOffsetX !== 0 || c.shadowOffsetY !== 0);
  const paint = (r: Rect, how?: 'fill' | 'stroke' | 'text') => {
    if (!(c.globalAlpha > 0) || !stack.length) return;
    const clipped = clip ? meet(r, clip) : r;
    if (clipped[2] < clipped[0] || clipped[3] < clipped[1]) return;
    for (const s of stack) { s.box = joined(s.box, clipped); s.alpha = Math.max(s.alpha, Math.min(1, c.globalAlpha)); }
    if (!view.notes) return;
    if (casts()) for (const s of stack) s.shadow = true;
    const own = stack.at(-1)!, style = how === 'stroke' ? c.strokeStyle : how ? c.fillStyle : null;
    if (typeof style === 'string') note(own.colours, style.toLowerCase());
    if (how === 'text') {
      const m = /(?:(\d00|bold)\s+)?(\d+(?:\.\d+)?)px/.exec(c.font);
      if (m) note(own.fonts, `${m[1] === 'bold' ? '700' : m[1] ?? '400'} ${Math.round(Number(m[2]) * scale())}px`);
    }
  };
  const pad = (r: Rect, k: number): Rect => [r[0] - k, r[1] - k, r[2] + k, r[3] + k];
  const area = (pts: [number, number][]) => pts.length ? hull(pts.map(p => p[0]), pts.map(p => p[1])) : null;

  const text = (t: unknown, x: number, y: number, width: boolean) => {
    const str = String(t), m = c.measureText(str), size = Number(/(\d+(?:\.\d+)?)px/.exec(c.font)?.[1] ?? 10);
    const w = m.width ?? str.length * size * .58;
    const align = c.textAlign, left = align === 'center' ? w / 2 : align === 'right' || align === 'end' ? w : 0;
    const x0 = m.actualBoundingBoxLeft !== undefined ? x - m.actualBoundingBoxLeft : x - left;
    const x1 = m.actualBoundingBoxRight !== undefined ? x + m.actualBoundingBoxRight : x - left + w;
    const y0 = m.actualBoundingBoxAscent !== undefined ? y - m.actualBoundingBoxAscent : y - size * .8;
    const y1 = m.actualBoundingBoxDescent !== undefined ? y + m.actualBoundingBoxDescent : y + size * .2;
    const r = area(corners(x0, y0, x1 - x0, y1 - y0))!;
    paint(width ? pad(r, c.lineWidth * scale() / 2) : r, 'text');
  };

  const ops: Record<string, (...a: any[]) => void> = {
    beginPath() { path = []; },
    moveTo(x: number, y: number) { add(at(x, y)); },
    lineTo(x: number, y: number) { add(at(x, y)); },
    quadraticCurveTo(cx: number, cy: number, x: number, y: number) { add(at(cx, cy), at(x, y)); },
    bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number) { add(at(x1, y1), at(x2, y2), at(x, y)); },
    arcTo(x1: number, y1: number, x2: number, y2: number) { add(at(x1, y1), at(x2, y2)); },
    rect(x: number, y: number, w: number, h: number) { add(...corners(x, y, w, h)); },
    roundRect(x: number, y: number, w: number, h: number, r?: number | number[]) {
      add(...corners(x, y, w, h));
      const own = stack.at(-1), first = Array.isArray(r) ? r[0] : r;
      if (view.notes && own && typeof first === 'number') note(own.radii, String(Math.round(Math.min(first, Math.abs(w) / 2, Math.abs(h) / 2) * scale())));
    },
    arc(x: number, y: number, r: number) { add(...corners(x - r, y - r, 2 * r, 2 * r)); },
    ellipse(x: number, y: number, rx: number, ry: number, rot = 0) {
      const cos = Math.cos(rot), sin = Math.sin(rot);
      add(...[[-rx, -ry], [rx, -ry], [-rx, ry], [rx, ry]].map(([u, v]) => at(x + u * cos - v * sin, y + u * sin + v * cos)));
    },
    fill(first?: unknown) { const r = typeof first === 'object' && first ? null : area(path); if (r) paint(r, 'fill'); },
    stroke(first?: unknown) { const r = typeof first === 'object' && first ? null : area(path); if (r) paint(pad(r, c.lineWidth * scale() / 2), 'stroke'); },
    fillRect(x: number, y: number, w: number, h: number) { paint(area(corners(x, y, w, h))!, 'fill'); },
    strokeRect(x: number, y: number, w: number, h: number) { paint(pad(area(corners(x, y, w, h))!, c.lineWidth * scale() / 2), 'stroke'); },
    fillText(t: unknown, x: number, y: number) { text(t, x, y, false); },
    strokeText(t: unknown, x: number, y: number) { text(t, x, y, true); },
    drawImage(img: { width?: number; height?: number; naturalWidth?: number; videoWidth?: number; naturalHeight?: number; videoHeight?: number }, ...a: number[]) {
      const iw = img.naturalWidth ?? img.videoWidth ?? img.width ?? 0, ih = img.naturalHeight ?? img.videoHeight ?? img.height ?? 0;
      const [dx, dy, dw, dh] = a.length >= 8 ? a.slice(4, 8) : [a[0], a[1], a[2] ?? iw, a[3] ?? ih];
      paint(area(corners(dx, dy, dw, dh))!);
    },
    clip(first?: unknown) {
      const r = typeof first === 'object' && first ? null : area(path);
      if (r) clip = clip ? meet(clip, r) : r;
    },
    save() { saved.push(clip); },
    restore() { if (saved.length) clip = saved.pop()!; },
    reset() { saved.length = 0; clip = null; path = []; },
  };

  const ctx = new Proxy(c, {
    get(target, prop) {
      const v = Reflect.get(target, prop);
      if (typeof v !== 'function') return v;
      const op = typeof prop === 'string' ? ops[prop] : undefined;
      return (...args: unknown[]) => { op?.(...args); return op && PAINTS.has(prop as string) && silent() ? undefined : v.apply(target, args); };
    },
    set(target, prop, value) { return Reflect.set(target, prop, value); },
  });

  return {
    ctx,
    open(id, name = id, call = 1) {
      let r = recs.get(id);
      if (!r) { r = { id, name, call, box: null, parent: stack.at(-1)?.id ?? null, alpha: 0, shadow: false, colours: new Set(), fonts: new Set(), radii: new Set() }; recs.set(id, r); }
      stack.push(r);
    },
    close(id) {
      const i = stack.map(s => s.id).lastIndexOf(id);
      if (i >= 0) stack.length = i;
    },
    spans() {
      const kept = new Map<string, Span>();
      for (const r of recs.values()) {
        if (!r.box) continue;
        // Kept to a frame's width beyond each edge: a camera can carry a thing partly out of the frame.
        const b = meet(r.box, [A.x - W, A.y - H, A.x + 2 * W, A.y + 2 * H]);
        if (!(b[2] > b[0] && b[3] > b[1])) continue;
        kept.set(r.id, {
          id: r.id, name: r.name, call: r.call, bounds: [(b[0] - A.x) / W, (b[1] - A.y) / H, (b[2] - b[0]) / W, (b[3] - b[1]) / H], parent: r.parent, alpha: r.alpha,
          ...(view.notes && { look: { shadow: r.shadow, colours: [...r.colours], fonts: [...r.fonts], radii: [...r.radii].map(Number) } }),
        });
      }
      // A span's parent is the nearest one above it that painted something.
      for (const s of kept.values()) { let p = s.parent; while (p && !kept.has(p)) p = recs.get(p)?.parent ?? null; s.parent = p; }
      return [...kept.values()];
    },
  };
}

const NEVER_WRAPPED = new Set(['draw', 'background', 'overlay']);
const declared = (code: string) => functionNames(code).filter(n => !NEVER_WRAPPED.has(n) && !n.startsWith('__'));

/** Every function the scene defines and every helper its style defines, by name: each call of them is a span. */
export function allCalls(code: string, style: string): string[] {
  return [...new Set([...declared(code), ...declared(style)])].slice(0, 300);
}

/**
 * The scene's code with spans inserted, on the lines it had: a named function is wrapped at the top of `draw`
 * (function declarations are hoisted, so reassigning them reaches every call), a range of lines is opened before
 * its first and closed before the line after its last. Null when there are functions to wrap and no `function draw`.
 */
export function instrument(code: string, targets: Target[]): string | null {
  const fns = [...new Set(targets.flatMap(t => t.fn ? [t.fn] : []))];
  let out = code;
  if (fns.length) {
    const m = /\bfunction\s+draw\s*\(/.exec(out);
    if (!m) return null;
    let depth = 0, i = m.index + m[0].length - 1;
    for (; i < out.length; i++) { if (out[i] === '(') depth++; else if (out[i] === ')' && --depth === 0) break; }
    const brace = out.indexOf('{', i);
    if (brace < 0) return null;
    // The guard keeps a function that is not in draw's reach (nested in another) from throwing.
    const wrap = fns.map(n => ` typeof ${n} === 'function' && (${n} = __wrap(${JSON.stringify(n)}, ${n}));`).join('');
    out = `${out.slice(0, brace + 1)}${wrap}${out.slice(brace + 1)}`;
  }
  const lines = out.split('\n'), opens = new Map<number, string[]>(), closes = new Map<number, string[]>();
  for (const t of targets) {
    if (!t.lines) continue;
    const [from, to] = t.lines;
    opens.set(from - 1, [...(opens.get(from - 1) ?? []), `__open(${JSON.stringify(t.id)}); `]);
    closes.set(to, [...(closes.get(to) ?? []), `__close(${JSON.stringify(t.id)}); `]);
  }
  if (!opens.size) return out;
  const result = lines.map((l, i) => `${(closes.get(i) ?? []).join('')}${(opens.get(i) ?? []).join('')}${l}`);
  // A range that runs to the last line is closed on a line of its own after it.
  if (closes.has(lines.length)) result.push((closes.get(lines.length) ?? []).join(''));
  return result.join('\n');
}

export interface TraceOptions {
  /** The context to draw on, in place of an offscreen canvas (tests). */
  ctx?: CanvasRenderingContext2D;
  /** Only the targets are spans, not every function the scene and its style define: lighter, for many frames. */
  only?: boolean;
}

/**
 * Draw one frame of the scene (not its background or transition) with every function it defines or its style
 * defines wrapped, and the targets marked: the spans of what each call painted. Throws what stops it.
 */
export function traceFrame(style: string, code: string, s: number, d: number, targets: Target[] = [], opts: TraceOptions = {}): { spans: Span[] } {
  const fns = [...(opts.only ? [] : allCalls(code, style)), ...targets.flatMap(t => t.fn ? [t.fn] : [])];
  const wraps: Target[] = [...new Set(fns)].map(fn => ({ id: fn, fn }));
  const wrapped = instrument(code, [...wraps, ...targets.filter(t => t.lines)]);
  if (wrapped === null) throw new Error('The scene has no function draw(c, s, d) to measure.');
  const scene = compileThumbnail(style, wrapped);
  if (!scene) throw new Error('The scene does not compile with its spans marked.');
  let base = opts.ctx;
  if (!base) {
    const canvas = document.createElement('canvas');
    canvas.width = TRACE_W; canvas.height = TRACE_H;
    base = canvas.getContext('2d')!;
  }
  const tracer = traceContext(base);
  withSpans(tracer.open, tracer.close, () => scene.draw(tracer.ctx, s, d));
  return { spans: tracer.spans() };
}

/** Run with the globals instrumented code calls: a span opened and closed by id, and functions wrapped in one per call. */
function withSpans(open: (id: string, name?: string, call?: number) => void, close: (id: string) => void, run: () => void) {
  const counts = new Map<string, number>();
  const g = globalThis as Record<string, unknown>, before = { o: g.__open, c: g.__close, w: g.__wrap };
  g.__open = open;
  g.__close = close;
  // Wrapped from the function as written, so a scene drawn again (its compiled form is kept) is not wrapped twice.
  g.__wrap = (name: string, fn: ((...a: unknown[]) => unknown) & { __orig?: (...a: unknown[]) => unknown }) => {
    const orig = fn.__orig ?? fn;
    const wrapper = function (this: unknown, ...args: unknown[]) {
      const call = (counts.get(name) ?? 0) + 1, id = `${name}#${call}`;
      counts.set(name, call);
      open(id, name, call);
      try { return orig.apply(this, args); } finally { close(id); }
    };
    return Object.assign(wrapper, { __orig: orig });
  };
  try { run(); }
  finally { g.__open = before.o; g.__close = before.c; g.__wrap = before.w; }
}


/**
 * Draw the whole frame (background and transition too) as it is, except what the targets draw: while one of them
 * runs nothing is painted, so the frame shows the scene without those things. False when it could not be marked so.
 */
export function drawWithout(c: CanvasRenderingContext2D, style: string, code: string, s: number, d: number, targets: Target[]): boolean {
  const src = instrument(code, targets), scene = src === null ? null : compileThumbnail(style, src);
  if (!scene) return false;
  let muted = 0;
  const ctx = new Proxy(c, {
    get(target, prop) {
      const v = Reflect.get(target, prop);
      if (typeof v !== 'function') return v;
      return (...args: unknown[]) => muted > 0 && typeof prop === 'string' && PAINTS.has(prop) ? undefined : v.apply(target, args);
    },
    set(target, prop, value) { return Reflect.set(target, prop, value); },
  });
  const open: string[] = [];
  withSpans(id => { open.push(id); muted++; }, id => { const i = open.lastIndexOf(id); if (i >= 0) { muted -= open.length - i; open.length = i; } }, () => scene.frame(ctx, s, d));
  return true;
}

/**
 * Draw the whole frame (background and transition too) and measure it in the same pass: every target is a span with
 * the box of what it painted. Hidden targets are measured but not painted; solo paints only them. Null when the
 * targets cannot be marked in the code.
 */
export function drawTraced(c: CanvasRenderingContext2D, style: string, code: string, s: number, d: number, targets: Target[], view: TraceView = {}): Span[] | null {
  const src = instrument(code, targets), scene = src === null ? null : compileThumbnail(style, src);
  if (!scene) return null;
  const tracer = traceContext(c, view);
  withSpans(tracer.open, tracer.close, () => scene.frame(tracer.ctx, s, d));
  return tracer.spans();
}

/** When a thing is on screen in a scene: first seen, first whole (inside the frame, grown and opaque), last seen. */
export interface Appearance { first: number; full: number | null; last: number }

/**
 * Where in the scene each named function's drawing appears, from frames every `step` seconds: whole is its box inside
 * the frame at nine tenths of its largest, painted fully opaque. Run in slices (a frame each) so a page stays live.
 */
export function* appearances(style: string, code: string, d: number, names: string[], step = Math.max(.1, d / 300), opts: TraceOptions = {}): Generator<number, Record<string, Appearance>> {
  const seen: Record<string, { t: number; box: Box; alpha: number }[]> = Object.fromEntries(names.map(n => [n, []]));
  for (let t = 0; t <= d + 1e-6; t += step) {
    const at = Math.min(d, Math.round(t * 100) / 100);
    try {
      const { spans } = traceFrame(style, code, at, d, names.map(n => ({ id: n, fn: n })), { ...opts, only: true });
      for (const n of names) {
        const mine = spans.filter(x => x.name === n);
        const box = mine.reduce<Box | null>((u, x) => unionBox(u, x.bounds), null);
        if (box) seen[n].push({ t: at, box, alpha: Math.max(...mine.map(x => x.alpha)) });
      }
    } catch { /* a frame that does not draw: nothing seen in it */ }
    yield at;
  }
  const out: Record<string, Appearance> = {};
  for (const n of names) {
    const v = seen[n];
    if (!v.length) continue;
    const inside = (b: Box) => b[0] >= -.002 && b[1] >= -.002 && b[0] + b[2] <= 1.002 && b[1] + b[3] <= 1.002;
    const most = Math.max(...v.filter(x => inside(x.box)).map(x => x.box[2] * x.box[3]), 0);
    const full = v.find(x => inside(x.box) && x.alpha >= .95 && x.box[2] * x.box[3] >= most * .9);
    out[n] = { first: v[0].t, full: full ? full.t : null, last: v.at(-1)!.t };
  }
  return out;
}

// ── Boxes ──

/** The box that holds both. */
export const unionBox = (a: Box | null, b: Box): Box => {
  if (!a) return b;
  const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), x1 = Math.max(a[0] + a[2], b[0] + b[2]), y1 = Math.max(a[1] + a[3], b[1] + b[3]);
  return [x0, y0, x1 - x0, y1 - y0];
};

/** How much two boxes overlap, 0..1: their common area over their combined area. */
export function iou(a: Box, b: Box): number {
  const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]), h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
  if (!(w > 0 && h > 0)) return 0;
  const common = w * h;
  return common / (a[2] * a[3] + b[2] * b[3] - common);
}

/** The box of everything a function painted in a frame, all its calls together; null when it painted nothing. */
export const boxOfName = (spans: Span[], name: string): Box | null => spans.filter(s => s.name === name).reduce<Box | null>((u, s) => unionBox(u, s.bounds), null);

export interface Snap { name: string; bounds: Box; score: number }
/**
 * The drawing that best fits a box the creator drew: of each name, all its calls together or any one call, whichever
 * overlaps the box most. What it returns is the name and the box of all its calls. Null when nothing fits well enough.
 */
export function snapTo(box: Box, spans: Span[], min = .25): Snap | null {
  let best: Snap | null = null;
  for (const name of new Set(spans.map(s => s.name))) {
    const all = boxOfName(spans, name)!;
    const score = Math.max(iou(box, all), ...spans.filter(s => s.name === name).map(s => iou(box, s.bounds)));
    if (score >= min && (!best || score > best.score)) best = { name, bounds: all, score };
  }
  return best;
}

// ── Candidates ──

export interface Measured { bounds: Record<string, Box>; problem?: string }
/** What a candidate whose code runs but paints nothing in its scene is told: it is not on the frame at all. */
export const DRAWS_NOTHING = 'It draws nothing at the moments looked at.';

/** The moments a scene is looked at: through its middle, and its last beat. */
export const sampleTimes = (d: number): number[] => [...new Set([d * .3, d * .6, Math.max(0, d - .05)].map(t => Math.round(t * 100) / 100))];

/** The id a candidate's lines are marked with (a function is marked by its name). */
export const lineSpan = (id: string) => `lines:${id}`;

/** A candidate's code: where it points, and the pieces merged into it. */
export interface Placed { id: string; at: Placement; also?: Placement[] }
export const partsOf = (c: Placed): Placement[] => [c.at, ...(c.also ?? [])];
/** The span a candidate's k-th piece of lines is marked with. */
export const partSpan = (id: string, k: number) => lineSpan(k ? `${id}.${k}` : id);
/** What to mark to find, or to mute, everything a candidate's code draws. */
export const targetsOf = (c: Placed): Target[] => partsOf(c).map((p, k) => p.fn ? { id: p.fn, fn: p.fn } : { id: partSpan(c.id, k), lines: p.lines });

/**
 * Where each candidate draws, at each of these times: run the scene with its functions wrapped or its lines marked,
 * all its pieces together. A candidate that cannot be placed says why instead of having boxes.
 */
export function measureCandidates(style: string, code: string, d: number, candidates: Placed[], times: number[], opts: TraceOptions = {}): Record<string, Measured> {
  const out: Record<string, Measured> = Object.fromEntries(candidates.map(c => [c.id, { bounds: {} } as Measured]));
  const known = new Set(allCalls(code, style));
  const lined: { target: Target; of: string }[] = [];
  for (const c of candidates) {
    for (const [k, p] of partsOf(c).entries()) {
      if (p.fn && !known.has(p.fn)) out[c.id].problem = `No function named ${p.fn} to measure.`;
      if (p.lines) lined.push({ target: { id: partSpan(c.id, k), lines: p.lines }, of: c.id });
    }
  }
  // The lines that, marked, still compile: all together first, else each on its own.
  const compiles = (ts: Target[]) => { const src = instrument(code, ts); return src !== null && !!compileThumbnail(style, src); };
  let marks = lined.map(l => l.target);
  if (marks.length && !compiles(marks)) {
    marks = lined.filter(l => compiles([l.target])).map(l => l.target);
    for (const l of lined) if (!marks.includes(l.target)) out[l.of].problem = 'Its lines cannot be marked: the code does not compile with them cut out.';
    if (marks.length > 1 && !compiles(marks)) marks = [];
  }
  for (const t of times) {
    let spans: Span[];
    try { spans = traceFrame(style, code, t, d, marks, opts).spans; } catch (e) {
      for (const c of candidates) out[c.id].problem ??= (e as Error).message.split('\n')[0];
      return out;
    }
    for (const c of candidates) {
      const box = partsOf(c).map((p, k) => boxOfName(spans, p.fn ?? partSpan(c.id, k))).reduce<Box | null>((u, b) => b ? unionBox(u, b) : u, null);
      if (box) out[c.id].bounds[String(t)] = box;
    }
  }
  for (const c of candidates) if (!out[c.id].problem && !Object.keys(out[c.id].bounds).length) out[c.id].problem = DRAWS_NOTHING;
  return out;
}
