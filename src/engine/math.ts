import type { EaseName } from './registry.ts';
import { SPRING_PRESETS, springEase } from './spring.ts';

export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const c1 = 1.70158, c2 = c1 * 1.525, c3 = c1 + 1;
function outBounce(t: number) {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}

export const EASING: Record<EaseName, (t: number) => number> = {
  linear: t => t,
  inQuad: t => t * t,
  outQuad: t => 1 - (1 - t) * (1 - t),
  inOutQuad: t => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
  inCubic: t => t ** 3,
  outCubic: t => 1 - (1 - t) ** 3,
  inOutCubic: t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: t => 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2,
  inOutBack: t => t < 0.5 ? ((2 * t) ** 2 * ((c2 + 1) * 2 * t - c2)) / 2 : ((2 * t - 2) ** 2 * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2,
  outBounce,
  outElastic: t => t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
  // A physical spring fitted to the step's duration: it settles exactly as the step ends.
  springSmooth: t => springEase(t, SPRING_PRESETS.smooth),
  springSnappy: t => springEase(t, SPRING_PRESETS.snappy),
  springBouncy: t => springEase(t, SPRING_PRESETS.bouncy),
};

export const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function parseHex(hex: string): [number, number, number] {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(a: string, b: string, t: number) {
  const [r1, g1, b1] = parseHex(a), [r2, g2, b2] = parseHex(b);
  const to = (x: number) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0');
  return `#${to(lerp(r1, r2, t))}${to(lerp(g1, g2, t))}${to(lerp(b1, b2, t))}`;
}

export function isVec(v: unknown, n: number): v is number[] {
  return Array.isArray(v) && v.length === n && v.every(x => typeof x === 'number' && Number.isFinite(x));
}

export function isPoints(v: unknown, n: 2 | 3): v is number[][] {
  return Array.isArray(v) && v.every(point => isVec(point, n));
}

export const MAX_FACE_INDICES = 32;

export function isFaces(v: unknown): v is number[][] {
  return Array.isArray(v) && v.every(face =>
    Array.isArray(face) && face.length >= 3 && face.length <= MAX_FACE_INDICES && face.every(i => Number.isInteger(i) && i >= 0));
}

/** Signed area of the closed polygon, positive when the points run counter-clockwise. */
export function polygonArea(points: number[][]) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum / 2;
}

export function insidePolygon(point: number[], polygon: number[][]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > point[1]) !== (yj > point[1]) && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The first pair of non-neighbouring edges of a closed outline that cross, as their start indices. */
export function selfCrossing(points: number[][]): [number, number] | null {
  const n = points.length;
  const side = (a: number[], b: number[], c: number[]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // the closing edge neighbours the first one
      const [a, b, c, d] = [points[i], points[(i + 1) % n], points[j], points[(j + 1) % n]];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return [i, j];
    }
  }
  return null;
}

export const round = (n: number, digits = 3) => Math.round(n * 10 ** digits) / 10 ** digits;

/** A mosaic cell, [row, col], counted from the top left. */
export const isCell = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(x => Number.isInteger(x) && x >= 0);
