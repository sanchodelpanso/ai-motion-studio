// The pieces of a sentence's details: its audio with a waveform, the moods it is directed with, and the style previews.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Sparkles } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { voiceApi, type EmotionPreview } from '../voice/api.ts';
import { DIRECTIONS, normaliseEmotions } from '../voice/emotion.ts';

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

const mixKey = (list: string[]) => normaliseEmotions(list).join(',');

/** The ways a sentence can be delivered that the voice follows (see emotion.ts), each with the words of the label shown. */
const WAYS: { name: string; label: string; emotions: string[]; note: string }[] = [
  { name: 'normal', label: 'Normal', emotions: [], note: 'as the voice reads it' },
  { name: 'whisper', label: 'Whisper', emotions: ['whisper'], note: 'quiet, slower, flatter' },
];

/** One way of delivering it: made (play or pause, use it), not made yet (tap to speak it), or being spoken (a moving bar). */
function WayRow({ label, note, url, seconds, playing, making, selected, applied, disabled, onHear, onUse }: {
  label: string; note: string; url?: string; seconds?: number; playing: boolean; making: boolean; selected: boolean; applied: boolean; disabled: boolean; onHear(): void; onUse(): void;
}) {
  const state = making ? 'making' : url ? 'made' : 'missing';
  return <li className={`mix-row ${state}${selected ? ' sel' : ''}${applied ? ' on' : ''}`} aria-busy={making}>
    <button type="button" className="quiet" disabled={making || disabled} onClick={onHear} aria-label={`${state === 'missing' ? tr('Speak') : tr('Listen to')} ${label}`}
      title={state === 'missing' ? tr('Not made yet: speaks it once, then plays it') : undefined}>
      {making ? <Loader2 className="glyph spin" /> : state === 'missing' ? <Sparkles className="glyph" /> : playing ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>
    <span className="mix-name"><strong>{label}</strong> <em>{note}</em></span>
    <span className="mix-state">{making ? tr('Speaking…') : url ? `${(seconds ?? 0).toFixed(1)} s` : tr('Tap to generate')}</span>
    {applied ? <span className="applied">{tr('Chosen')}</span> : <button type="button" className="quiet apply" disabled={disabled} onClick={onUse}>{tr('Use')}</button>}
    {making && <progress aria-label={tr('Speaking…')} />}
  </li>;
}

/**
 * How the sentence is delivered: normal or whispered, each heard on the sentence's own words before it is chosen. A way is
 * spoken the first time it is played and kept. Nothing is saved to the narration until Save & Revoice.
 */
export function Delivery({ board, words, picked, disabled, onSet }: { board: string; words: string; picked: string[]; disabled: boolean; onSet(list: string[]): void }) {
  // "Normal" has no directions, so its key is '': what is being made or last played is null when nothing is, never ''.
  const [heard, setHeard] = useState<EmotionPreview[]>([]), [making, setMaking] = useState<string | null>(null), [selected, setSelected] = useState<string | null>(null), [error, setError] = useState('');
  const player = useAudioToggle();
  const refresh = useCallback(() => words.trim() ? voiceApi.emotionPreviews(board, words.trim()).then(r => setHeard(r.previews), e => setError((e as Error).message)) : Promise.resolve(), [board, words]);
  useEffect(() => { const id = setTimeout(() => void refresh(), 350); return () => clearTimeout(id); }, [refresh]);
  const found = (emotions: string[]) => heard.find(p => mixKey(p.emotions) === mixKey(emotions));
  const hear = async (emotions: string[]) => {
    const k = mixKey(emotions), have = found(emotions);
    setSelected(k);
    if (have) return player.toggle(have.url, have.url);
    setMaking(k); setError('');
    try { const p = await voiceApi.emotionPreview(board, emotions, words.trim()); await refresh(); player.toggle(p.url, p.url); }
    catch (e) { setError((e as Error).message); } finally { setMaking(null); }
  };
  const chosen = mixKey(picked.filter(e => e in DIRECTIONS));
  return <div className="delivery">
    <div className="field-label">{tr('Delivery')}<span>{picked.includes('whisper') ? tr('whisper') : tr('normal')}</span></div>
    <ul className="mix-list">{WAYS.map(w => { const k = mixKey(w.emotions), f = found(w.emotions);
      return <WayRow key={w.name} label={tr(w.label)} note={tr(w.note)} url={f?.url} seconds={f?.seconds} playing={!!f && player.isPlaying(f.url)} making={making === k} selected={selected === k}
        applied={chosen === k} disabled={disabled || !words.trim()} onHear={() => void hear(w.emotions)} onUse={() => { setSelected(k); onSet(w.emotions); }} />; })}</ul>
    <p className="hint">{tr('This voice follows only these: other moods (warm, gentle, excited…) made no audible difference in testing, so none are offered. Hear each on this sentence, choose one, then Save & Revoice.')}</p>
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
