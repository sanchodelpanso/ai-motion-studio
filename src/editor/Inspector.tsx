// The Editor's Inspector, on the right: with nothing selected, the cut as a whole (its levels, and what the audio
// analysis found in the voice); later, whatever is selected on the timeline.
import { Fragment } from 'react';
import { tr } from '../i18n/index.ts';
import { EDIT_BUSES, timecodeTenths } from '../storyboard/types.ts';
import type { Program } from './program.ts';
import { summariseVoice, type BoardAnalysis } from './analysis.ts';

export const formatDb = (db: number) => db === -Infinity ? '−∞ dB' : `${db > 0 ? '+' : db < 0 ? '−' : ''}${Math.abs(db).toFixed(1)} dB`;

/** What the Inspector shows with nothing selected: the cut as a whole. */
export function CutSummary({ program, analysis, analysisError }: { program: Program; analysis: BoardAnalysis | null; analysisError: string }) {
  const voiced = program.voice.reduce((n, v) => n + v.srcOut - v.srcIn, 0);
  return <div className="cut-summary">
    <p className="hint">{program.edited ? tr('This cut has edits.') : tr('This cut is unedited: it plays exactly as the storyboard lays it out.')}</p>
    <dl>
      <dt>{tr('Length')}</dt><dd>{timecodeTenths(program.duration)}</dd>
      <dt>{tr('Voice')}</dt><dd>{program.voice.length} {tr('clips')} · {voiced.toFixed(1)} s {tr('spoken')}</dd>
      <dt>{tr('Music')}</dt><dd>{program.music.length} {program.music.length === 1 ? tr('cue') : tr('cues')}</dd>
      <dt>{tr('Effects')}</dt><dd>{program.effects.length}</dd>
      <dt>{tr('Ducking')}</dt><dd>{program.duck.on ? `${formatDb(program.duck.amount)} · ${Math.round(program.duck.attack * 1000)} / ${Math.round(program.duck.release * 1000)} ms` : tr('Off')}</dd>
    </dl>
    <div className="field-label">{tr('Levels')}</div>
    <dl>{EDIT_BUSES.map(b => <Fragment key={b}><dt>{tr(b[0].toUpperCase() + b.slice(1))}</dt><dd>{formatDb(program.buses[b])}</dd></Fragment>)}</dl>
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
