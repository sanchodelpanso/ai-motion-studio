// The Editor's Inspector, on the right: with nothing selected, the cut as a whole (its levels, and what the audio
// analysis found in the voice); otherwise whatever is selected on the timeline: a sentence, a pause inside one, or a
// silence of the layout.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Pause, Play, Star, X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { DEFAULT_DUCK, EDIT_BUSES, isPause, pad2, partText, pauseSeconds, timecode, timecodeTenths, type EditBus, type StoryboardDoc, type StoryEdit, type StoryScene } from '../storyboard/types.ts';
import { voiceSource } from '../storyboard/narration.ts';
import { voiceApi, type EmotionLibrary, type EmotionPreview, type VoiceManifest } from '../voice/api.ts';
import { EMOTIONS, normaliseEmotions, parseEmotion, withEmotion } from '../voice/emotion.ts';
import { engineOf } from '../voice/engines.ts';
import { TIERS, fitToLength, sceneRoom, solveScene, type CondensePlan, type Tier } from './condense.ts';
import type { Program } from './program.ts';
import { summariseVoice, type BoardAnalysis } from './analysis.ts';
import { editApi, type Takes } from './api.ts';
import { BREATH, LEAD, TAIL, clipParts, layoutSilences, type LayoutSilence } from './cut.ts';
import type { EditOp } from './ops.ts';
import type { Selection } from './useCut.ts';
import { EffectInspector, MusicInspector, MusicSection } from './MusicInspector.tsx';
import { AssistSection } from './AssistPanel.tsx';
import { HistorySection } from './HistorySection.tsx';
import type { Proposal } from './assist.ts';
import type { SoundStatus } from '../sound/api.ts';

export { Fader, formatDb, type EditCut } from './controls.tsx';
import { Fader, formatDb, type EditCut } from './controls.tsx';

const BUS_NAMES: Record<EditBus, string> = { voice: 'Voice', music: 'Music', effects: 'Effects', master: 'Master' };

/** What the Inspector shows with nothing selected: the cut as a whole. */
export function CutSummary({ board, doc, saved, voice, sound, program, analysis, analysisError, time, onEdit, onSelect, onSound, onPropose, error }: {
  board: string; doc: StoryboardDoc; saved: StoryEdit | undefined; voice: VoiceManifest | null; sound: SoundStatus | null; program: Program; analysis: BoardAnalysis | null; analysisError: string;
  time(): number; onEdit: EditCut; onSelect(selection: Selection | null): void; onSound(): Promise<unknown>; onPropose(p: Proposal): void; error: string;
}) {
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
    {voiceSource(doc) === 'narration' && !!voice && <FitWhole doc={doc} voice={voice} duration={program.duration} onEdit={onEdit} />}
    <AssistSection board={board} doc={doc} program={program} analysis={analysis} library={sound?.manifest?.library ?? []} onPropose={onPropose} />
    <MusicSection board={board} doc={doc} program={program} sound={sound} time={time} onEdit={onEdit} onSelect={onSelect} onSound={onSound} />
    {error && <p className="error" role="alert">{error}</p>}
    <AnalysisSummary program={program} analysis={analysis} error={analysisError} />
    <HistorySection board={board} saved={saved} onEdit={onEdit} />
  </div>;
}

/** "m:ss", "m:ss.s" or seconds, as seconds; null when it is none of them. */
export function parseClock(text: string): number | null {
  const m = /^\s*(?:(\d+):)?(\d+(?:[.,]\d+)?)\s*$/.exec(text);
  if (!m) return null;
  const t = Number(m[1] ?? 0) * 60 + Number(m[2].replace(',', '.'));
  return Number.isFinite(t) && t > 0 ? t : null;
}

/** Fit the whole video to a length: each voiced scene condensed or lengthened by its share (ED-07). */
function FitWhole({ doc, voice, duration, onEdit }: { doc: StoryboardDoc; voice: VoiceManifest; duration: number; onEdit: EditCut }) {
  const [value, setValue] = useState(''), [note, setNote] = useState('');
  const clips = useMemo(() => new Map(voice.clips.map(c => [c.id, c])), [voice]);
  const fit = () => {
    const target = parseClock(value);
    if (!target) { setNote(tr('Write the length as m:ss, for example 1:30.')); return; }
    const { lengths, missing } = fitToLength(doc, clips, target);
    const ops = Object.entries(lengths).filter(([id, d]) => { const s = doc.scenes.find(x => x.id === id)!; return Math.abs(s.end - s.start - d) > 5e-4 || doc.edit?.scenes?.[id]?.duration !== undefined; })
      .map(([scene, d]): EditOp => ({ op: 'scene', scene, set: { duration: d } }));
    setNote(missing > 0.01 ? `${tr('The pauses go only so far: the video can be')} ${timecodeTenths(target + missing)} ${tr('at the shortest without faster speech or cutting a sentence.')}` : '');
    if (ops.length) onEdit(ops);
  };
  return <>
    <div className="field-label">{tr('Fit the whole video')}<span>{tr('now')} {timecode(duration)}</span></div>
    <form className="fit-row" onSubmit={e => { e.preventDefault(); fit(); }}>
      <input type="text" inputMode="decimal" value={value} placeholder={timecode(duration)} aria-label={tr('Length to fit the video to, as m:ss')} onChange={e => setValue(e.target.value)} />
      <button type="submit" disabled={!value.trim()}>{tr('Fit')}</button>
    </form>
    <p className="hint">{note || tr('Each scene gives or takes time from its pauses, the most where there is most room.')}</p>
  </>;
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
export function SelectionInspector({ board, doc, program, voice, sound, selected, onEdit, onSelect, error, onRemoveSentence, onComment, commentFocus, onRevoice, revoicing, onRevoiceDone }: {
  board: string; doc: StoryboardDoc; program: Program; voice: VoiceManifest | null; sound: SoundStatus | null; selected: Selection;
  onEdit: EditCut; onSelect(selection: Selection | null): void; error: string;
  /** A sentence taken out of the narration (it asks first); left out while it cannot be. */
  onRemoveSentence?(clip: string): void;
  /** A comment written on a sentence for the agent to reword it by, or one taken back; left out while it cannot be. */
  onComment?: SentenceComment;
  /** Changed to focus a sentence's comment box (C on the timeline). */
  commentFocus?: number;
  /** A sentence's words saved and only it spoken again; left out while the voice cannot be (a dub, a recording, a run going). */
  onRevoice?: Revoice;
  /** The sentence being revoiced: its new words, what is happening now (empty once it failed), and the error. */
  revoicing?: Revoicing | null;
  onRevoiceDone?(): void;
}) {
  return <div className="cut-summary">
    <button type="button" className="quiet back" onClick={() => onSelect(null)}>← {tr('The whole cut')}</button>
    {selected.kind === 'marker' ? <MarkerInspector doc={doc} id={selected.id} onEdit={onEdit} onSelect={onSelect} />
      : selected.kind === 'music' ? <MusicInspector board={board} doc={doc} program={program} library={sound?.manifest?.library ?? []} cue={selected.cue} onEdit={onEdit} />
      : selected.kind === 'effect' ? <EffectInspector board={board} doc={doc} program={program} effects={sound?.manifest?.effects ?? []} id={selected.id} onEdit={onEdit} />
      : selected.kind === 'scene' ? <SceneInspector doc={doc} voice={voice} scene={selected.scene} onEdit={onEdit} />
      : selected.kind === 'clip' ? <ClipInspector board={board} doc={doc} program={program} voice={voice} clip={selected.clip} onEdit={onEdit} onSelect={onSelect} onRemove={onRemoveSentence} onComment={onComment} commentFocus={commentFocus} onRevoice={onRevoice} revoicing={revoicing} onRevoiceDone={onRevoiceDone} />
      : selected.kind === 'gap' ? <GapInspector program={program} clip={selected.clip} anchor={selected.anchor} onEdit={onEdit} />
      : <SilenceInspector doc={doc} scene={selected.scene} silenceKey={selected.key} onEdit={onEdit} />}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

/** A sentence's words, saved into the narration, then spoken again alone. */
type Revoice = (clip: string, text: string) => Promise<void>;
type Revoicing = { clip: string; text: string; status: string; error?: string };
type SentenceComment = (clip: string, change: { text: string } | { remove: string }) => Promise<void>;

function ClipInspector({ board, doc, program, voice, clip, onEdit, onSelect, onRemove, onComment, commentFocus, onRevoice, revoicing, onRevoiceDone }: {
  board: string; doc: StoryboardDoc; program: Program; voice: VoiceManifest | null; clip: string; onEdit: EditCut; onSelect(selection: Selection | null): void;
  onRemove?(clip: string): void; onComment?: SentenceComment; commentFocus?: number; onRevoice?: Revoice; revoicing?: Revoicing | null; onRevoiceDone?(): void;
}) {
  const c = program.clips.find(x => x.clip === clip), spoken = voice?.clips.find(x => x.id === clip);
  const mine = revoicing?.clip === clip ? revoicing : null;
  // While it is spoken again the sentence has no audio in the cut: the status stands in for it, with its new words.
  if ((!c || !spoken) && mine) return <RevoiceStatus mine={mine} onDone={onRevoiceDone} />;
  const { scene, part } = clipParts(clip), item = doc.scenes.find(s => s.id === scene)?.narration.find(x => x.id === part);
  // The words as planned (with their tags, quotes and numbers), not as spoken: they are what is edited and saved.
  const planned = item && 'say' in item ? item.say : undefined;
  // Its audio no longer matches its words (reworded, or a revoice that did not finish): it can still be spoken from here.
  if ((!c || !spoken) && planned !== undefined && onRevoice && voiceSource(doc) === 'narration') return <>
    <div className="field-label">{tr('Sentence')}<span>{tr('no voice for these words yet')}</span></div>
    <SentenceWords board={board} clip={clip} said={planned} directed={engineOf(doc.voice) === 'voicestudio'} onRevoice={onRevoice} mine={mine} onDone={onRevoiceDone} />
  </>;
  if (!c || !spoken) return <p className="hint">{tr('This sentence is not in the cut any more.')}</p>;
  const e = doc.edit?.clips?.[clip] ?? {}, n = doc.scenes.findIndex(s => s.id === scene);
  const set = (field: 'gain' | 'fadeIn' | 'fadeOut' | 'trimIn' | 'trimOut' | 'offset', value: number, preview: boolean) => onEdit([{ op: 'clip', clip, set: { [field]: value } }], preview);
  const trimIn = e.trimIn ?? 0, trimOut = e.trimOut ?? 0;
  return <>
    <div className="field-label">{tr('Sentence')}<span>{pad2(n + 1)} · {timecodeTenths(c.start)} · {c.length.toFixed(2)} s</span></div>
    {onRevoice && voiceSource(doc) === 'narration' ? <SentenceWords board={board} clip={clip} said={planned ?? spoken.text} directed={engineOf(doc.voice) === 'voicestudio'} onRevoice={onRevoice} mine={mine} onDone={onRevoiceDone} /> : <p className="said">“{spoken.text}”</p>}
    {voiceSource(doc) === 'narration' && <SentenceComments doc={doc} clip={clip} onComment={onComment} focus={commentFocus} />}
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
    {onRemove && voiceSource(doc) === 'narration' && <button type="button" className="quiet danger" onClick={() => onRemove(clip)}
      title={tr('Takes the sentence out of the narration as a new plan revision (⇧⌫ on the timeline); the voice-over is laid out again without it')}>{tr('Take this sentence out')}</button>}
  </>;
}

/**
 * The sentence's words as a box, and (with a VoiceStudio voice) the moods it is directed with: pick some, hear the mix,
 * and every mix heard is kept to hear again. Save & revoice puts the words and moods in the narration and speaks only
 * this sentence again (the rest of the voice-over keeps its audio); unchanged, Revoice is a new reading of the same.
 */
function SentenceWords({ board, clip, said, directed, onRevoice, mine, onDone }: { board: string; clip: string; said: string; directed: boolean; onRevoice: Revoice; mine: Revoicing | null; onDone?(): void }) {
  const was = useMemo(() => parseEmotion(said), [said]);
  const [text, setText] = useState(was.words), [picked, setPicked] = useState(was.emotions);
  useEffect(() => { setText(was.words); setPicked(was.emotions); }, [clip, was]);
  const working = !!mine && !mine.error, words = text.trim(), now = withEmotion(words, picked), changed = now !== withEmotion(was.words.trim(), was.emotions);
  const go = () => { if (!working && words) void onRevoice(clip, now); };
  const toggle = (e: string) => setPicked(p => p.includes(e) ? p.filter(x => x !== e) : normaliseEmotions([...p, e]));
  return <div className="sentence-words">
    <textarea rows={3} value={working ? parseEmotion(mine.text).words : text} disabled={working} maxLength={2000} aria-label={tr('The words of this sentence')}
      onChange={e => setText(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(); } if (e.key === 'Escape') (e.target as HTMLElement).blur(); }} />
    {directed && <EmotionPicker board={board} words={words} picked={picked} disabled={working} onToggle={toggle} onSet={setPicked} />}
    {working ? <RevoiceStatus mine={mine} onDone={onDone} inline /> : <div className="range-row">
      <button type="button" disabled={!words} onClick={go} title={changed ? tr('Saves the words in the narration and speaks only this sentence again (⌘↩)') : tr('Speaks only this sentence again (⌘↩)')}>
        {changed ? tr('Save & revoice') : tr('Revoice')}</button>
      {changed && <button type="button" className="quiet" onClick={() => { setText(was.words); setPicked(was.emotions); }}>{tr('Undo my changes')}</button>}
    </div>}
    {mine?.error && <RevoiceStatus mine={mine} onDone={onDone} inline />}
  </div>;
}

const moodName = (list: string[]) => list.length ? list.join(' · ') : tr('no direction');
const mixKey = (list: string[]) => normaliseEmotions(list).join(',');

/**
 * Moods to direct a sentence with, as chips. The previews are one sample phrase spoken in the mixes that make sense
 * (at most 200, built once in the background for the board's voice and kept): the list under the chips is every mix
 * made that contains what is picked, to play or use. A mix outside the library is spoken on its own when asked.
 */
function EmotionPicker({ board, words, picked, disabled, onToggle, onSet }: { board: string; /** The sentence's words as typed: what "Hear it on this sentence" speaks. */ words: string; picked: string[]; disabled: boolean; onToggle(e: string): void; onSet(list: string[]): void }) {
  const [lib, setLib] = useState<EmotionLibrary | null>(null), [busy, setBusy] = useState<'' | 'sample' | 'sentence'>(''), [error, setError] = useState(''), [playing, setPlaying] = useState('');
  const audio = useRef<HTMLAudioElement | null>(null);
  const refresh = useCallback(() => voiceApi.emotionLibrary(board).then(setLib, e => setError((e as Error).message)), [board]);
  useEffect(() => { void refresh(); }, [refresh]);
  const building = !!lib?.building;
  useEffect(() => {
    if (!building) return;
    const id = setInterval(() => void refresh(), 1500);
    return () => clearInterval(id);
  }, [building, refresh]);
  useEffect(() => () => audio.current?.pause(), []);
  const ready = lib?.ready ?? [], here = ready.find(p => mixKey(p.emotions) === mixKey(picked));
  const play = (p: EmotionPreview) => {
    audio.current?.pause();
    const a = new Audio(p.url); audio.current = a; setPlaying(p.key);
    a.onended = a.onpause = () => setPlaying(k => k === p.key ? '' : k);
    a.play().catch(() => setPlaying(''));
  };
  const hear = async () => {
    if (here) return play(here);
    setBusy('sample'); setError('');
    try { const p = await voiceApi.emotionPreview(board, picked); await refresh(); play(p); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  /** The sentence's own words in this mix, before anything is saved; kept on the server, so the same again is instant. */
  const hearSentence = async () => {
    setBusy('sentence'); setError('');
    try { play(await voiceApi.emotionPreview(board, picked, words)); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  const toggleBuild = async () => {
    setError('');
    try { await voiceApi.buildEmotionLibrary(board, building ? 'stop' : 'build'); await refresh(); } catch (e) { setError((e as Error).message); }
  };
  const shown = ready.filter(p => picked.every(e => p.emotions.includes(e))).sort((a, b) => a.emotions.length - b.emotions.length || mixKey(a.emotions).localeCompare(mixKey(b.emotions)));
  return <div className="emotion-picker">
    <div className="field-label">{tr('Delivery')}<span>{moodName(picked)}</span></div>
    <div className="mood-chips" role="group" aria-label={tr('Moods')}>
      {[...EMOTIONS, ...picked.filter(e => !(EMOTIONS as readonly string[]).includes(e))].map(e => <button key={e} type="button" className="chip" aria-pressed={picked.includes(e)} disabled={disabled} onClick={() => onToggle(e)}>{e}</button>)}
    </div>
    <div className="range-row">
      <button type="button" disabled={disabled || !!busy || !words} onClick={() => void hearSentence()}
        title={tr('Speaks this sentence\'s words in this mix now, without saving anything; asking again plays it at once')}>
        {busy === 'sentence' ? tr('Speaking…') : tr('Hear it on this sentence')}</button>
      <button type="button" className="quiet" disabled={disabled || !!busy} onClick={() => void hear()}
        title={here ? tr('Plays the sample in this mix') : tr('Speaks the sample in this mix once and keeps it')}>
        {busy === 'sample' ? tr('Speaking…') : here ? tr('Hear the sample') : tr('Preview the sample')}</button>
      {lib && <button type="button" className="quiet" disabled={disabled || (!building && ready.length >= lib.total)} onClick={() => void toggleBuild()}
        title={tr('Speaks the sample once in each of the mixes that make sense together, one after another, and keeps them; those already made are skipped. It can be stopped and carried on.')}>
        {building ? tr('Stop') : ready.length >= lib.total ? tr('All previews made') : ready.length ? tr('Make the rest of the previews') : tr('Make the previews')}</button>}
    </div>
    {lib && <p className="hint">{lib.building ? <progress max={lib.building.total || 1} value={lib.building.done} /> : null}
      {ready.length} {tr('of')} {lib.total} {tr('previews made')}{lib.building ? ` · ${lib.building.done} ${tr('of')} ${lib.building.total} · ${lib.building.current}` : ''} · “{lib.phrase}”</p>}
    {(error || lib?.error) && <p className="error" role="alert">{error || lib?.error}</p>}
    {!!shown.length && <ul className="takes mood-previews">{shown.map(p => <li key={p.key} className={mixKey(p.emotions) === mixKey(picked) ? 'on' : undefined}>
      <button type="button" className="quiet" aria-label={`${tr('Listen to')} ${moodName(p.emotions)}`} onClick={() => play(p)}>{playing === p.key ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>
      <span>{moodName(p.emotions)} · {p.seconds.toFixed(1)} s</span>
      <span />
      {mixKey(p.emotions) !== mixKey(picked) && <button type="button" className="quiet" disabled={disabled} onClick={() => onSet(p.emotions)}>{tr('Use')}</button>}
    </li>)}</ul>}
  </div>;
}

/** Where a sentence being spoken again is: a moving bar and what the voice is doing; or why it failed. */
function RevoiceStatus({ mine, onDone, inline }: { mine: Revoicing; onDone?(): void; inline?: boolean }) {
  const body = mine.error
    ? <><p className="error" role="alert">{tr('Could not speak it again:')} {mine.error}</p><button type="button" className="quiet" onClick={onDone}>{tr('Dismiss')}</button></>
    : <><progress aria-label={tr('Revoicing')} /><span className="hint" role="status">{mine.status}</span></>;
  return inline ? <div className="revoice-status">{body}</div> : <div className="revoice-status">
    <div className="field-label">{tr('Revoicing this sentence')}</div><p className="said">“{mine.text}”</p>{body}</div>;
}

/**
 * What the creator asks of a sentence's words: comments for the agent ("Nvidia is said too often") and the length it was
 * dragged shorter to. Rewrite on the timeline does them all at once, the sentence's words only (tools/shorten.ts).
 */
function SentenceComments({ doc, clip, onComment, focus }: { doc: StoryboardDoc; clip: string; onComment?: SentenceComment; focus?: number }) {
  const { scene, part } = clipParts(clip);
  const mine = (doc.review?.findings ?? []).filter(f => !f.resolved && f.scenes?.length === 1 && f.scenes[0] === scene && (f.reword ?? f.shorten)?.part === part);
  const notes = mine.filter(f => f.reword), shorten = mine.find(f => f.shorten)?.shorten;
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { setText(''); setError(''); }, [clip]);
  useEffect(() => { if (focus) box.current?.focus(); }, [focus, clip]);
  const send = async (change: { text: string } | { remove: string }) => {
    if (!onComment || busy) return;
    setBusy(true); setError('');
    try { await onComment(clip, change); if ('text' in change) setText(''); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const add = () => { const t = text.trim(); if (t) void send({ text: t }); };
  return <div className="sentence-comments">
    <div className="field-label">{tr('For the agent')}<span>{tr('on Rewrite')}</span></div>
    {(!!notes.length || shorten) && <ul className="sentence-notes">
      {shorten && <li><span>{tr('Shorten to')} {shorten.seconds.toFixed(1)} s</span></li>}
      {notes.map(f => <li key={f.id}><MessageSquare className="glyph" aria-hidden /><span>{f.text}</span>
        {onComment && <button type="button" className="quiet icon" disabled={busy} onClick={() => void send({ remove: f.id })} aria-label={tr('Take this comment back')} title={tr('Take this comment back')}><X className="glyph" /></button>}</li>)}
    </ul>}
    {onComment && <form onSubmit={e => { e.preventDefault(); add(); }}>
      <textarea ref={box} rows={2} value={text} disabled={busy} maxLength={2000} placeholder={tr('e.g. “Nvidia” is said too often · connect this and the next')} aria-label={tr('Comment on this sentence')}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); add(); } if (e.key === 'Escape') (e.target as HTMLElement).blur(); }} />
      <button type="submit" className="quiet" disabled={busy || !text.trim()} title={tr('⌘↩')}>{tr('Comment')}</button>
    </form>}
    {!!mine.length && <p className="hint">{tr('Rewrite on the timeline reads these against the whole narration: this sentence and the two either side may be reworded, merged or taken out. Pictures and pauses stay.')}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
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
      <button type="button" className="quiet" aria-label={`${tr('Listen to take')} ${t.take + 1}`} onClick={() => listen(t.take)}><Play className="glyph filled" /></button>
      <span>{tr('Take')} {t.take + 1} · {t.seconds.toFixed(2)} s{t.take === playing ? ` · ${tr('plays')}` : ''}</span>
      <button type="button" className="quiet" aria-pressed={t.starred} title={t.starred ? tr('Starred: kept for good') : tr('Star to keep it for good')}
        onClick={() => editApi.star(board, clip, t.take, !t.starred).then(setTakes, e => setError((e as Error).message))}><Star className={t.starred ? 'glyph filled' : 'glyph'} /></button>
      {t.take !== playing && <button type="button" className="quiet" onClick={() => onEdit([{ op: 'clip', clip, set: { take: t.take } }])}>{tr('Use')}</button>}
    </li>)}</ul>}
    <button type="button" className="quiet" disabled={asked} onClick={again} title={`${text.length} ${tr('ElevenLabs characters')}`}>{tr('Speak it again')} · {text.length} {tr('characters')}</button>
    {error && <p className="error">{error}</p>}
  </>;
}

type GapReach = 'clip' | 'scene' | 'all';
const GAP_REACH: Record<GapReach, string> = { clip: 'this sentence', scene: 'this scene', all: 'the whole video' };

function GapInspector({ program, clip, anchor, onEdit }: { program: Program; clip: string; anchor: string; onEdit: EditCut }) {
  const g = program.clips.find(x => x.clip === clip)?.gaps.find(x => x.anchor === anchor);
  const [reach, setReach] = useState<GapReach>('scene');
  // The same change on the other pauses of its kind (between sentences' words, or inside them): as many ms longer or
  // shorter than each was spoken, never below nothing. Pauses already there are left out.
  const delta = g ? g.length - g.natural : 0, scene = clipParts(clip).scene;
  const targets = useMemo(() => !g || Math.abs(delta) < 0.0005 ? [] : program.clips
    .filter(c => reach === 'all' || (reach === 'scene' ? clipParts(c.clip).scene === scene : c.clip === clip))
    .flatMap(c => c.gaps.filter(x => x.kind === g.kind && !(c.clip === clip && x.anchor === anchor)).map(x => ({ clip: c.clip, anchor: x.anchor, keep: Math.min(30, Math.max(0, +(x.natural + delta).toFixed(3))), now: x.length })))
    .filter(t => Math.abs(t.keep - t.now) >= 0.0005), [program, g, delta, reach, scene, clip, anchor]);
  if (!g) return <p className="hint">{tr('This pause is not in the cut any more.')}</p>;
  const kind = g.kind === 'phrase' ? tr('pauses in sentences') : tr('gaps between words');
  return <>
    <div className="field-label">{g.kind === 'phrase' ? tr('Pause inside a sentence') : tr('Gap between two words')}<span>{tr('as spoken')} {ms(g.natural)}</span></div>
    <Fader label={tr('Length')} value={g.length} min={0} max={Math.max(2, +(g.natural * 2).toFixed(2))} step={0.01} reset={g.natural} format={ms}
      onChange={(keep, preview) => onEdit([{ op: 'gap', clip, anchor, keep }], preview)} />
    <p className="hint">{tr('Shorter takes out the middle of the pause; longer adds silence there. The words either side are never cut. [ and ] change it by 50 ms (10 ms with Shift).')}</p>
    <button type="button" className="quiet" disabled={!g.edited} onClick={() => onEdit([{ op: 'gap', clip, anchor, keep: null }])}>{tr('Back to as spoken')}</button>
    <div className="field-label">{tr('Same change on the other')} {kind}<span>{signedMs(delta)}</span></div>
    <div className="range-row">
      <select aria-label={tr('Where to apply it')} value={reach} onChange={e => setReach(e.target.value as GapReach)}>
        {(Object.keys(GAP_REACH) as GapReach[]).map(r => <option key={r} value={r}>{tr(GAP_REACH[r])}</option>)}</select>
      <button type="button" disabled={!targets.length} onClick={() => onEdit(targets.map(t => ({ op: 'gap' as const, clip: t.clip, anchor: t.anchor, keep: t.keep })))}
        title={tr('One step: ⌘Z takes them all back')}>{tr('Apply')}{targets.length ? ` · ${targets.length}` : ''}</button>
    </div>
    <p className="hint">{!delta || Math.abs(delta) < 0.0005 ? tr('Change this pause first: its change is what the others get.') : tr('Each is moved by the same number of ms from how it was spoken, never below nothing. One step: ⌘Z takes them all back.')}</p>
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

const secs = (n: number) => `${n.toFixed(2)} s`;
const signedSecs = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)} s`;
const TIER_NAMES: Record<Tier, string> = { pause: 'Written pauses', tail: 'Ending', breath: 'Breaths', phrase: 'Pauses in sentences', word: 'Gaps between words' };

/** Where a fitted length took its time from (or gave it to), and what it could not find. */
function PlanSummary({ plan }: { plan: CondensePlan }) {
  const tiers = TIERS.filter(t => plan.tiers[t]);
  return <>
    {tiers.length ? <ul className="plan-list">{tiers.map(t => <li key={t}><span>{tr(TIER_NAMES[t])}</span><span>{signedSecs(plan.tiers[t]!.seconds)} · {plan.tiers[t]!.count}</span></li>)}</ul>
      : <p className="hint">{tr('Nothing to change: it is already this long.')}</p>}
    {plan.missing > 0.001 && <p className="hint warn">{secs(plan.missing)} {tr('more would need faster speech or a sentence cut: every pause is at its shortest.')}</p>}
  </>;
}

const itemLabel = (scene: StoryScene, id: string) => { const n = scene.narration.find(x => x.id === id); if (!n) return id; const t = partText(n); return isPause(n) ? `[${t}]` : t.split(/\s+/).slice(0, 5).join(' ') + (t.split(/\s+/).length > 5 ? '…' : ''); };

function SceneInspector({ doc, voice, scene, onEdit }: { doc: StoryboardDoc; voice: VoiceManifest | null; scene: string; onEdit: EditCut }) {
  const s = doc.scenes.find(x => x.id === scene), i = s ? doc.scenes.indexOf(s) : -1;
  const clips = useMemo(() => new Map((voice?.clips ?? []).map(c => [c.id, c])), [voice]);
  if (!s) return <p className="hint">{tr('This scene is not in the cut any more.')}</p>;
  const asked = doc.edit?.scenes?.[scene] ?? {}, voiced = voiceSource(doc) === 'narration' && !!s.voiceTiming;
  const length = s.end - s.start;
  return <>
    <div className="field-label">{tr('Scene')}<span>{pad2(i + 1)} · {timecodeTenths(s.start)} · {secs(length)}</span></div>
    <p className="said">{s.title}</p>
    {!voiced ? <p className="hint">{tr('Its length follows its voice-over. Generate the voice for this scene to change it here.')}</p>
      : <SceneLength doc={doc} scene={s} clips={clips} asked={asked} onEdit={onEdit} />}
    <button type="button" className="quiet" disabled={!doc.edit?.scenes?.[scene]} onClick={() => onEdit([{ op: 'scene', scene, reset: true }])}>{tr('Undo every change to this scene')}</button>
  </>;
}

function SceneLength({ doc, scene: s, clips, asked, onEdit }: { doc: StoryboardDoc; scene: StoryScene; clips: Map<string, NonNullable<VoiceManifest>['clips'][number]>; asked: NonNullable<NonNullable<StoryboardDoc['edit']>['scenes']>[string]; onEdit: EditCut }) {
  const room = sceneRoom(doc, s, clips), natural = Math.max(2, room.natural), solution = solveScene(doc, s, clips), scene = s.id;
  const length = +(s.end - s.start).toFixed(3), shortest = Math.max(0.5, +(room.natural - room.room).toFixed(2));
  return <>
    <Fader label={tr('Length')} value={length} min={Math.min(shortest, length)} max={Math.max(+(natural * 2 + 5).toFixed(1), length)} step={0.05} reset={natural} format={secs}
      onChange={(v, preview) => onEdit([{ op: 'scene', scene, set: { duration: Math.abs(v - natural) < 1e-6 ? null : v } }], preview)} />
    <p className="hint">{asked.duration !== undefined ? `${tr('Its voice takes')} ${secs(natural)}; ${tr('as short as')} ${secs(shortest)} ${tr('with every pause at its shortest. Double-click the fader to go back.')}` : `${tr('As its voice takes it; as short as')} ${secs(shortest)} ${tr('with every pause at its shortest.')}`}</p>
    {solution.plan && <PlanSummary plan={solution.plan} />}
    <div className="field-label">{tr('When it is longer')}</div>
    <div className="choice-row" role="radiogroup" aria-label={tr('When it is longer')}>
      {([['hold', 'Hold at beats'], ['stretch', 'Slow evenly']] as const).map(([v, label]) => <label key={v} className="check">
        <input type="radio" name={`fill-${scene}`} checked={(asked.fill ?? 'hold') === v} onChange={() => onEdit([{ op: 'scene', scene, set: { fill: v === 'hold' ? null : 'stretch' } }])} />{tr(label)}</label>)}
    </div>
    <RangeEditor scene={s} asked={asked} plans={solution.ranges} onEdit={onEdit} />
  </>;
}

/** Parts of a scene given a length of their own, from one item of its narration to another. */
function RangeEditor({ scene: s, asked, plans, onEdit }: { scene: StoryScene; asked: NonNullable<NonNullable<StoryboardDoc['edit']>['scenes']>[string]; plans: { from: string; to: string; plan: CondensePlan }[]; onEdit: EditCut }) {
  const items = s.narration, [from, setFrom] = useState(items[0]?.id ?? ''), [to, setTo] = useState(items.at(-1)?.id ?? ''), [value, setValue] = useState('');
  const ranges = asked.ranges ?? [], scene = s.id;
  const valid = items.findIndex(n => n.id === from) <= items.findIndex(n => n.id === to) && (parseClock(value) ?? 0) > 0;
  const set = (next: typeof ranges) => onEdit([{ op: 'scene', scene, set: { ranges: next.length ? next : null } }]);
  return <>
    <div className="field-label">{tr('Part of the scene')}<span>{tr('its pauses fit it to a length')}</span></div>
    {!!ranges.length && <ul className="plan-list">{ranges.map(r => { const p = plans.find(x => x.from === r.from && x.to === r.to)?.plan; return <li key={`${r.from}-${r.to}`}>
      <span title={`${itemLabel(s, r.from)} → ${itemLabel(s, r.to)}`}>{itemLabel(s, r.from)} → {itemLabel(s, r.to)}</span>
      <span>{secs(r.length)}{p && p.missing > 0.001 ? ` (+${p.missing.toFixed(2)})` : ''} <button type="button" className="quiet" aria-label={tr('Remove')} onClick={() => set(ranges.filter(x => x !== r))}><X className="glyph" /></button></span></li>; })}</ul>}
    <form className="range-row" onSubmit={e => { e.preventDefault(); if (valid) { set([...ranges.filter(r => r.from !== from || r.to !== to), { from, to, length: parseClock(value)! }]); setValue(''); } }}>
      <select aria-label={tr('From')} value={from} onChange={e => setFrom(e.target.value)}>{items.map(n => <option key={n.id} value={n.id}>{itemLabel(s, n.id)}</option>)}</select>
      <select aria-label={tr('To')} value={to} onChange={e => setTo(e.target.value)}>{items.map(n => <option key={n.id} value={n.id}>{itemLabel(s, n.id)}</option>)}</select>
      <input type="text" inputMode="decimal" placeholder="s" aria-label={tr('Its length in seconds')} value={value} onChange={e => setValue(e.target.value)} />
      <button type="submit" disabled={!valid}>{tr('Set')}</button>
    </form>
  </>;
}

function MarkerInspector({ doc, id, onEdit, onSelect }: { doc: StoryboardDoc; id: string; onEdit: EditCut; onSelect(selection: Selection | null): void }) {
  const m = doc.edit?.markers?.find(x => x.id === id), [text, setText] = useState(m?.text ?? '');
  useEffect(() => setText(m?.text ?? ''), [m?.text]);
  if (!m) return <p className="hint">{tr('This marker is not on the timeline any more.')}</p>;
  const save = () => { if (text.trim() !== (m.text ?? '')) onEdit([{ op: 'marker', marker: { ...m, text: text.trim() } }]); };
  return <>
    <div className="field-label">{tr('Marker')}<span>{timecodeTenths(m.t)}</span></div>
    <input type="text" value={text} maxLength={200} placeholder={tr('What is here')} aria-label={tr('Marker name')} onChange={e => setText(e.target.value)} onBlur={save} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
    <p className="hint">{tr('↑ and ↓ stop at markers. Drag it along the ruler, or nudge it with , and .')}</p>
    <button type="button" className="quiet" onClick={() => { onEdit([{ op: 'markerRemove', id }]); onSelect(null); }}>{tr('Take the marker away')}</button>
  </>;
}
