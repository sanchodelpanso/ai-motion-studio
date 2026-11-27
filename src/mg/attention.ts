// The attention map of a frame (docs/staging-checks/1-measures.md, A3): where the picture's weight sits, and how much
// of it each node holds. No model: weight is what differs from the empty world (the frame drawn with no node in it),
// what is coloured, what has fine detail, and what moves. The composition measures (tools/motion/compose.ts) judge it
// against what the voice is on: a subject at the frame's edge while two placeholder blocks hold the middle reads wrong
// whatever the review's eyes say (AI app v2, 2026-11-27, comments 7, 13, 24).
import type { OwnMap } from './own.ts';

export interface Attention {
  /** the map for a picture or a report: [columns, rows] and its cells, 0–255, rows from the top */
  cell: [number, number]; grid: number[];
  /** the sum of the weight over the frame's cells (each 0–1), held nodes left out: near 0 is an empty frame */
  total: number;
  /** the middle of the weight, frame px */
  centre: [number, number];
  /** the box holding the middle 90% of the weight on each axis, frame px [x, y, w, h] */
  box: [number, number, number, number];
  /** the share in each third, left to right and top to bottom */
  thirds: { x: [number, number, number]; y: [number, number, number] };
  /** the share of the frame's cells with weight above 0.12 */
  covered: number;
  /** the share of the weight in cells no node owns (shadows, lines, glows, the kit's 2D layers) */
  loose: number;
  /** the share of the frame's cells no node owns that moved since the moment before (a glow spreading, a shadow passing) */
  looseMove?: number;
}

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
/** An RGBA picture's cells as CIE Lab, three floats a cell. */
function labOf(d: Uint8ClampedArray, n: number): Float32Array {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = lin(d[i * 4]), g = lin(d[i * 4 + 1]), b = lin(d[i * 4 + 2]);
    const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    out[i * 3] = 116 * Y - 16; out[i * 3 + 1] = 500 * (X - Y); out[i * 3 + 2] = 200 * (Y - Z);
  }
  return out;
}
/** A canvas brought down to w × h and read. */
function cells(src: HTMLCanvasElement, w: number, h: number): Uint8ClampedArray {
  const k = document.createElement('canvas'); k.width = w; k.height = h;
  const c = k.getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(src, 0, 0, w, h);
  return c.getImageData(0, 0, w, h).data;
}
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const dE = (a: Float32Array, b: Float32Array, i: number) => Math.hypot(a[i * 3] - b[i * 3], a[i * 3 + 1] - b[i * 3 + 1], a[i * 3 + 2] - b[i * 3 + 2]);
const chroma = (a: Float32Array, i: number) => Math.hypot(a[i * 3 + 1], a[i * 3 + 2]);

/**
 * The attention map of a drawn frame: `pic` the frame, `plate` the same view with no node in it, `earlier` the frame a
 * moment before (motion; null leaves motion out), `own` its owner map (whose cells are whose), `frame` the frame in
 * frame px (what its boxes are measured in). Sets each node's
 * `weight` (its share of the weight, held nodes' cells left out of the total) and `sig` (what shows of it, as a 4 × 4
 * grid of mean Lab, to tell whether it changed between two frames).
 */
export function attentionOf(pic: HTMLCanvasElement, plate: HTMLCanvasElement, earlier: HTMLCanvasElement | null, own: OwnMap, frame: [number, number]): Attention {
  const [gw, gh] = own.frame.grid, n = gw * gh, [FW, FH] = frame;
  const P = labOf(cells(pic, gw, gh), n), Q = labOf(cells(plate, gw, gh), n), E = earlier ? labOf(cells(earlier, gw, gh), n) : null;
  const A = new Float32Array(n);
  // motion: what changed since the moment before, less the frame's median (the camera's own travel moves everything)
  let mot: Float32Array | null = null;
  if (E) {
    mot = new Float32Array(n);
    for (let i = 0; i < n; i++) mot[i] = clamp01(dE(P, E, i) / 25);
    const sorted = Float32Array.from(mot).sort(), med = sorted[Math.floor(n / 2)];
    for (let i = 0; i < n; i++) mot[i] = Math.max(0, mot[i] - med);
  }
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const i = y * gw + x;
    let ink = clamp01(dE(P, Q, i) / 40); if (ink < 0.09) ink = 0;
    const col = clamp01((chroma(P, i) - chroma(Q, i)) / 30);
    let det = 0;
    if (ink > 0) { const L = (j: number) => P[j * 3], gx = (x + 1 < gw ? L(i + 1) : L(i)) - (x > 0 ? L(i - 1) : L(i)), gy = (y + 1 < gh ? L(i + gw) : L(i)) - (y > 0 ? L(i - gw) : L(i)); det = clamp01(Math.hypot(gx, gy) / 2 / 12); }
    A[i] = mot ? 0.35 * ink + 0.2 * col + 0.15 * det + 0.3 * mot[i] : 0.5 * ink + 0.3 * col + 0.2 * det;
  }
  // the composition leaves the held nodes out (the status tag is not part of it)
  let total = 0, sx = 0, sy = 0, loose = 0, cov = 0, live = 0;
  const colm = new Float64Array(gw), rowm = new Float64Array(gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const i = y * gw + x; if (own.held[i]) continue;
    const a = A[i]; live++;
    total += a; sx += a * (x + 0.5); sy += a * (y + 0.5); colm[x] += a; rowm[y] += a;
    if (!own.owner[i]) loose += a;
    if (a > 0.12) cov++;
  }
  const q = (v: Float64Array, p: number) => { const sum = v.reduce((s, x) => s + x, 0); let acc = 0; for (let i = 0; i < v.length; i++) { acc += v[i]; if (acc >= p * sum) return i; } return v.length - 1; };
  const third = (v: Float64Array) => { const L = v.length, a = v.slice(0, Math.floor(L / 3)).reduce((s, x) => s + x, 0), b = v.slice(Math.floor(L / 3), Math.floor(2 * L / 3)).reduce((s, x) => s + x, 0), c = v.slice(Math.floor(2 * L / 3)).reduce((s, x) => s + x, 0), t = a + b + c || 1; return [a / t, b / t, c / t].map(r => Math.round(r * 1000) / 1000) as [number, number, number]; };
  const kx = FW / gw, ky = FH / gh, x0 = q(colm, 0.05), x1 = q(colm, 0.95), y0 = q(rowm, 0.05), y1 = q(rowm, 0.95);
  // each node's share, what of it moved since the moment before (a change a viewer sees), and what shows of it as a small grid of colour
  const sums = new Float64Array(own.frame.nodes.length + 1), moved = new Float64Array(own.frame.nodes.length + 1);
  for (let i = 0; i < n; i++) { sums[own.owner[i]] += A[i]; if (mot && mot[i] >= .3) moved[own.owner[i]]++; }
  if (mot) own.frame.nodes.forEach((node, j) => { node.move = Math.round(moved[j + 1] / n * 10000) / 10000; });
  const looseMove = mot ? Math.round(moved[0] / n * 10000) / 10000 : undefined;
  own.frame.nodes.forEach((node, j) => {
    node.weight = total > 0 ? Math.round(sums[j + 1] / total * 1000) / 1000 : 0;
    const b = node.seenBox; if (!b) return;
    const bx0 = Math.max(0, Math.floor(b[0] / kx)), by0 = Math.max(0, Math.floor(b[1] / ky)), bw = Math.max(1, Math.ceil(b[2] / kx)), bh = Math.max(1, Math.ceil(b[3] / ky));
    const acc = new Float64Array(16 * 4);
    for (let y = by0; y < Math.min(gh, by0 + bh); y++) for (let x = bx0; x < Math.min(gw, bx0 + bw); x++) {
      const i = y * gw + x; if (own.owner[i] !== j + 1) continue;
      const s = Math.min(3, Math.floor((y - by0) / bh * 4)) * 4 + Math.min(3, Math.floor((x - bx0) / bw * 4));
      acc[s * 4] += P[i * 3]; acc[s * 4 + 1] += P[i * 3 + 1]; acc[s * 4 + 2] += P[i * 3 + 2]; acc[s * 4 + 3]++;
    }
    const sig: number[] = [];
    for (let s = 0; s < 16; s++) { const c = acc[s * 4 + 3]; sig.push(c ? Math.round(acc[s * 4] / c) : -1, c ? Math.round(acc[s * 4 + 1] / c) : 0, c ? Math.round(acc[s * 4 + 2] / c) : 0); }
    node.sig = sig;
  });
  // the map, coarse: 64 cells across (the held nodes left out, as from the composition)
  const cw = 64, ch = Math.max(1, Math.round(64 * gh / gw)), grid: number[] = [];
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
    let s = 0, k = 0;
    for (let y = Math.floor(cy * gh / ch); y < Math.floor((cy + 1) * gh / ch); y++) for (let x = Math.floor(cx * gw / cw); x < Math.floor((cx + 1) * gw / cw); x++) { if (!own.held[y * gw + x]) s += A[y * gw + x]; k++; }
    grid.push(k ? Math.round(s / k * 255) : 0);
  }
  return {
    cell: [cw, ch], grid, total: Math.round(total * 10) / 10,
    centre: total > 0 ? [Math.round(sx / total * kx), Math.round(sy / total * ky)] : [FW / 2, FH / 2],
    box: [Math.round(x0 * kx), Math.round(y0 * ky), Math.round((x1 - x0 + 1) * kx), Math.round((y1 - y0 + 1) * ky)],
    thirds: { x: third(colm), y: third(rowm) },
    covered: live ? Math.round(cov / live * 1000) / 1000 : 0,
    loose: total > 0 ? Math.round(loose / total * 1000) / 1000 : 0,
    ...(looseMove !== undefined && { looseMove }),
  };
}
