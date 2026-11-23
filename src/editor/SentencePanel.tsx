// The pieces of a sentence's details: its audio with a waveform, the moods it is directed with, and the style previews.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, Mic as MicIcon, Pause, Play, Sparkles, Square, X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { voiceApi, type EmotionLibrary, type EmotionPreview } from '../voice/api.ts';
import { Mic } from '../voice/mic.ts';
import { wavBytes } from '../voice/recording.ts';
import { EMOTIONS, MIX_CATEGORIES, mixCategory, normaliseEmotions, type MixCategory } from '../voice/emotion.ts';

/** One audio at a time for a panel: tapping what is playing pauses it (and carries on from there), another one replaces it. */
export function useAudioToggle() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState({ key: '', playing: false, progress: 0 });
  useEffect(() => () => audio.current?.pause(), []);
  const toggle = useCallback((key: string, url: string) => {
    const a = audio.current;
    if (a && state.key === key && !a.ended) { if (a.paused) void a.play(); else a.pause(); return; }
    a?.pause();
    const n = new Audio(url); audio.current = n;
    setState({ key, playing: false, progress: 0 });
    n.onplay = () => setState(s => s.key === key ? { ...s, playing: true } : s);
    n.onpause = () => setState(s => s.key === key ? { ...s, playing: false } : s);
    n.onended = () => setState(s => s.key === key ? { key, playing: false, progress: 0 } : s);
    n.ontimeupdate = () => setState(s => s.key === key ? { ...s, progress: n.duration ? n.currentTime / n.duration : 0 } : s);
    n.play().catch(() => setState({ key: '', playing: false, progress: 0 }));
  }, [state.key]);
  const stop = useCallback(() => { audio.current?.pause(); audio.current = null; setState({ key: '', playing: false, progress: 0 }); }, []);
  return { ...state, toggle, stop, isPlaying: (key: string) => state.playing && state.key === key };
}

/** The loudness of an audio file in `n` slices, 0…1: what the waveform draws. */
function usePeaks(url: string, n: number): number[] | null {
  const [peaks, setPeaks] = useState<number[] | null>(null);
  useEffect(() => {
    let live = true;
    setPeaks(null);
    fetch(url).then(r => r.arrayBuffer()).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(buf => {
      const data = buf.getChannelData(0), step = Math.max(1, Math.floor(data.length / n)), out: number[] = [];
      for (let i = 0; i < n; i++) { let m = 0; for (let k = i * step; k < Math.min(data.length, (i + 1) * step); k++) m = Math.max(m, Math.abs(data[k])); out.push(m); }
      const top = Math.max(...out, 1e-6);
      if (live) setPeaks(out.map(v => v / top));
    }).catch(() => { if (live) setPeaks([]); });
    return () => { live = false; };
  }, [url, n]);
  return peaks;
}

/** A sentence's own audio under its words: play or pause, its waveform, how long it runs. */
export function ClipPlayer({ url, seconds }: { url: string; seconds: number }) {
  const player = useAudioToggle(), peaks = usePeaks(url, 72);
  return <div className="clip-player">
    <button type="button" className="quiet" onClick={() => player.toggle(url, url)} aria-label={player.isPlaying(url) ? tr('Pause') : tr('Play')}>
      {player.isPlaying(url) ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>
    <div className="wave" aria-hidden>
      {(peaks?.length ? peaks : Array.from({ length: 72 }, () => 0.06)).map((v, i, all) =>
        <i key={i} className={player.key === url && i / all.length < player.progress ? 'on' : undefined} style={{ height: `${Math.max(8, v * 100)}%` }} />)}
    </div>
    <span className="mono">{seconds.toFixed(2)} s</span>
  </div>;
}

const FIRST_CHIPS = 12;
export const moodName = (list: string[]) => list.length ? list.join(' · ') : tr('no direction');
const mixKey = (list: string[]) => normaliseEmotions(list).join(',');

/** The moods as chips: the ones picked first, each with a × to drop it; the rest follow, and + More shows them all. */
export function MoodChips({ picked, disabled, onToggle }: { picked: string[]; disabled: boolean; onToggle(e: string): void }) {
  const [all, setAll] = useState(false);
  const others = [...EMOTIONS].filter(e => !picked.includes(e)), list = [...picked, ...others], shown = all ? list : list.slice(0, Math.max(FIRST_CHIPS, picked.length));
  return <div className="mood-chips" role="group" aria-label={tr('Moods')}>
    {shown.map(e => <button key={e} type="button" className="chip" aria-pressed={picked.includes(e)} disabled={disabled} onClick={() => onToggle(e)}>
      {e}{picked.includes(e) && <X className="glyph" aria-hidden />}</button>)}
    {list.length > shown.length && <button type="button" className="chip more" onClick={() => setAll(true)}>+ {tr('More')}</button>}
    {all && <button type="button" className="chip more" onClick={() => setAll(false)}>{tr('Less')}</button>}
  </div>;
}

const SUGGESTED = 'Suggested';
type Category = typeof SUGGESTED | MixCategory;
type Mode = 'sample' | 'sentence';

/** One mix of the list: made (play or pause it, Apply it), not made yet (tap to speak it), or being spoken (a moving bar). */
function MixRow({ mix, label, url, seconds, playing, making, selected, applied, disabled, noWords, onHear, onApply }: {
  mix: string[]; label?: string; url?: string; seconds?: number; playing: boolean; making: boolean; selected: boolean; applied: boolean; disabled: boolean; noWords: boolean;
  onHear(): void; onApply(): void;
}) {
  const state = making ? 'making' : url ? 'made' : 'missing';
  return <li className={`mix-row ${state}${selected ? ' sel' : ''}${applied ? ' on' : ''}`} aria-busy={making}>
    <button type="button" className="quiet" disabled={making || (!url && noWords)} onClick={onHear}
      aria-label={`${state === 'missing' ? tr('Speak') : tr('Listen to')} ${moodName(mix)}`}
      title={state === 'missing' ? tr('Not made yet: speaks it once, then plays it') : undefined}>
      {making ? <Loader2 className="glyph spin" /> : state === 'missing' ? <Sparkles className="glyph" /> : playing ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>
    <span className="mix-name">{label ? <em>{label}</em> : null}{moodName(mix)}</span>
    <span className="mix-state">{making ? tr('Speaking…') : url ? `${(seconds ?? 0).toFixed(1)} s` : tr('Tap to generate')}</span>
    {applied ? <span className="applied"><Check className="glyph" aria-hidden />{tr('Applied')}</span> : <button type="button" className="quiet apply" disabled={disabled} onClick={onApply}>{tr('Apply')}</button>}
    {making && <progress aria-label={tr('Speaking…')} />}
  </li>;
}

/**
 * Previews of the moods, browsed by group so the 200 are never one long list. Sample: one fixed phrase in every mix that
 * makes sense, built once in the background for the board's voice. This sentence: its own words in a mix, spoken when
 * first asked for and kept. Playing needs nothing saved; Apply picks the mix, and Save & Revoice does the rest.
 */
export function StylePreviews({ board, words, picked, seed, disabled, onSet }: { board: string; words: string; picked: string[]; /** The take This sentence is spoken in: Apply then gives what was heard. */ seed?: number; disabled: boolean; onSet(list: string[]): void }) {
  // No direction has the key '', so "nothing" is null here, never '' (else that row looks busy and selected on open).
  const [lib, setLib] = useState<EmotionLibrary | null>(null), [mode, setMode] = useState<Mode>('sample'), [making, setMaking] = useState<string | null>(null), [error, setError] = useState('');
  const [category, setCategory] = useState<Category>(picked.length ? SUGGESTED : 'Single moods');
  // The row last played stays marked, whatever happens to it after (paused, finished, the list refreshed).
  const [selected, setSelected] = useState<string | null>(null);
  const [batch, setBatch] = useState<{ done: number; total: number } | null>(null), stopBatch = useRef(false);
  const player = useAudioToggle();
  const refresh = useCallback(() => voiceApi.emotionLibrary(board, words.trim() || undefined, seed).then(setLib, e => setError((e as Error).message)), [board, words, seed]);
  useEffect(() => { const id = setTimeout(() => void refresh(), 350); return () => clearTimeout(id); }, [refresh]);
  useEffect(() => () => { stopBatch.current = true; }, []);
  const building = !!lib?.building;
  useEffect(() => { if (!building) return; const id = setInterval(() => void refresh(), 1500); return () => clearInterval(id); }, [building, refresh]);
  // A first pick moves to what builds on it; letting go of every pick goes back to the single moods.
  const none = picked.length === 0;
  useEffect(() => { setCategory(c => none ? (c === SUGGESTED ? 'Single moods' : c) : SUGGESTED); }, [none]);

  const ready = lib?.ready ?? [], made = useMemo(() => new Map((lib?.sentence ?? []).map(p => [mixKey(p.emotions), p])), [lib?.sentence]);
  const pickedKey = mixKey(picked);
  const suggested = ready.filter(p => p.emotions.length > picked.length && picked.every(e => p.emotions.includes(e)));
  const groups = new Map<Category, EmotionPreview[]>([[SUGGESTED, suggested], ...MIX_CATEGORIES.map(c => [c, ready.filter(p => mixCategory(p.emotions) === c)] as [Category, EmotionPreview[]])]);
  // A short set is one list; groups are for a long one.
  const flat = (lib?.total ?? 0) <= 14;
  const cats = flat ? [] : ([SUGGESTED, ...MIX_CATEGORIES] as Category[]).filter(c => (c === SUGGESTED ? !none : true) && groups.get(c)!.length);
  const active = cats.includes(category) ? category : cats[0];
  const rows = [...(flat ? ready : groups.get(active) ?? [])].sort((a, b) => a.emotions.length - b.emotions.length || mixKey(a.emotions).localeCompare(mixKey(b.emotions)));

  /** The kept audio of a mix in this mode, if it has been spoken. */
  const found = (mix: string[]) => mode === 'sample' ? ready.find(p => mixKey(p.emotions) === mixKey(mix)) : made.get(mixKey(mix));
  /** Plays a mix: its kept audio, or (not made yet) speaks it first. */
  const hear = async (mix: string[], andPlay = true) => {
    const k = mixKey(mix), have = found(mix);
    setSelected(k);
    if (have) { if (andPlay) player.toggle(have.url, have.url); return; }
    setMaking(k); setError('');
    try {
      const p = await voiceApi.emotionPreview(board, mix, mode === 'sentence' ? words.trim() : undefined, mode === 'sentence' ? seed : undefined);
      await refresh(); if (andPlay) player.toggle(p.url, p.url);
    } catch (e) { setError((e as Error).message); throw e; } finally { setMaking(null); }
  };
  /** Every mix of the group not spoken yet on this sentence, one after another; Stop between them. */
  const makeGroup = async () => {
    const todo = rows.filter(p => !found(p.emotions)).map(p => p.emotions);
    stopBatch.current = false; setBatch({ done: 0, total: todo.length });
    try { for (let i = 0; i < todo.length && !stopBatch.current; i++) { await hear(todo[i], false); setBatch({ done: i + 1, total: todo.length }); } } catch { /* shown on the row */ }
    setBatch(null);
  };
  const toggleBuild = async () => {
    setError('');
    try { await voiceApi.buildEmotionLibrary(board, building ? 'stop' : 'build'); await refresh(); } catch (e) { setError((e as Error).message); }
  };
  const row = (mix: string[], key: string, label?: string) => {
    const k = mixKey(mix), f = found(mix);
    return <MixRow key={key} mix={mix} label={label} url={f?.url} seconds={f?.seconds} playing={!!f && player.isPlaying(f.url)} making={making === k} selected={selected === k}
      applied={k === pickedKey} disabled={disabled} noWords={mode === 'sentence' && !words.trim()} onHear={() => void hear(mix).catch(() => undefined)} onApply={() => { setSelected(k); onSet(mix); }} />;
  };
  const missing = mode === 'sentence' ? rows.filter(p => !found(p.emotions)).length : 0;
  return <div className="style-previews">
    <div className="style-head"><p className="field-label">{tr('Style previews')}</p>
      <div className="mode-seg" role="radiogroup" aria-label={tr('What the previews say')}>
        {(['sample', 'sentence'] as Mode[]).map(m => <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>{m === 'sample' ? tr('Sample') : tr('This sentence')}</button>)}</div></div>
    <p className="hint">{mode === 'sample' ? lib && `“${lib.phrase}”` : `${tr('Your own words in each mix, in take')} ${seed ?? ''}. ${tr('A mix is spoken the first time you play it, then kept; Apply and Revoice gives exactly what you heard.')}`}</p>
    {/* A pick that is already in the list is just marked there; a new combination gets its own row to hear first. */}
    {!rows.some(p => mixKey(p.emotions) === pickedKey) && <ul className="mix-list pinned">{row(picked, 'mine', tr('Your mix'))}</ul>}
    {!flat && <div className="cat-pills" role="tablist" aria-label={tr('Groups of mixes')}>
      {cats.map(c => <button key={c} type="button" role="tab" aria-selected={c === active} onClick={() => setCategory(c)}>{tr(c)} <em>{groups.get(c)!.length}</em></button>)}
    </div>}
    {mode === 'sentence' && missing > 0 && <div className="range-row build-row">
      <span className="hint">{batch ? `${batch.done} ${tr('of')} ${batch.total} ${tr('spoken')}` : `${missing} ${tr('in this group not spoken yet')}`}</span>
      <button type="button" className="quiet" disabled={disabled || (!batch && !words.trim())} onClick={() => batch ? (stopBatch.current = true) : void makeGroup()}>{batch ? tr('Stop') : tr('Speak them all')}</button>
    </div>}
    {!!rows.length && <ul className={`mix-list${flat ? ' flat' : ''}`}>{rows.map(p => row(p.emotions, p.key))}</ul>}
    {lib && mode === 'sample' && <div className="range-row build-row">
      <span className="hint">{lib.building ? <><progress max={lib.building.total || 1} value={lib.building.done} /> {lib.building.done} {tr('of')} {lib.building.total} · {lib.building.current}</> : `${ready.length} ${tr('of')} ${lib.total} ${tr('samples made')}`}</span>
      {(building || ready.length < lib.total) && <button type="button" className="quiet" disabled={disabled} onClick={() => void toggleBuild()}>{building ? tr('Stop') : ready.length ? tr('Make the rest') : tr('Make the samples')}</button>}
    </div>}
    {(error || lib?.error) && <p className="error" role="alert">{error || lib?.error}</p>}
  </div>;
}

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/**
 * Performing a sentence: you read it into the microphone, and the voice says the words right with the tone and stress of
 * your reading (its pitch and loudness follow yours; its pronunciation and timing stay the voice's). Record, hear the
 * result, then use it or try again.
 */
export function PerformSentence({ disabled, notReady, onPerform, onHear }: { disabled: boolean; /** Why recording waits (the words are not saved yet), if it does. */ notReady?: string; onPerform(wav: ArrayBuffer): Promise<void>; /** The recording's tone and stress on the voice's reading, nothing placed. */ onHear(wav: ArrayBuffer): Promise<Blob> }) {
  const [phase, setPhase] = useState<'idle' | 'opening' | 'recording' | 'review' | 'hearing' | 'sending'>('idle'), [error, setError] = useState('');
  const mic = useRef<Mic | null>(null), [level, setLevel] = useState(0), [seconds, setSeconds] = useState(0);
  const [take, setTake] = useState<{ wav: ArrayBuffer; url: string; seconds: number } | null>(null);
  const [heard, setHeard] = useState<{ url: string; seconds: number } | null>(null);
  const player = useAudioToggle();
  useEffect(() => () => { void mic.current?.close(); }, []);
  useEffect(() => () => { if (heard) URL.revokeObjectURL(heard.url); }, [heard]);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);
  useEffect(() => {
    if (phase !== 'recording') return;
    const id = setInterval(() => { setLevel(mic.current?.level.peak ?? 0); setSeconds(mic.current?.elapsed ?? 0); }, 80);
    return () => clearInterval(id);
  }, [phase]);
  const begin = async () => {
    setError(''); setPhase('opening'); player.stop(); setHeard(null);
    try {
      let settings: { deviceId?: string; noiseSuppression?: boolean } = {};
      try { settings = JSON.parse(localStorage.getItem('ems.booth') ?? '{}'); } catch { /* the system's input */ }
      mic.current = await Mic.open({ deviceId: settings.deviceId, noiseSuppression: !!settings.noiseSuppression });
      mic.current.start(true); setSeconds(0); setPhase('recording');
    } catch (e) { setError((e as Error).message); setPhase('idle'); }
  };
  const finish = async () => {
    const m = mic.current; if (!m) return;
    const samples = await m.stop(), rate = m.rate;
    await m.close(); mic.current = null;
    if (samples.length < rate * 0.4) { setError(tr('That was too short to use. Record the whole sentence.')); setPhase('idle'); return; }
    const wav = wavBytes(samples, rate);
    setTake({ wav, url: URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })), seconds: samples.length / rate }); setPhase('review');
  };
  /** The recording converted, not placed: played here, and kept on the server so using it next costs nothing. */
  const hear = async () => {
    if (!take) return;
    setPhase('hearing'); setError('');
    try {
      const blob = await onHear(take.wav), url = URL.createObjectURL(blob);
      const seconds = await new Promise<number>(resolve => { const a = new Audio(url); a.onloadedmetadata = () => resolve(a.duration); a.onerror = () => resolve(0); });
      setHeard({ url, seconds }); setPhase('review'); player.toggle('voice', url);
    } catch (e) { setError((e as Error).message); setPhase('review'); }
  };
  const use = async () => {
    if (!take) return;
    setPhase('sending'); setError('');
    try { await onPerform(take.wav); setTake(null); setPhase('idle'); } catch (e) { setError((e as Error).message); setPhase('review'); }
  };
  const busy = disabled || phase === 'sending' || phase === 'hearing';
  return <div className="perform">
    <div className="field-label">{tr('Perform it')}<span>{tr('your tone and stress, in this voice')}</span></div>
    {phase === 'idle' || phase === 'opening' ? <>
      <button type="button" className="quiet record" disabled={busy || phase === 'opening' || !!notReady} onClick={() => void begin()}>
        {phase === 'opening' ? <Loader2 className="glyph spin" /> : <MicIcon className="glyph" aria-hidden />}{tr('Record this sentence')}</button>
      <p className="hint">{notReady ?? tr('Read it as you want it said. The voice says the words right, with the tone and stress of your reading.')}</p>
    </> : phase === 'recording' ? <div className="perform-live">
      <button type="button" className="quiet stop" onClick={() => void finish()} aria-label={tr('Stop recording')}><Square className="glyph filled" /></button>
      <div className="meter" aria-hidden><i style={{ width: `${Math.min(100, Math.round(Math.sqrt(level) * 100))}%` }} /></div>
      <span className="mono">{fmtTime(seconds)}</span>
    </div> : <div className="perform-review">
      <div className="clip-player">
        <button type="button" className="quiet" onClick={() => take && player.toggle('mine', take.url)} aria-label={player.isPlaying('mine') ? tr('Pause') : tr('Play your recording')}>
          {player.isPlaying('mine') ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>
        <span className="hint">{tr('Your recording')}</span><span className="mono">{take?.seconds.toFixed(1)} s</span>
      </div>
      {heard ? <div className="clip-player">
        <button type="button" className="quiet" onClick={() => player.toggle('voice', heard.url)} aria-label={player.isPlaying('voice') ? tr('Pause') : tr('Play it in this voice')}>
          {player.isPlaying('voice') ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>
        <span className="hint">{tr('In this voice')}</span><span className="mono">{heard.seconds.toFixed(1)} s</span>
      </div> : <button type="button" className="quiet hear" disabled={busy} onClick={() => void hear()}>
        {phase === 'hearing' ? <><Loader2 className="glyph spin" />{tr('Changing the voice…')}</> : <><Play className="glyph filled" />{tr('Hear it in this voice first')}</>}</button>}
      <div className="perform-actions">
        <button type="button" className="quiet" disabled={busy} onClick={() => { player.stop(); void begin(); }}>{tr('Record again')}</button>
        <button type="button" className="primary" disabled={busy} onClick={() => void use()}>{phase === 'sending' ? <Loader2 className="glyph spin" /> : null}{tr(heard ? 'Use it' : 'Use it without hearing')}</button>
      </div>
    </div>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
