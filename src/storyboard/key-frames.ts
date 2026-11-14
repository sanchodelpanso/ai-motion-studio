// Key frames for a visual review: the few frames of a scene that show everything it does, picked from frames sampled
// through it, laid out as one sheet per scene, with the narration as text beside them (frame-sheets.ts draws them).
// Pure: no page needed, so it is tested on its own.
import type { Cue } from '../voice/subtitles.ts';
import { pad2, timecode, timecodeTenths } from './types.ts';

/** The longer side of the small copy of a frame compared with the others: large enough for a line of a card's text. */
export const THUMB = 320;
/** A pixel matches anything this close to it in the other frame (after the camera's move is taken out). */
const RADIUS = 2;
/** Levels (of 255) a matching pixel may still differ by in a channel: grain, a glow's flicker. */
const TOLERANCE = 24;
/** The share of a frame that has to change before it counts as another picture: a line of text on a card. */
export const STILL = 0.0015;
/** A move over within this many seconds (a transition, a pop) is an in-between: no frame needs to show it. */
export const BRIEF = 1;
/** A longer move (a camera travelling) is shown about this often, where it has changed by MOVED since the last frame. */
const MOVE_EVERY = 1.25, MOVED = 0.02;
/** Samples either side a frame is steadied over: a flash this short (a pulse running along a trace) is not a change. */
const STEADY = 2;
/** The camera moves looked for between two frames: zooms (as scales), and shifts up to SHIFT of a quarter-size copy. */
const SCALES = [0.97, 0.98, 0.99, 1, 1.01, 1.02, 1.03], SHIFT = 3;
export const MAX_FRAMES = 16;

/** A frame made small to compare: its RGB. */
export interface Thumb { w: number; h: number; rgb: Uint8Array }
/** Per channel, the darkest and lightest within RADIUS pixels of each pixel. */
interface Envelope { lo: Uint8Array; hi: Uint8Array }
/** How the camera moved from one frame to another: a zoom about the middle, then a shift, in thumb px. */
interface Move { s: number; dx: number; dy: number }

/** The size a frame of this shape is made for comparing. */
export const thumbSize = ([w, h]: readonly [number, number]) => w >= h ? { w: THUMB, h: Math.max(1, Math.round(THUMB * h / w)) } : { w: Math.max(1, Math.round(THUMB * w / h)), h: THUMB };

/** Each channel's min (or max) over a (2r+1)² square round each pixel: a row pass, then a column pass. */
function envelope(rgb: Uint8Array, w: number, h: number, max: boolean, r = RADIUS): Uint8Array {
  const row = new Uint8Array(rgb.length), out = new Uint8Array(rgb.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    let v = rgb[(y * w + x) * 3 + c];
    for (let d = Math.max(0, x - r); d <= Math.min(w - 1, x + r); d++) { const u = rgb[(y * w + d) * 3 + c]; if (max ? u > v : u < v) v = u; }
    row[(y * w + x) * 3 + c] = v;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    let v = row[(y * w + x) * 3 + c];
    for (let d = Math.max(0, y - r); d <= Math.min(h - 1, y + r); d++) { const u = row[(d * w + x) * 3 + c]; if (max ? u > v : u < v) v = u; }
    out[(y * w + x) * 3 + c] = v;
  }
  return out;
}
const envelopeOf = (t: Thumb): Envelope => ({ lo: envelope(t.rgb, t.w, t.h, false), hi: envelope(t.rgb, t.w, t.h, true) });

/** A thumb from RGBA pixels (a canvas's getImageData). */
export function thumbOf(rgba: ArrayLike<number>, w: number, h: number): Thumb {
  const rgb = new Uint8Array(w * h * 3);
  for (let p = 0; p < w * h; p++) { rgb[p * 3] = rgba[p * 4]; rgb[p * 3 + 1] = rgba[p * 4 + 1]; rgb[p * 3 + 2] = rgba[p * 4 + 2]; }
  return { w, h, rgb };
}

/**
 * Each frame as its STEADY neighbours each side see it: per channel the median over them. A flash lasting a sample or
 * two is gone; a change that stays is kept, a sample or two late at most.
 */
export function steadied(thumbs: Thumb[]): Thumb[] {
  const n = thumbs.length, vals = new Uint8Array(2 * STEADY + 1);
  return thumbs.map((t, k) => {
    const from = Math.max(0, k - STEADY), to = Math.min(n - 1, k + STEADY), m = to - from + 1, rgb = new Uint8Array(t.rgb.length);
    for (let i = 0; i < rgb.length; i++) {
      for (let j = 0; j < m; j++) {
        // insertion into the sorted run so far
        let v = thumbs[from + j].rgb[i], at = j;
        while (at > 0 && vals[at - 1] > v) { vals[at] = vals[at - 1]; at--; }
        vals[at] = v; v = 0;
      }
      rgb[i] = m % 2 ? vals[m >> 1] : (vals[(m >> 1) - 1] + vals[m >> 1] + 1) >> 1;
    }
    return { w: t.w, h: t.h, rgb };
  });
}

/**
 * The share of pixels, 0 to 1, in either frame with nothing like them near where the move puts them in the other
 * (something appeared, went, or moved further than RADIUS). Symmetric, so a thing leaving counts as much as arriving.
 * Only pixels the move keeps in frame count; under half kept is a different picture (1).
 */
function outside(a: Thumb, ea: Envelope, b: Thumb, eb: Envelope, m: Move = { s: 1, dx: 0, dy: 0 }): number {
  const { w, h } = a, cx = (w - 1) / 2, cy = (h - 1) / 2;
  let ab = 0, ba = 0, kept = 0;
  for (let y = 0; y < h; y++) {
    const qy = Math.round(cy + m.s * (y - cy) + m.dy);
    if (qy < 0 || qy >= h) continue;
    for (let x = 0; x < w; x++) {
      const qx = Math.round(cx + m.s * (x - cx) + m.dx);
      if (qx < 0 || qx >= w) continue;
      kept++;
      const i = (y * w + x) * 3, j = (qy * w + qx) * 3;
      let outB = false, outA = false;
      for (let c = 0; c < 3; c++) {
        const v = b.rgb[j + c], u = a.rgb[i + c];
        if (v + TOLERANCE < ea.lo[i + c] || v > ea.hi[i + c] + TOLERANCE) outB = true;
        if (u + TOLERANCE < eb.lo[j + c] || u > eb.hi[j + c] + TOLERANCE) outA = true;
      }
      if (outB) ab++;
      if (outA) ba++;
    }
  }
  return kept * 2 < w * h ? 1 : Math.max(ab, ba) / kept;
}

/** Luma at 1/f of the thumb's size (a box average), for finding how the camera moved. */
interface Luma { w: number; h: number; y: Float32Array }
function lumaOf(t: Thumb, f: number): Luma {
  const w = Math.floor(t.w / f), h = Math.floor(t.h / f), y = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let sum = 0;
    for (let dy = 0; dy < f; dy++) for (let dx = 0; dx < f; dx++) {
      const p = ((j * f + dy) * t.w + i * f + dx) * 3;
      sum += 0.299 * t.rgb[p] + 0.587 * t.rgb[p + 1] + 0.114 * t.rgb[p + 2];
    }
    y[j * w + i] = sum / (f * f);
  }
  return { w, h, y };
}
/** How far apart two lumas are under a move (in their own px): the mean difference over what stays in frame. */
function sad(a: Luma, b: Luma, s: number, dx: number, dy: number): number {
  const cx = (a.w - 1) / 2, cy = (a.h - 1) / 2;
  let sum = 0, kept = 0;
  for (let y = 0; y < a.h; y++) {
    const qy = Math.round(cy + s * (y - cy) + dy);
    if (qy < 0 || qy >= a.h) continue;
    for (let x = 0; x < a.w; x++) {
      const qx = Math.round(cx + s * (x - cx) + dx);
      if (qx < 0 || qx >= a.w) continue;
      sum += Math.abs(a.y[y * a.w + x] - b.y[qy * a.w + qx]); kept++;
    }
  }
  // a hair against moving at all, so a frame that did not move stays put
  return kept * 2 < a.w * a.h ? Infinity : sum / kept + 0.01 * (Math.abs(dx) + Math.abs(dy) + Math.abs(s - 1) * 100);
}
/** The camera's move from `a` to `b`: the zooms and shifts tried on quarter-size copies, then refined on half-size ones. */
function moveBetween(a: { q: Luma; h: Luma }, b: { q: Luma; h: Luma }): Move {
  let best = { s: 1, dx: 0, dy: 0 }, low = Infinity;
  for (const s of SCALES) for (let dy = -SHIFT; dy <= SHIFT; dy++) for (let dx = -SHIFT; dx <= SHIFT; dx++) {
    const v = sad(a.q, b.q, s, dx, dy);
    if (v < low) { low = v; best = { s, dx, dy }; }
  }
  const coarse = best;
  low = Infinity;
  for (const s of [coarse.s - 0.005, coarse.s, coarse.s + 0.005]) for (let dy = coarse.dy * 2 - 1; dy <= coarse.dy * 2 + 1; dy++) for (let dx = coarse.dx * 2 - 1; dx <= coarse.dx * 2 + 1; dx++) {
    const v = sad(a.h, b.h, s, dx, dy);
    if (v < low) { low = v; best = { s, dx, dy }; }
  }
  return { s: best.s, dx: best.dx * 2, dy: best.dy * 2 };
}

/** How different two frames look, 0 to 1, as they are (a camera's move counts). */
export const difference = (a: Thumb, b: Thumb): number => outside(a, envelopeOf(a), b, envelopeOf(b));

/** How different two frames look once the camera's move between them is taken out: what changed in the picture. */
export const changeBetween = (a: Thumb, b: Thumb): number => {
  const pa = { q: lumaOf(a, 4), h: lumaOf(a, 2) }, pb = { q: lumaOf(b, 4), h: lumaOf(b, 2) }, ea = envelopeOf(a), eb = envelopeOf(b);
  return Math.min(outside(a, ea, b, eb), outside(a, ea, b, eb, moveBetween(pa, pb)));
};

/**
 * Which of a scene's sampled frames to show (their indices, in order): one for each picture the scene settles into,
 * and a few through a long move. Samples are `step` seconds apart, compared steadied (flashes left out).
 *
 * Frames that hardly move are grouped while what is in them stays within `still` of the group's first, the camera's
 * drift taken out; each group is shown by its stillest frame, the later of equals (the state it settles into). A move
 * over within BRIEF seconds needs no frame of its own, and the frames either side of it stay one group if it changed
 * nothing. A longer one (a camera travelling) is shown every MOVE_EVERY seconds where it has changed by MOVED, and
 * where it ends if the scene ends moving. Frames picked side by side that came out the same are one. Past `max`, `still`
 * is raised until they fit. A scene that never changes is one frame.
 */
export function pickKeyFrames(raw: Thumb[], step: number, { max = MAX_FRAMES, still = STILL }: { max?: number; still?: number } = {}): number[] {
  const n = raw.length;
  if (n <= 1) return n ? [0] : [];
  const thumbs = steadied(raw);
  // envelopes made as needed, the last few kept: holding one per sample would take several times the frames' memory
  const envelopes = new Map<number, Envelope>();
  const env = (k: number) => {
    let e = envelopes.get(k);
    if (e) { envelopes.delete(k); envelopes.set(k, e); return e; }
    envelopes.set(k, e = envelopeOf(thumbs[k]));
    if (envelopes.size > 32) envelopes.delete(envelopes.keys().next().value!);
    return e;
  };
  const lumas = new Map<number, { q: Luma; h: Luma }>(), luma = (k: number) => lumas.get(k) ?? lumas.set(k, { q: lumaOf(thumbs[k], 4), h: lumaOf(thumbs[k], 2) }).get(k)!;
  const memo = new Map<number, number>(), moved = new Map<number, number>();
  const key = (i: number, j: number) => i < j ? i * n + j : j * n + i;
  /** As they are. */
  const d = (i: number, j: number) => {
    if (i === j) return 0;
    let v = memo.get(key(i, j));
    if (v === undefined) memo.set(key(i, j), v = outside(thumbs[i], env(i), thumbs[j], env(j)));
    return v;
  };
  /** With the camera's move taken out (looked for only where it could matter). */
  const changed = (i: number, j: number, tau: number) => {
    const plain = d(i, j);
    if (plain <= tau) return plain;
    let v = moved.get(key(i, j));
    if (v === undefined) moved.set(key(i, j), v = Math.min(plain, outside(thumbs[i], env(i), thumbs[j], env(j), moveBetween(luma(i), luma(j)))));
    return v;
  };
  // how much a frame is moving: its larger change to either neighbour
  const motion = thumbs.map((_, k) => Math.max(k ? d(k - 1, k) : 0, k < n - 1 ? d(k, k + 1) : 0));
  // a move of L seconds marks about L / step + 1 samples as moving (each side of a change counts)
  const brief = Math.round(BRIEF / step) + 1, every = Math.max(1, Math.round(MOVE_EVERY / step));
  for (let tau = still, far = MOVED; ; tau = Math.min(1, tau * 1.25), far = Math.min(1, far * 1.25)) {
    const picks: number[] = [];
    let group: number[] = [];
    // a group's frame: its stillest (motion counted in quarters of tau, so noise is no difference), the later of equals
    const close = () => {
      if (group.length) picks.push(group.reduce((best, k) => Math.floor(motion[k] * 4 / tau) <= Math.floor(motion[best] * 4 / tau) ? k : best));
      group = [];
    };
    for (let k = 0; k < n;) {
      if (motion[k] <= tau) {
        if (group.length && changed(group[0], k, tau) > tau) close();
        group.push(k++);
        continue;
      }
      let e = k, along = -1;
      while (e < n && motion[e] > tau) e++;
      if (e - k > brief) {
        close();
        for (let c = k + Math.floor(every / 2); c < e; c += every) if (!picks.length || d(picks.at(-1)!, c) > far) { picks.push(c); along = c; }
      }
      // a scene that ends moving, however briefly: where it gets to (in place of a frame of the move just before it)
      if (e === n) {
        close();
        if (along >= 0 && along === picks.at(-1) && n - 1 - along <= every / 2) picks[picks.length - 1] = n - 1;
        else if (picks.at(-1) !== n - 1 && (!picks.length || changed(picks.at(-1)!, n - 1, tau) > tau)) picks.push(n - 1);
      }
      k = e;
    }
    close();
    // nothing holds still for long anywhere (a scene shorter than a move): its stillest frame
    if (!picks.length) return [motion.reduce((best, m, k) => m <= motion[best] ? k : best, 0)];
    // neighbours that came out the same (a move that came back) are one: the later stays. As they are: a thing sliding
    // over a plain ground would pass for the camera moving
    const kept = picks.filter((k, i) => i === picks.length - 1 || d(k, picks[i + 1]) > tau);
    if (kept.length <= max || tau >= 1) return kept.slice(-max);
  }
}

/** Where things go on a sheet, in px. */
export interface SheetLayout {
  cols: number; rows: number; width: number; height: number;
  /** The band at the top: the scene's number, title and time. */
  head: number;
  /** Each frame's own band above it: its number and time. */
  label: number;
  gap: number;
  cell: { w: number; h: number };
}

/** The most a sheet may measure either way: what the models it is for take whole before shrinking it. */
export const SHEET_MAX = 2048;

/**
 * The grid for `count` frames of a frame `frame` wide and high: as near 3:2 as it comes (a reviewing model shrinks
 * the longer side, so a squarer sheet keeps more of each frame), each frame as large as fits in SHEET_MAX, at most
 * 960 px wide (1280 alone).
 */
export function sheetLayout(count: number, frame: readonly [number, number]): SheetLayout {
  const aspect = frame[0] / frame[1], head = 60, label = 30, gap = 10, n = Math.max(1, count);
  let cols = 1, best = Infinity;
  for (let c = 1; c <= n; c++) {
    const r = Math.ceil(n / c);
    // a column more than the rows need leaves a gap: only as many columns as the last row fills
    if (Math.ceil(n / r) !== c) continue;
    const shape = Math.abs(Math.log(c * aspect / (r * (1 + label * aspect / 500)) / 1.5));
    if (shape < best - 1e-9) { best = shape; cols = c; }
  }
  const rows = Math.ceil(n / cols), most = n === 1 ? 1280 : 960;
  const byWidth = (SHEET_MAX - gap * (cols + 1)) / cols, byHeight = ((SHEET_MAX - head - gap * rows) / rows - label) * aspect;
  // the frame's longer side at most `most`
  const w = Math.floor(Math.min(aspect >= 1 ? most : most * aspect, byWidth, byHeight)), h = Math.round(w / aspect);
  return { cols, rows, head, label, gap, cell: { w, h }, width: gap * (cols + 1) + cols * w, height: head + rows * (label + h + gap) };
}

/** A time in the video as a frame is labelled with: 1:08.4. */
export const stamp = timecodeTenths;

/** One scene's sheet, for the narration file. Times are the video's own. */
export interface SheetScene {
  /** Its number in the video, from 1. */
  n: number;
  id: string;
  title: string;
  chapter?: string;
  start: number;
  end: number;
  image: string;
  frames: number[];
}

/** The sheet's file name: sc05-the-gap.jpg. */
export const sheetFile = (n: number, id: string) => `sc${pad2(n)}-${id.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 60)}.jpg`;

/**
 * The narration file that goes with the sheets, written for the model reviewing them: how to read a sheet, then per
 * scene its image, its frames' times, and each line of narration with the frames on screen while it is said.
 * `cues` are the video's own times.
 */
export function narrationText(o: { title: string; board: string; scenes: SheetScene[]; total: number; cues: Cue[]; voiced: boolean; made: Date }): string {
  const first = o.scenes[0], last = o.scenes.at(-1)!, out: string[] = [];
  const when = `${o.made.getFullYear()}-${pad2(o.made.getMonth() + 1)}-${pad2(o.made.getDate())} ${pad2(o.made.getHours())}:${pad2(o.made.getMinutes())}`;
  out.push(`${o.title} — key frames for a visual review`);
  out.push(`Board ${o.board} · ${o.scenes.length === 1 ? `scene ${first.n}` : `scenes ${first.n}–${last.n}`} of ${o.total} · ${timecode(first.start)}–${timecode(last.end)} · made ${when}`);
  out.push('');
  out.push('How to read this: each scene is one image (named below). Its frames run left to right, top to bottom, each labelled with its number and its time in the video. Frames were picked where the picture changes, so a scene that holds still shows one frame and a busy one up to 16; moves shorter than a second are not shown midway.');
  out.push(o.voiced
    ? 'Under each scene is its narration, timed as the voice-over says it, with the frames on screen while each line plays.'
    : 'Under each scene is its narration. There is no current voice-over, so each line is timed by an estimate from the script.');
  for (const s of o.scenes) {
    out.push('', `SC ${pad2(s.n)} · ${s.title} — ${stamp(s.start)}–${stamp(s.end)} (${(s.end - s.start).toFixed(1)} s)${s.chapter ? ` · chapter "${s.chapter}"` : ''}`);
    out.push(`Image: ${s.image} · ${s.frames.length === 1 ? '1 frame (the picture holds)' : `${s.frames.length} frames`}: ${s.frames.map((t, i) => `#${i + 1} ${stamp(t)}`).join(', ')}`);
    const lines = o.cues.filter(c => c.start < s.end && c.end > s.start);
    if (!lines.length) out.push('  (no narration: the scene plays silent)');
    for (const c of lines) {
      const on = s.frames.flatMap((t, i) => t >= c.start && t < c.end ? [`#${i + 1}`] : []);
      out.push(`  ${stamp(c.start)}–${stamp(c.end)}  ${c.text}${on.length ? `  [${on.join(', ')}]` : ''}`);
    }
  }
  return `${out.join('\n')}\n`;
}
