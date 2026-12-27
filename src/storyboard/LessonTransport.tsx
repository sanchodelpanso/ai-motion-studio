// The lesson's time under it in the Lesson workspace: pause and play (Space), a step back or on (, and .), a scrubber
// over the step on screen from its start, and the speed. The lesson runs on its own clock here (src/lesson/clock.ts).
// A lesson has no set length (a move loops, a step waits for its learner), so the scrubber reaches as far as the step
// has been played, and at least a few seconds on; dragging past what has played plays it that far.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { lessonClock } from '../lesson/clock.ts';
import type { LessonPlayer } from '../lesson/main.ts';

const SPEEDS = [1, .5, .25, .1], STEP = 100, LEAST = 8000;

export default function LessonTransport({ player, ready }: { player: RefObject<LessonPlayer | null>; ready: boolean }) {
  const [view, setView] = useState({ at: 0, reach: LEAST, paused: false, rate: 1 });
  // the moment asked for while a seek runs: only the latest is gone to
  const wanted = useRef<number | null>(null), busy = useRef(false), reach = useRef(LEAST), step = useRef('');

  const read = (at?: number) => {
    const p = player.current, id = `${p?.where?.step ?? ''}`;
    if (id !== step.current) { step.current = id; reach.current = LEAST; }
    const now = at ?? p?.elapsed ?? 0;
    reach.current = Math.max(reach.current, Math.ceil(now / 1000) * 1000);
    const next = { at: Math.round(now / 50) * 50, reach: reach.current, paused: lessonClock.paused, rate: lessonClock.rate };
    setView(was => (was.at === next.at && was.reach === next.reach && was.paused === next.paused && was.rate === next.rate ? was : next));
  };
  useEffect(() => {
    const every = window.setInterval(() => { if (!busy.current && !player.current?.replaying) read(); }, 100);
    return () => window.clearInterval(every);
  }, []);

  const seek = async (ms: number) => {
    lessonClock.pause();
    wanted.current = Math.max(0, ms);
    read(wanted.current);
    if (busy.current) return;
    busy.current = true;
    try {
      while (wanted.current !== null) { const to: number = wanted.current; wanted.current = null; await player.current?.seek(to); }
    } finally { busy.current = false; read(); }
  };
  const toggle = () => { if (lessonClock.paused) lessonClock.play(); else lessonClock.pause(); read(); };
  const nudge = (by: number) => void seek((wanted.current ?? player.current?.elapsed ?? 0) + by);

  const keys = useRef({ toggle, nudge });
  keys.current = { toggle, nudge };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.composedPath()[0] as HTMLElement | undefined;
      // Space is the lesson's own on its buttons, and text's in a field
      if (t?.closest?.('textarea, select, input:not([type="range"]), [contenteditable="true"]') || (e.key === ' ' && t?.closest?.('button, [role="slider"], [role="button"], a'))) return;
      if (e.key === ' ') { e.preventDefault(); keys.current.toggle(); }
      else if (e.key === ',') keys.current.nudge(-STEP);
      else if (e.key === '.') keys.current.nudge(STEP);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const s = (ms: number) => (ms / 1000).toFixed(2);
  return <div className="lesson-transport" role="group" aria-label={tr('The lesson\'s time')}>
    <button type="button" className="panel-toggle head-icon" disabled={!ready} onClick={toggle} aria-label={view.paused ? tr('Play') : tr('Pause')}
      data-tooltip={view.paused ? tr('Play (Space)') : tr('Pause (Space)')}>{view.paused ? <Play /> : <Pause />}</button>
    <button type="button" className="panel-toggle head-icon" disabled={!ready} onClick={() => nudge(-STEP)} aria-label={tr('Back 0.1 s')} data-tooltip={tr('Back 0.1 s (,)')}><SkipBack /></button>
    <button type="button" className="panel-toggle head-icon" disabled={!ready} onClick={() => nudge(STEP)} aria-label={tr('On 0.1 s')} data-tooltip={tr('On 0.1 s (.)')}><SkipForward /></button>
    <input type="range" min={0} max={view.reach} step={50} value={Math.min(view.at, view.reach)} disabled={!ready} onChange={e => void seek(Number(e.target.value))}
      aria-label={tr('Time since this step started')} title={tr('Time since this step started. Going back plays the step again with the same knob changes; other clicks made on it are not repeated.')} />
    <span className="tc">{s(view.at)} s</span>
    <select value={view.rate} disabled={!ready} aria-label={tr('Speed')} title={tr('Speed')} onChange={e => { lessonClock.setRate(Number(e.target.value)); read(); }}>
      {SPEEDS.map(r => <option key={r} value={r}>{r}×</option>)}
    </select>
  </div>;
}
