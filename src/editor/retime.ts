// Animations moved or played longer by hand: a moving stretch on the Motion lane dragged (or its edges dragged out)
// into the still time beside it. The scene's own time is remapped before its drawing's clock (SceneEdit.retime, read
// in visualTime), so what moved from `from` to `to` now plays from `start` to `end`; the still frames it takes over
// showed the same picture anyway. Moved later, it holds its first frame (the still before it) until it starts; moved
// earlier, its last frame (the still after it) from where it ends. Either side the scene plays as laid out, jumping
// over the still time it took. Its narration and its length stay as they are.
import { mapTime } from '../storyboard/voice-timing.ts';

/**
 * [scene seconds as played, scene seconds as laid out] points, rising in both. Two points at one time are a jump: the
 * first is where the time before arrives, the second where the time after leaves (mapTime reads them so).
 */
export type RetimePoints = [number, number][];

const ms3 = (n: number) => Math.round(n * 1000) / 1000;
const EPS = 5e-4;

/** The value a map arrives at by `x` from below. */
function before(points: RetimePoints, x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [a, p] = points[i - 1], [b, q] = points[i];
    if (x <= b) return b > a ? p + (q - p) * (x - a) / (b - a) : q;
  }
  return points.at(-1)![1];
}
/** The value a map leaves `x` with, going up. */
function after(points: RetimePoints, x: number): number {
  if (x >= points.at(-1)![0]) return points.at(-1)![1];
  for (let i = points.length - 1; i > 0; i--) {
    const [a, p] = points[i - 1], [b, q] = points[i];
    if (x >= a) return b > a ? p + (q - p) * (x - a) / (b - a) : p;
  }
  return points[0][1];
}

/**
 * A scene `d` seconds long, retimed by `old` (or not at all), with what plays from `from` to `to` now playing from
 * `start` to `end` (all as played now: the Motion lane measures the scene with `old` applied). Undefined when the
 * result is the scene as laid out.
 */
export function retimeMotion(old: RetimePoints | undefined, d: number, from: number, to: number, start: number, end: number): RetimePoints | undefined {
  // On the millisecond grid the points are kept on, so a jump's time is the time the points are read at.
  [d, from, to, start, end] = [d, from, to, start, end].map(ms3);
  // New time as played → time as played before this drag: as it was up to where the motion was or now is (whichever
  // first), holding its first frame until it starts, the motion over [start, end], its last frame until it was due to
  // end, then back onto the time as it was.
  const first = Math.min(start, from), last = Math.max(end, to);
  const g: RetimePoints = [[0, 0], [first, first], [start, from], [end, to], [last, last], [d, d]];
  const f = old ?? [[0, 0], [d, d]];
  const ts = [...new Set([...g.map(([t]) => t), ...f.map(([x]) => mapTime(x, g.map(([a, b]): [number, number] => [b, a])))].map(ms3))]
    .filter(t => t >= 0 && t <= d).sort((a, b) => a - b);
  const points: RetimePoints = [];
  for (const t of ts) {
    const left = ms3(before(f, before(g, t))), right = ms3(after(f, after(g, t)));
    points.push([t, left]);
    if (Math.abs(right - left) > EPS) points.push([t, right]);
  }
  // A point on the line through its neighbours says nothing (a jump's two points always stay).
  const kept = points.filter((p, i) => {
    const a = points[i - 1], b = points[i + 1];
    if (!a || !b || a[0] === p[0] || b[0] === p[0]) return true;
    return Math.abs(a[1] + (b[1] - a[1]) * (p[0] - a[0]) / (b[0] - a[0]) - p[1]) > EPS;
  });
  return kept.every(([t, y]) => Math.abs(t - y) < EPS) ? undefined : kept;
}
