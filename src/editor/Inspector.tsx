// The Editor's Inspector, on the right: with nothing selected, the cut as a whole (its levels, and what the audio
// analysis found in the voice); otherwise whatever is selected on the timeline: a sentence, a pause inside one, or a
// silence of the layout.
import { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { DEFAULT_DUCK, EDIT_BUSES, isPause, pad2, pauseSeconds, timecodeTenths, type EditBus, type StoryboardDoc } from '../storyboard/types.ts';
import { voiceApi, type VoiceManifest } from '../voice/api.ts';
import type { Program } from './program.ts';
import { summariseVoice, type BoardAnalysis } from './analysis.ts';
import { editApi, type Takes } from './api.ts';
import { BREATH, LEAD, TAIL, clipParts, layoutSilences, type LayoutSilence } from './cut.ts';
import type { EditOp } from './ops.ts';
import type { Selection } from './useCut.ts';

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
      <dt>{tr('Voice')}</dt><dd>{program.clips.length} {tr('clips')} · {voiced.toFixed(1)} s {tr('spoken')}</dd>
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
  const v = analysis && summariseVoice(program.clips.map(c => c.clip), analysis);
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

const ms = (s: number) => `${Math.round(s * 1000)} ms`;
const signedMs = (s: number) => `${s > 0 ? '+' : s < 0 ? '−' : ''}${Math.round(Math.abs(s) * 1000)} ms`;
const SILENCE_NAMES: Record<LayoutSilence['kind'], string> = { lead: 'Silence before the first sentence', breath: 'Breath between sentences', pause: 'Written pause', tail: 'Ending of the scene' };

/** What the Inspector shows for what is selected on the timeline. */
export function SelectionInspector({ board, doc, program, voice, selected, onEdit, onSelect, error }: {
  board: string; doc: StoryboardDoc; program: Program; voice: VoiceManifest | null; selected: Selection;
  onEdit: EditCut; onSelect(selection: Selection | null): void; error: string;
}) {
  return <div className="cut-summary">
    <button type="button" className="quiet back" onClick={() => onSelect(null)}>← {tr('The whole cut')}</button>
    {selected.kind === 'clip' ? <ClipInspector board={board} doc={doc} program={program} voice={voice} clip={selected.clip} onEdit={onEdit} onSelect={onSelect} />
      : selected.kind === 'gap' ? <GapInspector program={program} clip={selected.clip} anchor={selected.anchor} onEdit={onEdit} />
      : <SilenceInspector doc={doc} scene={selected.scene} silenceKey={selected.key} onEdit={onEdit} />}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

function ClipInspector({ board, doc, program, voice, clip, onEdit, onSelect }: {
  board: string; doc: StoryboardDoc; program: Program; voice: VoiceManifest | null; clip: string; onEdit: EditCut; onSelect(selection: Selection | null): void;
}) {
  const c = program.clips.find(x => x.clip === clip), spoken = voice?.clips.find(x => x.id === clip);
  if (!c || !spoken) return <p className="hint">{tr('This sentence is not in the cut any more.')}</p>;
  const e = doc.edit?.clips?.[clip] ?? {}, { scene } = clipParts(clip), n = doc.scenes.findIndex(s => s.id === scene);
  const set = (field: 'gain' | 'fadeIn' | 'fadeOut' | 'trimIn' | 'trimOut' | 'offset', value: number, preview: boolean) => onEdit([{ op: 'clip', clip, set: { [field]: value } }], preview);
  const trimIn = e.trimIn ?? 0, trimOut = e.trimOut ?? 0;
  return <>
    <div className="field-label">{tr('Sentence')}<span>{pad2(n + 1)} · {timecodeTenths(c.start)} · {c.length.toFixed(2)} s</span></div>
    <p className="said">“{spoken.text}”</p>
    <Fader label={tr('Level')} value={e.gain ?? 0} min={-24} max={12} reset={0} format={formatDb} onChange={(v, p) => set('gain', v, p)} />
    <Fader label={tr('Fade in')} value={e.fadeIn ?? 0} min={0} max={2} step={0.01} reset={0} format={ms} onChange={(v, p) => set('fadeIn', v, p)} />
    <Fader label={tr('Fade out')} value={e.fadeOut ?? 0} min={0} max={2} step={0.01} reset={0} format={ms} onChange={(v, p) => set('fadeOut', v, p)} />
    <Fader label={tr('Trim start')} value={trimIn} min={0} max={Math.max(0, +(spoken.seconds - trimOut - 0.05).toFixed(2))} step={0.01} reset={0} format={ms} onChange={(v, p) => set('trimIn', v, p)} />
    <Fader label={tr('Trim end')} value={trimOut} min={0} max={Math.max(0, +(spoken.seconds - trimIn - 0.05).toFixed(2))} step={0.01} reset={0} format={ms} onChange={(v, p) => set('trimOut', v, p)} />
    <Fader label={tr('Slip')} value={e.offset ?? 0} min={-2} max={2} step={0.01} reset={0} format={signedMs} onChange={(v, p) => set('offset', v, p)} />
    <p className="hint">{tr('Slip moves the sentence alone, leaving what follows where it is. Dragging it on the timeline moves what follows too.')}</p>
    {!!c.gaps.length && <>
      <div className="field-label">{tr('Pauses inside it')}</div>
      <ul className="gap-list">{c.gaps.map(g => <li key={g.anchor}><button type="button" className="quiet" onClick={() => onSelect({ kind: 'gap', clip, anchor: g.anchor })}>
        {g.kind === 'phrase' ? tr('Pause') : tr('Gap between words')} · {ms(g.length)}{g.edited ? ` (${tr('as spoken')} ${ms(g.natural)})` : ''}</button></li>)}</ul>
    </>}
    {!!c.unmatched.length && <p className="hint warn">{c.unmatched.length} {c.unmatched.length === 1 ? tr('pause edit no longer matches: the sentence was spoken differently.') : tr('pause edits no longer match: the sentence was spoken differently.')}</p>}
    {spoken.engine === 'elevenlabs' && <TakeList board={board} clip={clip} text={spoken.text} playing={spoken.take ?? 0} built={voice?.built} onEdit={onEdit} />}
    <button type="button" className="quiet" disabled={!doc.edit?.clips?.[clip]} onClick={() => onEdit([{ op: 'clip', clip, reset: true }])}>{tr('Undo every change to this sentence')}</button>
  </>;
}

/** The takes of an ElevenLabs sentence: listen, star to keep, pick the one that plays, or speak it again. */
function TakeList({ board, clip, text, playing, built, onEdit }: { board: string; clip: string; text: string; playing: number; built?: number; onEdit: EditCut }) {
  const [takes, setTakes] = useState<Takes | null>(null), [error, setError] = useState(''), [asked, setAsked] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { setError(''); editApi.takes(board, clip).then(setTakes, e => setError((e as Error).message)); }, [board, clip, built]);
  useEffect(() => () => audio.current?.pause(), []);
  const listen = (take: number) => { audio.current?.pause(); audio.current = new Audio(editApi.takeUrl(board, clip, take)); audio.current.play().catch(() => undefined); };
  const again = () => {
    setAsked(true);
    voiceApi.generate(board, [clip], { newTake: [clip], budget: text.length }).catch(e => setError((e as Error).message)).finally(() => setAsked(false));
  };
  return <>
    <div className="field-label">{tr('Takes')}<span>{tr('the last 5 are kept, and the starred ones')}</span></div>
    {takes && <ul className="takes">{takes.takes.map(t => <li key={t.take} className={t.take === playing ? 'on' : undefined}>
      <button type="button" className="quiet" aria-label={`${tr('Listen to take')} ${t.take + 1}`} onClick={() => listen(t.take)}>▶</button>
      <span>{tr('Take')} {t.take + 1} · {t.seconds.toFixed(2)} s{t.take === playing ? ` · ${tr('plays')}` : ''}</span>
      <button type="button" className="quiet" aria-pressed={t.starred} title={t.starred ? tr('Starred: kept for good') : tr('Star to keep it for good')}
        onClick={() => editApi.star(board, clip, t.take, !t.starred).then(setTakes, e => setError((e as Error).message))}>{t.starred ? '★' : '☆'}</button>
      {t.take !== playing && <button type="button" className="quiet" onClick={() => onEdit([{ op: 'clip', clip, set: { take: t.take } }])}>{tr('Use')}</button>}
    </li>)}</ul>}
    <button type="button" className="quiet" disabled={asked} onClick={again} title={`${text.length} ${tr('ElevenLabs characters')}`}>{tr('Speak it again')} · {text.length} {tr('characters')}</button>
    {error && <p className="error">{error}</p>}
  </>;
}

function GapInspector({ program, clip, anchor, onEdit }: { program: Program; clip: string; anchor: string; onEdit: EditCut }) {
  const g = program.clips.find(x => x.clip === clip)?.gaps.find(x => x.anchor === anchor);
  if (!g) return <p className="hint">{tr('This pause is not in the cut any more.')}</p>;
  return <>
    <div className="field-label">{g.kind === 'phrase' ? tr('Pause inside a sentence') : tr('Gap between two words')}<span>{tr('as spoken')} {ms(g.natural)}</span></div>
    <Fader label={tr('Length')} value={g.length} min={0} max={Math.max(2, +(g.natural * 2).toFixed(2))} step={0.01} reset={g.natural} format={ms}
      onChange={(keep, preview) => onEdit([{ op: 'gap', clip, anchor, keep }], preview)} />
    <p className="hint">{tr('Shorter takes out the middle of the pause; longer adds silence there. The words either side are never cut. [ and ] change it by 50 ms (10 ms with Shift).')}</p>
    <button type="button" className="quiet" disabled={!g.edited} onClick={() => onEdit([{ op: 'gap', clip, anchor, keep: null }])}>{tr('Back to as spoken')}</button>
  </>;
}

function SilenceInspector({ doc, scene, silenceKey, onEdit }: { doc: StoryboardDoc; scene: string; silenceKey: string; onEdit: EditCut }) {
  const g = layoutSilences(doc).find(x => x.scene === scene && x.key === silenceKey), s = doc.scenes.find(x => x.id === scene);
  if (!g || !s) return <p className="hint">{tr('This silence is not in the cut any more.')}</p>;
  const item = s.narration.find(n => n.id === g.key);
  const natural = g.kind === 'lead' ? LEAD : g.kind === 'tail' ? TAIL : g.kind === 'breath' ? BREATH : item && isPause(item) ? pauseSeconds(item) : 0;
  return <>
    <div className="field-label">{tr(SILENCE_NAMES[g.kind])}<span>{pad2(doc.scenes.indexOf(s) + 1)} · {tr('laid out at')} {ms(natural)}</span></div>
    {item && isPause(item) && <p className="said">[{item.pause}]</p>}
    <Fader label={tr('Length')} value={+(g.end - g.start).toFixed(3)} min={0} max={Math.max(5, +(natural * 2).toFixed(2))} step={0.01} reset={natural} format={ms}
      onChange={(seconds, preview) => onEdit([{ op: 'sceneGap', scene, key: silenceKey, seconds }], preview)} />
    <p className="hint">{tr('What follows moves with it. A scene is never shorter than 2 s. [ and ] change it by 50 ms (10 ms with Shift).')}</p>
    <button type="button" className="quiet" disabled={!g.edited} onClick={() => onEdit([{ op: 'sceneGap', scene, key: silenceKey, seconds: null }])}>{tr('Back to the layout\'s length')}</button>
  </>;
}
