// The canvas renderer: a frame from evaluate.ts painted on a 1600 × 900 context. Background, then the camera's pan
// and zoom over world and plane blocks, then screen blocks, inside the scene's transition, then the look's overlay.
// Every shape's geometry is its entity's projected local points; paints, gradients, patterns, shadows, edges and
// masks come resolved from the evaluator.
import { ease, hash, setMeasure } from './expr.ts';
import { evaluate, mulMV, projection, type Block, type Frame, type Item, type Projection, type RFacePaint, type RMaterial, type RPaint, type V2, type V3 } from './evaluate.ts';
import type { Kit, SceneDoc, Theme, Transition } from './types.ts';

const W = 1600, H = 900;
const seg = (s: number, a: number, b: number) => (b > a ? Math.min(1, Math.max(0, (s - a) / (b - a))) : s >= a ? 1 : 0);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** The shape's unit frame for gradient ends: a point of the frame for [u, v]. */
type UnitFrame = (u: number, v: number) => V2;
const boxFrame = (x0: number, y0: number, x1: number, y1: number): UnitFrame => (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v)];

// ── Paints ────────────────────────────────────────────────────────────────────────────────────────────────

/** The kit's texture tiles (its __tile, unchanged): grain specks, halftone dots, hatch lines. */
const tiles = new Map<string, CanvasPattern | null>();
function pattern(c: CanvasRenderingContext2D, p: Extract<RPaint, { pattern: string }>): CanvasPattern | string {
  const key = [p.pattern, p.col, p.size, p.gap, p.density, p.lw].join('|');
  if (!tiles.has(key)) {
    let made: CanvasPattern | null = null;
    if (typeof OffscreenCanvas === 'function') {
      const T = p.pattern === 'grain' ? 256 : Math.max(3, Math.round(p.gap)), cv = new OffscreenCanvas(T, T), x = cv.getContext('2d')!;
      x.fillStyle = p.col; x.strokeStyle = p.col;
      if (p.pattern === 'grain') {
        const k = Math.round(T * T * clamp(p.density) / Math.max(1, p.size * p.size));
        for (let i = 0; i < k; i++) { x.globalAlpha = 0.35 + 0.65 * hash(i, 31); x.fillRect(Math.floor(hash(i, 1) * T), Math.floor(hash(i, 2) * T), p.size, p.size); }
      } else if (p.pattern === 'halftone') {
        const r = T * Math.sqrt(clamp(p.density) / (2 * Math.PI));
        for (const [cx, cy] of [[T / 2, T / 2], [0, 0], [T, 0], [0, T], [T, T]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
      } else {
        x.lineWidth = p.lw; x.lineCap = 'square';
        for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(k * T, T); x.lineTo(k * T + T, 0); x.stroke(); }
      }
      made = c.createPattern(cv, 'repeat');
    }
    if (tiles.size > 64) tiles.clear();
    tiles.set(key, made);
  }
  const pat = tiles.get(key);
  if (!pat) return 'rgba(0,0,0,0)';
  if (typeof DOMMatrix === 'function') pat.setTransform(new DOMMatrix().translateSelf(p.offset[0], p.offset[1]).rotateSelf(p.angle));
  return pat;
}
function fillStyle(c: CanvasRenderingContext2D, p: RPaint | undefined, frame: UnitFrame): string | CanvasGradient | CanvasPattern | undefined {
  if (p === undefined) return undefined;
  if (typeof p === 'string') return p;
  if ('pattern' in p) return pattern(c, p);
  let g: CanvasGradient;
  if (p.radial) {
    const ctr = frame(p.radial.at[0] ?? 0.5, p.radial.at[1] ?? 0.5), o = frame(0, 0), e = frame(1, 0), w = Math.hypot(e[0] - o[0], e[1] - o[1]);
    g = c.createRadialGradient(ctr[0], ctr[1], Math.max(0, p.radial.r0 * w), ctr[0], ctr[1], Math.max(0, p.radial.r1 * w));
  } else {
    const a = frame(p.from[0] ?? 0, p.from[1] ?? 0), b = frame(p.to[0] ?? 0, p.to[1] ?? 0);
    g = p.axis === 'y' ? c.createLinearGradient(0, a[1], 0, b[1]) : p.axis === 'x' ? c.createLinearGradient(a[0], 0, b[0], 0) : c.createLinearGradient(a[0], a[1], b[0], b[1]);
  }
  for (const [o, col] of p.stops) g.addColorStop(clamp(o), col);
  return g;
}
const bounds = (pts: V2[]): [number, number, number, number] => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

// ── Geometry ──────────────────────────────────────────────────────────────────────────────────────────────

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, begin = true) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  if (begin) c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function hull(pts: V2[]): V2[] {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V2[] = [], up: V2[] = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function poly(c: CanvasRenderingContext2D, pts: V2[]) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
const ellipsePts = (x: number, y: number, rx: number, ry: number): V2[] => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

interface Ctx { c: CanvasRenderingContext2D; proj: Projection; theme: Theme; t: number }

/** A local point of the item in the world (turned with it, when it is turned), and on the frame. */
const worldOf = (it: Item, l: V3): V3 => {
  const s: V3 = [it.scale[0] * l[0], it.scale[1] * l[1], it.scale[2] * l[2]], t = it.basis ? mulMV(it.basis, s) : s;
  return [it.world[0] + t[0], it.world[1] + t[1], it.world[2] + t[2]];
};
const at = (it: Item, proj: Projection) => (l: V3): V2 => {
  const s = proj.toScreen(worldOf(it, l));
  return [s[0] + it.nudge[0], s[1] + it.nudge[1]];
};
const n = (v: unknown, d = 0) => (typeof v === 'number' ? v : d);

/** A number for an item's hand-drawn wobble: the same for the same item, frame after frame. */
const seedOf = (id: string) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return h; };
/**
 * A hand-drawn stroke along points as the current path (the look's `line`): broken every `step` pixels, each break
 * nudged by up to `wob` pixels, and smoothed through the breaks, as a pencil line wanders.
 */
function wobblePath(c: CanvasRenderingContext2D, pts: V2[], closed: boolean, wob: number, step: number, seed: number) {
  const out: V2[] = [];
  for (let i = 0; i < (closed ? pts.length : pts.length - 1); i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], k = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let j = 0; j < k; j++) out.push([p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k]);
  }
  if (!closed) out.push([...pts[pts.length - 1]] as V2);
  out.forEach((p, i) => { p[0] += (hash(seed, i * 2) - 0.5) * 2 * wob; p[1] += (hash(seed, i * 2 + 1) - 0.5) * 2 * wob; });
  const mid = (a: V2, b: V2): V2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  c.beginPath();
  if (out.length < 2) return;
  if (closed) {
    const s0 = mid(out[out.length - 1], out[0]);
    c.moveTo(s0[0], s0[1]);
    out.forEach((p, i) => { const q = mid(p, out[(i + 1) % out.length]); c.quadraticCurveTo(p[0], p[1], q[0], q[1]); });
    c.closePath();
  } else {
    c.moveTo(out[0][0], out[0][1]);
    for (let i = 1; i < out.length - 1; i++) { const q = mid(out[i], out[i + 1]); c.quadraticCurveTo(out[i][0], out[i][1], q[0], q[1]); }
    c.lineTo(out[out.length - 1][0], out[out.length - 1][1]);
  }
}
/** The look's wobble, when it draws its lines by hand. */
const wobbleOf = (x: Ctx) => (x.theme.line?.wobble ?? 0) > 0 ? { wob: x.theme.line!.wobble!, step: x.theme.line!.step ?? 26 } : null;
/** Points round an ellipse arc, from angle a0 to a1 (y down). */
const arcPts = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, k = 12): V2[] => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / k; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

/**
 * The outline of a 2D shape (rect, circle, ground or flat ellipse, poly, path) as the current path, and its unit
 * frame; null for shapes that are not one outline. Used to paint the shape and to clip by it (a mask).
 */
function outline(x: Ctx, it: Item): UnitFrame | null {
  const { c, proj } = x, sh = it.shape, sx = it.scale[0], P = at(it, proj);
  switch (sh.kind) {
    case 'rect': {
      const w = n(sh.w) * sx, h = n(sh.h) * sx, [ox, oy] = it.origin, x0 = sh.align === 'top-left' ? ox : ox - w / 2, y0 = sh.align === 'top-left' ? oy : oy - h / 2;
      if (w <= 0 || h <= 0) return null;
      rr(c, x0, y0, w, h, n(sh.r) * sx);
      return boxFrame(x0, y0, x0 + w, y0 + h);
    }
    case 'circle': {
      const [cx, cy] = it.origin, r = n(sh.r) * sx;
      if (r <= 0) return null;
      c.beginPath();
      if (sh.sweep !== undefined) { const from = n(sh.from, -Math.PI / 2), sweep = n(sh.sweep); if (sweep <= 0) return null; c.arc(cx, cy, r, from, from + Math.min(Math.PI * 2, sweep)); }
      else c.arc(cx, cy, r, 0, Math.PI * 2);
      return boxFrame(cx - r, cy - r, cx + r, cy + r);
    }
    case 'ellipse': {
      const flat = sh.plane === 'screen' || it.space !== 'world', [cx, cy] = flat ? it.origin : P([0, 0, 0]);
      const r = n(sh.r, 0), k = flat ? [r * sx, r * sx] : proj.circleAt(worldOf(it, [0, 0, 0]), r * sx);
      const rx = sh.rx !== undefined ? n(sh.rx) * sx : k[0], ry = sh.ry !== undefined ? n(sh.ry) * sx : k[1];
      if (rx <= 0 || ry <= 0) return null;
      c.beginPath();
      if (sh.part === 'front') c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
      else if (sh.part === 'back') c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, true);
      else c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      return boxFrame(cx - rx, cy - ry, cx + rx, cy + ry);
    }
    case 'poly': {
      const pts = (sh.points as number[][]).map(p => (p.length >= 3 && it.space === 'world' ? P([p[0], p[1], p[2]]) : [it.origin[0] + p[0] * sx, it.origin[1] + p[1] * sx] as V2));
      if (pts.length < 2) return null;
      poly(c, pts);
      return boxFrame(...bounds(pts));
    }
    case 'path': {
      const [ox, oy] = it.origin, X = (v: unknown) => ox + n(v) * sx, Y = (v: unknown) => oy + n(v) * sx, seen: V2[] = [];
      c.beginPath();
      for (const cmd of sh.d as (string | number)[][]) {
        const [op, ...a] = cmd;
        switch (String(op).toUpperCase()) {
          case 'M': c.moveTo(X(a[0]), Y(a[1])); seen.push([X(a[0]), Y(a[1])]); break;
          case 'L': c.lineTo(X(a[0]), Y(a[1])); seen.push([X(a[0]), Y(a[1])]); break;
          case 'Q': c.quadraticCurveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3])); seen.push([X(a[0]), Y(a[1])], [X(a[2]), Y(a[3])]); break;
          case 'C': c.bezierCurveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3]), X(a[4]), Y(a[5])); seen.push([X(a[0]), Y(a[1])], [X(a[2]), Y(a[3])], [X(a[4]), Y(a[5])]); break;
          case 'A': { const r = n(a[2]) * sx; c.arc(X(a[0]), Y(a[1]), r, n(a[3]), n(a[4]), !!n(a[5])); seen.push([X(a[0]) - r, Y(a[1]) - r], [X(a[0]) + r, Y(a[1]) + r]); break; }
          case 'E': { const rx = n(a[2]) * sx, ry = n(a[3]) * sx; c.ellipse(X(a[0]), Y(a[1]), rx, ry, n(a[4]), n(a[5]), n(a[6], Math.PI * 2)); seen.push([X(a[0]) - rx, Y(a[1]) - ry], [X(a[0]) + rx, Y(a[1]) + ry]); break; }
          case 'R': rr(c, X(a[0]), Y(a[1]), n(a[2]) * sx, n(a[3]) * sx, n(a[4]) * sx, false); seen.push([X(a[0]), Y(a[1])], [X(a[0]) + n(a[2]) * sx, Y(a[1]) + n(a[3]) * sx]); break;
          case 'Z': c.closePath(); break;
        }
      }
      return seen.length ? boxFrame(...bounds(seen)) : boxFrame(ox, oy, ox + 1, oy + 1);
    }
  }
  return null;
}

function castShadow(x: Ctx, it: Item, footprint: V2[]) {
  const sh = it.shadow; if (!sh) return;
  const h = hull(footprint.concat(footprint.map(p => [p[0] + sh.dx, p[1] + sh.dy] as V2)));
  if (h.length < 3) return;
  const { c } = x;
  c.save(); c.filter = `blur(${sh.blur}px)`; c.globalAlpha *= sh.alpha; c.fillStyle = sh.color; poly(c, h); c.fill(); c.restore();
}
function strokeAndFill(x: Ctx, it: Item, frame: UnitFrame, fill = true, stroke = true) {
  const { c } = x, s = it.style;
  if (fill && s.fill !== undefined) { c.fillStyle = fillStyle(c, s.fill, frame)!; c.fill(s.rule ?? 'nonzero'); }
  if (stroke && s.stroke !== undefined) {
    // A fill's soft shadow is enough; the stroke over it casts none of its own.
    if (fill && s.fill !== undefined && s.shadow) c.shadowColor = 'transparent';
    c.strokeStyle = fillStyle(c, s.stroke, frame)!; c.lineWidth = (s.width ?? 1) * it.scale[0];
    if (s.cap) c.lineCap = s.cap; if (s.join) c.lineJoin = s.join; c.setLineDash(s.dash ?? []); c.stroke(); c.setLineDash([]);
  }
}

/**
 * Fills the current path as a solid's face: its paints one over another (a base, then hatching and grain), each
 * pattern at its own opacity; a face that starts with a pattern is printed on the look's paper, not on air.
 */
function fillFace(x: Ctx, p: RFacePaint, frame: UnitFrame) {
  const { c } = x, layers = Array.isArray(p) ? p : [p];
  layers.forEach((l, i) => {
    const pat = typeof l === 'object' && 'pattern' in l;
    if (pat && i === 0) { c.fillStyle = x.theme.palette.bg ?? '#ffffff'; c.fill(); }
    c.save();
    if (pat && l.alpha !== undefined) c.globalAlpha *= l.alpha;
    c.fillStyle = fillStyle(c, l, frame)!; c.fill();
    c.restore();
  });
}

/** A box's six faces: outward normal, and corners from the bottom edge up (a top's from its −y edge), in unit coordinates. */
const FACES: { n: V3; q: V3[] }[] = [
  { n: [1, 0, 0], q: [[1, -1, 0], [1, 1, 0], [1, 1, 1], [1, -1, 1]] },
  { n: [-1, 0, 0], q: [[-1, 1, 0], [-1, -1, 0], [-1, -1, 1], [-1, 1, 1]] },
  { n: [0, 1, 0], q: [[1, 1, 0], [-1, 1, 0], [-1, 1, 1], [1, 1, 1]] },
  { n: [0, -1, 0], q: [[-1, -1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1]] },
  { n: [0, 0, 1], q: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
  { n: [0, 0, -1], q: [[-1, 1, 0], [1, 1, 0], [1, -1, 0], [-1, -1, 0]] },
];
/**
 * A box from any angle (an orbit camera, or a turned box): the faces turned toward the camera, each painted by the way
 * it points — its top, its lit side (toward the frame's left, where the looks' light comes from), its shaded side, or
 * front-on — then the material's outline round each.
 */
function solidBox(x: Ctx, it: Item, hw: number, hd: number, h: number, m: RMaterial) {
  const { c, proj } = x, P = at(it, proj), seen: V2[][] = [];
  const unit = (q: V2[]): UnitFrame => (u, v) => [q[0][0] + u * (q[1][0] - q[0][0]) + v * (q[3][0] - q[0][0]), q[0][1] + u * (q[1][1] - q[0][1]) + v * (q[3][1] - q[0][1])];
  for (const f of FACES) {
    const nw = it.basis ? mulMV(it.basis, f.n) : f.n;
    if (!proj.faces(worldOf(it, [f.n[0] * hw, f.n[1] * hd, f.n[2] > 0 ? h : f.n[2] < 0 ? 0 : h / 2]), nw)) continue;
    const q = f.q.map(([u, v, w]) => P([u * hw, v * hd, w * h]));
    const side = nw[0] * proj.right[0] + nw[1] * proj.right[1] + nw[2] * proj.right[2];
    const paint = nw[2] > 0.6 ? m.top : nw[2] < -0.6 ? m.right ?? m.side : side < -0.3 ? m.left : side > 0.3 ? m.right ?? m.side : m.front ?? m.left;
    if (paint !== undefined) { poly(c, q); fillFace(x, paint, unit(q)); }
    seen.push(q);
  }
  const o = m.outline;
  if (!o) return;
  const wob = wobbleOf(x), seed = seedOf(it.id);
  c.save(); c.globalAlpha *= o.alpha; c.strokeStyle = fillStyle(c, o.stroke, boxFrame(0, 0, 1, 1)) as string; c.lineWidth = o.width * it.scale[0]; c.lineJoin = 'round'; c.lineCap = 'round';
  seen.forEach((q, i) => { if (wob) wobblePath(c, q, true, wob.wob, wob.step, seed + i * 97); else poly(c, q); c.stroke(); });
  c.restore();
}

function box(x: Ctx, it: Item) {
  const { c, proj } = x, P = at(it, proj), sh = it.shape, sx = it.scale[0], hw = n(sh.w) / 2, hd = n(sh.d) / 2, h = n(sh.h), m = it.material ?? {};
  castShadow(x, it, [P([-hw, -hd, 0]), P([hw, -hd, 0]), P([hw, hd, 0]), P([-hw, hd, 0])]);
  const face = (q: V2[]): UnitFrame => (u, v) => [q[0][0] + u * (q[1][0] - q[0][0]) + v * (q[3][0] - q[0][0]), q[0][1] + u * (q[1][1] - q[0][1]) + v * (q[3][1] - q[0][1])];
  const T = [P([-hw, -hd, h]), P([hw, -hd, h]), P([hw, hd, h]), P([-hw, hd, h])];
  if (proj.kind === 'orbit' || it.basis) { solidBox(x, it, hw, hd, h, m); return; }
  if (proj.kind === 'perspective') {
    // Whichever faces turn toward the eye: the front (−y), the sides, the top. Each face's corners run
    // counter-clockwise seen from outside, so on the frame (y down) a face toward the eye has negative area.
    const faces: [V3[], typeof m.top][] = [
      [[[-hw, -hd, 0], [hw, -hd, 0], [hw, -hd, h], [-hw, -hd, h]], m.front ?? m.left],
      [[[hw, -hd, 0], [hw, hd, 0], [hw, hd, h], [hw, -hd, h]], m.right ?? m.side],
      [[[-hw, hd, 0], [-hw, -hd, 0], [-hw, -hd, h], [-hw, hd, h]], m.right ?? m.side],
      [[[-hw, -hd, h], [hw, -hd, h], [hw, hd, h], [-hw, hd, h]], m.top],
    ];
    for (const [corners, p] of faces) {
      const q = corners.map(P);
      const area = q.reduce((a, v, i) => { const w = q[(i + 1) % q.length]; return a + (v[0] * w[1] - w[0] * v[1]); }, 0);
      if (area >= 0 || p === undefined) continue;
      poly(c, q); fillFace(x, p, face(q));
    }
  } else {
    const L = [P([-hw, hd, 0]), P([hw, hd, 0]), P([hw, hd, h]), P([-hw, hd, h])];
    const R = [P([hw, hd, 0]), P([hw, -hd, 0]), P([hw, -hd, h]), P([hw, hd, h])];
    for (const [q, p] of [[L, m.left], [R, m.right], [T, m.top]] as const) if (p !== undefined) { poly(c, q); fillFace(x, p, face(q)); }
  }
  for (const e of m.edges ?? []) {
    c.save(); c.globalAlpha *= e.alpha; c.strokeStyle = fillStyle(c, e.stroke, face(T))! as string; c.lineWidth = e.width * sx;
    c.beginPath(); e.points.forEach((u, i) => { const p = P([u[0] * hw, u[1] * hd, u[2] * h]); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); c.restore();
  }
}

function cylinder(x: Ctx, it: Item) {
  const { c, proj } = x, P = at(it, proj), sh = it.shape, sx = it.scale[0], r = n(sh.r) * sx, h = n(sh.h), m = it.material ?? {};
  const [bx, by] = P([0, 0, 0]), [tx, ty] = P([0, 0, h]), [rbx, rby] = proj.circleAt(worldOf(it, [0, 0, 0]), r), [rtx, rty] = proj.circleAt(worldOf(it, [0, 0, h]), r);
  castShadow(x, it, ellipsePts(bx, by, rbx, rby));
  c.beginPath(); c.moveTo(tx - rtx, ty); c.lineTo(bx - rbx, by); c.ellipse(bx, by, rbx, rby, 0, Math.PI, 0, true); c.lineTo(tx + rtx, ty); c.ellipse(tx, ty, rtx, rty, 0, 0, Math.PI, false); c.closePath();
  const side = m.side ?? it.style.fill;
  if (side !== undefined) fillFace(x, side, boxFrame(Math.min(bx - rbx, tx - rtx), ty - rty, Math.max(bx + rbx, tx + rtx), by + rby));
  // An inked look outlines the side too, in its top's line (by hand, in a look that draws its lines by hand).
  const wob = wobbleOf(x), seed = seedOf(it.id);
  if (m.topStroke !== undefined) {
    c.strokeStyle = fillStyle(c, m.topStroke, boxFrame(bx - rbx, ty, bx + rbx, by))!; c.lineWidth = (m.topWidth ?? 1) * sx; c.lineJoin = 'round';
    if (wob) wobblePath(c, [[tx - rtx, ty], [bx - rbx, by], ...arcPts(bx, by, rbx, rby, Math.PI, 0).slice(1, -1), [bx + rbx, by], [tx + rtx, ty], ...arcPts(tx, ty, rtx, rty, 0, Math.PI).slice(1, -1)], true, wob.wob, wob.step, seed);
    c.stroke();
  }
  if (m.top !== undefined || sh.top) {
    c.beginPath(); c.ellipse(tx, ty, rtx, rty, 0, 0, Math.PI * 2);
    const f = boxFrame(tx - rtx, ty - rty, tx + rtx, ty + rty);
    if (m.top !== undefined) fillFace(x, m.top, f);
    if (m.topStroke !== undefined) {
      if (wob) wobblePath(c, arcPts(tx, ty, rtx, rty, 0, Math.PI * 2, 16).slice(0, -1), true, wob.wob, wob.step, seed + 1);
      c.strokeStyle = fillStyle(c, m.topStroke, f)!; c.lineWidth = (m.topWidth ?? 1) * sx; c.stroke();
    }
  }
}

function paintItem(x: Ctx, it: Item) {
  const { c, proj } = x, sh = it.shape, sx = it.scale[0], s = it.style;
  c.save();
  c.globalAlpha *= it.opacity * (s.alpha ?? 1);
  if (s.blend) c.globalCompositeOperation = s.blend;
  if (s.shadow) { c.shadowColor = s.shadow.color; c.shadowBlur = s.shadow.blur; c.shadowOffsetX = s.shadow.dx; c.shadowOffsetY = s.shadow.dy; }
  // A frame-space shape sizes itself by the x scale; a different y scale (a squash, a stretch) stretches it about its
  // origin, as the original code's c.scale(sx, sy) did. Lines and curves have their points scaled already.
  const flat2d = !it.plane && (['rect', 'circle', 'path', 'text'].includes(sh.kind) || (sh.kind === 'ellipse' && (sh.plane === 'screen' || it.space !== 'world')) || (sh.kind === 'poly' && it.space !== 'world'));
  // Turned in the frame about its origin: shapes that face the camera, and everything in a flat look (lines and
  // curves have their points turned already; a box or a ground shape in a projected look turns with its place only).
  if (it.rot && sh.kind !== 'line' && sh.kind !== 'curve' && (flat2d || it.space !== 'world' || proj.kind === 'flat')) { c.translate(it.origin[0], it.origin[1]); c.rotate(it.rot); c.translate(-it.origin[0], -it.origin[1]); }
  if (flat2d && sx !== 0 && Math.abs(it.scale[1] - sx) > 1e-6) { c.translate(it.origin[0], it.origin[1]); c.scale(1, it.scale[1] / sx); c.translate(-it.origin[0], -it.origin[1]); }
  switch (sh.kind) {
    case 'box': box(x, it); break;
    case 'cylinder': cylinder(x, it); break;
    case 'ellipse': case 'rect': case 'circle': case 'poly': case 'path': {
      const frame = outline(x, it);
      if (!frame) break;
      if (sh.kind === 'ellipse' && it.shadow) { const [a, b] = [frame(0, 0), frame(1, 1)]; castShadow(x, it, ellipsePts((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / 2, (b[1] - a[1]) / 2)); outline(x, it); }
      const wob = sh.kind === 'poly' && s.stroke !== undefined ? wobbleOf(x) : null;
      if (!wob) { strokeAndFill(x, it, frame); break; }
      // A look that draws by hand: the fill exact, its line wandering round it.
      strokeAndFill(x, it, frame, true, false);
      const P = at(it, proj), pts = (sh.points as number[][]).map(p => (p.length >= 3 && it.space === 'world' ? P([p[0], p[1], p[2]]) : [it.origin[0] + p[0] * sx, it.origin[1] + p[1] * sx] as V2));
      wobblePath(c, pts, true, wob.wob, wob.step, seedOf(it.id));
      strokeAndFill(x, it, frame, false);
      break;
    }
    case 'curve': {
      // The kit's arrow: a quadratic bowed by `bend` across its chord, drawn on to `progress`, a head at the tip.
      const [a, b] = it.points ?? [], p = Math.min(1, n(sh.progress, 1)), bend = n(sh.bend, 0);
      if (!a || !b || p <= 0) break;
      const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend;
      const q = (u: number): V2 => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * my + u * u * b[1]];
      const lw = (s.width ?? 6) * sx, col = fillStyle(c, s.stroke ?? x.theme.palette.accent, boxFrame(...bounds([a, b])))!;
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = s.cap ?? 'round'; c.lineJoin = 'round'; c.setLineDash(s.dash ?? []);
      c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 1; i <= 24; i++) { const e = q(p * i / 24); c.lineTo(e[0], e[1]); } c.stroke(); c.setLineDash([]);
      if (n(sh.head, 1)) {
        const e = q(p), f = q(Math.max(0, p - 0.02)), an = Math.atan2(e[1] - f[1], e[0] - f[0]), L = lw * 3.2;
        c.beginPath(); c.moveTo(e[0] + Math.cos(an) * lw, e[1] + Math.sin(an) * lw); c.lineTo(e[0] - L * Math.cos(an - 0.5), e[1] - L * Math.sin(an - 0.5)); c.lineTo(e[0] - L * Math.cos(an + 0.5), e[1] - L * Math.sin(an + 0.5)); c.closePath(); c.fill();
      }
      break;
    }
    case 'line': {
      let pts = it.points ?? [];
      const k = clamp(n(sh.progress, 1));
      if (k <= 0 || pts.length < 2) break;
      if (k < 1) {
        // Drawn on: the first k of its length.
        const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = lens.reduce((a, b) => a + b, 0);
        let left = total * k; const cut: V2[] = [pts[0]];
        for (let i = 0; i < lens.length && left > 0; i++) { const f = Math.min(1, left / (lens[i] || 1)); cut.push([lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]); left -= lens[i]; }
        pts = cut;
      }
      const wob = wobbleOf(x), seed = seedOf(it.id);
      const frame = boxFrame(...bounds(pts)), path = (o: V2) => {
        if (wob) { wobblePath(c, pts.map(p => [p[0] + o[0], p[1] + o[1]] as V2), false, wob.wob, wob.step, seed); return; }
        c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] + o[0], p[1] + o[1]) : c.moveTo(p[0] + o[0], p[1] + o[1])));
      };
      c.lineCap = s.cap ?? 'butt'; c.lineJoin = s.join ?? 'round';
      if (it.layers?.length) for (const l of it.layers) {
        c.save(); c.globalAlpha *= l.alpha; c.strokeStyle = fillStyle(c, l.stroke, frame)!; c.lineWidth = l.width * sx; c.setLineDash(l.dash ?? []);
        path([l.offset[0] * sx, l.offset[1] * sx]); c.stroke(); c.restore();
      } else { path([0, 0]); strokeAndFill(x, it, frame, false); }
      break;
    }
    case 'grid': {
      const [ox, oy] = it.origin, w = n(sh.w, W), h = n(sh.h, H), step = Math.max(2, n(sh.step, 40)), off = n(sh.offset, 0);
      c.beginPath();
      for (let gx = 0; gx <= w; gx += step) { c.moveTo(ox + gx + off, oy); c.lineTo(ox + gx + off, oy + h); }
      for (let gy = 0; gy <= h; gy += step) { c.moveTo(ox, oy + gy + off); c.lineTo(ox + w, oy + gy + off); }
      c.strokeStyle = fillStyle(c, s.stroke ?? '#000', boxFrame(ox, oy, ox + w, oy + h))!; c.lineWidth = s.width ?? 1; c.stroke();
      break;
    }
    case 'text': text(x, it); break;
  }
  c.restore();
}

function font(x: Ctx, size: number, weight?: number, mono = false) {
  const f = x.theme.fonts;
  return `${weight ?? f.weight ?? 800} ${size}px ${mono ? f.mono : f.display}`;
}
/** Text; with `words`, the kit's kinetic type; with `type`, the kit's typeOn. A stroke outlines the letters. */
function text(x: Ctx, it: Item) {
  // Text scales with its entity, as every other shape does (a chip popping in grows its words with its plate).
  // Laid in a face's plane: drawn in the face's own frame (its run and its down), at its size in that frame.
  const { c, t } = x, sh = it.shape, s = it.style, size = n(sh.size, 32) * (it.plane ? 1 : it.scale[0]), str = String(sh.text ?? '');
  let [ox, oy] = it.origin;
  if (it.plane) { c.translate(ox, oy); c.transform(it.plane[0], it.plane[1], it.plane[2], it.plane[3], 0, 0); ox = 0; oy = 0; }
  if (size < 0.5) return;
  c.font = font(x, size, sh.weight as number | undefined, sh.font === 'mono');
  if (sh.spacing !== undefined && 'letterSpacing' in c) (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${n(sh.spacing) * it.scale[0]}px`;
  const fill = s.fill ?? x.theme.palette.ink, plain = (p: RPaint) => (typeof p === 'string' ? p : x.theme.palette.ink);
  const write = (str2: string, px: number, py: number) => {
    if (s.stroke !== undefined) { c.strokeStyle = fillStyle(c, s.stroke, boxFrame(px, py - size, px + size, py))!; c.lineWidth = (s.width ?? 2) * it.scale[0]; c.lineJoin = 'round'; c.strokeText(str2, px, py); }
    if (s.fill !== undefined || s.stroke === undefined) c.fillText(str2, px, py);
  };
  if (it.type) {
    const ty = it.type;
    if (t < ty.at) return;
    const k = Math.min(str.length, Math.floor((t - ty.at) * ty.cps)), shown = str.slice(0, k), al = (sh.align as CanvasTextAlign) ?? 'left';
    c.textAlign = al; c.textBaseline = (sh.baseline as CanvasTextBaseline) ?? 'middle'; c.fillStyle = plain(fill);
    write(shown, ox, oy);
    // The caret leads the typing, then fades once the line is typed (the kit's typeOn): a hold stays still.
    const ca = k < str.length ? 1 : 1 - seg(t, ty.at + str.length / ty.cps, ty.at + str.length / ty.cps + 0.3);
    if (ty.caret && ca > 0) {
      const sw = c.measureText(shown).width, cx = al === 'left' ? ox + sw + 4 : al === 'right' ? ox + 4 : ox + sw / 2 + 4;
      c.save(); c.globalAlpha *= ca; c.fillRect(cx, oy - size * 0.5, size * 0.08 + 2, size); c.restore();
    }
    return;
  }
  const w = it.words;
  if (!w) {
    c.textAlign = (sh.align as CanvasTextAlign) ?? 'left'; c.textBaseline = (sh.baseline as CanvasTextBaseline) ?? 'alphabetic';
    c.fillStyle = typeof fill === 'string' ? fill : fillStyle(c, fill, boxFrame(ox, oy - size, ox + c.measureText(str).width, oy))!;
    write(str, ox, oy);
    return;
  }
  if (t < w.at || t > w.out + 0.25) return;
  const words = str.split(' ');
  c.textBaseline = 'middle'; c.textAlign = 'center';
  const ga = c.globalAlpha, sp = size * 0.3, ws = words.map(v => c.measureText(v).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let xx = sh.align === 'left' ? ox : sh.align === 'right' ? ox - tot : ox - tot / 2;
  const oa = 1 - seg(t, w.out, w.out + 0.25), radius = Math.min(12, x.theme.radius ?? 12);
  words.forEach((v, k) => {
    const ts = w.at + k * w.stagger, p = seg(t, ts, ts + 0.3);
    if (p > 0) {
      const k2 = ease('bout', p) * (0.6 + 0.4 * oa);
      c.save(); c.translate(xx + ws[k] / 2, oy + (1 - Math.min(1, p * 1.4)) * 20); c.scale(k2, k2); c.globalAlpha = ga * Math.min(1, p * 3) * oa;
      if (w.hl.includes(k)) { c.fillStyle = w.hlFill; rr(c, -ws[k] / 2 - 12, -size * 0.6, ws[k] + 24, size * 1.14, radius); c.fill(); c.fillStyle = w.hlInk; }
      else c.fillStyle = plain(fill);
      c.fillText(v, 0, size * 0.04); c.restore();
    }
    xx += ws[k] + sp;
  });
}

/** Blocks in order; a mask's shape clips what follows it in its block until its end. */
function paintBlocks(x: Ctx, blocks: Block[]) {
  const { c } = x;
  for (const b of blocks) {
    let open = 0;
    for (const it of b.items) {
      if (it.mask === 'end') { if (open > 0) { c.restore(); open--; } continue; }
      paintItem(x, it);
      if (it.mask === 'begin') {
        c.save(); open++;
        const m = c.getTransform();
        if (it.rot) { c.translate(it.origin[0], it.origin[1]); c.rotate(it.rot); c.translate(-it.origin[0], -it.origin[1]); }
        const ok = outline(x, it);
        c.setTransform(m);
        if (ok) c.clip(it.style.rule ?? 'nonzero');
      }
    }
    while (open-- > 0) c.restore();
  }
}

/** Text widths for expressions (textw), measured in the look's faces on a canvas of their own. */
export function measureIn(theme: Theme) {
  const m = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1).getContext('2d') : typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  if (!m) return;
  setMeasure((text, size, weight, mono) => { m.font = `${weight || theme.fonts.weight || 800} ${size}px ${mono ? theme.fonts.mono : theme.fonts.display}`; return m.measureText(text).width; });
}

/**
 * A frame: the scene at time t, painted on a context whose transform maps 1600 × 900 to the canvas. Given the
 * previous scene's last frame (`prev`), the transition in shows it where this scene has not arrived yet, as the
 * kit's do (src/storyboard/animatic.ts, __frame).
 */
export function paintFrame(c: CanvasRenderingContext2D, frame: Frame, doc: SceneDoc, theme: Theme, prev?: CanvasImageSource | null) {
  const x: Ctx = { c, proj: projection(frame.view, frame.camera), theme, t: frame.t }, s = frame.t, tr: Transition = doc.transition ?? 'cut';
  const p = seg(s, 0, tr === 'fade' ? 0.6 : tr === 'dissolve' || tr === 'slide' || tr === 'clock' ? 0.5 : 0.32), on = p < 1;
  const join = on && !!prev && (tr === 'iris' || tr === 'wipe' || tr === 'clock' || tr === 'whip' || tr === 'slide' || tr === 'dissolve');
  const ri = lerp(0, 960, ease('eout', p)), xw = W * ease('eout', p), sweep = ease('eio', p) * Math.PI * 2;
  const ox = !on ? 0 : tr === 'whip' ? (1 - ease('expo', p)) * (join ? W : 760) : tr === 'slide' ? (1 - ease('eio', p)) * W : 0;
  const deep = theme.backdrop ?? theme.palette.deep ?? '#000';
  c.save();
  c.fillStyle = deep; c.fillRect(0, 0, W, H);
  c.save();
  if (on && !join && tr === 'iris') { c.beginPath(); c.arc(W / 2, H / 2, ri, 0, Math.PI * 2); c.clip(); }
  if (on && !join && tr === 'wipe') { c.beginPath(); c.rect(0, 0, xw, H); c.clip(); }
  if (on && !join && tr === 'clock') { c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, 1000, -Math.PI / 2, -Math.PI / 2 + sweep); c.closePath(); c.clip(); }
  if (ox) c.translate(ox, 0);
  if (on && tr === 'punch') { const z = lerp(1.25, 1, ease('eout', p)); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); }
  c.save(); paintBlocks(x, frame.background); c.restore();
  c.save();
  c.save();
  const { at: [cx, cy], zoom } = frame.camera;
  c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.translate(-cx, -cy);
  paintBlocks(x, frame.scene.filter(b => b.space !== 'screen'));
  c.restore();
  paintBlocks(x, frame.scene.filter(b => b.space === 'screen'));
  c.restore();
  c.restore();
  const fin = () => { c.save(); paintBlocks(x, frame.overlay); c.restore(); };
  // The previous frame already has its finish, so this scene's goes on first and the previous frame over it.
  if (join) {
    fin();
    c.save(); c.beginPath();
    if (tr === 'iris') { c.rect(0, 0, W, H); c.moveTo(W / 2 + ri, H / 2); c.arc(W / 2, H / 2, ri, 0, Math.PI * 2); c.clip('evenodd'); }
    if (tr === 'wipe') { c.rect(xw, 0, W - xw, H); c.clip(); }
    if (tr === 'clock') { c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, 1000, -Math.PI / 2 + sweep, Math.PI * 1.5); c.closePath(); c.clip(); }
    if (tr === 'whip' || tr === 'slide') c.translate(ox - W, 0);
    if (tr === 'dissolve') c.globalAlpha = 1 - ease('eio', p);
    c.drawImage(prev!, 0, 0, W, H);
    c.restore();
  }
  if (on && tr === 'whip') { c.save(); c.globalAlpha = (1 - p) * 0.7; c.strokeStyle = theme.palette.ink; c.lineCap = 'round'; for (let k = 0; k < 14; k++) { const y = hash(k, 9) * H, l = 200 + hash(k, 8) * 500, xx = hash(k, 7) * W; c.lineWidth = 3 + hash(k, 6) * 6; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx + l, y); c.stroke(); } c.restore(); }
  if (on && tr === 'punch') { c.save(); c.globalAlpha = Math.min(1, 0.3 * (1 - p)); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.restore(); }
  if (on && tr === 'iris') { c.save(); c.strokeStyle = theme.palette.accent; c.lineWidth = 14 * (1 - p) + 2; c.beginPath(); c.arc(W / 2, H / 2, ri, 0, Math.PI * 2); c.stroke(); c.restore(); }
  // Through the deep colour: a fade, and a dissolve with no previous scene to mix with.
  if ((tr === 'fade' || tr === 'dissolve') && !join) { const a = 1 - p; if (a > 0) { c.save(); c.globalAlpha = a; c.fillStyle = deep; c.fillRect(0, 0, W, H); c.restore(); } }
  if (!join) fin();
  c.restore();
}

/** Evaluate and paint in one: what a player calls each frame. */
export function drawScene(c: CanvasRenderingContext2D, doc: SceneDoc, theme: Theme, t: number, kit?: Kit): string[] {
  measureIn(theme);
  const frame = evaluate(doc, theme, t, kit);
  paintFrame(c, frame, doc, theme);
  return frame.warnings;
}
