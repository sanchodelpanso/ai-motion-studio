// The Editor timeline's arithmetic, kept apart from drawing so it can be tested: zoom, the ruler, frame timecodes,
// waveform columns and the edit points (docs/editor-implementation-plan.md, ED-08).
import { DEFAULT_FPS, type StoryboardDoc } from '../storyboard/types.ts';

/** Zoomed all the way in, a frame is this wide: room for its picture whole on the Frames lane, and a gap. */
export const MAX_PX_PER_FRAME = 96;
export const maxZoom = (fps = DEFAULT_FPS) => fps * MAX_PX_PER_FRAME;
/** Zoomed all the way out, the whole video fits the width. */
export const fitZoom = (width: number, duration: number) => Math.max(1e-6, width) / Math.max(duration, 1e-3);
export const clampZoom = (pps: number, width: number, duration: number, fps = DEFAULT_FPS) => Math.min(Math.max(maxZoom(fps), fitZoom(width, duration)), Math.max(fitZoom(width, duration), pps));
/** The scroll that keeps time `t` at `x` pixels from the timeline's left edge, at a zoom of `pps` pixels a second. */
export const scrollFor = (t: number, x: number, pps: number) => Math.max(0, t * pps - x);
/** The zoom slider runs on a log scale from fit (0) to frame level (1). */
export const zoomFromSlider = (v: number, fit: number, fps = DEFAULT_FPS) => fit * (Math.max(maxZoom(fps), fit) / fit) ** Math.min(1, Math.max(0, v));
export const sliderFromZoom = (pps: number, fit: number, fps = DEFAULT_FPS) => maxZoom(fps) <= fit ? 0 : Math.log(pps / fit) / Math.log(maxZoom(fps) / fit);

/** The frames each picture on the Frames lane stands for, smallest first: whole frames, then runs that keep their start frames as the zoom changes. */
const STRIP_STEPS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072, 4096, 6144, 8192, 12288, 16384];
/**
 * How many frames each picture on the Frames lane stands for at a zoom of `pps`, from its first: the fewest whose
 * stretch is at least `room` px wide (a picture's width and a gap), so 1 once a frame is that wide: every frame its own.
 */
export function stripStep(pps: number, room: number, fps = DEFAULT_FPS): number {
  return STRIP_STEPS.find(n => n / fps * pps >= room) ?? STRIP_STEPS[STRIP_STEPS.length - 1];
}
/** The frame a time is in: the one that starts at or before it (a hair before a frame's start counts as that frame). */
export const frameAt = (t: number, fps = DEFAULT_FPS) => Math.max(0, Math.floor(t * fps + 1e-6));

const SECOND_STEPS: [number, number][] = [[1, 10], [2, 4], [5, 5], [10, 10], [15, 3], [30, 6], [60, 6], [120, 4], [300, 5], [600, 6], [1800, 6]];
/** Steps of whole frames that divide a second evenly, so the labels land on every second too: 1 2 3 4 6 8 12 at 24 fps. */
const frameSteps = (fps: number) => Array.from({ length: fps - 1 }, (_, k) => k + 1).filter(f => fps % f === 0);
/**
 * The ruler's labelled step and its finer ticks, the smallest step whose labels are at least `room` pixels apart:
 * whole frames when zoomed in, then seconds, then minutes.
 */
export function rulerStep(pps: number, room = 72, fps = DEFAULT_FPS): { step: number; minor: number; frames: boolean } {
  for (const f of frameSteps(fps)) if (f / fps * pps >= room) return { step: f / fps, minor: 1 / fps, frames: true };
  for (const [s, parts] of SECOND_STEPS) if (s * pps >= room) return { step: s, minor: s / parts, frames: false };
  return { step: 3600, minor: 600, frames: false };
}

/** m:ss, or m:ss:ff with the frame in the second when frames matter. */
export function frameTimecode(t: number, frames: boolean, fps = DEFAULT_FPS) {
  const whole = Math.round(t * fps), s = Math.floor(whole / fps), f = whole - s * fps;
  const base = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return frames ? `${base}:${String(f).padStart(2, '0')}` : base;
}

/** The nearest frame to `t`, moved by `frames`. */
export const stepFrames = (t: number, frames: number, fps = DEFAULT_FPS) => (Math.round(t * fps) + frames) / fps;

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

/** The moments ↑ and ↓ go to: the cuts between scenes, the markers, and the start and end of the video. */
export function editPoints(doc: StoryboardDoc): number[] {
  return [...new Set([0, ...doc.scenes.map(s => s.start), ...(doc.edit?.markers ?? []).map(m => m.t).filter(t => t <= doc.duration), doc.duration])].sort((a, b) => a - b);
}
export const nextEditPoint = (points: number[], t: number, direction: 1 | -1) =>
  direction > 0 ? points.find(p => p > t + 1e-3) ?? points[points.length - 1] : [...points].reverse().find(p => p < t - 1e-3) ?? points[0];
