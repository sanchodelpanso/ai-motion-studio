// A Short's stretches as rows: where each plays on the board (editable as m:ss.s), a filmstrip of the board's frames
// across it with the voice-over's waveform under them, how it comes in from the one before (a cut or a crossfade), and
// a way to leave it out. Clicking a filmstrip seeks the Short's player there.
import { useState } from 'react';
import { tr } from '../i18n/index.ts';
import type { BoardAnalysis } from '../editor/analysis.ts';
import type { Program } from '../editor/program.ts';
import { BoardThumb, drawVoiceWave, useFittedCanvas } from './short-frames.tsx';
import { MAX_FADE, MAX_SEGMENTS, segmentStarts, type ShortSegment } from './shorts.ts';
import type { StoryboardDoc } from './types.ts';

/** Each stretch's colour, in turn: its waveform and its edge. */
const COLORS = ['#9aa3ad', '#e0605e', '#2bb5a6', '#5b7cf0', '#c27be0', '#e0a84e'];
const FRAME_W = 64, FRAME_H = 36;

/** 968.5 → "16:08.5". */
export const clockTenth = (s: number) => { const v = Math.max(0, s), m = Math.floor(v / 60), r = v - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
/** "16:08.5", "1:02:03" or "968.5" → seconds; NaN when it is neither. */
export function parseClock(text: string): number {
  const parts = text.trim().split(':');
  if (!parts.length || parts.length > 3 || parts.some(p => !/^\d+(\.\d+)?$/.test(p))) return NaN;
  return parts.reduce((n, p) => n * 60 + Number(p), 0);
}

interface Props {
  segments: ShortSegment[];
  board: StoryboardDoc | null;
  doc: StoryboardDoc;
  program: Program;
  analysis: BoardAnalysis | null;
  disabled: boolean;
  onChange(segments: ShortSegment[]): void;
  onSeek(t: number): void;
}

export default function StretchTimeline({ segments, board, doc, program, analysis, disabled, onChange, onSeek }: Props) {
  const starts = segmentStarts(segments);
  const set = (i: number, patch: Partial<ShortSegment>) => onChange(segments.map((g, k) => k === i ? { ...g, ...patch } : g));
  return <section className="stretch-timeline" aria-labelledby="stretch-timeline-h">
    <div className="stretch-head"><h3 id="stretch-timeline-h">{tr('Visual timeline')}</h3><span className="hint">{tr('Action')}</span></div>
    <ol>{segments.map((g, i) => <li key={`${i}:${g.from}:${g.to}`} style={{ ['--stretch' as string]: COLORS[i % COLORS.length] }}>
      <span className="stretch-n">{i + 1}</span>
      <span className="stretch-range">
        <ClockInput value={g.from} disabled={disabled} label={tr('Stretch {n} starts at', { n: i + 1 })} onSet={v => v < g.to && set(i, { from: v })} />
        <span>–</span>
        <ClockInput value={g.to} disabled={disabled} label={tr('Stretch {n} ends at', { n: i + 1 })} onSet={v => v > g.from && v <= doc.duration && set(i, { to: v })} />
        <span className="hint">({(g.to - g.from).toFixed(1)} s)</span>
      </span>
      <Filmstrip segment={g} board={board} program={program} analysis={analysis} color={COLORS[i % COLORS.length]} onSeek={u => onSeek(starts[i] + u * (g.to - g.from))} />
      {i === 0
        ? <select value="opens" disabled aria-label={tr('How stretch {n} comes in', { n: 1 })}><option value="opens">{tr('opens')}</option></select>
        : <select value={g.fade ?? 0} disabled={disabled} aria-label={tr('How stretch {n} comes in', { n: i + 1 })} onChange={e => set(i, { fade: Number(e.target.value) || undefined })}>
          <option value={0}>{tr('cut')}</option>{[0.25, 0.5, MAX_FADE].map(f => <option key={f} value={f}>{tr('crossfade {s} s', { s: f })}</option>)}
        </select>}
      <button type="button" className="quiet" disabled={disabled || segments.length < 2} onClick={() => onChange(segments.filter((_, k) => k !== i))} aria-label={tr('Leave out stretch {n}', { n: i + 1 })}>×</button>
    </li>)}</ol>
    <button type="button" className="quiet stretch-add" disabled={disabled || segments.length >= MAX_SEGMENTS}
      onClick={() => { const last = segments[segments.length - 1]; onChange([...segments, { from: last.to, to: Math.min(doc.duration, last.to + 5) }]); }}>+ {tr('Add stretch')}</button>
  </section>;
}

/** Seconds of the board as m:ss.s, set on Enter or when left. */
function ClockInput({ value, disabled, label, onSet }: { value: number; disabled: boolean; label: string; onSet(v: number): void }) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => { const v = parseClock(text ?? ''); if (text !== null && Number.isFinite(v) && Math.abs(v - value) > 0.001) onSet(Math.round(v * 1000) / 1000); setText(null); };
  return <input className="mono" value={text ?? clockTenth(value)} disabled={disabled} aria-label={label} size={7}
    onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setText(null); }} />;
}

/** The board's frames across a stretch, as many as fit, with the voice-over's waveform along their foot. */
function Filmstrip({ segment, board, program, analysis, color, onSeek }: { segment: ShortSegment; board: StoryboardDoc | null; program: Program; analysis: BoardAnalysis | null; color: string; onSeek(u: number): void }) {
  const wave = useFittedCanvas(c => drawVoiceWave(c, segment.from, segment.to, program, analysis, color), [segment.from, segment.to, program, analysis, color]);
  const count = Math.max(2, Math.min(14, Math.floor((wave.width || 320) / FRAME_W)));
  const len = segment.to - segment.from;
  return <div className="filmstrip" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); onSeek(Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width))); }} title={tr('Click to play from here')}>
    <div className="filmstrip-frames">{Array.from({ length: count }, (_, k) => <BoardThumb key={k} board={board} t={segment.from + (k + 0.5) / count * len} w={FRAME_W * 2} h={FRAME_H * 2} />)}</div>
    <canvas ref={wave.ref} className="filmstrip-wave" aria-hidden="true" />
  </div>;
}
