// The Editor's timeline: the cut as the Program resolves it, one lane to a track, under the shared player.
// This first version shows the whole video and seeks; zoom, waveforms and editing follow (ED-08, ED-14).
import { Fragment, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref, useRef } from 'react';
import { tr } from '../i18n/index.ts';
import { EDIT_BUSES, pad2, timecode, timecodeTenths, type StoryboardDoc } from '../storyboard/types.ts';
import type { Program } from './program.ts';
import { summariseVoice, type BoardAnalysis } from './analysis.ts';

const at = (t: number, duration: number): CSSProperties => ({ left: `${t / duration * 100}%` });
const span = (start: number, end: number, duration: number): CSSProperties => ({ left: `${start / duration * 100}%`, width: `${Math.max(0, end - start) / duration * 100}%` });
const clipName = (id: string) => id.split('__').pop() ?? id;
export const formatDb = (db: number) => db === -Infinity ? '−∞ dB' : `${db > 0 ? '+' : db < 0 ? '−' : ''}${Math.abs(db).toFixed(1)} dB`;

export function EditorTimeline({ doc, program, index, onSeek, playhead }: {
  doc: StoryboardDoc; program: Program; index: number; onSeek(t: number): void; playhead: Ref<HTMLDivElement>;
}) {
  // The lane bodies share one column; the playhead and seeking measure it, not the lane names beside it.
  const body = useRef<HTMLDivElement>(null);
  const d = program.duration;
  const seekAt = (e: ReactPointerEvent) => {
    const r = body.current!.getBoundingClientRect();
    onSeek(Math.min(d, Math.max(0, (e.clientX - r.left) / r.width * d)));
  };
  const step = d > 600 ? 120 : d > 240 ? 60 : d > 90 ? 30 : d > 30 ? 10 : 5;
  const lane = (name: string, label: string, count: number, children: ReactNode) => (
    <div className={`editor-lane lane-${name}`} role="group" aria-label={`${label}: ${count}`}>
      <span className="editor-lane-name">{label}<small>{count}</small></span>
      <div className="editor-lane-body">{children}</div>
    </div>
  );
  return <section className="editor-timeline" aria-label={tr('Editor timeline')}>
    <div className="editor-ruler" aria-hidden="true">
      <span className="editor-lane-name" />
      <div className="editor-lane-body">
        {Array.from({ length: Math.floor(d / step) + 1 }, (_, k) => <span key={k} style={at(k * step, d)}>{timecode(k * step)}</span>)}
      </div>
    </div>
    <div className="editor-lanes"
      onPointerDown={e => { if ((e.target as HTMLElement).closest('.editor-lane-name')) return; e.currentTarget.setPointerCapture(e.pointerId); seekAt(e); }}
      onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seekAt(e); }}>
      {lane('scenes', tr('Scenes'), program.scenes.length, program.scenes.map((s, i) => {
        const scene = doc.scenes[i];
        return <div key={s.scene} className={`editor-item${i === index ? ' on' : ''}`} style={{ ...span(s.start, s.end, d), '--cat': doc.categories[scene.category]?.color } as CSSProperties}
          title={`${pad2(i + 1)} ${scene.title} · ${timecodeTenths(s.start)}–${timecodeTenths(s.end)}`}><span className="n">{pad2(i + 1)}</span> {scene.short}</div>;
      }))}
      {lane('voice', tr('Voice'), program.voice.length, program.voice.length
        ? program.voice.map(v => <div key={`${v.clip}:${v.srcIn}`} className="editor-item" style={span(v.start, v.start + v.srcOut - v.srcIn, d)} title={`${clipName(v.clip)} · ${timecodeTenths(v.start)} · ${(v.srcOut - v.srcIn).toFixed(2)} s`} />)
        : <span className="editor-lane-empty">{tr('No voice-over that matches the cut yet. Generate it in Voice-over.')}</span>)}
      {lane('music', tr('Music'), program.music.length, program.music.length
        ? program.music.map(m => <div key={m.cue} className="editor-item" style={span(m.start, m.end, d)} title={`${m.file}${m.loop ? ' · loops' : ''}`}>{m.file.split('/').pop()}{m.loop ? ' ↻' : ''}</div>)
        : <span className="editor-lane-empty">{tr('No music yet. Add it in Sound.')}</span>)}
      {lane('effects', tr('Effects'), program.effects.length, program.effects.length
        ? program.effects.map(e => <div key={e.id} className="editor-item mark" style={at(e.start, d)} title={`${e.id} · ${timecodeTenths(e.start)}`} />)
        : <span className="editor-lane-empty">{tr('No sound effects made yet.')}</span>)}
      <div className="editor-overlay" ref={body} aria-hidden="true"><div className="editor-playhead" ref={playhead} /></div>
    </div>
  </section>;
}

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
