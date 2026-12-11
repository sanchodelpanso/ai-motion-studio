// The character editor's timeline: the shot's prompts, its path keys and its kept ranges on one clock, with the
// take's beats as ticks. It zooms and pans in place (⌘/Ctrl + scroll or pinch zooms round the pointer, a plain scroll
// moves along it), as the cut's timeline does.
import { Maximize2, Pause, Play, Plus } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { clampZoom, fitZoom, frameTimecode, rulerStep } from '../editor/timeline-math.ts';
import type { Lock, PathKey, Pin, Shot } from './api.ts';

export type Sel = { kind: 'seg' | 'key' | 'lock' | 'pin'; i: number } | null;

export const LIMB_NAME: Record<Pin['limb'], string> = { LH: 'left hand', RH: 'right hand', LF: 'left foot', RF: 'right foot', HD: 'head' };
/** a pin's colour class: hand, foot or head */
export const limbKind = (l: Pin['limb']) => l === 'HD' ? 'head' : l[1] === 'H' ? 'hand' : 'foot';

interface Props {
  duration: number;
  fps: number;
  t: number;
  playing: boolean;
  onSeek(t: number): void;
  onTogglePlay(): void;
  motion: Shot['motion'];
  keys: PathKey[];
  locks: Lock[];
  pins: Pin[];
  marks: { at: number; text: string }[];
  /** the narration's words, where they are said (a shot with no voice: none) */
  words: { text: string; at: number; end: number }[];
  /** the take kept ranges are taken from (none: no range can be kept) */
  take: string | null;
  sel: Sel;
  onSel(s: Sel): void;
  /** record the shot as it is, for undo, before a change */
  snapshot(): void;
  edit(fn: (s: Shot) => Shot): void;
  onEditPrompt(i: number): void;
  onAddPrompt(): void;
  /** where the body is on the stage at a time: a new key's x */
  xAt(t: number): number;
}

const GUTTER = 78, RIGHT = 36;
const snap = (v: number, step: number) => Math.round(v / step) * step;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

export function ShotTimeline(p: Props) {
  const lanes = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [pps, setPps] = useState(0);
  const [scroll, setScroll] = useState(0);
  const fit = fitZoom(width, p.duration);
  const zoom = pps > 0 ? clampZoom(pps, width, p.duration, p.fps) : fit;
  const maxScroll = Math.max(0, p.duration * zoom - width);
  const sc = Math.min(Math.max(0, scroll), maxScroll);
  const X = (t: number) => t * zoom - sc;
  const T = (clientX: number) => (clientX - (lanes.current?.getBoundingClientRect().left ?? 0) - GUTTER + sc) / zoom;
  const fitted = zoom <= fit * 1.001;

  useLayoutEffect(() => {
    const el = lanes.current!;
    const size = () => setWidth(Math.max(100, el.clientWidth - GUTTER - RIGHT));
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    return () => ro.disconnect();
  }, []);

  // ⌘/Ctrl + scroll and pinch zoom round the pointer; a plain scroll moves along the timeline
  const live = useRef({ zoom, sc, width, duration: p.duration, fps: p.fps });
  live.current = { zoom, sc, width, duration: p.duration, fps: p.fps };
  useEffect(() => {
    const el = lanes.current!.parentElement!;
    const onWheel = (e: WheelEvent) => {
      const L = live.current, unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? L.width : 1;
      const x = e.clientX - lanes.current!.getBoundingClientRect().left - GUTTER;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const z = clampZoom(L.zoom * Math.exp(-e.deltaY * unit * 0.002), L.width, L.duration, L.fps);
        const at = (x + L.sc) / L.zoom;
        setPps(z);
        setScroll(at * z - x);
      } else {
        e.preventDefault();
        setScroll(L.sc + (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // a drag: pointer captured on the element pressed, `move` with the time under the pointer, `up` when let go
  const drag = useCallback((e: RPointerEvent, move: (t: number, first: boolean) => void, up?: () => void) => {
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    let first = true;
    const onMove = (ev: PointerEvent) => { move(T(ev.clientX), first); first = false; };
    const onUp = () => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp); up?.(); };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
  }, [zoom, sc]); // eslint-disable-line react-hooks/exhaustive-deps

  const seek = (e: RPointerEvent) => { p.onSeek(Math.max(0, Math.min(p.duration, T(e.clientX)))); drag(e, t => p.onSeek(Math.max(0, Math.min(p.duration, t)))); };

  // the ruler
  const { step, minor, frames } = rulerStep(zoom, 72, p.fps);
  const ticks: { t: number; major: boolean }[] = [];
  const every = Math.max(1, Math.round(step / minor));
  for (let i = Math.max(0, Math.floor(sc / zoom / minor)); i * minor <= (sc + width) / zoom + minor && ticks.length < 2000; i++) {
    ticks.push({ t: r3(i * minor), major: i % every === 0 });
  }

  // prompts, one after another
  let at = 0;
  const segs = p.motion.map(g => { const s = { from: at, to: at + g.sec, text: g.text }; at += g.sec; return s; });
  const isSel = (kind: NonNullable<Sel>['kind'], i: number) => p.sel?.kind === kind && p.sel.i === i;

  return <div className="ch-tl">
    <div className="ch-tl-row ch-tl-ruler">
      <div className="ch-tl-gutter">
        <button type="button" className="icon-btn" aria-label={p.playing ? 'Pause' : 'Play'} title={p.playing ? 'Pause (Space)' : 'Play (Space)'} onClick={p.onTogglePlay}>{p.playing ? <Pause size={15} /> : <Play size={15} />}</button>
        <span className="ch-time">{frameTimecode(p.t, true, p.fps)}</span>
      </div>
      <div className="ch-tl-track" onPointerDown={seek}>
        {ticks.map(k => <div key={k.t} className={k.major ? 'tick major' : 'tick'} style={{ left: X(k.t) }} />)}
        {ticks.filter(k => k.major).map(k => <span key={`l${k.t}`} className="tick-label" style={{ left: X(k.t) + 4 }}>{frameTimecode(k.t, frames, p.fps)}</span>)}
        {p.marks.map((m, i) => <div key={i} className="ch-mark" style={{ left: X(m.at) }} title={`${m.text} · ${m.at.toFixed(2)} s`} />)}
      </div>
      <button type="button" className="icon-btn ch-fit" aria-label="Fit" title="Fit the whole shot" disabled={fitted} onClick={() => { setPps(0); setScroll(0); }}><Maximize2 size={14} /></button>
    </div>

    <div className="ch-tl-lanes" ref={lanes}>
      <div className="ch-tl-row ch-tl-voice">
        <div className="ch-tl-gutter" title="The narration the shot plays with: each word where it is said">Voice</div>
        <div className="ch-tl-track" onPointerDown={e => { p.onSel(null); seek(e); }}>
          {p.words.filter(w => X(w.end) > -40 && X(w.at) < width + 40).map((w, i) => <span key={i} className={`ch-word${p.t >= w.at && p.t < w.end ? ' on' : ''}`}
            style={{ left: X(w.at), width: Math.max(3, (w.end - w.at) * zoom) }} title={`${w.text} · ${w.at.toFixed(2)} s`}>{w.text}</span>)}
        </div>
      </div>
      <div className="ch-tl-row">
        <div className="ch-tl-gutter" title="What the body does: one prompt after another. Double-click one to write it; drag its right edge to make it longer or shorter.">Prompts</div>
        <div className="ch-tl-track" onPointerDown={e => { p.onSel(null); seek(e); }}>
          {segs.map((g, i) => <div key={i} className={`ch-seg${isSel('seg', i) ? ' sel' : ''}`} style={{ left: X(g.from), width: Math.max(2, (g.to - g.from) * zoom - 2) }}
            title={`${g.text} (${g.from.toFixed(1)}–${g.to.toFixed(1)} s)`}
            onPointerDown={e => { e.stopPropagation(); p.onSel({ kind: 'seg', i }); }}
            onDoubleClick={() => p.onEditPrompt(i)}>
            <span>{g.text.replace(/^A person /, '')}</span>
            <i className="ch-edge" onPointerDown={e => drag(e, (t, first) => {
              if (first) p.snapshot();
              const sec = Math.max(0.4, snap(t - g.from, 0.1));
              p.edit(s => ({ ...s, motion: s.motion.map((m, j) => j === i ? { ...m, sec: r3(sec) } : m) }));
            })} />
          </div>)}
          <button type="button" className="ch-add" style={{ left: X(at) + 4 }} aria-label="Add a prompt" title="Add a prompt after the last" onPointerDown={e => e.stopPropagation()} onClick={p.onAddPrompt}><Plus size={13} /></button>
        </div>
      </div>

      <div className="ch-tl-row">
        <div className="ch-tl-gutter" title="Where the body is on the stage at a time: drag a key along the clock here, or its marker on the stage. Double-click to add one where the body is then.">Path</div>
        <div className="ch-tl-track" onPointerDown={e => { p.onSel(null); seek(e); }}
          onDoubleClick={e => {
            const t = r3(snap(Math.max(0, Math.min(p.duration, T(e.clientX))), 0.05));
            p.snapshot();
            const x = r3(p.xAt(t));
            p.edit(s => ({ ...s, path: [...(s.path ?? []), { t, x }].sort((a, b) => a.t - b.t) }));
          }}>
          {p.keys.slice(1).map((k, i) => {
            const a = p.keys[i];
            return <div key={`l${i}`} className={Math.abs(k.x - a.x) > 1e-4 ? 'ch-move' : 'ch-hold'} style={{ left: X(a.t), width: Math.max(0, (k.t - a.t) * zoom) }} title={Math.abs(k.x - a.x) > 1e-4 ? `moves ${(k.x - a.x).toFixed(2)} in ${(k.t - a.t).toFixed(2)} s` : `stays at ${k.x.toFixed(2)}`} />;
          })}
          {p.keys.map((k, i) => <div key={i} className={`ch-key${isSel('key', i) ? ' sel' : ''}`} style={{ left: X(k.t) }} title={`${k.t.toFixed(2)} s · x ${k.x.toFixed(2)}`}
            onPointerDown={e => {
              p.onSel({ kind: 'key', i });
              const lo = (p.keys[i - 1]?.t ?? -1) + 0.05, hi = (p.keys[i + 1]?.t ?? p.duration + 1) - 0.05;
              drag(e, (t, first) => {
                if (first) p.snapshot();
                const nt = r3(Math.max(Math.max(0, lo), Math.min(hi, snap(t, 0.05))));
                p.edit(s => ({ ...s, path: (s.path ?? []).map((q, j) => j === i ? { ...q, t: nt } : q) }));
              });
            }} />)}
        </div>
      </div>

      <div className="ch-tl-row">
        <div className="ch-tl-gutter" title={p.take ? `Keep: drag across the clock to keep that part of take ${p.take} as it is; the next takes change only the rest` : 'Keep: make a take first; then drag across the clock to keep part of it'}>Keep</div>
        <div className={`ch-tl-track${p.take ? '' : ' off'}`}
          onPointerDown={e => {
            p.onSel(null);
            if (!p.take || e.button !== 0) return seek(e);
            const t0 = r3(snap(Math.max(0, T(e.clientX)), 0.05)), take = p.take, n = p.locks.length;
            drag(e, (t, first) => {
              const t1 = r3(snap(Math.max(0, Math.min(p.duration, t)), 0.05));
              if (first) p.snapshot();
              const lock = { from: Math.min(t0, t1), to: Math.max(t0, t1), take };
              p.edit(s => ({ ...s, locks: [...(s.locks ?? []).slice(0, n), lock] }));
            }, () => {
              p.edit(s => ({ ...s, locks: (s.locks ?? []).filter(l => l.to - l.from >= 0.15) }));
              p.onSel({ kind: 'lock', i: n });
            });
          }}>
          {p.locks.map((l, i) => <div key={i} className={`ch-lock${isSel('lock', i) ? ' sel' : ''}`} style={{ left: X(l.from), width: Math.max(2, (l.to - l.from) * zoom) }}
            title={`Kept as in take ${l.take}: ${l.from.toFixed(2)}–${l.to.toFixed(2)} s`}
            onPointerDown={e => { e.stopPropagation(); p.onSel({ kind: 'lock', i }); }}>
            <span>keep · {l.take}</span>
            {(['from', 'to'] as const).map(side => <i key={side} className={`ch-edge ${side}`} onPointerDown={e => drag(e, (t, first) => {
              if (first) p.snapshot();
              const v = r3(snap(Math.max(0, Math.min(p.duration, t)), 0.05));
              p.edit(s => ({ ...s, locks: (s.locks ?? []).map((q, j) => j !== i ? q : side === 'from' ? { ...q, from: Math.min(v, q.to - 0.15) } : { ...q, to: Math.max(v, q.from + 0.15) }) }));
            })} />)}
          </div>)}
        </div>
      </div>
      <div className="ch-tl-row">
        <div className="ch-tl-gutter" title="Pins: a hand, foot or the head held on a spot (a head pin tips the body toward it). Drag a hand, foot or the top of the bean on the stage to pin it there at the playhead; here, drag a pin along the clock, or its right edge to hold it longer.">Pins</div>
        <div className="ch-tl-track" onPointerDown={e => { p.onSel(null); seek(e); }}>
          {p.pins.map((q, i) => {
            const end = q.to ?? q.t;
            return <div key={i} className={`ch-pin ${limbKind(q.limb)}${isSel('pin', i) ? ' sel' : ''}`} style={{ left: X(q.t) - 8, width: Math.max(30, (end - q.t) * zoom + 16) }}
              title={`${LIMB_NAME[q.limb]} at ${q.t.toFixed(2)}${end > q.t ? `–${end.toFixed(2)}` : ''} s`}
              onPointerDown={e => {
                p.onSel({ kind: 'pin', i });
                const grab = T(e.clientX) - q.t, len = end - q.t;
                drag(e, (t, first) => {
                  if (first) p.snapshot();
                  const nt = r3(Math.max(0, Math.min(p.duration, snap(t - grab, 0.05))));
                  p.edit(s => ({ ...s, pins: (s.pins ?? []).map((v, j) => j === i ? { ...v, t: nt, ...(len > 0 ? { to: r3(nt + len) } : {}) } : v) }));
                });
              }}>
              <span>{q.limb}</span>
              <i className="ch-edge" onPointerDown={e => drag(e, (t, first) => {
                if (first) p.snapshot();
                const v = r3(snap(Math.max(q.t, Math.min(p.duration, t)), 0.05));
                p.edit(s => ({ ...s, pins: (s.pins ?? []).map((w, j) => { if (j !== i) return w; const { to: _, ...rest } = w; return v > w.t ? { ...rest, to: v } : rest; }) }));
              })} />
            </div>;
          })}
        </div>
      </div>
      <div className="ch-playhead" style={{ left: GUTTER + X(p.t) }} />
    </div>
  </div>;
}
