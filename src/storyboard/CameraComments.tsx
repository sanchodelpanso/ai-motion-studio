// Under the split frame in the Camera view: the scene's camera moves on a timeline of its seconds, as the cut's timeline
// works (click or drag to seek; ⌘/Ctrl + scroll or pinch zooms round the pointer, a plain scroll moves along it; no
// scroll bar). Each move in its colour (the same as on the path in the view) with its easing drawn in it. Comments only
// while commenting (C, or the comment button): a click picks a move whole and a drag any piece of the scene, and a small
// box in the middle of the screen takes the comment, saved as an edit note over that stretch naming the camera clips it
// covers. Nothing here changes size or appears in the row as it is used, so the layout never moves.
import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import { cameraMoves, cameraNoteText, movesIn, type CameraMove } from '../mg/camera-view.ts';
import type { MotionScene } from '../mg/playback.ts';
import { rulerStep } from '../editor/timeline-math.ts';
import { tr } from '../i18n/index.ts';

const round1 = (v: number) => Math.round(v * 10) / 10;
/** The shortest stretch the timeline zooms to, in seconds. */
const MIN_SPAN = 0.25;

export function CameraComments({ ms, scene, start, onFrame, time, range, onRange, onSeek, onSend, commenting, onCommenting }: {
  ms: MotionScene | null; scene: string;
  /** Where the scene starts in the video, seconds. */
  start: number;
  /** Called with the video's time at every frame drawn (and at each seek); the playhead follows it without rendering. */
  onFrame(draw: (t: number) => void): () => void;
  /** The video's time now. */
  time(): number;
  range: [number, number] | null; onRange(r: [number, number] | null): void;
  /** Moves the playhead to seconds of the scene. */
  onSeek(s: number): void;
  /** Saves the comment over the stretch (seconds of the scene). */
  onSend(text: string, range: [number, number]): Promise<void>;
  /** Picking a stretch to comment on (C toggles it): off, a click or drag only seeks. */
  commenting: boolean; onCommenting(on: boolean): void;
}) {
  const moves = useMemo<CameraMove[]>(() => (ms ? cameraMoves(ms) : []), [ms, ms?.shown()]);
  const len = ms ? (ms.played.span?.length ?? ms.played.duration) : 0;
  const [words, setWords] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  /** The stretch of the scene the timeline shows, in seconds. */
  const [view, setView] = useState<[number, number]>([0, len]);
  const [width, setWidth] = useState(0);
  const track = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), playhead = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; t: number; moved: boolean } | null>(null);
  const live = useRef({ view, len, width, start });
  live.current = { view, len, width, start };
  /** The playhead put where the video's time is, straight on the element. */
  const place = (t: number) => {
    const el = playhead.current, { view: [a, b], len, start } = live.current;
    if (!el) return;
    const s = Math.max(0, Math.min(len, t - start));
    el.style.left = `${((s - a) / Math.max(1e-6, b - a)) * 100}%`;
    el.hidden = s < a || s > b;
  };
  useEffect(() => onFrame(place), [onFrame]);
  useEffect(() => place(time()), [view, start, len]);
  // a new scene starts whole, with nothing picked
  useEffect(() => { onRange(null); setView([0, len]); }, [scene, len]);
  useEffect(() => { setWords(''); setError(''); if (commenting && range) requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); }, [commenting, range?.[0], range?.[1]]);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    // ⌘/Ctrl + scroll and pinch zoom round the pointer; a plain scroll (either way) moves along the scene
    const onWheel = (e: WheelEvent) => {
      const { view: [a, b], len, width } = live.current;
      if (!width || !len) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? width : 1, span = b - a;
      if (e.ctrlKey || e.metaKey) {
        const x = (e.clientX - el.getBoundingClientRect().left) / width, at = a + x * span;
        const next = Math.max(Math.min(MIN_SPAN, len), Math.min(len, span * Math.exp(e.deltaY * unit * 0.002)));
        const from = Math.max(0, Math.min(len - next, at - x * next));
        setView([from, from + next]);
      } else {
        const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit * span / width;
        const from = Math.max(0, Math.min(len - span, a + d));
        setView([from, from + span]);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener('wheel', onWheel); };
  }, [!!ms]);

  if (!ms) return <div className="camera-timeline"><p className="hint">{tr('This scene plays no motion graph, so it has no camera moves to show.')}</p></div>;
  const [v0, v1] = view, span = Math.max(1e-6, v1 - v0), pps = width / span;
  const tOf = (clientX: number) => { const r = track.current!.getBoundingClientRect(); return Math.max(0, Math.min(len, v0 + (clientX - r.left) / Math.max(1, r.width) * span)); };
  const pct = (t: number) => `${((t - v0) / span) * 100}%`;
  const covered = range ? movesIn(moves, range) : [];
  const zoomed = span < len - 1e-3;
  const send = async () => {
    if (!range || !words.trim() || busy) return;
    setBusy(true); setError('');
    try {
      await onSend(cameraNoteText(words.trim(), { scene, range, moves: covered, take: ms.motion }), range);
      setWords(''); onRange(null);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  // the ruler: a labelled tick every step that leaves room for its label, minor ones between where they fit
  const { step, minor } = rulerStep(pps || 1, 56);
  const ticks: { t: number; major: boolean }[] = [];
  if (width) for (let t = Math.ceil(v0 / minor - 1e-6) * minor; t <= v1 + 1e-6; t += minor) {
    const major = Math.abs(t / step - Math.round(t / step)) < 1e-4;
    if (major || minor * pps >= 6) ticks.push({ t, major });
  }
  const tickLabel = (t: number) => `${step < 1 ? t.toFixed(step < .1 ? 2 : 1) : Math.round(t)} s`;

  return <div className={`camera-timeline${commenting ? ' commenting' : ''}`}>
    <button type="button" className="camera-comment-toggle" aria-pressed={commenting} onClick={() => onCommenting(!commenting)}
      title={commenting ? tr('Stop commenting (C or Esc)') : tr('Comment on a camera move (C): then click a move, or drag over a piece of the scene')}
      aria-label={tr('Comment on a camera move')}><MessageSquarePlus /></button>
    <div ref={track} className="camera-track" role="group" aria-label={tr('Camera moves over the scene')}
      onPointerDown={e => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const t = tOf(e.clientX);
        drag.current = { x: e.clientX, t, moved: false };
        if (!commenting) onSeek(t);
      }}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        if (!d.moved && Math.abs(e.clientX - d.x) < 4) return;
        d.moved = true;
        const t = tOf(e.clientX);
        if (commenting) onRange([round1(Math.min(d.t, t)), round1(Math.max(d.t, t))]);
        else onSeek(t);
      }}
      onPointerUp={e => {
        const d = drag.current; drag.current = null;
        if (!d || !commenting) return;
        if (d.moved) { onSeek(Math.min(d.t, tOf(e.clientX))); return; }
        // a click: the move there whole (the shortest, when they overlap), or nothing picked and the playhead moved there
        const there = moves.filter(m => d.t >= m.from && d.t <= m.to).sort((a, b) => (a.to - a.from) - (b.to - b.from))[0];
        if (there) { onRange([there.from, there.to]); onSeek(there.from + Math.min(.05, (there.to - there.from) / 2)); }
        else { onRange(null); onSeek(d.t); }
      }}>
      <div className="camera-ruler" aria-hidden="true">
        {ticks.map(k => <span key={k.t.toFixed(4)} className={k.major ? 'major' : ''} style={{ left: pct(k.t) }}>{k.major && <i>{tickLabel(k.t)}</i>}</span>)}
      </div>
      <div className="camera-lane">
        {moves.filter(m => m.to > v0 && m.from < v1).map(m => <div key={m.id} className={`camera-move${m.still ? ' still' : ''}${covered.includes(m) ? ' on' : ''}`}
          style={{ left: pct(m.from), width: `${((m.to - m.from) / span) * 100}%`, ['--move' as string]: m.colour }}
          title={`${m.id} · ${m.from.toFixed(1)}–${m.to.toFixed(1)} s${m.still ? ` · ${tr('a hold')}` : ` · ${m.ease}`}`}>
          {/* its easing: how far along the move the camera is over its time */}
          {m.curve.length > 1 && <svg viewBox="0 -0.15 1 1.3" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={m.curve.map((p, i) => `${i / (m.curve.length - 1)},${1 - p}`).join(' ')} vectorEffect="non-scaling-stroke" />
          </svg>}
          <span>{m.id}{!m.still && <em>{m.ease}</em>}</span>
        </div>)}
      </div>
      {range && <div className="camera-range" style={{ left: pct(range[0]), width: `${((range[1] - range[0]) / span) * 100}%` }} />}
      <div ref={playhead} className="camera-playhead" />
    </div>
    <button type="button" className="quiet camera-fit" disabled={!zoomed} onClick={() => setView([0, len])} title={tr('Show the whole scene (⌘ + scroll zooms)')}>{tr('Fit')}</button>
    {commenting && range && <div className="camera-say" role="dialog" aria-label={tr('Comment on the camera')}>
      <p className="camera-covers"><b>{range[0].toFixed(1)}–{range[1].toFixed(1)} s</b> · {covered.length ? covered.map(m => <span key={m.id} style={{ color: m.colour }}>{m.id} </span>) : tr('no camera clip')}</p>
      <input ref={input} value={words} placeholder={tr('e.g. this camera move is not needed, remove it')} aria-label={tr('Comment on the stretch picked')}
        onChange={e => setWords(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void send(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onRange(null); } }} />
      {error && <p className="error">{error}</p>}
      <div className="camera-say-actions">
        <button type="button" className="quiet" onClick={() => onRange(null)}>{tr('Cancel')}</button>
        <button type="button" className="go" disabled={!words.trim() || busy} onClick={() => void send()}>{busy ? tr('Saving…') : tr('Comment')}</button>
      </div>
    </div>}
  </div>;
}
