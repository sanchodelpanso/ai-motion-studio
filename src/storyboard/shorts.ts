// Vertical Shorts cut from the long video: its audience retention on YouTube (YouTube Studio's CSV exports) read
// against the board's clock, the moments a model picks from it, and the camera that turns each 16:9 moment into 9:16.
// The board is drawn as it always is; a window moves over the drawing, and where it is taller than the frame (pulled
// back to show something wide) the same picture, blurred, fills above and below. Nothing is drawn anew for a Short.
import type { ShotEngine } from './api.ts';
import type { Cue } from '../voice/subtitles.ts';
import { boardNear, piecesOf, placed, toBoard, uploadLength, type ShortOnYoutube, type UploadPiece, type YoutubeStats, type YoutubeVideo } from './upload.ts';

/** YouTube reports retention at 100 points of the video: 0% to 99%. */
export const POSITIONS = 100;
/** A Short's length the model aims for, and the limits a pick is held to. */
export const SHORT_AIM: [number, number] = [20, 60];
export const SHORT_LIMITS: [number, number] = [12, 90];
/** The vertical frame: 9:16. */
export const SHORT_ASPECT = 9 / 16;
/** The narrowest window (pushed far in) and the widest (the whole frame, blurred picture above and below). */
export const W_MIN = 0.18;
export const W_MAX = 1;
export const MAX_KEYS = 40;
export const MAX_SHORTS = 5;
export const MAX_NOTE = 1000;
/** The most stretches of the board one Short is cut from, the longest crossfade between two, and the most review passes a run makes. */
export const MAX_SEGMENTS = 6;
export const MAX_FADE = 1;
export const MAX_PASSES = 3;

/** One audience's retention at each of the 100 points (percent), and how it compares with YouTube's other videos where given. */
export interface RetentionCurve {
  name: string; values: number[];
  /** Studio's CSV: the typical retention of videos like it, in percent. */
  compared?: number[];
  /** The Analytics API's relative retention: 0 to 1 against videos of a similar length, 0.5 typical. */
  relative?: number[];
}

/** How the long video went up to YouTube, and how its audience watched it. Times are the board's seconds. */
export interface ShortsSetup {
  /** Where on the board the uploaded video starts: 47.5 when the first 47.5 s were cut before upload (older setups; `pieces` when set). */
  offset: number;
  /** The uploaded video's length, when it also ends before the board does; left out, the board's from `offset`. */
  length?: number;
  /** The upload as pieces played in order: stretches of the board and footage only on YouTube (upload.ts). Wins over offset and length. */
  pieces?: UploadPiece[];
  /** The video on YouTube it is linked to, and its numbers as last read. */
  video?: YoutubeVideo;
  stats?: YoutubeStats;
  /** The views the stats were read at, for the model to weigh them. */
  views?: number;
  /** The CSV files the curves came from; empty when they were read from the Analytics API (`curvesFrom`). */
  files: string[];
  curves: RetentionCurve[];
  curvesFrom?: 'csv' | 'api';
  updated?: number;
}

/**
 * Where the camera is at time `t` (seconds from the Short's start): the centre of the vertical window as fractions of
 * the frame's width and height, and `w`, the share of the frame's width it shows. w = fillWidth fills the vertical
 * frame top to bottom; smaller pushes in, larger pulls back with blurred picture above and below, 1 shows the whole frame.
 */
export interface CameraKey {
  t: number; x: number; y: number; w: number;
  /** Arrive at once, as at a cut, rather than easing from the key before. */
  jump?: boolean;
}

/** A stretch of the board a Short plays (board seconds), and how it comes in from the one before: a cut, or a crossfade of `fade` seconds. */
export interface ShortSegment { from: number; to: number; fade?: number }

/** A note on a Short at a moment of it (seconds into the Short), the creator's or the reviewer's; the editor answers the open ones. */
export interface ShortComment { id: string; at: number; text: string; created: number; done?: number; by?: 'reviewer'; pass?: number }

/** One review pass: what the reviewer saw wrong, and what the editor changed for it. */
export interface ShortPass { pass: number; at: number; verdict: string; notes: { at: number; note: string }[]; reply: string; changed: string[]; cost?: number }

export interface ShortPlan {
  id: string;
  title: string;
  /** What it plays, in order: one stretch of the board, or several cut together. */
  segments: ShortSegment[];
  /** The opening line, as said. */
  hook: string;
  /** Why this moment: the retention behind it and why it stands alone. */
  why: string;
  camera: CameraKey[];
  /** The camera's reasons, in the model's words. */
  cameraWhy?: string;
  /** The path measured from where the ink and motion are, which the model started from. */
  measured?: CameraKey[];
  /** The frame sheets the model looked at (served from …/shorts/file/). */
  sheets?: string[];
  comments?: ShortComment[];
  passes?: ShortPass[];
  /** The Short as uploaded: its video and how it does. */
  youtube?: ShortOnYoutube;
  created: number;
  engine?: string;
  model?: string;
  cost?: number;
}

export interface ShortsState { setup: ShortsSetup; shorts: ShortPlan[] }

export interface ShortsJob {
  id: string;
  kind: 'suggest' | 'reframe' | 'review';
  /** What it is doing now, in words. */
  step: string;
  started: number;
  /** The Short a reframe or a review works on. */
  short?: string;
}
export interface ShortsDone { id: string; kind: ShortsJob['kind']; ok: boolean; error?: string; finished: number; seconds: number; cost?: number; made?: number }
export interface ShortsStatus { job: ShortsJob | null; last: ShortsDone | null }

/** `passes`: review passes each Short gets once it is framed. */
export interface ShortsSuggestRequest { engine: ShotEngine; model: string; effort?: string; count?: number; note?: string; passes?: number }
/** A new camera for one Short, by its open comments and a note. */
export interface ShortsReframeRequest { id: string; engine: ShotEngine; model: string; effort?: string; note?: string }
/** Review passes on one Short: the reviewer watches it as a viewer would, the editor recuts it and moves its camera. */
export interface ShortsReviewRequest { id: string; engine: ShotEngine; model: string; effort?: string; passes: number; note?: string }

export const EMPTY_SETUP: ShortsSetup = { offset: 0, files: [], curves: [] };
/** The uploaded video's length: its pieces end to end. */
export const uploadedLength = (setup: ShortsSetup, duration: number) => uploadLength(piecesOf(setup, duration));
/** A Short's export file names start with this, so its exports are found among the board's. */
export const shortLabel = (board: string, id: string) => `${board}-short-${id}`;

// ---- A Short's own timeline ----

/** How long a Short runs: its stretches end to end (a crossfade blends across a join; it does not shorten the Short). */
export const shortDuration = (segments: ShortSegment[]) => segments.reduce((n, g) => n + g.to - g.from, 0);
/** Where each stretch starts on the Short's timeline. */
export const segmentStarts = (segments: ShortSegment[]) => segments.reduce<number[]>((at, g, i) => [...at, i ? at[i - 1] + segments[i - 1].to - segments[i - 1].from : 0], []);
/** The Short's whole span of the board, first second to last, whatever its order. */
export const shortSpan = (segments: ShortSegment[]) => ({ from: Math.min(...segments.map(g => g.from)), to: Math.max(...segments.map(g => g.to)) });

/**
 * What plays at `t` of the Short: the board second `at`, and within a crossfade the board second of the other stretch
 * (`with`) and how much of it shows (`mix`, 0–1). A crossfade runs across the join, each stretch playing on past its
 * end or from before its start by half the fade.
 */
export function momentAt(segments: ShortSegment[], t: number): { segment: number; at: number; with?: number; mix?: number } {
  const starts = segmentStarts(segments), i = Math.max(0, starts.findLastIndex(s => s <= t)), g = segments[i], at = g.from + (t - starts[i]);
  const next = segments[i + 1], into = t - starts[i];
  if (next?.fade && into > g.to - g.from - next.fade / 2) {
    const u = (into - (g.to - g.from - next.fade / 2)) / next.fade;
    return { segment: i, at, with: next.from - next.fade / 2 + u * next.fade, mix: u };
  }
  if (g.fade && i > 0 && into < g.fade / 2) {
    const prev = segments[i - 1], u = 0.5 + into / g.fade;
    return { segment: i, at: prev.to + into, with: at, mix: u };
  }
  return { segment: i, at };
}

/** The cues of the Short on its own timeline: each stretch's lines, moved to where they play. */
export function cuesOnShort(cues: Cue[], segments: ShortSegment[]): Cue[] {
  const starts = segmentStarts(segments);
  return segments.flatMap((g, i) => cuesIn(cues, g.from, g.to).map(c => ({ ...c, start: c.start + starts[i], end: c.end + starts[i] })));
}

/**
 * Stretches as a model wrote them, made usable: each inside the board on sentence starts and ends, at most
 * MAX_SEGMENTS of them, the first coming in on nothing; the whole held to a Short's length (stretches past it are left out).
 */
export function normalizeSegments(raw: unknown, { duration, cues }: { duration: number; cues: Cue[] }): ShortSegment[] {
  const list = Array.isArray(raw) ? raw : [], out: ShortSegment[] = [];
  let total = 0;
  for (const g of list) {
    if (!g || typeof g !== 'object' || out.length >= MAX_SEGMENTS) continue;
    const o = g as Record<string, unknown>, a = num(o.from), b = num(o.to), fade = num(o.fade);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const [from, to] = snapToCues(Math.max(0, a), Math.min(duration, b), cues);
    if (to - from < 1 || from < 0 || to > duration + 0.01 || total + to - from > SHORT_LIMITS[1]) continue;
    out.push({ from: Math.round(from * 1000) / 1000, to: Math.round(to * 1000) / 1000, ...(out.length && fade > 0 && { fade: Math.round(Math.min(MAX_FADE, fade) * 100) / 100 }) });
    total += to - from;
  }
  return total >= SHORT_LIMITS[0] ? out : [];
}

// ---- YouTube Studio's retention exports ----

/** A CSV line's cells, quotes honoured. */
function cells(line: string): string[] {
  const out: string[] = [];
  let cell = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cell.trim()); cell = ''; }
    else cell += ch;
  }
  out.push(cell.trim());
  return out;
}

const stem = (file: string) => file.replace(/^.*[\\/]/, '').replace(/\.csv$/i, '').trim() || 'Retention';

/**
 * The curves in one of YouTube Studio's audience retention exports: "Video position (%)", "Absolute audience retention (%)",
 * maybe "Compared to other videos (%)", and maybe a column naming the audience (subscribed or not, new or returning,
 * organic or paid), one curve per audience. A curve without that column is named after its file ("All", "Organic").
 * A point an audience has no row at is 0: no one of it was watching there.
 */
export function parseRetentionCsv(text: string, file: string): RetentionCurve[] {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) throw new Error(`${file}: no rows.`);
  const head = cells(lines[0]).map(h => h.toLowerCase());
  const pos = head.findIndex(h => h.includes('position')), abs = head.findIndex(h => h.includes('absolute') || (h.includes('retention') && !h.includes('relative')));
  const cmp = head.findIndex(h => h.includes('compared') || h.includes('relative'));
  if (pos < 0 || abs < 0) throw new Error(`${file}: not an audience retention export (it needs "Video position (%)" and "Absolute audience retention (%)" columns).`);
  const segment = head.findIndex((_, i) => i !== pos && i !== abs && i !== cmp);
  const curves = new Map<string, RetentionCurve>();
  for (const line of lines.slice(1)) {
    const row = cells(line), p = Math.round(Number(row[pos])), v = Number(row[abs]);
    if (!Number.isInteger(p) || p < 0 || p >= POSITIONS || !Number.isFinite(v)) continue;
    const name = segment >= 0 ? row[segment] || stem(file) : stem(file);
    const curve: RetentionCurve = curves.get(name) ?? { name, values: Array(POSITIONS).fill(0) };
    curve.values[p] = v;
    const c = cmp >= 0 ? Number(row[cmp]) : NaN;
    if (Number.isFinite(c)) (curve.compared ??= Array(POSITIONS).fill(0))[p] = c;
    curves.set(name, curve);
  }
  if (!curves.size) throw new Error(`${file}: no retention rows.`);
  return [...curves.values()];
}

/** Curves from several files as one list: the same audience from two files is one curve, the one with comparisons kept. */
export function mergeCurves(curves: RetentionCurve[]): RetentionCurve[] {
  const byName = new Map<string, RetentionCurve>();
  for (const c of curves) {
    const had = byName.get(c.name);
    byName.set(c.name, had ? { ...had, ...c, ...((c.compared ?? had.compared) && { compared: c.compared ?? had.compared }) } : c);
  }
  return [...byName.values()];
}

/** The curve the Shorts are read from: "All", else the first; with the comparison of an identical curve when it has none. */
export function mainCurve(curves: RetentionCurve[]): RetentionCurve | undefined {
  const main = curves.find(c => /^all\b/i.test(c.name)) ?? curves[0];
  if (!main || main.compared) return main;
  const twin = curves.find(c => c.compared && c.values.every((v, i) => Math.abs(v - main.values[i]) < 0.01));
  return twin ? { ...main, compared: twin.compared } : main;
}

/**
 * About how many viewers the curve counts: each one is the same step of it (1.72% is one of 58). Undefined when the
 * steps are too small to tell (a big audience).
 */
export function viewersOf(values: number[]): number | undefined {
  const steps = values.slice(1).map((v, i) => Math.round(Math.abs(v - values[i]) * 100) / 100).filter(d => d > 0);
  if (!steps.length) return undefined;
  const step = Math.min(...steps);
  return step >= 0.2 ? Math.round(100 / step) : undefined;
}

/**
 * The curve as it would be if no one went back or skipped ahead: the closest never-rising curve to it (pool adjacent
 * violators). Retention above it is attention the part earned: rewatches, and viewers jumping to it.
 */
export function neverRising(values: number[]): number[] {
  const blocks: { sum: number; n: number }[] = [];
  for (const v of values) {
    blocks.push({ sum: v, n: 1 });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1], a = blocks[blocks.length - 2];
      if (a.sum / a.n >= b.sum / b.n) break;
      blocks.splice(-2, 2, { sum: a.sum + b.sum, n: a.n + b.n });
    }
  }
  return blocks.flatMap(b => Array(b.n).fill(b.sum / b.n));
}

/** One of the 100 points as board seconds, and what the audience did there. */
export interface RetentionRow {
  p: number;
  /** Where the point starts on YouTube's clock. */
  yt: number;
  /** Its span of the board (where the board picks up again, inside footage only on YouTube). */
  from: number;
  to: number;
  /** The point plays footage only on YouTube: nothing of the board. */
  off?: true;
  retention: number;
  /** Change from the point before: up means viewers came back to it or jumped to it. */
  rise: number;
  /** Above the never-rising curve. */
  extra: number;
  compared?: number;
  /** The Analytics API's relative retention here, 0–1 (0.5 typical for videos of its length). */
  relative?: number;
  /** Every other curve at this point, by audience. */
  segments: Record<string, number>;
}

/**
 * Each point's span of the board: the upload's pieces (upload.ts) turn the point's seconds on YouTube into the board's.
 * A point across a cut runs from where it starts to where the board picks up after it; one inside footage only on
 * YouTube is marked `off`.
 */
export function retentionRows(curves: RetentionCurve[], pieces: UploadPiece[]): RetentionRow[] {
  const main = mainCurve(curves);
  if (!main) return [];
  const length = uploadLength(pieces), fit = neverRising(main.values), step = length / POSITIONS, ends = placed(pieces);
  const others = curves.filter(c => c.name !== main.name);
  return main.values.map((v, p) => {
    const yt = p * step, from = boardNear(pieces, yt), off = toBoard(pieces, yt + step / 2) === null && toBoard(pieces, yt) === null;
    // The end: the board second at the point's end, within the piece the point starts in when a cut comes first.
    const piece = ends.find(x => yt >= x.start && yt < x.end), end = yt + step;
    const to = piece && 'from' in piece.piece && end > piece.end ? piece.piece.to : boardNear(pieces, Math.min(end, length));
    return {
      p, yt, from, to: Math.max(from, to), ...(off && { off: true as const }), retention: v, rise: p ? v - main.values[p - 1] : 0, extra: v - fit[p],
      ...(main.compared && { compared: main.compared[p] }), ...(main.relative && { relative: main.relative[p] }),
      segments: Object.fromEntries(others.map(c => [c.name, c.values[p]])),
    };
  });
}

/** A run of points that held or drew viewers back, best first; none overlap. */
export interface RetentionPeak { from: number; to: number; first: number; last: number; score: number }

/** The runs of 2 to 4 points whose retention stands most above the never-rising curve. */
export function retentionPeaks(rows: RetentionRow[], count = 8): RetentionPeak[] {
  const all: RetentionPeak[] = [];
  for (let n = 2; n <= 4; n++) for (let i = 1; i + n <= rows.length; i++) {
    const run = rows.slice(i, i + n);
    if (run.some(r => r.off)) continue;
    const score = run.reduce((s, r) => s + r.extra + Math.max(0, r.rise) / 2, 0) / n;
    all.push({ from: run[0].from, to: run[n - 1].to, first: run[0].p, last: run[n - 1].p, score });
  }
  const picked: RetentionPeak[] = [];
  for (const peak of all.sort((a, b) => b.score - a.score)) {
    if (peak.score <= 0 || picked.length >= count) break;
    if (picked.every(o => peak.last < o.first || peak.first > o.last)) picked.push(peak);
  }
  return picked;
}

/** The steepest falls past the opening: where viewers left. */
export const retentionDrops = (rows: RetentionRow[], count = 6) => rows.slice(3).filter(r => r.rise < 0).sort((a, b) => a.rise - b.rise).slice(0, count);

// ---- The camera ----

/** The share of the frame's width a vertical window as tall as the frame shows: 0.316 for 16:9. */
export const fillWidth = (frame: { width: number; height: number }) => frame.height * SHORT_ASPECT / frame.width;

/** A window on the frame in its pixels: left, top, width, height. Its top and bottom may lie past the frame's when it is pulled back. */
export interface CameraWindow { left: number; top: number; width: number; height: number }

/**
 * Key `k` as a window on the frame. It never leaves the frame sideways; up and down it stays inside the frame when
 * it fits, and when it is taller it keeps the whole frame in view.
 */
export function keyWindow(k: Pick<CameraKey, 'x' | 'y' | 'w'>, frame: { width: number; height: number }): CameraWindow {
  const width = Math.min(W_MAX, Math.max(W_MIN, k.w)) * frame.width, height = width / SHORT_ASPECT;
  const cx = Math.min(frame.width - width / 2, Math.max(width / 2, k.x * frame.width));
  const lo = Math.min(height / 2, frame.height - height / 2), hi = Math.max(height / 2, frame.height - height / 2);
  const cy = Math.min(hi, Math.max(lo, k.y * frame.height));
  return { left: cx - width / 2, top: cy - height / 2, width, height };
}

/** Slow in, slow out. */
const ease = (u: number) => u * u * (3 - 2 * u);

/** The window at `t`: between two keys it eases from the one to the other; two keys with the same window hold it. */
export function windowAt(keys: CameraKey[], t: number, frame: { width: number; height: number }): CameraWindow {
  if (!keys.length) return keyWindow({ x: 0.5, y: 0.5, w: fillWidth(frame) }, frame);
  const next = keys.findIndex(k => k.t > t);
  if (next === 0) return keyWindow(keys[0], frame);
  if (next < 0) return keyWindow(keys[keys.length - 1], frame);
  // A key that jumps is held off until its moment, then is there at once.
  if (keys[next].jump) return keyWindow(keys[next - 1], frame);
  const a = keyWindow(keys[next - 1], frame), b = keyWindow(keys[next], frame);
  const s = ease((t - keys[next - 1].t) / (keys[next].t - keys[next - 1].t));
  const mix = (p: number, q: number) => p + (q - p) * s;
  return { left: mix(a.left, b.left), top: mix(a.top, b.top), width: mix(a.width, b.width), height: mix(a.height, b.height) };
}

/**
 * The size to draw the 16:9 frame at for a vertical output of `out`: the window that fills the height lands 1:1, and
 * pushed-in windows get more pixels too, up to `max` on the long side.
 */
export function stageSize(keys: CameraKey[], out: { width: number; height: number }, frame: { width: number; height: number }, max = 5120) {
  const fill = fillWidth(frame), narrowest = Math.min(fill, ...keys.map(k => Math.max(W_MIN, k.w)));
  let height = out.height * fill / narrowest, width = height * frame.width / frame.height;
  if (width > max) { height *= max / width; width = max; }
  return { width: Math.round(width / 2) * 2, height: Math.round(height / 2) * 2 };
}

const num = (v: unknown) => typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace('%', '')) : NaN;
/** A fraction, read as percent when the model wrote one (45 → 0.45). */
const fraction = (v: unknown) => { const n = num(v); return Number.isFinite(n) ? n > 1.0001 ? n / 100 : n : NaN; };

/** Camera keys as the model wrote them, made usable: in time order inside the Short, a key at its start and its end. */
export function normalizeCamera(raw: unknown, duration: number): CameraKey[] {
  const list = Array.isArray(raw) ? raw : [];
  const keys = list.flatMap((k): CameraKey[] => {
    if (!k || typeof k !== 'object') return [];
    const o = k as Record<string, unknown>, t = num(o.t ?? o.at ?? o.time), x = fraction(o.x), y = fraction(o.y ?? 0.5), w = fraction(o.w ?? o.width);
    if (![t, x, y, w].every(Number.isFinite)) return [];
    const r = (v: number, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
    return [{ t: r(Math.min(duration, Math.max(0, t)), 2), x: r(Math.min(1, Math.max(0, x))), y: r(Math.min(1, Math.max(0, y))), w: r(Math.min(W_MAX, Math.max(W_MIN, w))), ...(o.jump === true && { jump: true }) }];
  }).sort((a, b) => a.t - b.t).filter((k, i, all) => i === all.length - 1 || all[i + 1].t > k.t).slice(0, MAX_KEYS);
  if (!keys.length) return [];
  if (keys[0].t > 0) keys.unshift({ ...keys[0], t: 0 });
  delete keys[0].jump;
  if (keys[keys.length - 1].t < duration) { const { jump: _, ...last } = keys[keys.length - 1]; keys.push({ ...last, t: Math.round(duration * 100) / 100 }); }
  return keys;
}

/** A Short the model picked, before its camera: held to the board and to a Short's length, its ends on sentence ends. */
export interface ShortPick { title: string; from: number; to: number; hook: string; why: string }

/** The cue a time falls in or the nearest one, for a Short to start where a sentence starts and end where one ends. */
export function snapToCues(from: number, to: number, cues: Cue[]): [number, number] {
  if (!cues.length) return [from, to];
  const start = cues.reduce((best, c) => Math.abs(c.start - from) < Math.abs(best.start - from) ? c : best, cues[0]).start;
  const ends = cues.filter(c => c.end > start);
  const end = ends.length ? ends.reduce((best, c) => Math.abs(c.end - to) < Math.abs(best.end - to) ? c : best, ends[0]).end : to;
  return [start, end];
}

export function normalizePicks(raw: unknown, { start, end, cues }: { start: number; end: number; cues: Cue[] }): ShortPick[] {
  const list = (raw as { shorts?: unknown })?.shorts;
  const picks = (Array.isArray(list) ? list : []).flatMap((s): ShortPick[] => {
    if (!s || typeof s !== 'object') return [];
    const o = s as Record<string, unknown>, from = num(o.from), to = num(o.to);
    if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
    const [a, b] = snapToCues(Math.max(start, from), Math.min(end, to), cues);
    if (b - a < SHORT_LIMITS[0] || b - a > SHORT_LIMITS[1] || a < start - 0.01 || b > end + 0.01) return [];
    const text = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';
    return [{ title: text(o.title, 100) || 'Short', from: Math.round(a * 1000) / 1000, to: Math.round(b * 1000) / 1000, hook: text(o.hook, 400), why: text(o.why, 1200) }];
  });
  return picks.filter((p, i) => picks.slice(0, i).every(o => p.to <= o.from || p.from >= o.to)).slice(0, MAX_SHORTS);
}

/** The cues inside a Short, timed from its start. */
export const cuesIn = (cues: Cue[], from: number, to: number): Cue[] =>
  cues.filter(c => c.end > from + 0.05 && c.start < to - 0.05).map(c => ({ start: Math.max(0, c.start - from), end: Math.min(to, c.end) - from, text: c.text }));

/** m:ss of a time in seconds. */
export const clockOf = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// ---- Where the picture is ----

/** A box on the frame, in fractions of its width and height. */
export interface Box { x0: number; x1: number; y0: number; y1: number }
/** A moment of the Short: the box most of its ink lies in (anything not its background), and the box of what moved. */
export interface FrameSample { t: number; ink: Box | null; motion: Box | null }

/** The 3rd to 97th percentile of a mass along one side, or null when there is too little of it. */
function spread(mass: Float64Array, total: number): [number, number] | null {
  let sum = 0, lo = -1, hi = mass.length - 1;
  for (let i = 0; i < mass.length; i++) {
    sum += mass[i];
    if (lo < 0 && sum >= total * 0.03) lo = i;
    if (sum >= total * 0.97) { hi = i; break; }
  }
  return lo < 0 ? null : [lo / mass.length, (hi + 1) / mass.length];
}

function boxOf(mask: Uint8Array, w: number, h: number): Box | null {
  const cols = new Float64Array(w), rows = new Float64Array(h);
  let total = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { cols[x]++; rows[y]++; total++; }
  if (total < w * h * 0.002) return null;
  const xs = spread(cols, total), ys = spread(rows, total);
  return xs && ys ? { x0: xs[0], x1: xs[1], y0: ys[0], y1: ys[1] } : null;
}

/** Where the ink and what moved are in an RGBA frame: the background is its commonest colour, ink whatever is far from it. */
export function measureFrame(rgba: ArrayLike<number>, w: number, h: number, previous?: ArrayLike<number> | null): Omit<FrameSample, 't'> {
  const n = w * h, counts = new Uint32Array(4096), bin = (p: number) => (rgba[p] >> 4) << 8 | (rgba[p + 1] >> 4) << 4 | rgba[p + 2] >> 4;
  for (let q = 0; q < n; q++) counts[bin(q * 4)]++;
  let commonest = 0;
  for (let i = 1; i < 4096; i++) if (counts[i] > counts[commonest]) commonest = i;
  let r = 0, g = 0, b = 0, m = 0;
  for (let q = 0; q < n; q++) if (bin(q * 4) === commonest) { r += rgba[q * 4]; g += rgba[q * 4 + 1]; b += rgba[q * 4 + 2]; m++; }
  r /= m; g /= m; b /= m;
  const ink = new Uint8Array(n), moved = new Uint8Array(n);
  for (let q = 0, p = 0; q < n; q++, p += 4) {
    ink[q] = Math.abs(rgba[p] - r) + Math.abs(rgba[p + 1] - g) + Math.abs(rgba[p + 2] - b) > 48 ? 1 : 0;
    if (previous) moved[q] = Math.abs(rgba[p] - previous[p]) + Math.abs(rgba[p + 1] - previous[p + 1]) + Math.abs(rgba[p + 2] - previous[p + 2]) > 60 ? 1 : 0;
  }
  return { ink: boxOf(ink, w, h), motion: previous ? boxOf(moved, w, h) : null };
}

const union = (a: Box | null, b: Box | null): Box | null => !a ? b : !b ? a : { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) };
const pct = (v: number) => Math.round(v * 100);
const boxText = (b: Box) => `x ${pct(b.x0)}–${pct(b.x1)}% y ${pct(b.y0)}–${pct(b.y1)}%`;

/** Second by second, where the ink and the motion are: what the model reads beside the sheets. */
export function measuredLines(samples: FrameSample[]): string[] {
  const lines: string[] = [];
  for (let s = 0; samples.some(x => x.t >= s); s++) {
    const here = samples.filter(x => x.t >= s && x.t < s + 1);
    const ink = here.reduce<Box | null>((u, x) => union(u, x.ink), null), motion = here.reduce<Box | null>((u, x) => union(u, x.motion), null);
    lines.push(`${s}s ${ink ? `ink ${boxText(ink)}` : 'no ink'}${motion ? ` · motion ${boxText(motion)}` : ''}`);
  }
  return lines;
}

/** What a moment's camera should keep in view: its ink, or what moves when ink fills the frame (a map, a city). */
const attention = (s: FrameSample): Box | null => s.ink && s.motion && (s.ink.x1 - s.ink.x0) * (s.ink.y1 - s.ink.y0) > 0.6 ? s.motion : s.ink;

/**
 * A camera that keeps what matters in view: it holds a window while that stays inside it, and moves (0.8 s, eased)
 * when something lands outside it or it shrinks to well under it for a while. Wide pulls it back, up to the whole
 * frame; it never pushes in past filling the height on its own.
 */
export function measuredPath(samples: FrameSample[], duration: number, frame: { width: number; height: number }, cuts: number[] = []): CameraKey[] {
  // Across a cut the camera does not travel: each stretch is framed on its own, the next arriving at once.
  if (cuts.length) {
    const bounds = [0, ...cuts, duration];
    return normalizeCamera(bounds.slice(0, -1).flatMap((a, i) => {
      const b = bounds[i + 1], part = measuredPath(samples.filter(s => s.t >= a && s.t < b).map(s => ({ ...s, t: s.t - a })), b - a, frame);
      return part.map((k, j) => ({ ...k, t: Math.min(b - 0.01, k.t + a), ...(i && !j && { jump: true }) }));
    }), duration);
  }
  const fill = fillWidth(frame);
  const need = (b: Box): CameraKey => ({ t: 0, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, w: Math.min(W_MAX, Math.max(fill, b.x1 - b.x0 + 0.06, (b.y1 - b.y0 + 0.08) * fill)) });
  const covers = (k: CameraKey, b: Box) => {
    const win = keyWindow(k, frame), tol = 0.015;
    return b.x0 * frame.width >= win.left - tol * frame.width && b.x1 * frame.width <= win.left + win.width + tol * frame.width
      && b.y0 * frame.height >= win.top - tol * frame.height && b.y1 * frame.height <= win.top + win.height + tol * frame.height;
  };
  const ahead = (t: number) => samples.filter(s => s.t >= t && s.t < t + 1).reduce<Box | null>((u, s) => union(u, attention(s)), null);
  const holds: { start: number; box: Box }[] = [];
  let small: number | null = null;
  for (const s of samples) {
    const box = attention(s);
    if (!box) continue;
    const current = holds[holds.length - 1];
    if (!current) { holds.push({ start: 0, box: ahead(s.t)! }); continue; }
    const k = need(current.box);
    if (covers(k, box)) {
      if (need(box).w < k.w * 0.6) { small ??= s.t; if (s.t - small >= 1.5) { holds.push({ start: small, box: ahead(s.t)! }); small = null; } }
      else small = null;
      continue;
    }
    small = null;
    if (s.t - current.start < 1.5) current.box = union(current.box, box)!;
    else holds.push({ start: s.t, box: ahead(s.t)! });
  }
  if (!holds.length) return normalizeCamera([{ t: 0, x: 0.5, y: 0.5, w: fill }], duration);
  const keys: CameraKey[] = [];
  holds.forEach((h, j) => {
    const k = need(h.box), last = keys[keys.length - 1];
    if (last && Math.abs(last.x - k.x) < 0.02 && Math.abs(last.y - k.y) < 0.03 && Math.abs(last.w - k.w) < 0.02) return;
    if (!j || !last) return void keys.push({ ...k, t: 0 });
    keys.push({ ...last, t: Math.max(last.t + 0.2, h.start - 0.3) }, { ...k, t: Math.min(duration, Math.max(last.t + 0.4, h.start + 0.5)) });
  });
  return normalizeCamera(keys, duration);
}
