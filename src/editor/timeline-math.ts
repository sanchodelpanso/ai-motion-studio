// The Editor timeline's arithmetic, kept apart from drawing so it can be tested: zoom, the ruler, frame timecodes,
// waveform columns and the gaps the layout leaves between voice clips (docs/editor-implementation-plan.md, ED-08).
import { isPause, type StoryboardDoc } from '../storyboard/types.ts';
import type { Program } from './program.ts';

/** The frame grid the Editor steps and labels by: the export's default rate. */
export const EDIT_FPS = 30;
/** Zoomed all the way in, a frame is this wide. */
export const MAX_PX_PER_FRAME = 60;
export const maxZoom = (fps = EDIT_FPS) => fps * MAX_PX_PER_FRAME;
/** Zoomed all the way out, the whole video fits the width. */
export const fitZoom = (width: number, duration: number) => Math.max(1e-6, width) / Math.max(duration, 1e-3);
export const clampZoom = (pps: number, width: number, duration: number) => Math.min(Math.max(maxZoom(), fitZoom(width, duration)), Math.max(fitZoom(width, duration), pps));
/** The scroll that keeps time `t` at `x` pixels from the timeline's left edge, at a zoom of `pps` pixels a second. */
export const scrollFor = (t: number, x: number, pps: number) => Math.max(0, t * pps - x);
/** The zoom slider runs on a log scale from fit (0) to frame level (1). */
export const zoomFromSlider = (v: number, fit: number) => fit * (Math.max(maxZoom(), fit) / fit) ** Math.min(1, Math.max(0, v));
export const sliderFromZoom = (pps: number, fit: number) => maxZoom() <= fit ? 0 : Math.log(pps / fit) / Math.log(maxZoom() / fit);

const SECOND_STEPS: [number, number][] = [[1, 10], [2, 4], [5, 5], [10, 10], [15, 3], [30, 6], [60, 6], [120, 4], [300, 5], [600, 6], [1800, 6]];
const FRAME_STEPS = [1, 2, 5, 10, 15];
/**
 * The ruler's labelled step and its finer ticks, the smallest step whose labels are at least `room` pixels apart:
 * whole frames when zoomed in, then seconds, then minutes.
 */
export function rulerStep(pps: number, room = 72, fps = EDIT_FPS): { step: number; minor: number; frames: boolean } {
  for (const f of FRAME_STEPS) if (f / fps * pps >= room) return { step: f / fps, minor: 1 / fps, frames: true };
  for (const [s, parts] of SECOND_STEPS) if (s * pps >= room) return { step: s, minor: s / parts, frames: false };
  return { step: 3600, minor: 600, frames: false };
}

/** m:ss, or m:ss:ff with the frame in the second when frames matter. */
export function frameTimecode(t: number, frames: boolean, fps = EDIT_FPS) {
  const whole = Math.round(t * fps), s = Math.floor(whole / fps), f = whole - s * fps;
  const base = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return frames ? `${base}:${String(f).padStart(2, '0')}` : base;
}

/** The nearest frame to `t`, moved by `frames`. */
export const stepFrames = (t: number, frames: number, fps = EDIT_FPS) => (Math.round(t * fps) + frames) / fps;

/**
 * The quietest and loudest sample (−1…1) of the audio between `from` and `to` seconds, from a level of min/max pairs
 * of `bucket` samples at `rate`; null outside the audio.
 */
export function columnPeaks(pairs: Int8Array, bucket: number, rate: number, from: number, to: number): [number, number] | null {
  const n = pairs.length >> 1, a = Math.floor(from * rate / bucket), b = Math.max(a, Math.ceil(to * rate / bucket) - 1);
  if (b < 0 || a >= n) return null;
  let lo = 0, hi = 0;
  for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) { if (pairs[2 * i] < lo) lo = pairs[2 * i]; if (pairs[2 * i + 1] > hi) hi = pairs[2 * i + 1]; }
  return [lo / 127, hi / 127];
}

/**
 * The silences the layout leaves between one voice clip and the next: a written pause (`pause`), the short
 * breath between sentences (`breath`), or the end of a scene and the start of the next (`cut`).
 */
export interface LayoutGap { start: number; end: number; kind: 'pause' | 'breath' | 'cut' }
export function layoutGaps(doc: StoryboardDoc, program: Program): LayoutGap[] {
  const pieces = [...program.voice].sort((a, b) => a.start - b.start), gaps: LayoutGap[] = [];
  const where = (clip: string) => { const [scene, part] = clip.split('__'); return part === undefined ? { scene: '', part: clip } : { scene, part }; };
  for (let i = 1; i < pieces.length; i++) {
    const a = pieces[i - 1], b = pieces[i], start = a.start + a.srcOut - a.srcIn, end = b.start;
    if (end - start < 0.02) continue;
    const pa = where(a.clip), pb = where(b.clip);
    let kind: LayoutGap['kind'] = pa.scene !== pb.scene ? 'cut' : 'breath';
    if (kind === 'breath') {
      const narration = doc.scenes.find(s => s.id === pa.scene)?.narration ?? [];
      const from = narration.findIndex(n => n.id === pa.part), to = narration.findIndex(n => n.id === pb.part);
      if (from >= 0 && to > from && narration.slice(from + 1, to).some(isPause)) kind = 'pause';
    }
    gaps.push({ start: Math.round(start * 1000) / 1000, end: Math.round(end * 1000) / 1000, kind });
  }
  return gaps;
}

/** The moments ↑ and ↓ go to: the cuts between scenes, and the start and end of the video. */
export function editPoints(doc: StoryboardDoc): number[] {
  return [...new Set([0, ...doc.scenes.map(s => s.start), doc.duration])].sort((a, b) => a - b);
}
export const nextEditPoint = (points: number[], t: number, direction: 1 | -1) =>
  direction > 0 ? points.find(p => p > t + 1e-3) ?? points[points.length - 1] : [...points].reverse().find(p => p < t - 1e-3) ?? points[0];
