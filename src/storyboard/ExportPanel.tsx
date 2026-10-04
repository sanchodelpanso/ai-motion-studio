import { useEffect, useRef, useState } from 'react';
import type { Compiled } from '../engine/index.ts';
import { videoApi, type VideoFile, type VoiceStatus } from '../voice/api.ts';
import { exportVideo, type ExportProgress, type VideoQuality } from './export-video.ts';
import { drawnInLook } from './sketches/index.ts';
import { activeTake, pad2, shotName, takeUrl, timecode, type StoryboardDoc } from './types.ts';

const SIZES = [
  { id: '720p', width: 1280, height: 720 },
  { id: '1080p', width: 1920, height: 1080 },
  { id: '1440p', width: 2560, height: 1440 },
  { id: '4K', width: 3840, height: 2160 },
] as const;
const RATES = [24, 30, 60] as const;
const QUALITIES: { id: VideoQuality; label: string }[] = [{ id: 'draft', label: 'Draft' }, { id: 'standard', label: 'Standard' }, { id: 'high', label: 'High' }];
const BPP: Record<VideoQuality, number> = { draft: 0.05, standard: 0.1, high: 0.18 };
type ExportMode = '2d' | '3d' | 'mixed';
const MODE_LABEL: Record<ExportMode, string> = { '2d': '2D', '3d': '3D', mixed: '2D + 3D' };
/** The mode an export was made in, read from its file name (exports before the mode was named have none). */
const modeTag = (name: string): ExportMode | null => /-(2d|3d|mixed)-\d{8}-/.exec(name)?.[1] as ExportMode | null;

interface Settings {
  size: (typeof SIZES)[number]['id'];
  fps: (typeof RATES)[number];
  quality: VideoQuality;
  shots3d: boolean;
  /** The 2D in its look where a scene is drawn in it, the mock elsewhere; off, the mock throughout. */
  look2d: boolean;
  captions: boolean;
  voice: boolean;
  volume: number;
  subtitles: boolean;
  range: 'all' | 'scene';
}
const DEFAULTS: Settings = { size: '1080p', fps: 30, quality: 'standard', shots3d: true, look2d: true, captions: true, voice: true, volume: 1, subtitles: true, range: 'all' };
const KEY = 'cs-motion.storyboard.export';
const load = (): Settings => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULTS; } };

const mb = (bytes: number) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;
const clock = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.round(s % 60))}`;

interface Props {
  doc: StoryboardDoc;
  compiled: (Compiled | null)[];
  index: number;
  voice: VoiceStatus | null;
}

export default function ExportPanel({ doc, compiled, index, voice }: Props) {
  const [settings, setSettings] = useState<Settings>(load);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<VideoFile | null>(null);
  const [files, setFiles] = useState<VideoFile[]>([]);
  /** The exported video in the player: the one just made, or one picked from the list. */
  const [shown, setShown] = useState<VideoFile | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* a convenience */ } }, [settings]);
  const reload = () => videoApi.list(doc.id).then(setFiles).catch(() => undefined);
  useEffect(() => { reload(); }, [doc.id, result]);
  useEffect(() => { if (result) setShown(result); }, [result]);
  const remove = async (f: VideoFile) => {
    if (!confirm(`Delete ${f.name}?`)) return;
    try {
      await videoApi.remove(f.name);
      if (shown?.name === f.name) setShown(null);
      if (result?.name === f.name) setResult(null);
      reload();
    } catch (e) { setError((e as Error).message); }
  };
  useEffect(() => () => controller.current?.abort(), []);

  const set = (change: Partial<Settings>) => setSettings(s => ({ ...s, ...change }));
  const size = SIZES.find(s => s.id === settings.size) ?? SIZES[1];
  const scene = doc.scenes[index], produced = doc.looks2d?.find(l => l.id === doc.look2d);
  const [from, to] = settings.range === 'scene' ? [scene.start, scene.end] : [0, doc.duration];
  const hasTrack = !!voice?.manifest?.track;
  const withVoice = settings.voice && hasTrack;
  const takes = doc.scenes.map(s => activeTake(s.shot));
  const built = compiled.filter((c, i) => c || takes[i]).length;
  // What the export is made of, named in its file name and its list: 3D where every scene is built, 2D where none is.
  const modeOf = (): ExportMode => !settings.shots3d || !built ? '2d' : built === doc.scenes.length ? '3d' : 'mixed';
  // A Blender draft is rendered small: scaled up into a bigger export it goes soft.
  const drafts = takes.filter(t => t && (t.width < size.width || t.height < size.height)).length;
  const estimate = (size.width * size.height * settings.fps * BPP[settings.quality] + (withVoice ? 192_000 : 0)) / 8 * (to - from);
  const busy = !!progress;

  const run = async () => {
    setError(''); setResult(null);
    const abort = new AbortController();
    controller.current = abort;
    setProgress({ frame: 0, frames: Math.round((to - from) * settings.fps), fps: 0, phase: 'rendering' });
    try {
      // The 2D comes from the look the video is produced in, when it has one and it is wanted.
      const flat = settings.look2d && produced ? drawnInLook(doc, produced) : doc;
      const file = await exportVideo(flat, compiled, {
        width: size.width, height: size.height, fps: settings.fps, from, to, quality: settings.quality,
        shots3d: settings.shots3d, captions: settings.captions, subtitles: withVoice && settings.subtitles,
        label: `${settings.range === 'scene' ? `${doc.id}-${pad2(index + 1)}-${scene.id}` : doc.id}-${modeOf()}`,
        ...(withVoice && { volume: settings.volume }),
      }, { signal: abort.signal, onProgress: setProgress });
      setResult(file);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setProgress(null);
      controller.current = null;
    }
  };

  const eta = progress && progress.fps > 0 ? (progress.frames - progress.frame) / progress.fps : null;

  return (
    <section aria-labelledby="ex-h">
      <div className="sec-head"><h2 className="sec" id="ex-h">Export video</h2><p>Rendered frame by frame on this computer's GPU, then saved as an MP4 with the voice-over.</p></div>
      <div className="export">
        <div className="export-grid">
          <div className="vfield">
            <span className="field-label">Size</span>
            <div className="seg-btns" role="radiogroup" aria-label="Size">
              {SIZES.map(s => <button key={s.id} role="radio" aria-checked={settings.size === s.id} disabled={busy} onClick={() => set({ size: s.id })} title={`${s.width} × ${s.height}`}>{s.id}</button>)}
            </div>
          </div>
          <div className="vfield">
            <span className="field-label">Frame rate</span>
            <div className="seg-btns" role="radiogroup" aria-label="Frame rate">
              {RATES.map(r => <button key={r} role="radio" aria-checked={settings.fps === r} disabled={busy} onClick={() => set({ fps: r })}>{r} fps</button>)}
            </div>
          </div>
          <div className="vfield">
            <span className="field-label">Quality<span>up to {mb(estimate)}</span></span>
            <div className="seg-btns" role="radiogroup" aria-label="Quality">
              {QUALITIES.map(q => <button key={q.id} role="radio" aria-checked={settings.quality === q.id} disabled={busy} onClick={() => set({ quality: q.id })}>{q.label}</button>)}
            </div>
          </div>
          <div className="vfield">
            <span className="field-label">Range</span>
            <div className="seg-btns" role="radiogroup" aria-label="Range">
              <button role="radio" aria-checked={settings.range === 'all'} disabled={busy} onClick={() => set({ range: 'all' })}>Whole video · {timecode(doc.duration)}</button>
              <button role="radio" aria-checked={settings.range === 'scene'} disabled={busy} onClick={() => set({ range: 'scene' })}>Scene {pad2(index + 1)} · {scene.end - scene.start} s</button>
            </div>
          </div>
          <div className="vfield">
            <span className="field-label">Picture<span>{built} of {doc.scenes.length} scenes built in 3D</span></span>
            <label className="check"><input type="checkbox" checked={settings.shots3d} disabled={busy} onChange={e => set({ shots3d: e.target.checked })} /> 3D shots and Blender renders where built, the animatic elsewhere</label>
            {produced && <label className="check"><input type="checkbox" checked={settings.look2d} disabled={busy} onChange={e => set({ look2d: e.target.checked })} /> The 2D in its look, {produced.name} ({Object.keys(produced.scenes).filter(id => doc.scenes.some(x => x.id === id)).length} of {doc.scenes.length} scenes drawn in it; the mock elsewhere)</label>}
            {settings.shots3d && drafts > 0 && <span className="hint">{drafts} Blender render{drafts === 1 ? ' is' : 's are'} smaller than {size.id}, and will be scaled up: render {drafts === 1 ? 'it' : 'them'} final for a sharp export.</span>}
            <label className="check"><input type="checkbox" checked={settings.captions} disabled={busy || !settings.shots3d} onChange={e => set({ captions: e.target.checked })} /> The shots' own captions</label>
          </div>
          <div className="vfield">
            <span className="field-label">Sound<span>{hasTrack ? 'the voice-over above' : 'no voice-over yet'}</span></span>
            <label className="check"><input type="checkbox" checked={withVoice} disabled={busy || !hasTrack} onChange={e => set({ voice: e.target.checked })} /> Voice-over at
              <input type="range" className="vol" min={0} max={1.5} step={0.05} value={settings.volume} disabled={busy || !withVoice} onChange={e => set({ volume: Number(e.target.value) })} aria-label="Voice-over volume" />
              <span className="mono">{Math.round(settings.volume * 100)}%</span></label>
            <label className="check"><input type="checkbox" checked={withVoice && settings.subtitles} disabled={busy || !withVoice} onChange={e => set({ subtitles: e.target.checked })} /> Subtitles from the script (a track in the MP4, and an .srt)</label>
          </div>
        </div>

        <div className="actions">
          {busy
            ? <button className="go stop" onClick={() => controller.current?.abort()}>Cancel</button>
            : <button className="go" onClick={run}>Export {size.id} MP4</button>}
          <span className="hint">{size.width} × {size.height} · {settings.fps} fps · H.264{withVoice ? ' + AAC voice-over' : ', silent'} · {timecode(from)}–{timecode(to)}</span>
        </div>
        {progress && (
          <div className="progress" role="status">
            <div className="bar"><i style={{ width: `${progress.frame / progress.frames * 100}%` }} /></div>
            <span className="hint">{progress.phase === 'muxing' ? 'Adding the voice-over and writing the MP4…' : `Frame ${progress.frame} of ${progress.frames}${progress.fps ? ` · ${progress.fps.toFixed(0)} frames/s` : ''}${eta !== null ? ` · about ${clock(eta)} left` : ''}`}</span>
          </div>
        )}
        {error && <p className="error">{error}</p>}
        {shown && (
          <div className="video-out">
            <video key={shown.url} controls preload="metadata" src={shown.url} />
            <div className="actions">
              <a className="go" href={shown.url} download={shown.name}>Download MP4</a>
              {shown.subtitles && <a href={shown.subtitles} download>Subtitles (.srt)</a>}
              <span className="hint mono">renders/video/{shown.name} · {mb(shown.bytes)} · {new Date(shown.created).toLocaleString()}</span>
            </div>
          </div>
        )}
        <div className="blender-renders">
          <span className="field-label">Blender renders in this video<span>Each scene's draft or final MP4, the 3D part of an export</span></span>
          {takes.some(Boolean) ? (
            <ul className="take-list">{doc.scenes.map((s, i) => takes[i] && (
              <li key={s.id}>
                <span className="mono">{pad2(i + 1)} {s.short}</span> <span className="when">{takes[i]!.quality} · {takes[i]!.width}×{takes[i]!.height}</span>
                <a href={takeUrl(shotName(doc, i), takes[i]!, 'preview.mp4')} target="_blank" rel="noreferrer">MP4 ↗</a>
              </li>
            ))}</ul>
          ) : <p className="hint">No scene has a Blender render yet. Render a scene in its Build tab, or the whole sequence in 3D sequence.</p>}
        </div>
        {!!files.length && (
          <details className="runs" open={!result}>
            <summary>Exported videos ({files.length})</summary>
            <ol className="video-list">{files.map(f => (
              <li key={f.name} className={shown?.name === f.name ? 'on' : undefined}>
                <button type="button" className="quiet" onClick={() => setShown(f)} aria-pressed={shown?.name === f.name}>{shown?.name === f.name ? 'Playing' : 'Play'}</button>
                {modeTag(f.name) && <span className={`badge ${modeTag(f.name)!.toLowerCase()}`}>{MODE_LABEL[modeTag(f.name)!]}</span>} <span className="mono">{f.name}</span> <span className="when">{mb(f.bytes)} · {new Date(f.created).toLocaleString()}</span>
                {f.subtitles && <> · <a href={f.subtitles} download>.srt</a></>}
                <span className="row-actions"><a href={f.url} download={f.name}>Download</a><button type="button" className="quiet" onClick={() => remove(f)} disabled={busy}>Delete</button></span>
              </li>
            ))}</ol>
          </details>
        )}
      </div>
    </section>
  );
}
