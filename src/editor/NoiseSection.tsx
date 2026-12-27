// The noise a voice engine left in the voice-over (tools/voice-noise.ts), on the page: how many clips it is heard in, the
// clips themselves with what was spoken against what is left of it, and taking it out or putting it back.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { tr } from '../i18n/index.ts';
import { voiceApi, voiceUrl, type VoiceJob, type VoiceManifest } from '../voice/api.ts';
import { NOISE_LEVELS, rawFile, type BoardNoise, type ClipNoise, type NoiseVerdict } from '../voice/noise.ts';
import { ClipPlayer, useAudioToggle } from './SentencePanel.tsx';

/** The dub a cut plays, from where its clips are; none for the board's own voice. */
const dubOf = (voice: VoiceManifest | null) => /^dubs\/([^/]+)\//.exec(voice?.clips[0]?.file ?? '')?.[1];

/** "−38 dB": how far the noise is under the speech. */
export const noiseLevel = (level: number | null) => level === null ? '—' : `−${Math.abs(level).toFixed(0)} dB`;
export const VERDICT_NAMES: Record<NoiseVerdict, string> = { noisy: 'noisy', slight: 'slight', clean: 'clean' };
export const LEVEL_TITLE = () => tr('How far the noise in its pauses is under the speech: over {noisy} it is heard, over {slight} on headphones', { noisy: noiseLevel(NOISE_LEVELS.noisy), slight: noiseLevel(NOISE_LEVELS.slight) });

/** The board's noise, asked again when its voice changes; and a cleaning (or its undoing), followed until it is done. */
export function useNoise(board: string, voice: VoiceManifest | null) {
  const dub = dubOf(voice), [noise, setNoise] = useState<BoardNoise | null>(null), [error, setError] = useState('');
  const [job, setJob] = useState<VoiceJob | null>(null), [asked, ask] = useState(0), [listening, setListening] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const has = !!voice?.clips.length;
  useEffect(() => {
    if (!has) { setNoise(null); return; }
    let live = true;
    setListening(true);
    voiceApi.noise(board, dub).then(n => { if (live) setNoise(n); }, e => { if (live) setError((e as Error).message); }).finally(() => { if (live) setListening(false); });
    return () => { live = false; };
  }, [board, dub, has, voice?.built, asked]);
  const follow = async (start: () => Promise<VoiceJob>) => {
    setError('');
    try {
      const mine = await start();
      if (alive.current) setJob(mine);
      for (;;) {
        await new Promise(r => setTimeout(r, 400));
        const s = await voiceApi.status(board);
        if (s.job?.id === mine.id) { if (alive.current) setJob(s.job); continue; }
        if (s.last?.id === mine.id && s.last.error) throw new Error(s.last.error);
        break;
      }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    if (alive.current) { setJob(null); ask(n => n + 1); }
  };
  const byId = useMemo(() => new Map((noise?.clips ?? []).map(c => [c.id, c])), [noise]);
  return {
    noise, error, job, byId, listening,
    clean: (which: { clips?: string[]; verdict?: NoiseVerdict }) => follow(() => voiceApi.cleanNoise(board, which, dub)),
    restore: (clips?: string[]) => follow(() => voiceApi.restoreNoise(board, clips, dub)),
  };
}
export type Noise = ReturnType<typeof useNoise>;

/** The whole voice-over's noise: the counts, the cleaning, and (with `list`) the clips it is heard in, the noisiest first. */
export function NoiseSection({ board, voice, noise: n, list = true, disabled = false, onSelect }: {
  board: string; voice: VoiceManifest | null; noise: Noise; list?: boolean; disabled?: boolean; onSelect?(clip: string): void;
}) {
  const player = useAudioToggle();
  if (!voice?.clips.length) return null;
  const s = n.noise?.summary, busy = disabled || !!n.job || n.listening || !s;
  const all = s ? s.noisy + s.slight : 0, rows = n.noise?.clips.filter(c => c.verdict !== 'clean' || c.cleaned) ?? [];
  // Noisiest as it was spoken, so a clip keeps its row when it is cleaned.
  rows.sort((a, b) => (b.cleaned?.before ?? b.level ?? -200) - (a.cleaned?.before ?? a.level ?? -200));
  return <div className="noise-section">
    <div className="field-label">{tr('Noise in the pauses')}<span>{n.job ? `${n.job.phase ? tr(n.job.phase) : tr('Cleaning')} ${n.job.done.length} ${tr('of')} ${n.job.total}`
      : n.listening ? tr('Listening…') : !s ? '' : all || s.cleaned ? [s.noisy && `${s.noisy} ${tr('noisy')}`, s.slight && `${s.slight} ${tr('slight')}`, s.cleaned && `${s.cleaned} ${tr('cleaned')}`].filter(Boolean).join(' · ') : tr('none heard')}</span></div>
    <div className="noise-actions">
      <button type="button" className="quiet" disabled={busy || !s?.noisy} onClick={() => void n.clean({ verdict: 'noisy' })}
        title={tr('Takes the noise out of the clips it is heard in. Lengths and word times stay as they are, and each clip is kept as it was spoken')}>{s?.noisy ? tr('Clean {n} noisy', { n: s.noisy }) : tr('Clean noisy')}</button>
      <button type="button" className="quiet" disabled={busy || !all} onClick={() => void n.clean({ verdict: 'slight' })}
        title={tr('The noisy clips and the slight ones, heard on headphones')}>{all ? tr('Clean all {n}', { n: all }) : tr('Clean all')}</button>
      <button type="button" className="quiet" disabled={busy || !s?.cleaned} onClick={() => void n.restore()}
        title={tr('Every cleaned clip back as it was spoken')}>{tr('Put back')}</button>
    </div>
    {list && !!rows.length && <ul className="noise-list">{rows.map(c => {
      const clip = voice.clips.find(x => x.id === c.id);
      if (!clip) return null;
      const now = voiceUrl(board, clip.file, voice.built), was = voiceUrl(board, rawFile(clip.file), voice.built);
      const heard = (key: string, url: string, label: string) => <button type="button" className={`quiet${key.endsWith(':now') ? ' now' : ''}`} onClick={() => player.toggle(key, url)} title={label} aria-label={label}>
        {player.isPlaying(key) ? <Pause className="glyph filled" /> : <Play className="glyph filled" />}</button>;
      return <li key={c.id} className={c.verdict}>
        {c.cleaned ? heard(`${c.id}:was`, was, tr('Play as it was spoken')) : <i />}
        {heard(`${c.id}:now`, now, c.cleaned ? tr('Play cleaned') : tr('Play'))}
        <button type="button" className="words" disabled={!onSelect} title={clip.text} onClick={() => onSelect?.(c.id)}>{clip.text}</button>
        <span className="mono" title={LEVEL_TITLE()}>{c.cleaned ? `${noiseLevel(c.cleaned.before)} → ${noiseLevel(c.level)}` : noiseLevel(c.level)}</span>
      </li>;
    })}</ul>}
    {n.error && <p className="error" role="alert">{n.error}</p>}
  </div>;
}

/** One sentence's noise: how much, its audio as it was spoken once cleaned, and cleaning it or putting it back. */
export function ClipNoiseSection({ board, voice, clip, seconds, file, noise: n }: { board: string; voice: VoiceManifest | null; clip: string; seconds: number; file: string; noise: Noise }) {
  const c: ClipNoise | undefined = n.byId.get(clip), busy = !!n.job || n.listening || !c;
  return <div className="noise-section">
    <div className="field-label">{tr('Noise in the pauses')}<span title={LEVEL_TITLE()}>{n.job ? `${tr('Cleaning')}…` : !c ? n.listening ? tr('Listening…') : ''
      : c.cleaned ? `${tr('cleaned')} · ${noiseLevel(c.cleaned.before)} → ${noiseLevel(c.level)}` : c.level === null ? tr('none heard') : `${tr(VERDICT_NAMES[c.verdict])} · ${noiseLevel(c.level)}${c.kind && c.verdict !== 'clean' ? ` · ${c.kind === 'tone' ? tr('a held tone') : tr('hiss')}` : ''}`}</span></div>
    {c?.cleaned && <>
      <div className="sentence-box noise-was"><ClipPlayer url={voiceUrl(board, rawFile(file), voice?.built)} seconds={seconds} /></div>
      <p className="hint">{tr('As it was spoken; the player above plays it cleaned.')}</p>
    </>}
    <div className="noise-actions">
      <button type="button" className="quiet" disabled={busy || c.level === null || !!c.cleaned} onClick={() => void n.clean({ clips: [clip] })}
        title={tr('Takes the noise out of the clips it is heard in. Lengths and word times stay as they are, and each clip is kept as it was spoken')}>{tr('Clean this sentence')}</button>
      <button type="button" className="quiet" disabled={busy || !c?.cleaned} onClick={() => void n.restore([clip])}>{tr('Put back')}</button>
    </div>
    {n.error && <p className="error" role="alert">{n.error}</p>}
  </div>;
}
