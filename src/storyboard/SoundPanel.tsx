import { useEffect, useMemo, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { openSetup } from './setup-api.ts';
import { effectId, soundApi, soundUrl, type SoundProvider, type SoundStatus } from '../sound/api.ts';
import { pad2, timecode, type StoryboardDoc } from './types.ts';

interface Props {
  doc: StoryboardDoc;
  index: number;
  status: SoundStatus | null;
  statusError: string;
  onRefresh(): Promise<SoundStatus | null>;
  onSeek(time: number): void;
}

export default function SoundPanel({ doc, index, status, statusError, onRefresh, onSeek }: Props) {
  const scene = doc.scenes[index], manifest = status?.manifest;
  const [musicPrompt, setMusicPrompt] = useState(() => manifest?.music?.prompt ?? `Instrumental background score for an educational motion-design video titled “${doc.title}”. Subtle, modern, focused, no vocals, leave space for narration.`);
  const [prompts, setPrompts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [musicVolume, setMusicVolume] = useState(manifest?.musicVolume ?? 0.22);
  const [effectsVolume, setEffectsVolume] = useState(manifest?.effectsVolume ?? 0.75);
  const [provider, setProvider] = useState<SoundProvider>('local');
  useEffect(() => { setMusicVolume(manifest?.musicVolume ?? 0.22); setEffectsVolume(manifest?.effectsVolume ?? 0.75); }, [manifest?.built]);

  const effects = useMemo(() => new Map((manifest?.effects ?? []).map(e => [e.id, e])), [manifest]);
  const selected = status?.providers?.[provider];
  const work = async (key: string, run: () => Promise<unknown>) => {
    setBusy(key); setError('');
    try { await run(); await onRefresh(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  };
  const saveVolumes = () => {
    if (musicVolume === (manifest?.musicVolume ?? 0.22) && effectsVolume === (manifest?.effectsVolume ?? 0.75)) return;
    work('settings', () => soundApi.settings(doc.id, musicVolume, effectsVolume));
  };

  return <section aria-labelledby="sound-h">
    <h2 className="visually-hidden" id="sound-h">{tr('Sound')}</h2>
    <div className="sound-panel">
      <div className="sound-provider">
        <div className="field-label">{tr('Generate with')}<span>{tr('Choose before each take; uploads are always available')}</span></div>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Audio generator')}>
          <button role="radio" aria-checked={provider === 'local'} onClick={() => setProvider('local')}>{tr('Local · Stable Audio 3')}</button>
          <button role="radio" aria-checked={provider === 'elevenlabs'} onClick={() => setProvider('elevenlabs')}>{tr('ElevenLabs')}</button>
        </div>
        {selected && !selected.ready && <p className="hint warn-text">{selected.problem}
          {selected.install && <> <button type="button" className="btn compact" onClick={() => openSetup('stable-audio')}>{tr('Install…')}</button></>}</p>}
        {!status && <p className="hint warn-text">{statusError || tr('Checking audio generation…')}</p>}
      </div>

      <div className="sound-block">
        <div className="sound-title"><div><span className="kicker">{tr('Whole video')}</span><h3>{tr('Background music')}</h3></div>{manifest?.music && <span className="badge ready">{manifest.music.uploaded ? tr('Uploaded') : status?.musicModel}</span>}</div>
        <label className="vfield"><span className="field-label">{tr('Music direction')}<span>{tr('Instrumental is enforced for generated music')}</span></span>
          <textarea rows={3} value={musicPrompt} onChange={e => setMusicPrompt(e.target.value)} maxLength={4100} placeholder={tr('Warm minimal electronic underscore, restrained percussion, curious and precise…')} />
        </label>
        {provider === 'local' && <p className="hint">{tr('Runs locally with Stable Audio 3 Medium on Apple Silicon. Tracks longer than 6:20 use a loopable bed.')}</p>}
        {provider === 'elevenlabs' && <p className="hint">{tr('Uses your ElevenLabs API credits. Set the API key in Settings (⚙); it stays on the server and is never sent to the browser.')}</p>}
        <div className="actions">
          <button className="go" disabled={!selected?.ready || !!busy || !musicPrompt.trim()} onClick={() => work('music', () => soundApi.music(doc.id, musicPrompt.trim(), doc.duration, provider))}>{busy === 'music' ? tr('Generating music…') : manifest?.music ? tr('Generate another track') : tr('Generate music')}</button>
          <label className={`quiet file-button${busy ? ' disabled' : ''}`}>{tr('Upload audio…')}<input type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac" disabled={!!busy} onChange={e => { const file = e.target.files?.[0]; if (file) work('music-upload', () => soundApi.upload(doc.id, 'music', file, { prompt: musicPrompt.trim() })); e.target.value = ''; }} /></label>
          {manifest?.music && <button type="button" className="quiet" disabled={!!busy} onClick={() => { if (confirm(tr('Delete this track? Its audio file is deleted from this computer. You can’t undo this.'))) work('music-remove', () => soundApi.remove(doc.id, 'music')); }}>{tr('Delete track')}</button>}
        </div>
        {busy === 'music' && <p className="hint" role="status">{provider === 'local'
          ? tr('Stable Audio is working locally. The first run may spend several minutes downloading and loading the model; you can follow it in the running-status menu above.')
          : tr('ElevenLabs is generating the track; you can follow it in the running-status menu above.')}</p>}
        {manifest?.music && <div className="track-out"><audio controls preload="metadata" src={soundUrl(doc.id, manifest.music.file, manifest.music.built)} /><span className="hint">{manifest.music.prompt} · {manifest.music.model}</span></div>}
        {(manifest?.library?.length ?? 0) > 1 && <div className="track-library">
          <div className="field-label">{tr('Library')}<span>{tr('Every track is kept: place them over sections on the 2D animatic\'s timeline')}</span></div>
          <ul>{manifest!.library!.map(t => <li key={t.file} className={t.file === manifest!.music?.file ? 'on' : undefined}>
            <audio controls preload="none" src={soundUrl(doc.id, t.file, t.built)} />
            <span className="hint">{t.prompt} · {t.model}</span>
            <span className="actions">
              {t.file === manifest!.music?.file ? <span className="badge ready">{tr('Whole video')}</span>
                : <button className="quiet" disabled={!!busy} onClick={() => work('use', () => soundApi.use(doc.id, t.file))}>{tr('Use for the whole video')}</button>}
              <button type="button" className="quiet" disabled={!!busy} onClick={() => { if (confirm(tr('Delete this track? Its audio file is deleted from this computer. You can’t undo this.'))) work(`remove-${t.file}`, () => soundApi.remove(doc.id, 'music', t.file)); }}>{tr('Delete track')}</button>
            </span>
          </li>)}</ul>
        </div>}
        <label className="vfield sound-volume"><span className="field-label">{tr('Music level')}<span>{Math.round(musicVolume * 100)}%</span></span><input type="range" min="0" max="1" step="0.01" value={musicVolume} onChange={e => setMusicVolume(Number(e.target.value))} onPointerUp={saveVolumes} onKeyUp={saveVolumes} /></label>
      </div>

      <div className="sound-block">
        <div className="sound-title"><div><span className="kicker">{tr('Scene')} {pad2(index + 1)} · {timecode(scene.start)}</span><h3>{tr('Sound effects')}</h3></div><span className="badge">{scene.sfx?.length ?? 0} {tr('cues')}</span></div>
        {!scene.sfx?.length ? <p className="hint">{tr('This scene has no sound cues. Ask for them in a comment on the scene in Plan → Selected scene, then return here to make the audio.')}</p> : <ol className="sound-cues">
          {scene.sfx.map((cue, cueIndex) => {
            const id = effectId(scene.id, cueIndex), made = effects.get(id), current = made && made.text === cue[1];
            const prompt = prompts[id] ?? made?.prompt ?? cue[1];
            return <li key={id} className={!current && made ? 'stale' : undefined}>
              <button className="tc-btn" onClick={() => onSeek(scene.start + cue[0])}>{timecode(scene.start + cue[0])}</button>
              <div className="sound-cue-main"><strong>{cue[1]}</strong><input value={prompt} maxLength={1000} onChange={e => setPrompts(p => ({ ...p, [id]: e.target.value }))} aria-label={`${tr('Generation prompt for')} ${cue[1]}`} /></div>
              <div className="sound-cue-actions">
                <button className="quiet" disabled={!selected?.ready || !!busy || !prompt.trim()} onClick={() => work(id, () => soundApi.effect(doc.id, scene.id, cueIndex, prompt.trim(), provider))}>{busy === id ? tr('Generating…') : current ? tr('Generate again') : tr('Generate')}</button>
                <label className={`quiet file-button${busy ? ' disabled' : ''}`}>{tr('Upload')}<input type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac" disabled={!!busy} onChange={e => { const file = e.target.files?.[0]; if (file) work(`${id}-upload`, () => soundApi.upload(doc.id, 'effect', file, { scene: scene.id, cue: cueIndex, prompt: prompt.trim() })); e.target.value = ''; }} /></label>
                {made && <button type="button" className="quiet" disabled={!!busy} onClick={() => { if (confirm(tr('Delete the effect “{cue}”? Its audio file is deleted from this computer. You can’t undo this.', { cue: cue[1] }))) work(`${id}-remove`, () => soundApi.remove(doc.id, 'effect', id)); }}>{tr('Delete effect')}</button>}
              </div>
              {current && <audio controls preload="none" src={soundUrl(doc.id, made.file, made.built)} />}
              {!current && made && <span className="hint warn-text">{tr('The cue changed; generate or upload this effect again.')}</span>}
            </li>;
          })}
        </ol>}
        <label className="vfield sound-volume"><span className="field-label">{tr('Effects level')}<span>{Math.round(effectsVolume * 100)}%</span></span><input type="range" min="0" max="2" step="0.01" value={effectsVolume} onChange={e => setEffectsVolume(Number(e.target.value))} onPointerUp={saveVolumes} onKeyUp={saveVolumes} /></label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  </section>;
}
