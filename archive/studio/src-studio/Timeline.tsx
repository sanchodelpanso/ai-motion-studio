import { useEffect, useRef, useState } from 'react';
import { round, stepDuration, type Compiled, type SceneDoc } from '../engine';
import { useTime } from './clock';
import type { Mode } from './Viewport';

const CATEGORY: Record<string, string> = {
  to: 'motion', by: 'motion', set: 'motion', move: 'motion', swap: 'motion', shake: 'motion', flip: 'motion',
  appear: 'reveal', disappear: 'reveal', draw: 'reveal', open: 'reveal', close: 'reveal',
  highlight: 'emphasis', unhighlight: 'emphasis', pulse: 'emphasis',
  camera: 'camera', orbit: 'camera', caption: 'caption', label: 'label', wait: 'wait',
};

interface Props {
  compiled: Compiled;
  doc: SceneDoc;
  playing: boolean;
  speed: number;
  loop: boolean;
  loopRange: [number, number] | null;
  mode: Mode;
  selectedStep: number | null;
  selectedId: string | null;
  selectedIds: string[];
  onTogglePlay(): void;
  onSeek(t: number): void;
  onSpeed(s: number): void;
  onLoop(l: boolean): void;
  onLoopRange(range: [number, number] | null): void;
  onMode(m: Mode): void;
  onSelectStep(i: number): void;
  onRetime(index: number, change: { at?: number; duration?: number }, phase: 'start' | 'move' | 'end'): void;
}

const fmt = (t: number) => t.toFixed(2).padStart(5, ' ');

export default function Timeline(p: Props) {
  const time = useTime();
  const lanes = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(600);
  const [zoom, setZoom] = useState(1);
  const [filter, setFilter] = useState(false);
  const [snap, setSnap] = useState(true);
  const duration = p.compiled.duration;
  const laneWidth = Math.max(availableWidth, duration * 72 * zoom);
  const pps = laneWidth / Math.max(duration, 0.1);

  useEffect(() => {
    const el = lanes.current!;
    const ro = new ResizeObserver(() => setAvailableWidth(Math.max(100, el.clientWidth - 232)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scrub = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const x0 = el.getBoundingClientRect().left;
    const seek = (clientX: number) => p.onSeek(Math.max(0, Math.min(duration, (clientX - x0) / pps)));
    el.setPointerCapture(e.pointerId);
    seek(e.clientX);
    const move = (ev: PointerEvent) => seek(ev.clientX);
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };

  const dragBar = (e: React.PointerEvent<HTMLElement>, index: number, edge: boolean) => {
    e.stopPropagation();
    p.onSelectStep(index);
    const rs = p.compiled.steps.find(s => s.index === index)!;
    const step = p.doc.timeline[index];
    if (edge && (step.do === 'set' || step.do === 'label')) return;
    const x0 = e.clientX, el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const extra = rs.end - rs.start - stepDuration(step);
    let started = false;
    const snapTime = (value: number) => {
      const rounded = round(Math.round(value * 20) / 20, 2);
      if (!snap) return rounded;
      const points = [0, duration, ...p.compiled.steps.filter(step => step.index !== index).flatMap(step => [step.start, step.end])];
      const nearest = points.reduce((best, point) => Math.abs(point - value) < Math.abs(best - value) ? point : best, rounded);
      return Math.abs(nearest - value) * pps <= 8 ? round(nearest, 2) : rounded;
    };
    const change = (clientX: number) => {
      const dt = (clientX - x0) / pps;
      return edge
        ? { duration: Math.max(0, round(snapTime(rs.end + dt) - rs.start - extra, 2)) }
        : { at: Math.max(0, snapTime(rs.start + dt)) };
    };
    const move = (ev: PointerEvent) => {
      if (!started) { if (Math.abs(ev.clientX - x0) < 3) return; started = true; p.onRetime(index, change(ev.clientX), 'start'); }
      p.onRetime(index, change(ev.clientX), 'move');
    };
    const up = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      if (started) p.onRetime(index, change(ev.clientX), 'end');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  };

  const tickStep = duration > 30 ? 5 : duration > 12 ? 2 : duration > 5 ? 1 : 0.5;
  const ticks = Array.from({ length: Math.floor(duration / tickStep) + 1 }, (_, i) => round(i * tickStep, 2));
  const visibleSteps = filter && p.selectedIds.length ? p.compiled.steps.filter(step => step.targets.some(target => p.selectedIds.includes(target))) : p.compiled.steps;
  const jumpStep = (direction: -1 | 1) => {
    const ordered = [...new Set(p.compiled.steps.flatMap(step => [step.start, step.end]))].sort((a, b) => a - b);
    const next = direction < 0 ? [...ordered].reverse().find(point => point < time - 0.001) : ordered.find(point => point > time + 0.001);
    if (next !== undefined) p.onSeek(next);
  };
  const selected = p.selectedStep === null ? null : p.compiled.steps.find(step => step.index === p.selectedStep);

  return (
    <section className="timeline" aria-label="Timeline">
      <div className="transport">
        <button className="icon-btn primary" onClick={p.onTogglePlay} aria-label={p.playing ? 'Pause' : 'Play'} title="Play / pause (Space)">
          {p.playing ? <svg viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>
            : <svg viewBox="0 0 16 16"><path d="M4 2.5v11a.8.8 0 0 0 1.2.7l9-5.5a.8.8 0 0 0 0-1.4l-9-5.5A.8.8 0 0 0 4 2.5z" /></svg>}
        </button>
        <button className="icon-btn" onClick={() => p.onSeek(0)} aria-label="Go to start" title="Go to start (Home)">
          <svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="2" height="11" rx=".8" /><path d="M13 3v10a.7.7 0 0 1-1.1.6L5.5 8.6a.7.7 0 0 1 0-1.2l6.4-5A.7.7 0 0 1 13 3z" /></svg>
        </button>
        <button className="icon-btn" onClick={() => jumpStep(-1)} aria-label="Previous step" title="Previous step"><span aria-hidden="true">‹</span></button>
        <button className="icon-btn" onClick={() => jumpStep(1)} aria-label="Next step" title="Next step"><span aria-hidden="true">›</span></button>
        <output className="time-readout" aria-live="off"><b>{fmt(time)}</b> / {duration.toFixed(2)}s</output>
        <label className="compact-select">Speed
          <select value={p.speed} onChange={e => p.onSpeed(Number(e.target.value))}>
            {[0.25, 0.5, 1, 1.5, 2].map(s => <option key={s} value={s}>{s}×</option>)}
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={p.loop} onChange={e => p.onLoop(e.target.checked)} /> Loop</label>
        {selected && <button className={`btn compact${p.loopRange?.[0] === selected.start && p.loopRange?.[1] === selected.end ? ' on' : ''}`} onClick={() => {
          const active = p.loopRange?.[0] === selected.start && p.loopRange?.[1] === selected.end;
          p.onLoopRange(active ? null : [selected.start, selected.end]);
        }}>Loop step</button>}
        <div className="segmented" role="radiogroup" aria-label="Edit mode">
          <button role="radio" aria-checked={p.mode === 'setup'} className={p.mode === 'setup' ? 'on' : ''} onClick={() => p.onMode('setup')} title="Edit starting positions (M)">Setup</button>
          <button role="radio" aria-checked={p.mode === 'animate'} className={p.mode === 'animate' ? 'on' : ''} onClick={() => p.onMode('animate')} title="Edits become keyframes at the playhead (M)">Animate</button>
        </div>
        <span className="transport-hint">{p.mode === 'animate' ? 'Edits create keyframes ending at the playhead' : 'Edits change where objects start'}</span>
        <label className="compact-select">Zoom<select aria-label="Timeline zoom" value={zoom} onChange={e => setZoom(Number(e.target.value))}>{[0.5, 1, 2, 4, 8].map(value => <option key={value} value={value}>{value}×</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={snap} onChange={e => setSnap(e.target.checked)} /> Snap</label>
        <label className="check"><input type="checkbox" checked={filter} disabled={!p.selectedIds.length} onChange={e => setFilter(e.target.checked)} /> Selection only</label>
      </div>
      <div className="lanes" ref={lanes}><div className="lanes-inner">
        <div className="row ruler-row">
          <div className="lane-head">{visibleSteps.length} / {p.compiled.steps.length} steps</div>
          <div className="lane ruler" onPointerDown={scrub} style={{ width: laneWidth }}>
            {ticks.map(t => <span key={t} className="tick" style={{ left: t * pps }}>{t}s</span>)}
          </div>
        </div>
        {visibleSteps.map(s => {
          const step = p.doc.timeline[s.index];
          const cat = CATEGORY[s.verb] ?? 'motion';
          const mine = s.targets.some(target => p.selectedIds.includes(target));
          return (
            <div key={String(step.id ?? s.index)} className={`row${p.selectedStep === s.index ? ' selected' : ''}${mine ? ' mine' : ''}`}>
              <button className="lane-head" onClick={() => p.onSelectStep(s.index)} title={step.note ?? s.summary}>
                <span className="idx">{s.index}</span><span className={`dot ${cat}`} />{s.summary}
              </button>
              <div className="lane" style={{ width: laneWidth }} onPointerDown={scrub}>
                {s.verb === 'label'
                  ? <span className="flag" style={{ left: s.start * pps }} onPointerDown={e => dragBar(e, s.index, false)}>{String(step.name)}</span>
                  : <span className={`bar ${cat}`} style={{ left: s.start * pps, width: Math.max(4, (s.end - s.start) * pps) }} onPointerDown={e => dragBar(e, s.index, false)}>
                    <span className="bar-label">{s.verb}</span>
                    <span className="bar-edge" onPointerDown={e => dragBar(e, s.index, true)} />
                  </span>}
              </div>
            </div>
          );
        })}
        <div className="playhead" style={{ left: 232 + time * pps }} />
      </div></div>
    </section>
  );
}
