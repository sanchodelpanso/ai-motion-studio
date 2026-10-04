// Comparing a candidate frame with its reference: exact counts first (a match is "exact" only when no byte differs),
// then how far off the rest is, then structural similarity. Regions and masks come from the reference, so a thing
// missing from the candidate still counts against it.
export type Rect = [number, number, number, number];

export interface Stats {
  pixels: number;
  /** Pixels where any channel differs at all. */
  differing: number;
  /** Pixels whose largest channel difference exceeds 2, 8 and 32 levels. */
  over2: number;
  over8: number;
  over32: number;
  maxDiff: number;
  /** Mean absolute error per channel, in 8-bit levels. */
  mae: [number, number, number];
  /** Mean SSIM of luma over 8 × 8 windows, stride 4. */
  ssim: number;
  /** Pixels more than 2 px from any edge on either side: fills, gradients and soft shadows. Target: max ≤ 1. */
  interior: { pixels: number; maxDiff: number; over1: number };
  /**
   * Edge pixels (a jump of 6+ levels to the right or below; dithered gradients and soft shadows step by 3 at most) matched both ways to the nearest edge on the other side,
   * searched out to 6 px (beyond counts as 7: missing). Target: p95 ≤ 1 px.
   */
  edges: { reference: number; candidate: number; p95: number; max: number; over1: number; componentP95: number };
}

const EDGE_STEP = 6, EDGE_SEARCH = 6, NEAR_EDGE = 2;
const edgeCache = new WeakMap<Uint8ClampedArray, Uint8Array>();

/** Pixels where the colour jumps by EDGE_STEP or more to the right or below: silhouettes (even white on near-white), strokes, glyphs. */
function edgeMap(f: Frame): Uint8Array {
  const cached = edgeCache.get(f.data);
  if (cached) return cached;
  const { data: d, width: w, height: h } = f, map = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const jump = (j: number) => Math.max(Math.abs(d[i] - d[j]), Math.abs(d[i + 1] - d[j + 1]), Math.abs(d[i + 2] - d[j + 2]));
    if ((x + 1 < w && jump(i + 4) >= EDGE_STEP) || (y + 1 < h && jump(i + w * 4) >= EDGE_STEP)) map[y * w + x] = 1;
  }
  edgeCache.set(f.data, map);
  return map;
}

/** Distance from (x, y) to the nearest set pixel of `map`, out to EDGE_SEARCH; beyond it, EDGE_SEARCH + 1. */
function nearest(map: Uint8Array, w: number, h: number, x: number, y: number) {
  let best = EDGE_SEARCH + 1;
  for (let dy = -EDGE_SEARCH; dy <= EDGE_SEARCH; dy++) {
    const yy = y + dy;
    if (yy < 0 || yy >= h) continue;
    for (let dx = -EDGE_SEARCH; dx <= EDGE_SEARCH; dx++) {
      const xx = x + dx;
      if (xx < 0 || xx >= w || !map[yy * w + xx]) continue;
      const dist = Math.hypot(dx, dy);
      if (dist < best) best = dist;
    }
  }
  return best;
}

export interface Frame { data: Uint8ClampedArray; width: number; height: number }

export function compare(ref: Frame, cand: Frame, rect: Rect = [0, 0, ref.width, ref.height], mask?: Uint8Array): Stats {
  const { width } = ref;
  const [x0, y0, w, h] = clampRect(rect, ref);
  let pixels = 0, differing = 0, over2 = 0, over8 = 0, over32 = 0, maxDiff = 0;
  const mae: [number, number, number] = [0, 0, 0];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const p = y * width + x;
    if (mask && !mask[p]) continue;
    const i = p * 4;
    const dr = Math.abs(ref.data[i] - cand.data[i]), dg = Math.abs(ref.data[i + 1] - cand.data[i + 1]), db = Math.abs(ref.data[i + 2] - cand.data[i + 2]);
    const d = Math.max(dr, dg, db);
    pixels++;
    if (d > 0) differing++;
    if (d > 2) over2++;
    if (d > 8) over8++;
    if (d > 32) over32++;
    if (d > maxDiff) maxDiff = d;
    mae[0] += dr; mae[1] += dg; mae[2] += db;
  }
  return {
    pixels, differing, over2, over8, over32, maxDiff, mae: mae.map(v => pixels ? v / pixels : 0) as [number, number, number],
    ssim: ssim(ref, cand, [x0, y0, w, h], mask),
    ...edgeStats(ref, cand, [x0, y0, w, h], mask),
  };
}

function edgeStats(ref: Frame, cand: Frame, [x0, y0, w, h]: Rect, mask?: Uint8Array): Pick<Stats, 'interior' | 'edges'> {
  const W = ref.width, H = ref.height, re = edgeMap(ref), ce = edgeMap(cand);
  const distances: number[] = [];
  const referenceDistances = new Map<number, number>(), candidateDistances = new Map<number, number>();
  let refCount = 0, candCount = 0, interiorPixels = 0, interiorMax = 0, interiorOver1 = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const p = y * W + x;
    if (mask && !mask[p]) continue;
    if (re[p]) { refCount++; const d = nearest(ce, W, H, x, y); distances.push(d); referenceDistances.set(p, d); }
    if (ce[p]) { candCount++; const d = nearest(re, W, H, x, y); distances.push(d); candidateDistances.set(p, d); }
    let near = false;
    for (let dy = -NEAR_EDGE; dy <= NEAR_EDGE && !near; dy++) for (let dx = -NEAR_EDGE; dx <= NEAR_EDGE; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && (re[yy * W + xx] || ce[yy * W + xx])) { near = true; break; }
    }
    if (near) continue;
    const i = p * 4;
    const d = Math.max(Math.abs(ref.data[i] - cand.data[i]), Math.abs(ref.data[i + 1] - cand.data[i + 1]), Math.abs(ref.data[i + 2] - cand.data[i + 2]));
    interiorPixels++;
    if (d > interiorMax) interiorMax = d;
    if (d > 1) interiorOver1++;
  }
  distances.sort((a, b) => a - b);
  return {
    interior: { pixels: interiorPixels, maxDiff: interiorMax, over1: interiorOver1 },
    edges: {
      reference: refCount, candidate: candCount,
      p95: distances.length ? distances[Math.min(distances.length - 1, Math.floor(distances.length * 0.95))] : 0,
      max: distances.length ? distances[distances.length - 1] : 0,
      over1: distances.filter(d => d > 1).length,
      componentP95: Math.max(componentP95(referenceDistances, W, H), componentP95(candidateDistances, W, H)),
    },
  };
}

/** Worst p95 of any connected edge component, so large matching shapes cannot hide a missing small glyph. */
function componentP95(remaining: Map<number, number>, width: number, height: number): number {
  let worst = 0;
  while (remaining.size) {
    const first = remaining.keys().next().value!;
    const stack = [first], values = [remaining.get(first)!];
    remaining.delete(first);
    while (stack.length) {
      const p = stack.pop()!, x = p % width, y = Math.floor(p / width);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
        const q = yy * width + xx, d = remaining.get(q);
        if (d === undefined) continue;
        remaining.delete(q); values.push(d); stack.push(q);
      }
    }
    values.sort((a, b) => a - b);
    worst = Math.max(worst, values[Math.min(values.length - 1, Math.floor(values.length * 0.95))]);
  }
  return worst;
}

/** The interior pixels (away from every edge) that differ most, for finding what breaks the interior target. */
export function worstInterior(ref: Frame, cand: Frame, limit = 20) {
  const W = ref.width, H = ref.height, re = edgeMap(ref), ce = edgeMap(cand);
  const out: { x: number; y: number; d: number; reference: number[]; candidate: number[] }[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const d = Math.max(Math.abs(ref.data[i] - cand.data[i]), Math.abs(ref.data[i + 1] - cand.data[i + 1]), Math.abs(ref.data[i + 2] - cand.data[i + 2]));
    if (d <= 1) continue;
    let near = false;
    for (let dy = -NEAR_EDGE; dy <= NEAR_EDGE && !near; dy++) for (let dx = -NEAR_EDGE; dx <= NEAR_EDGE; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && (re[yy * W + xx] || ce[yy * W + xx])) { near = true; break; }
    }
    if (!near) out.push({ x, y, d, reference: [ref.data[i], ref.data[i + 1], ref.data[i + 2]], candidate: [cand.data[i], cand.data[i + 1], cand.data[i + 2]] });
  }
  return { count: out.length, worst: out.sort((a, b) => b.d - a.d).slice(0, limit) };
}

/** Pixel differences ≤1 already meet the colour tolerance; threshold-only edge changes must not fail them. */
export const meetsTargets = (s: Stats) => s.pixels > 0 && (s.maxDiff <= 1 || (s.interior.maxDiff <= 1 && s.edges.p95 <= 1 && s.edges.componentP95 <= 1));

/** The same decision for the interactive lab and reports: every declared region is required. */
export function comparisonStatus(whole: Stats, regions: Record<string, Stats> = {}, object?: Stats): 'exact' | 'within-targets' | 'outside-targets' {
  const required = [whole, ...Object.values(regions), ...(object && object.pixels > 0 ? [object] : [])];
  if (required.some(s => s.pixels === 0)) return 'outside-targets';
  if (required.every(s => s.differing === 0)) return 'exact';
  return required.every(meetsTargets) ? 'within-targets' : 'outside-targets';
}

function clampRect([x, y, w, h]: Rect, f: Frame): Rect {
  const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
  return [x0, y0, Math.max(0, Math.min(f.width, Math.ceil(x + w)) - x0), Math.max(0, Math.min(f.height, Math.ceil(y + h)) - y0)];
}

const luma = (d: Uint8ClampedArray, i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

function ssim(a: Frame, b: Frame, [x0, y0, w, h]: Rect, mask?: Uint8Array) {
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2, N = 8;
  let sum = 0, n = 0;
  for (let y = y0; y + N <= y0 + h; y += 4) for (let x = x0; x + N <= x0 + w; x += 4) {
    if (mask && !mask[(y + N / 2) * a.width + x + N / 2]) continue;
    let ma = 0, mb = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = ((y + j) * a.width + x + i) * 4; ma += luma(a.data, k); mb += luma(b.data, k); }
    ma /= N * N; mb /= N * N;
    let va = 0, vb = 0, cov = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = ((y + j) * a.width + x + i) * 4, da = luma(a.data, k) - ma, db = luma(b.data, k) - mb;
      va += da * da; vb += db * db; cov += da * db;
    }
    va /= N * N - 1; vb /= N * N - 1; cov /= N * N - 1;
    sum += ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
    n++;
  }
  return n ? sum / n : 1;
}

/** Pixels the reference draws something at: anything that is not its plain background colour. */
export function objectMask(ref: Frame, background: string): Uint8Array {
  const n = parseInt(background.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const mask = new Uint8Array(ref.width * ref.height);
  for (let p = 0; p < mask.length; p++) {
    const i = p * 4;
    if (ref.data[i] !== r || ref.data[i + 1] !== g || ref.data[i + 2] !== b) mask[p] = 1;
  }
  return mask;
}

/** Absolute difference, amplified 8 times, on black. */
export function diffImage(ref: Frame, cand: Frame): Frame {
  const out = new Uint8ClampedArray(ref.data.length);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = Math.abs(ref.data[i] - cand.data[i]) * 8;
    out[i + 1] = Math.abs(ref.data[i + 1] - cand.data[i + 1]) * 8;
    out[i + 2] = Math.abs(ref.data[i + 2] - cand.data[i + 2]) * 8;
    out[i + 3] = 255;
  }
  return { data: out, width: ref.width, height: ref.height };
}

/** The reference faded to grey, with every pixel off by more than 2 levels in red (brighter for larger errors). */
export function heatImage(ref: Frame, cand: Frame): Frame {
  const out = new Uint8ClampedArray(ref.data.length);
  for (let i = 0; i < out.length; i += 4) {
    const y = luma(ref.data, i) * 0.35 + 160;
    const d = Math.max(Math.abs(ref.data[i] - cand.data[i]), Math.abs(ref.data[i + 1] - cand.data[i + 1]), Math.abs(ref.data[i + 2] - cand.data[i + 2]));
    if (d > 2) { const k = Math.min(1, 0.35 + d / 48); out[i] = 230; out[i + 1] = y * (1 - k); out[i + 2] = y * (1 - k); }
    else if (d > 0) { out[i] = y; out[i + 1] = y * 0.9; out[i + 2] = y * 0.6; }
    else { out[i] = out[i + 1] = out[i + 2] = y; }
    out[i + 3] = 255;
  }
  return { data: out, width: ref.width, height: ref.height };
}
