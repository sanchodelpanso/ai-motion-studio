// How loud each piece of the cut is at any moment: its fades, and the music lowered under the voice
// (docs/editor-implementation-plan.md, ED-09, ED-10). The page's player schedules these values and the export's
// mixdown multiplies by them, one function for both, so what is heard while editing is what the video carries.
import type { DuckSettings } from '../storyboard/types.ts';
import type { Program } from './program.ts';

/** Every cut inside a clip, and every trim into speech, fades out and in over this long, so it never clicks. */
export const MICRO_FADE = 0.005;

/** Voice and effects fade in a straight line; music in equal power, so a crossfade keeps its loudness. */
export type FadeShape = 'linear' | 'power';
const shape = (x: number, s: FadeShape) => { const c = Math.min(1, Math.max(0, x)); return s === 'power' ? Math.sin(c * Math.PI / 2) : c; };

/** A piece's fade at time `t` (0…1), from its fade-in at `start` and fade-out at `end`. */
export function fadeAt(t: number, start: number, end: number, fadeIn: number, fadeOut: number, s: FadeShape): number {
  let g = 1;
  if (fadeIn > 0 && t < start + fadeIn) g *= shape((t - start) / fadeIn, s);
  if (fadeOut > 0 && t > end - fadeOut) g *= shape((end - t) / fadeOut, s);
  return t < start || t > end ? 0 : g;
}

/**
 * When the voice is speaking, as spans of the timeline: pieces closer together than the release are one span,
 * so the music does not swell up between two words.
 */
export function voiceSpans(program: Pick<Program, 'voice' | 'duck'>): [number, number][] {
  const pieces = program.voice.map(v => [v.start, v.start + v.srcOut - v.srcIn] as [number, number]).sort((a, b) => a[0] - b[0]);
  const spans: [number, number][] = [];
  for (const [a, b] of pieces) {
    const last = spans.at(-1);
    if (last && a - last[1] < program.duck.release) last[1] = Math.max(last[1], b);
    else spans.push([a, b]);
  }
  return spans;
}

/**
 * How far the music is lowered at `t` (0 none … 1 all of `amount`): it starts down `lookahead` before the voice,
 * reaches the full amount over `attack`, holds while the voice speaks, and recovers exponentially over `release`.
 */
function depthAt(spans: [number, number][], duck: DuckSettings, t: number): number {
  const tau = Math.max(1e-3, duck.release / 3);
  // The last span already begun (counting its look-ahead), and the ones before it still releasing.
  let lo = 0, hi = spans.length - 1, k = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (spans[m][0] - duck.lookahead <= t) { k = m; lo = m + 1; } else hi = m - 1; }
  let depth = 0;
  for (let i = k; i >= 0; i--) {
    const [a, b] = spans[i], down = a - duck.lookahead;
    if (t > b + 8 * tau) break;
    const ramp = duck.attack > 0 ? Math.min(1, (t - down) / duck.attack) : 1;
    depth = Math.max(depth, t <= b ? ramp : Math.min(ramp, Math.exp(-(t - b) / tau)));
  }
  return depth;
}

/** The ducked music's gain at `t`, as a factor (1 when ducking is off or the voice is silent). */
export function duckGain(spans: [number, number][], duck: DuckSettings, t: number): number {
  if (!duck.on || !spans.length) return 1;
  const low = 10 ** (duck.amount / 20);
  return 1 - depthAt(spans, duck, t) * (1 - low);
}
