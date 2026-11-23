// The pieces of a sentence's details: its audio with a waveform, the moods it is directed with, and the style previews.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { voiceApi, type EmotionLibrary, type EmotionPreview } from '../voice/api.ts';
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

/**
 * Previews of the moods, browsed by group so the 200 are never one long list. Sample: one fixed phrase in every mix that
 * makes sense, built once in the background for the board's voice. This sentence: its own words in a mix, spoken when
 * first asked for and kept. Playing needs nothing saved; Apply picks the mix, and Save & Revoice does the rest.
 */
export function StylePreviews({ board, words, picked, disabled, onSet }: { board: string; words: string; picked: string[]; disabled: boolean; onSet(list: string[]): void }) {
  const [lib, setLib] = useState<EmotionLibrary | null>(null), [mode, setMode] = useState<Mode>('sample'), [making, setMaking] = useState(''), [error, setError] = useState('');
  const [category, setCategory] = useState<Category>(picked.length ? SUGGESTED : 'Single moods');
  const player = useAudioToggle();
  const refresh = useCallback(() => voiceApi.emotionLibrary(board, words.trim() || undefined).then(setLib, e => setError((e as Error).message)), [board, words]);
  useEffect(() => { const id = setTimeout(() => void refresh(), 350); return () => clearTimeout(id); }, [refresh]);
  const building = !!lib?.building;
  useEffect(() => { if (!building) return; const id = setInterval(() => void refresh(), 1500); return () => clearInterval(id); }, [building, refresh]);
  // A first pick moves to what builds on it; letting go of every pick goes back to the single moods.
  const none = picked.length === 0;
  useEffect(() => { setCategory(c => none ? (c === SUGGESTED ? 'Single moods' : c) : SUGGESTED); }, [none]);

  const ready = lib?.ready ?? [], made = useMemo(() => new Map((lib?.sentence ?? []).map(p => [mixKey(p.emotions), p])), [lib?.sentence]);
  const pickedKey = mixKey(picked);
  const suggested = ready.filter(p => p.emotions.length > picked.length && picked.every(e => p.emotions.includes(e)));
  const groups = new Map<Category, EmotionPreview[]>([[SUGGESTED, suggested], ...MIX_CATEGORIES.map(c => [c, ready.filter(p => mixCategory(p.emotions) === c)] as [Category, EmotionPreview[]])]);
  const cats = ([SUGGESTED, ...MIX_CATEGORIES] as Category[]).filter(c => (c === SUGGESTED ? !none : true) && groups.get(c)!.length);
  const active = cats.includes(category) ? category : cats[0];
  const rows = [...(groups.get(active) ?? [])].sort((a, b) => a.emotions.length - b.emotions.length || mixKey(a.emotions).localeCompare(mixKey(b.emotions)));

  /** What plays for a mix in this mode: its kept audio, or (asked for) spoken now first. */
  const urlOf = (mix: string[]) => mode === 'sample' ? ready.find(p => mixKey(p.emotions) === mixKey(mix))?.url : made.get(mixKey(mix))?.url;
  const hear = async (mix: string[]) => {
    const k = mixKey(mix), have = urlOf(mix);
    if (have) return player.toggle(have, have);
    setMaking(k); setError('');
    try {
      const p = await voiceApi.emotionPreview(board, mix, mode === 'sentence' ? words.trim() : undefined);
      await refresh(); player.toggle(p.url, p.url);
    } catch (e) { setError((e as Error).message); } finally { setMaking(''); }
  };
  const toggleBuild = async () => {
    setError('');
    try { await voiceApi.buildEmotionLibrary(board, building ? 'stop' : 'build'); await refresh(); } catch (e) { setError((e as Error).message); }
  };
  const Row = ({ mix, mine }: { mix: string[]; mine?: boolean }) => {
    const url = urlOf(mix), k = mixKey(mix), asked = making === k, secs = (mode === 'sample' ? ready.find(p => mixKey(p.emotions) === k) : made.get(k))?.seconds;
    return <li className={mine ? 'on' : undefined}>
      <button type="button" className="quiet" disabled={asked || (mode === 'sentence' && !words.trim())} onClick={() => void hear(mix)} aria-label={`${tr('Listen to')} ${moodName(mix)}`}>
        {asked ? '…' : url && player.isPlaying(url) ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>
      <span>{mine ? `${tr('Your mix')}: ` : ''}{moodName(mix)}{secs !== undefined ? ` · ${secs.toFixed(1)} s` : url ? '' : ` · ${tr('not heard yet')}`}</span>
      {k !== pickedKey ? <button type="button" className="quiet apply" disabled={disabled} onClick={() => onSet(mix)}>{tr('Apply')}</button> : <span />}
    </li>;
  };
  return <div className="style-previews">
    <div className="field-label">{tr('Style previews')}
      <span className="seg" role="radiogroup" aria-label={tr('What the previews say')}>
        {(['sample', 'sentence'] as Mode[]).map(m => <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>{m === 'sample' ? tr('Sample') : tr('This sentence')}</button>)}</span></div>
    {mode === 'sample' && lib && <p className="hint">“{lib.phrase}”</p>}
    <ul className="takes mood-previews pinned"><Row mix={picked} mine /></ul>
    <div className="cat-pills" role="tablist" aria-label={tr('Groups of mixes')}>
      {cats.map(c => <button key={c} type="button" role="tab" aria-selected={c === active} onClick={() => setCategory(c)}>{tr(c)} <em>{groups.get(c)!.length}</em></button>)}
    </div>
    {mode === 'sentence' && <p className="hint">{tr('Speaks this sentence\'s own words in a mix the first time you play it, and keeps it. Nothing is saved to the narration.')}</p>}
    {!!rows.length && <ul className="takes mood-previews">{rows.map(p => <Row key={p.key} mix={p.emotions} />)}</ul>}
    {lib && mode === 'sample' && <div className="range-row build-row">
      <span className="hint">{lib.building ? <><progress max={lib.building.total || 1} value={lib.building.done} /> {lib.building.done} {tr('of')} {lib.building.total} · {lib.building.current}</> : `${ready.length} ${tr('of')} ${lib.total} ${tr('samples made')}`}</span>
      {(building || ready.length < lib.total) && <button type="button" className="quiet" disabled={disabled} onClick={() => void toggleBuild()}>{building ? tr('Stop') : ready.length ? tr('Make the rest') : tr('Make the samples')}</button>}
    </div>}
    {(error || lib?.error) && <p className="error" role="alert">{error || lib?.error}</p>}
  </div>;
}
