// Small pictures for the Shorts workspace: the board's frame at a moment (the Shorts list's thumbnails, the stretches'
// filmstrips) and the voice-over's waveform under a stretch. Frames are drawn as the exporter draws them
// (shorts-render.ts), one at a time between other work, and kept per prepared board, so a list or a strip drawn again
// costs nothing.
import { useEffect, useRef, useState } from 'react';
import { decodePeaks, levelFor, type BoardAnalysis, type PeakLevel } from '../editor/analysis.ts';
import type { Program } from '../editor/program.ts';
import { BoardFrames } from './shorts-render.ts';
import type { StoryboardDoc } from './types.ts';

const kept = new WeakMap<StoryboardDoc, { frames: BoardFrames; pictures: Map<string, Promise<string>> }>();
let queue: Promise<unknown> = Promise.resolve();
const idle = () => new Promise<void>(r => (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 16)))(() => r()));

/** The board's frame at `t`, `w` × `h`, as an image URL; drawn in turn with the others asked for. */
export function boardFrame(board: StoryboardDoc, t: number, w: number, h: number): Promise<string> {
  let k = kept.get(board);
  if (!k) kept.set(board, k = { frames: new BoardFrames(board), pictures: new Map() });
  const key = `${t.toFixed(2)}:${w}x${h}`, had = k.pictures.get(key);
  if (had) return had;
  const { frames } = k;
  const next = queue.then(idle).then(() => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    frames.draw(c.getContext('2d')!, t);
    return c.toDataURL('image/jpeg', 0.82);
  });
  queue = next.catch(() => undefined);
  k.pictures.set(key, next);
  return next;
}

/** The board's frame at `t` as an <img>, a blank box until it is drawn. */
export function BoardThumb({ board, t, w = 192, h = 108, className }: { board: StoryboardDoc | null; t: number; w?: number; h?: number; className?: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    if (board) boardFrame(board, t, w, h).then(u => live && setSrc(u), () => undefined);
    return () => { live = false; };
  }, [board, t, w, h]);
  return src ? <img className={className} src={src} alt="" /> : <span className={`${className ?? ''} thumb-blank`} />;
}

const pairs = new WeakMap<PeakLevel, Int8Array>();
const pairsOf = (level: PeakLevel) => { let p = pairs.get(level); if (!p) pairs.set(level, p = decodePeaks(level)); return p; };

/**
 * The voice-over's waveform over board seconds `from`–`to`, across the whole canvas, in `color`: each column the
 * loudest and quietest of what plays in it.
 */
export function drawVoiceWave(c: HTMLCanvasElement, from: number, to: number, program: Program, analysis: BoardAnalysis | null, color: string) {
  const ctx = c.getContext('2d')!, w = c.width, h = c.height, mid = h / 2, per = (to - from) / w;
  ctx.clearRect(0, 0, w, h);
  if (!analysis || per <= 0) return;
  ctx.fillStyle = color;
  const pieces = program.voice.filter(v => v.start < to && v.start + v.srcOut - v.srcIn > from);
  for (let px = 0; px < w; px++) {
    const t0 = from + px * per, t1 = t0 + per;
    let lo = 0, hi = 0;
    for (const v of pieces) {
      const end = v.start + v.srcOut - v.srcIn;
      if (v.start >= t1 || end <= t0) continue;
      const a = analysis.clips[v.clip], level = a && levelFor(a.peaks, a.rate * per);
      if (!a || !level) continue;
      const p = pairsOf(level), s0 = v.srcIn + Math.max(t0, v.start) - v.start, s1 = v.srcIn + Math.min(t1, end) - v.start;
      for (let b = Math.floor(s0 * a.rate / level.bucket), last = Math.ceil(s1 * a.rate / level.bucket); b < last && b * 2 + 1 < p.length; b++) {
        lo = Math.min(lo, p[b * 2] / 128); hi = Math.max(hi, p[b * 2 + 1] / 128);
      }
    }
    if (hi - lo > 0.01) ctx.fillRect(px, mid - hi * mid, 1, Math.max(1, (hi - lo) * mid));
  }
}

/** A canvas sized to its box (device pixels), redrawn by `paint` when the box or `deps` change. */
export function useFittedCanvas(paint: (c: HTMLCanvasElement) => void, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState([0, 0]);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ro = new ResizeObserver(([e]) => setSize([Math.round(e.contentRect.width), Math.round(e.contentRect.height)]));
    ro.observe(c);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const c = ref.current;
    if (!c || !size[0] || !size[1]) return;
    const r = Math.min(2, window.devicePixelRatio || 1);
    Object.assign(c, { width: Math.round(size[0] * r), height: Math.round(size[1] * r) });
    paint(c);
  }, [size[0], size[1], ...deps]);
  return { ref, width: size[0] };
}
