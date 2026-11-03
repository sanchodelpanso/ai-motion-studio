// What moves on screen along the cut: each drawn scene sampled a few times a second (src/editor/useMotion.ts), how
// much of the frame changed between samples, and from that the stretches where nothing moves, where something does,
// and where a lot changes at once: the timeline's Motion lane. A still stretch can be cut from either end; what
// is cut is the silence under it (the layout's and the pauses inside sentences), never speech, so the voice and the
// picture stay together.
import type { StoryboardDoc } from '../storyboard/types.ts';
import { clipParts, type LayoutSilence } from './cut.ts';
import type { EditOp } from './ops.ts';
import type { Program } from './program.ts';

/** Samples a second. */
export const MOTION_RATE = 4;
/** A scene's motion: per interval between samples, the thousandths of the frame that changed (up to 255). */
export interface SceneMotion { scene: string; start: number; end: number; levels: Uint8Array }
export type MotionKind = 'still' | 'moving' | 'busy';
/** A stretch of one scene: `level` is the mean share of the frame changing between samples (0…1). */
export interface MotionSpan { scene: string; start: number; end: number; kind: MotionKind; level: number }

/** Under this (thousandths of the frame) nothing is taken to move: a few pixels of anti-aliasing. */
const STILL = 3;
/** From this on, a lot changes at once: about a tenth of the frame in a quarter second. */
const BUSY = 100;
/** A still stretch shorter than this is a breath within the motion; a busy one shorter than this is a moment of it. */
const MIN_STILL = 0.75, MIN_BUSY = 1;
/** A still stretch this long or longer is worth looking at. */
export const LONG_STILL = 3;

const kindOf = (v: number): MotionKind => v < STILL ? 'still' : v >= BUSY ? 'busy' : 'moving';

/**
 * A scene drawn from its motion graph (docs/motion-graph-plan.md, MG-12): what moves is known from its clips, not
 * measured. Each sample interval is moving while a clip runs in it and busy while three or more do, so its still
 * stretches are exact. (Its components' own idle motion, on the ambient clock, is not counted.)
 */
export function clipMotion(scene: string, start: number, end: number, windows: Iterable<[number, number]>): SceneMotion {
  const n = Math.max(1, Math.round((end - start) * MOTION_RATE)), levels = new Uint8Array(n), ws = [...windows].filter(([a, b]) => b > a);
  for (let k = 0; k < n; k++) {
    const a = k / MOTION_RATE, b = (k + 1) / MOTION_RATE, running = ws.filter(([x, y]) => x < b && y > a).length;
    levels[k] = running === 0 ? 0 : running >= 3 ? BUSY + 20 : 40;
  }
  return { scene, start, end, levels };
}

/** The stretches of each scene, in order: still, moving or busy, short ones folded into what is around them. */
export function motionSpans(scenes: SceneMotion[]): MotionSpan[] {
  const out: MotionSpan[] = [];
  for (const m of scenes) {
    const n = m.levels.length;
    if (!n) continue;
    const step = (m.end - m.start) / n;
    type Run = { kind: MotionKind; from: number; to: number; sum: number };
    let runs: Run[] = [];
    for (let k = 0; k < n; k++) {
      const v = m.levels[k], kind = kindOf(v), last = runs.at(-1);
      if (last && last.kind === kind) { last.to = k + 1; last.sum += v; } else runs.push({ kind, from: k, to: k + 1, sum: v });
    }
    // Short still stretches are part of the motion around them, and short busy ones too.
    const fold = (kind: MotionKind, min: number) => {
      for (const r of runs) if (r.kind === kind && (r.to - r.from) * step < min && runs.length > 1) r.kind = 'moving';
      const merged: Run[] = [];
      for (const r of runs) { const last = merged.at(-1); if (last && last.kind === r.kind) { last.to = r.to; last.sum += r.sum; } else merged.push({ ...r }); }
      runs = merged;
    };
    fold('busy', MIN_BUSY);
    fold('still', MIN_STILL);
    for (const r of runs) out.push({ scene: m.scene, start: m.start + r.from * step, end: m.start + r.to * step, kind: r.kind, level: r.sum / (r.to - r.from) / 1000 });
  }
  return out;
}

/** The shortest a silence is cut to: between sentences, so they never run into each other; before the first, none. */
const FLOOR: Record<LayoutSilence['kind'] | 'phrase', number> = { lead: 0, breath: 0.12, pause: 0.12, tail: 0.15, phrase: 0.12 };
const ms3 = (n: number) => Math.round(n * 1000) / 1000;

/** How much of [a, b] lies in the still stretches. */
const stillWithin = (still: [number, number][], a: number, b: number) => still.reduce((n, [x, y]) => n + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0);

/**
 * The edits that cut the still stretches within `ranges` ([from, to] pairs that do not overlap): each silence under
 * them made shorter by as much of it as is still (down to its floor). A scene given a length is shortened by what is
 * cut from it instead, and its pauses condensed to fit. `cut` is how many seconds go; the rest of the ranges is speech
 * or motion, and stays.
 */
export function cutStill(doc: StoryboardDoc, program: Program, silences: LayoutSilence[], spans: MotionSpan[], ranges: [number, number][]): { ops: EditOp[]; cut: number; still: number } {
  const still = ranges.flatMap(([from, to]) => {
    const a = Math.min(from, to), b = Math.max(from, to);
    return spans.filter(s => s.kind === 'still' && s.end > a && s.start < b).map((s): [number, number] => [Math.max(a, s.start), Math.min(b, s.end)]);
  });
  const stillSeconds = still.reduce((n, [x, y]) => n + y - x, 0);
  const ops: EditOp[] = [], fitted = new Map<string, number>();
  let cut = 0;
  const take = (scene: string, length: number, overlap: number, floor: number) => {
    const keep = Math.max(Math.min(length, floor), length - overlap), by = length - keep;
    if (by < 0.01) return null;
    cut += by;
    if (doc.edit?.scenes?.[scene]?.duration !== undefined) { fitted.set(scene, (fitted.get(scene) ?? 0) + by); return null; }
    return ms3(keep);
  };
  for (const g of silences) {
    const keep = take(g.scene, g.end - g.start, stillWithin(still, g.start, g.end), FLOOR[g.kind]);
    if (keep !== null) ops.push({ op: 'sceneGap', scene: g.scene, key: g.key, seconds: keep });
  }
  for (const c of program.clips) for (const g of c.gaps) {
    if (g.kind !== 'phrase') continue;
    const at = c.start + g.at, keep = take(clipParts(c.clip).scene, g.length, stillWithin(still, at, at + g.length), FLOOR.phrase);
    if (keep !== null) ops.push({ op: 'gap', clip: c.clip, anchor: g.anchor, keep });
  }
  for (const [scene, by] of fitted) {
    const s = program.scenes.find(x => x.scene === scene);
    if (s) ops.push({ op: 'scene', scene, set: { duration: ms3(Math.max(0.5, s.end - s.start - by)) } });
  }
  return { ops, cut: ms3(cut), still: ms3(stillSeconds) };
}
