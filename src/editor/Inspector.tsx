// The Editor's Inspector, on the right: with nothing selected, the cut as a whole (its levels, and what the audio
// analysis found in the voice); later, whatever is selected on the timeline.
import { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { DEFAULT_DUCK, EDIT_BUSES, timecodeTenths, type EditBus } from '../storyboard/types.ts';
import type { Program } from './program.ts';
import { summariseVoice, type BoardAnalysis } from './analysis.ts';
import type { EditOp } from './ops.ts';

/** Applies edits: heard at once while `preview`, saved when not. */
export type EditCut = (ops: EditOp[], preview?: boolean) => void;

/**
 * A level control: dragged, its value is heard at once; let go (or changed with the keyboard), it is saved.
 * Double-click puts it back to `reset`.
 */
export function Fader({ label, value, min, max, step = 0.5, reset, format, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; reset: number; format(v: number): string;
  onChange(value: number, preview: boolean): void;
}) {
  const [local, setLocal] = useState(value);
  // A value heard but not saved yet: the preview moves `value` too, so it cannot tell what is left to save.
  const pending = useRef<number | null>(null);
  useEffect(() => { if (pending.current === null) setLocal(value); }, [value]);
  const commit = () => { const v = pending.current; pending.current = null; if (v !== null) onChange(v, false); };
  return <label className="fader">
    <span className="fader-name">{label}</span>
    <input type="range" min={min} max={max} step={step} value={Math.min(max, Math.max(min, local))} aria-label={label} aria-valuetext={format(local)}
      onPointerUp={commit} onPointerCancel={commit} onKeyUp={commit} onBlur={commit}
      onChange={e => { const v = Number(e.target.value); setLocal(v); pending.current = v; onChange(v, true); }}
      onDoubleClick={() => { pending.current = null; setLocal(reset); onChange(reset, false); }} />
    <span className="fader-value">{format(local)}</span>
  </label>;
}

const BUS_NAMES: Record<EditBus, string> = { voice: 'Voice', music: 'Music', effects: 'Effects', master: 'Master' };
export const formatDb = (db: number) => db === -Infinity ? '−∞ dB' : `${db > 0 ? '+' : db < 0 ? '−' : ''}${Math.abs(db).toFixed(1)} dB`;

/** What the Inspector shows with nothing selected: the cut as a whole. */
export function CutSummary({ program, analysis, analysisError, onEdit, error }: { program: Program; analysis: BoardAnalysis | null; analysisError: string; onEdit: EditCut; error: string }) {
  const voiced = program.voice.reduce((n, v) => n + v.srcOut - v.srcIn, 0);
  return <div className="cut-summary">
    <p className="hint">{program.edited ? tr('This cut has edits.') : tr('This cut is unedited: it plays exactly as the storyboard lays it out.')}</p>
    <dl>
      <dt>{tr('Length')}</dt><dd>{timecodeTenths(program.duration)}</dd>
      <dt>{tr('Voice')}</dt><dd>{program.voice.length} {tr('clips')} · {voiced.toFixed(1)} s {tr('spoken')}</dd>
      <dt>{tr('Music')}</dt><dd>{program.music.length} {program.music.length === 1 ? tr('cue') : tr('cues')}</dd>
      <dt>{tr('Effects')}</dt><dd>{program.effects.length}</dd>
    </dl>
    <div className="field-label">{tr('Levels')}<span>{tr('double-click a fader to reset it')}</span></div>
    {EDIT_BUSES.map(b => <Fader key={b} label={tr(BUS_NAMES[b])} value={program.buses[b]} min={-40} max={12} reset={b === 'music' || b === 'effects' ? program.levelsBefore[b] : 0} format={formatDb}
      onChange={(db, preview) => onEdit([{ op: 'bus', bus: b, db }], preview)} />)}
    <div className="field-label">{tr('Music under the voice')}<span>{program.duck.on ? `${Math.round(program.duck.attack * 1000)} ms ${tr('down')} · ${Math.round(program.duck.release * 1000)} ms ${tr('back up')}` : ''}</span></div>
    <label className="check"><input type="checkbox" checked={program.duck.on} onChange={e => onEdit([{ op: 'duck', duck: { ...DEFAULT_DUCK, ...program.duck, on: e.target.checked } }])} />{tr('Lower the music while the voice speaks')}</label>
    {program.duck.on && <Fader label={tr('Lowered by')} value={program.duck.amount} min={-30} max={0} reset={DEFAULT_DUCK.amount} format={formatDb}
      onChange={(amount, preview) => onEdit([{ op: 'duck', duck: { ...program.duck, amount } }], preview)} />}
    {error && <p className="error" role="alert">{error}</p>}
    <AnalysisSummary program={program} analysis={analysis} error={analysisError} />
  </div>;
}

/** What the audio analysis found in the voice that plays: its pauses, its words and how loud it is. */
function AnalysisSummary({ program, analysis, error }: { program: Program; analysis: BoardAnalysis | null; error: string }) {
  const failed = analysis ? Object.entries(analysis.errors) : [];
  const v = analysis && summariseVoice(program.voice.map(p => p.clip), analysis);
  const signed = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`;
  const lufs = (n: number | null) => n === null ? '—' : `${signed(n)} LUFS`;
  return <>
    <div className="field-label">{tr('Audio analysis')}{analysis && <span>{analysis.total} {analysis.total === 1 ? tr('file') : tr('files')}</span>}</div>
    {error ? <p className="error">{error}</p>
      : !analysis ? <p className="hint">{tr('Reading the audio…')}</p>
      : analysis.pending ? <div className="analysis-progress" role="status">
          <progress max={analysis.total} value={analysis.total - analysis.pending} />
          <span className="hint">{tr('Analysing the audio:')} {analysis.total - analysis.pending} {tr('of')} {analysis.total}</span>
        </div>
      : !v?.analysed ? <p className="hint">{tr('No voice that plays in the cut to analyse yet.')}</p>
      : <dl>
          <dt>{tr('Pauses')}</dt><dd>{v.phrase} {tr('phrase')} · {v.word} {tr('between words')}</dd>
          <dt>{tr('Words')}</dt><dd>{v.words} · {v.exact === v.words ? tr('timed by ElevenLabs') : v.exact ? `${v.exact} ${tr('timed')}, ${v.words - v.exact} ${tr('estimated')}` : tr('estimated')}</dd>
          <dt>{tr('Loudness')}</dt><dd title={tr('Integrated loudness of the voice, and its quietest and loudest clip')}>{lufs(v.lufs)}{v.quietest !== null && v.loudest !== null && v.loudest - v.quietest >= 0.1 ? ` · ${signed(v.quietest)} … ${signed(v.loudest)}` : ''}</dd>
        </dl>}
    {!!failed.length && <p className="error" title={failed.map(([k, m]) => `${k}: ${m}`).join('\n')}>{failed.length} {failed.length === 1 ? tr('file could not be read') : tr('files could not be read')}.</p>}
  </>;
}
