// Samples the drawn scenes for the timeline's Motion lane (src/editor/motion.ts): each scene drawn small, off screen,
// a few times a second, and how much of the frame changed from one sample to the next. It works while the page is
// idle and stops while the video plays, nearest the playhead first, and keeps each scene's result by what draws it
// (its code, style, length and clock), so a cut only measures again the scenes it changed. Kept on this computer.
import { useEffect, useMemo, useRef, useState } from 'react';
import { SKETCH_FONTS, drawSketch } from '../storyboard/sketches/index.ts';
import { durationOf, type StoryboardDoc } from '../storyboard/types.ts';
import { codeKey, sceneRetime } from '../storyboard/voice-timing.ts';
import { MOTION_RATE, type SceneMotion } from './motion.ts';

const W = 128, H = 72;
/** A pixel has changed when its lightness moved by more than this (of 255). */
const DIFF = 10;
/** Milliseconds of work at a time, so the page stays responsive. */
const SLICE = 12;
const STORE = 'cs-motion.motion';
const VERSION = 1;

const cache = new Map<string, Uint8Array>();
const loaded = new Set<string>();
const encode = (a: Uint8Array) => { let s = ''; for (const v of a) s += String.fromCharCode(v); return btoa(s); };
const decode = (s: string) => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));

function load(board: string) {
  if (loaded.has(board)) return;
  loaded.add(board);
  try {
    const saved = JSON.parse(localStorage.getItem(`${STORE}.${board}`) ?? '{}') as Record<string, string>;
    for (const [k, v] of Object.entries(saved)) if (typeof v === 'string') cache.set(k, decode(v));
  } catch { /* a convenience: measured again */ }
}
/** Only the scenes of the board as it is now: what an earlier version measured is dropped. */
function save(board: string, keys: string[]) {
  try { localStorage.setItem(`${STORE}.${board}`, JSON.stringify(Object.fromEntries(keys.flatMap(k => cache.has(k) ? [[k, encode(cache.get(k)!)]] : [])))); } catch { /* storage full or off */ }
}

/** What a scene's frames depend on: its drawing, its look's style, its length, its clocks and its hand retime. */
function sceneKey(doc: StoryboardDoc, index: number) {
  const s = doc.scenes[index], code = doc.animatic?.scenes[s.id] ?? '', style = doc.animatic?.styles?.[s.id]?.style ?? doc.animatic?.style ?? '';
  const clock = s.visualClocks?.find(c => c.code === codeKey(code)), retime = sceneRetime(doc, s, code);
  return [VERSION, s.id, durationOf(s).toFixed(3), codeKey(code), codeKey(style), JSON.stringify(s.camera?.transition ?? null), clock ? codeKey(JSON.stringify(clock)) : '', s.dubClock ? codeKey(JSON.stringify(s.dubClock)) : '',
    retime ? codeKey(JSON.stringify(retime)) : ''].join('|');
}

/**
 * The motion of each scene `drawn` says is drawn, in `doc` (as the video draws it), once measured; and how many are
 * still to measure. Nothing is measured until `on`, and nothing while `paused`.
 */
export function useMotion(board: string, doc: StoryboardDoc | null, drawn: (scene: string) => boolean, { on, paused, near }: { on: boolean; paused: boolean; near: number }) {
  load(board);
  const [version, setVersion] = useState(0);
  const jobs = useMemo(() => doc ? doc.scenes.flatMap((s, i) => drawn(s.id) ? [{ i, key: sceneKey(doc, i) }] : []) : [], [doc, drawn]);
  const live = useRef({ doc, jobs, paused, near });
  live.current = { doc, jobs, paused, near };
  const missing = jobs.filter(j => !cache.has(j.key)).length;

  useEffect(() => {
    if (!on || !missing) return;
    let stop = false, timer = 0, saveTimer = 0;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    /** The scene being measured: which, its samples so far, and the frame before. */
    let current: { key: string; i: number; doc: StoryboardDoc; n: number; k: number; levels: Uint8Array; prev: Uint8Array | null } | null = null;
    const luma = () => {
      const d = c.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
      for (let p = 0, q = 0; q < out.length; p += 4, q++) out[q] = (d[p] * 54 + d[p + 1] * 183 + d[p + 2] * 19) >> 8;
      return out;
    };
    const next = () => {
      const { doc, jobs, near } = live.current;
      if (!doc) return null;
      const job = jobs.filter(j => !cache.has(j.key)).sort((a, b) => Math.abs(a.i - near) - Math.abs(b.i - near))[0];
      if (!job) return null;
      const d = durationOf(doc.scenes[job.i]), n = Math.max(1, Math.round(d * MOTION_RATE));
      return { key: job.key, i: job.i, doc, n, k: 0, levels: new Uint8Array(n), prev: null };
    };
    const work = () => {
      timer = 0;
      if (stop) return;
      if (live.current.paused) { timer = window.setTimeout(work, 400); return; }
      const t0 = performance.now();
      while (performance.now() - t0 < SLICE) {
        // A scene changed while it was measured is measured again as it is now.
        if (current && current.doc !== live.current.doc && !live.current.jobs.some(j => j.key === current!.key)) current = null;
        current ??= next();
        if (!current) { save(board, live.current.jobs.map(j => j.key)); setVersion(v => v + 1); return; }
        const m = current, d = durationOf(m.doc.scenes[m.i]);
        // Sample k is at k / n of the scene; the interval before it is how much changed since the one before.
        drawSketch(c, m.doc, m.i, Math.min(m.k / m.n, 1 - 0.001 / d), false);
        const frame = luma();
        if (m.prev) {
          let changed = 0;
          for (let q = 0; q < frame.length; q++) { const x = frame[q] - m.prev[q]; if (x > DIFF || x < -DIFF) changed++; }
          m.levels[m.k - 1] = Math.min(255, Math.round(changed / frame.length * 1000));
        }
        m.prev = frame;
        if (++m.k > m.n) {
          cache.set(m.key, m.levels);
          current = null;
          setVersion(v => v + 1);
          clearTimeout(saveTimer);
          saveTimer = window.setTimeout(() => save(board, live.current.jobs.map(j => j.key)), 1500);
        }
      }
      timer = window.setTimeout(work, 0);
    };
    // Once the faces have loaded (text drawn in the fallback would change when they arrive), and the page settled.
    Promise.all(SKETCH_FONTS.map(f => document.fonts.load(f))).catch(() => undefined).then(() => { if (!stop) timer = window.setTimeout(work, 800); });
    return () => { stop = true; clearTimeout(timer); clearTimeout(saveTimer); };
  }, [on, missing > 0, board]);

  const scenes = useMemo<SceneMotion[]>(() => doc ? jobs.flatMap(j => {
    const levels = cache.get(j.key), s = doc.scenes[j.i];
    return levels ? [{ scene: s.id, start: s.start, end: s.end, levels }] : [];
  }) : [], [doc, jobs, version]);
  return { scenes, pending: missing };
}
