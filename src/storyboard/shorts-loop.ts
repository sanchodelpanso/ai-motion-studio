// A Short played as a loop: its picture as cut, its first and last lines spoken anew as one sentence that runs from the
// end of the Short into its start ("…which is why | the cheapest model won"), so a replay sounds like the next words and
// not a restart. Other lines may be reworded where the loop needs it; the rest keep the voice-over they have. What is
// new lies on the Short's own timeline (ShortLoop); this turns it into what the player and the export play: the looped
// cut (its end moved to where the closing words end), the Program with the old lines out and the new ones in, the cues.
import type { Program, VoicePiece } from '../editor/program.ts';
import { subtitleCues, type Cue } from '../voice/subtitles.ts';
import { cuesOnShort, normalizeCamera, segmentStarts, shortDuration, type CameraKey, type ShortPlan, type ShortSegment } from './shorts.ts';

/** A new line on the Short's timeline: `file` (in the board's voice folder) from `srcIn` for `seconds`, at `gain` dB. */
export interface LoopVoice { role: 'opening' | 'closing' | 'line'; at: number; seconds: number; text: string; file: string; srcIn: number; gain: number }

export interface ShortLoop {
  /** Whether the Short plays and exports as its loop. */
  on: boolean;
  /** Seconds the opening frame comes in over the last picture; 0 cuts back to it. */
  blend: number;
  /** The looped cut: the Short's stretches, the end moved to where the closing words end, the start `lead` seconds later. */
  segments: ShortSegment[];
  /** Seconds left out at the start: the new opening is quicker than the old one, and the line after it must not wait. */
  lead: number;
  voice: LoopVoice[];
  /** The parts of the Short's timeline where the old voice-over is out. */
  mute: [number, number][];
  /** The Short's stretches and the voice-over it was made on (loopKey): another cut or narration needs it voiced again. */
  key: string;
  why?: string;
  created: number;
}

export const LOOP_BLEND = 0.4;
/** Seconds the music takes to come round to the start under the Short's end. */
export const LOOP_MUSIC_FADE = 0.8;

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** What a loop was made on: the Short's stretches and the voice-over's clips as they lie in them. */
export const loopKey = (segments: ShortSegment[], program: Pick<Program, 'clips'>) => JSON.stringify([
  segments.map(g => [r3(g.from), r3(g.to), g.fade ?? 0]),
  program.clips.filter(c => segments.some(g => c.start < g.to && c.start + c.length > g.from)).map(c => [c.clip, r3(c.start), r3(c.length)]),
]);
export const loopFits = (plan: Pick<ShortPlan, 'segments' | 'loop'>, program: Pick<Program, 'clips'>) => !!plan.loop && plan.loop.key === loopKey(plan.segments, program);

/** What a Short plays now: as its loop when that is on and the stretches are still those it was voiced for. */
export function playedCut(plan: Pick<ShortPlan, 'segments' | 'camera' | 'loop'>): { segments: ShortSegment[]; camera: CameraKey[]; loop?: ShortLoop } {
  const loop = plan.loop;
  if (!loop?.on || JSON.stringify(JSON.parse(loop.key)[0]) !== JSON.stringify(plan.segments.map(g => [r3(g.from), r3(g.to), g.fade ?? 0]))) return { segments: plan.segments, camera: plan.camera };
  const length = shortDuration(loop.segments), shifted = plan.camera.map(k => ({ ...k, t: Math.max(0, k.t - loop.lead) })).filter(k => k.t <= length);
  return { segments: loop.segments, camera: normalizeCamera(shifted, length), loop };
}

/** The stretches made to run `seconds` in all: what plays past it left out, or the last one played on. */
export function cutTo(segments: ShortSegment[], seconds: number): ShortSegment[] {
  const starts = segmentStarts(segments);
  const kept = segments.filter((_, i) => i === 0 || starts[i] < seconds - 0.05), last = kept.length - 1;
  return kept.map((g, i) => i === last ? { ...g, to: r3(g.from + seconds - starts[i]) } : g);
}

/** A span of the Short's timeline as the board spans it plays, each with where it starts on the Short. */
function onBoard(segments: ShortSegment[], a: number, b: number): { from: number; to: number; at: number }[] {
  const starts = segmentStarts(segments);
  return segments.flatMap((g, i) => {
    const lo = Math.max(a, starts[i]), hi = Math.min(b, starts[i] + g.to - g.from);
    return hi - lo > 1e-4 ? [{ from: g.from + lo - starts[i], to: g.from + hi - starts[i], at: lo }] : [];
  });
}

/** The part of a piece left of `a` and the part right of `b`. */
function without(p: VoicePiece, a: number, b: number): VoicePiece[] {
  const end = p.start + p.srcOut - p.srcIn;
  if (end <= a || p.start >= b) return [p];
  const out: VoicePiece[] = [];
  if (p.start < a - 0.01) out.push({ ...p, srcOut: p.srcIn + a - p.start, fadeOut: 0.01 });
  if (end > b + 0.01) out.push({ ...p, start: b, srcIn: p.srcIn + b - p.start, fadeIn: 0.01 });
  return out;
}

/** The cut's Program as the loop plays it. The sentence over the loop's seam has no fades there: it runs straight on. */
export function loopProgram(program: Program, loop: ShortLoop): Program {
  let voice = program.voice;
  for (const [a, b] of loop.mute) for (const s of onBoard(loop.segments, a, b)) voice = voice.flatMap(p => without(p, s.from, s.to));
  const added = loop.voice.flatMap((v, i) => onBoard(loop.segments, v.at, v.at + v.seconds).map((s, k, all): VoicePiece => ({
    clip: `loop-${i}-${k}`, file: v.file, start: s.from, srcIn: v.srcIn + s.at - v.at, srcOut: v.srcIn + s.at - v.at + s.to - s.from, gain: v.gain,
    fadeIn: v.role === 'opening' || k > 0 ? 0 : 0.005, fadeOut: v.role === 'closing' || k < all.length - 1 ? 0 : 0.005,
  })));
  return { ...program, voice: [...voice, ...added].sort((a, b) => a.start - b.start) };
}

/** A Short's lines on its timeline (`cues` are the board's), with the loop's in place of those it speaks anew. */
export function cuesPlayed(cues: Cue[], cut: { segments: ShortSegment[]; loop?: ShortLoop }): Cue[] {
  const own = cuesOnShort(cues, cut.segments), loop = cut.loop;
  if (!loop) return own;
  const out = (c: Cue) => loop.mute.some(([a, b]) => (c.start + c.end) / 2 >= a && (c.start + c.end) / 2 < b);
  return [...own.filter(c => !out(c)), ...subtitleCues(loop.voice.map(v => ({ start: v.at, seconds: v.seconds, text: v.text })))].sort((a, b) => a.start - b.start);
}
