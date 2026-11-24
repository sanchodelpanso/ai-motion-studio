import { lang, tr } from '../i18n/index.ts';
import { voiceTrackMatches } from './voice-timing.ts';
import { useEffect, useState } from 'react';
import { videoApi, type VideoFile, type VoiceStatus } from '../voice/api.ts';
import { currentSoundEffects, type SoundStatus } from '../sound/api.ts';
import type { ExportProgress, VideoQuality } from './export-video.ts';
import { sampleClips } from './export-video.ts';
import { isActive, pageJobs, useJobEnds, usePageJobs } from '../jobs/page-jobs.ts';
import type { SheetsJob, VideoJob } from '../jobs/kinds.ts';
import { loadMotionPlayback } from '../mg/playback.ts';
import { sheetsApi, type SheetsExport, type SheetsProgress } from './frame-sheets.ts';
import { show3d } from './features.ts';
import BlenderLive from './BlenderLive.tsx';
import { activeTake, fpsOf, frameOf, pad2, shotName, takeUrl, timecode, type StoryboardDoc, sceneLookOf } from './types.ts';

const SIZES = [
  { id: '480p', width: 854, height: 480 },
  { id: '720p', width: 1280, height: 720 },
  { id: '1080p', width: 1920, height: 1080 },
  { id: '1440p', width: 2560, height: 1440 },
  { id: '4K', width: 3840, height: 2160 },
] as const;
/** A size in the board's shape, its height the frame's shorter side: 1080p is 1920 × 1080 wide, 1080 × 1920 vertical, 1080 × 1080 square, 1080 × 1350 at 4:5. */
const shaped = <S extends { width: number; height: number }>(s: S, doc: StoryboardDoc): S => {
  const [w, h] = frameOf(doc), short = s.height, even = (v: number) => Math.round(v / 2) * 2;
  return w >= h ? { ...s, width: even(short * w / h), height: short } : { ...s, width: short, height: even(short * h / w) };
};
const RATES = [24, 30, 60] as const;
const QUALITIES: { id: VideoQuality; label: string }[] = [{ id: 'low', label: tr('Smallest') }, { id: 'draft', label: tr('Draft') }, { id: 'standard', label: tr('Standard') }, { id: 'high', label: tr('High') }];
const BPP: Record<VideoQuality, number> = { low: 0.035, draft: 0.05, standard: 0.1, high: 0.18 };

/** Each section makes its own kind of video. A 3D export with some scenes not built yet is named 'mixed'. */
type Mode = '2d' | '3d' | 'blender';
type Named = Mode | 'mixed';
const SECTION: Record<Mode, { title: string; button: string; about: string }> = {
  blender: { title: 'Blender video', button: 'Blender', about: "The 3D takes rendered in Blender (Cycles or EEVEE), with the app's labels, transitions and sound over them. Scenes that are not 3D draw as in the 2D video." },
  '2d': { title: '2D video', button: '2D', about: 'The flat picture only: the 2D animatic, or the 2D in its look where a scene is drawn in it. No 3D shots.' },
  '3d': { title: '3D video', button: '3D', about: "Each scene's Blender render, where there is one. Scenes not built yet use the 2D picture." },
};
/** The mode an export was made in, read from its file name (exports made before the mode was named have none). */
const modeTag = (name: string): Named | null => /-(2d|3d|mixed|blender)-\d{8}-/.exec(name)?.[1] as Named | null;
const belongsTo = (f: VideoFile, mode: Mode) => { const t = modeTag(f.name); return mode === '2d' ? t === '2d' : mode === 'blender' ? t === 'blender' : t === '3d' || t === 'mixed'; };
const BADGE: Record<Named, string> = { '2d': '2D', '3d': '3D', mixed: '3D + 2D', blender: 'Blender' };

/** How long Blender spends on a frame: a fast look first, the final last (Cycles' samples and adaptive noise threshold, its denoiser, and the size it renders at before the export scales it). */
type Noise = 'preview' | 'draft' | 'final' | 'custom';
const NOISE: Record<Exclude<Noise, 'custom'>, { label: string; samples: number; noise: number; denoise: boolean; scale: .5 | .75 | 1; tip: string }> = {
  preview: { label: 'Preview', samples: 16, noise: .1, denoise: true, scale: .5, tip: '16 samples, noise .1, denoised, half size: to see the light and framing fast' },
  draft: { label: 'Draft', samples: 64, noise: .05, denoise: true, scale: 1, tip: '64 samples, noise .05, denoised, full size' },
  final: { label: 'Final', samples: 512, noise: .01, denoise: true, scale: 1, tip: '512 samples, noise .01, denoised, full size: the slow one, best overnight' },
};
const SCALES = [.5, .75, 1] as const;

interface Settings {
  size: (typeof SIZES)[number]['id'];
  fps: (typeof RATES)[number];
  quality: VideoQuality;
  /** The 2D in its look where a scene is drawn in it, the mock elsewhere; off, the mock throughout. */
  look2d: boolean;
  voice: boolean;
  subtitles: boolean;
  music: boolean;
  effects: boolean;
  /** The whole video, a chapter (the open scene's, or one picked below), the scene open in the board, or a run of scenes picked below. */
  range: 'all' | 'chapter' | 'scene' | 'scenes';
  /** Blur what moves, as a film camera does: several samples a frame, so slower to export. */
  motionBlur: boolean;
  /** A copy to share for review: scene, title, time and narration drawn on every frame. */
  review: boolean;
  /** The Blender video's render: engine, how much noise is left (a preset or custom), and the size it renders at. */
  engine: 'cycles' | 'eevee';
  noise: Noise; samples: number; threshold: number; denoise: boolean; scale: (typeof SCALES)[number];
  /** A Blender check: ten one-second clips picked at random where 3D plays in the range, cut together (10 s), not the whole range. */
  sample: boolean;
  /** Carry on the last unfinished Blender render with these settings from its last whole frame, keeping its frames. */
  resume: boolean;
}
const DEFAULTS: Settings = { size: '1080p', fps: 30, quality: 'standard', look2d: true, voice: true, subtitles: true, music: true, effects: true, range: 'all', motionBlur: false, review: false,
  engine: 'cycles', noise: 'preview', samples: 16, threshold: .1, denoise: true, scale: .5, sample: false, resume: true };
const KEY = 'cs-motion.storyboard.export';
// The mode is not a setting: each section sends its own. Settings saved before the sections existed may still hold shots3d; it is ignored.
const load = (): Settings => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULTS; } };

const mb = (bytes: number) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;
const clock = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.round(s % 60))}`;

interface Props {
  /** The board as it plays: with a dub, retimed for the dub's voice, which `voice` then holds. */
  doc: StoryboardDoc;
  index: number;
  voice: VoiceStatus | null;
  sound: SoundStatus | null;
  /** The dub the video is exported in, and whether every sentence of it is spoken. */
  dub?: { id: string; language: string; spoken: boolean };
  /** The voice-over's languages, its own first (id ''). */
  languages: { id: string; label: string }[];
  onLanguage(id: string): void;
}

export default function ExportPanel({ doc, index, voice, sound, dub, languages, onLanguage }: Props) {
  // the frame rate starts at the board's own (set on the Plan page); picked here, it holds for this export only
  const boardFps = fpsOf(doc) as Settings['fps'];
  const [settings, setSettings] = useState<Settings>(() => ({ ...load(), fps: boardFps }));
  useEffect(() => setSettings(s => ({ ...s, fps: boardFps })), [boardFps]);
  const [errors, setErrors] = useState<Partial<Record<Mode, string>>>({});
  const [files, setFiles] = useState<VideoFile[]>([]);
  /** Per section, the video shown in its player: the one just made, or one picked from its history. */
  const [shown, setShown] = useState<Partial<Record<Mode, VideoFile>>>({});
  /** The first and last scene of a 'scenes' range, both included; it starts at the scene open in the board. */
  const [span, setSpan] = useState<[number, number]>([index, index]);
  /** The chapter of a 'chapter' range: it starts at the open scene's. */
  const [chapter, setChapter] = useState(doc.scenes[index]?.chapter ?? '');
  /** Key-frame sheets for a review (frame-sheets.ts): the run going, its exports, and the one shown. */
  const [sheetsError, setSheetsError] = useState('');
  const [spread, setSpread] = useState(48);
  const [sheetsList, setSheetsList] = useState<SheetsExport[]>([]);
  const [sheetsShown, setSheetsShown] = useState<SheetsExport | null>(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* a convenience */ } }, [settings]);
  // A Short's exports are listed with it, in the Shorts workspace.
  const reload = () => videoApi.list(doc.id).then(f => setFiles(f.filter(x => !x.name.startsWith(`${doc.id}-short-`)))).catch(() => undefined);
  const reloadSheets = () => sheetsApi.list(doc.id).then(setSheetsList).catch(() => undefined);
  useEffect(() => { reload(); reloadSheets(); }, [doc.id]);
  // The exports going for this board, in the jobs window: shown here while they run, their file or error when they end.
  const jobs = usePageJobs(doc.id), [queuing, setQueuing] = useState(false);
  const videoJob = jobs.find(j => j.kind === 'video' && j.meta.panel === 'export' && isActive(j));
  const sheetsJob = jobs.find(j => j.kind === 'sheets' && j.meta.panel === 'export' && isActive(j));
  const running = videoJob ? { mode: videoJob.meta.mode as Mode, progress: (videoJob.progress ?? null) as unknown as ExportProgress | null } : null;
  const sheets = sheetsJob ? { progress: (sheetsJob.progress ?? null) as unknown as SheetsProgress | null } : null;
  useJobEnds(jobs, j => {
    if (j.meta.panel !== 'export') return;
    if (j.kind === 'video') {
      const mode = j.meta.mode as Mode;
      if (j.state === 'done') { setShown(s => ({ ...s, [mode]: j.result as VideoFile })); reload(); } else if (j.state === 'failed') setErrors(e => ({ ...e, [mode]: j.error ?? '' }));
    } else if (j.kind === 'sheets') {
      if (j.state === 'done') { setSheetsShown(j.result as SheetsExport); reloadSheets(); } else if (j.state === 'failed') setSheetsError(j.error ?? '');
    }
  });

  const set = (change: Partial<Settings>) => setSettings(s => ({ ...s, ...change }));
  const size = shaped(SIZES.find(s => s.id === settings.size) ?? SIZES[2], doc);
  const scene = doc.scenes[index], produced = doc.looks2d?.find(l => l.id === doc.look2d);
  const last = doc.scenes.length - 1;
  const first = Math.min(span[0], last), final = Math.min(Math.max(span[1], first), last);
  const chapters = doc.chapters.filter(c => doc.scenes.some(s => s.chapter === c.id));
  const chapterId = chapters.some(c => c.id === chapter) ? chapter : scene.chapter;
  /** The range as scenes, first and last included. */
  const [a, b] = settings.range === 'scene' ? [index, index] : settings.range === 'scenes' ? [first, final]
    : settings.range === 'chapter' ? [doc.scenes.findIndex(s => s.chapter === chapterId), doc.scenes.findLastIndex(s => s.chapter === chapterId)] : [0, last];
  const [from, to] = settings.range === 'all' ? [0, doc.duration] : [doc.scenes[a].start, doc.scenes[b].end];
  /** The range in a file name: the board, then the stretch. */
  const stretch = settings.range === 'scene' ? `${doc.id}-${pad2(index + 1)}-${scene.id}` : settings.range === 'scenes' ? `${doc.id}-${pad2(first + 1)}-${pad2(final + 1)}` : settings.range === 'chapter' ? `${doc.id}-ch-${chapterId}` : doc.id;
  const hasTrack = dub ? dub.spoken : voiceTrackMatches(doc, voice?.manifest, { settings: false });
  const withVoice = settings.voice && hasTrack;
  const hasMusic = !!sound?.manifest?.music;
  const effectCount = currentSoundEffects(doc, sound?.manifest).filter(e => e.at >= from && e.at < to).length;
  const withMusic = settings.music && hasMusic, withEffects = settings.effects && effectCount > 0;
  const takes = doc.scenes.map(s => activeTake(s.shot));
  const built = takes.filter(Boolean).length;
  // A Blender draft is rendered small: scaled up into a bigger export it goes soft.
  const drafts = takes.filter(t => t && (t.width < size.width || t.height < size.height)).length;
  const estimate = (size.width * size.height * settings.fps * BPP[settings.quality] + (withVoice || withMusic || withEffects ? (settings.quality === 'low' ? 96_000 : 192_000) : 0)) / 8 * (to - from);
  const busy = !!running || !!sheets || queuing;

  // whether the board plays any 3D take (the Blender video renders those)
  const [spans3d, setSpans3d] = useState<{ from: number; to: number }[]>([]);
  useEffect(() => { loadMotionPlayback(doc.id).then(m => setSpans3d(doc.scenes.filter(s => m.get(s.id)?.played.seq.dim === '3d').map(s => ({ from: s.start, to: s.end }))), () => undefined); }, [doc]);
  const has3d = spans3d.length > 0;

  // An export runs in the app's jobs window (src/jobs/runner.ts), not in this page: it goes on when another storyboard
  // is opened or the page reloads, and shows here again when it is back (2026-11-20).
  const run = async (mode: Mode) => {
    setErrors(e => ({ ...e, [mode]: '' }));
    const named: Named = mode === '2d' || mode === 'blender' ? mode : built === doc.scenes.length ? '3d' : 'mixed';
    const clips = mode === 'blender' && settings.sample ? sampleClips(from, to, 10, 1, spans3d) : undefined;
    const request: VideoJob = {
      doc, look2d: settings.look2d && !!produced,
      settings: {
        width: size.width, height: size.height, fps: settings.fps, from, to, quality: settings.quality,
        shots3d: mode === '3d', subtitles: withVoice && settings.subtitles, motionBlur: settings.motionBlur, review: settings.review,
        // The mode stays last before the date: the file list reads it from there.
        label: `${stretch}${dub ? `-${dub.id}` : ''}${settings.review ? '-review' : ''}${clips ? '-sample' : ''}-${named}`,
        ...(clips && { clips }),
        ...(dub && { dub: dub.id }),
        ...(withVoice && { volume: 1 }),
        music: withMusic, effects: withEffects,
      },
      ...(mode === 'blender' && { blender: { fps: settings.fps, width: Math.round(size.width * settings.scale), engine: settings.engine, samples: settings.samples, noise: settings.threshold, denoise: settings.denoise, motionBlur: settings.motionBlur, resume: settings.resume } }),
    };
    setQueuing(true);
    try { await pageJobs.queue({ board: doc.id, kind: 'video', label: `Exporting the ${tr(SECTION[mode].title)}`, meta: { panel: 'export', mode }, request }); }
    catch (e) { setErrors(er => ({ ...er, [mode]: (e as Error).message })); }
    finally { setQueuing(false); }
  };

  const runSheets = async (overview = false) => {
    setSheetsError('');
    const request: SheetsJob = { doc, look2d: settings.look2d && !!produced, settings: { first: a, last: b, label: `${stretch}${dub ? `-${dub.id}` : ''}${overview ? `-overview${spread}` : ''}`, ...(dub && { dub: dub.id }), ...(overview && { spread }) } };
    setQueuing(true);
    try { await pageJobs.queue({ board: doc.id, kind: 'sheets', label: overview ? 'Exporting an overview' : 'Exporting key frames', meta: { panel: 'export' }, request }); }
    catch (e) { setSheetsError((e as Error).message); }
    finally { setQueuing(false); }
  };
  const reveal = (x: SheetsExport) => sheetsApi.reveal(x.name).catch(e => alert((e as Error).message));
  const removeSheets = async (x: SheetsExport) => {
    if (!confirm(`Delete ${x.name}?`)) return;
    try {
      await sheetsApi.remove(x.name);
      if (sheetsShown?.name === x.name) setSheetsShown(null);
      reloadSheets();
    } catch (e) { alert((e as Error).message); }
  };
  const sheetsSummary = (x: SheetsExport) => {
    const n = x.files.filter(f => f.name.endsWith('.jpg')).length;
    return `${n} ${n === 1 ? tr('sheet') : tr('sheets')} · ${mb(x.files.reduce((t, f) => t + f.bytes, 0))} · ${new Date(x.created).toLocaleString(lang)}`;
  };

  const remove = async (f: VideoFile) => {
    if (!confirm(`Delete ${f.name}?`)) return;
    try {
      await videoApi.remove(f.name);
      setShown(s => Object.fromEntries(Object.entries(s).filter(([, v]) => v?.name !== f.name)) as typeof s);
      reload();
    } catch (e) { alert((e as Error).message); }
  };

  const player = (mode: Mode) => shown[mode] && (
    <div className="video-out">
      <video key={shown[mode]!.url} controls preload="metadata" src={shown[mode]!.url} />
      <div className="actions">
        <a className="go" href={shown[mode]!.url} download={shown[mode]!.name}>{tr('Download MP4')}</a>
        {shown[mode]!.subtitles && <a href={shown[mode]!.subtitles} download>{tr('Subtitles (.srt)')}</a>}
        <span className="hint mono">{tr('renders/video/')}{shown[mode]!.name} · {mb(shown[mode]!.bytes)} · {new Date(shown[mode]!.created).toLocaleString(lang)}</span>
      </div>
    </div>
  );

  const history = (mode: Mode) => {
    const list = files.filter(f => belongsTo(f, mode));
    if (!list.length) return null;
    return (
      <details className="runs">
        <summary>{SECTION[mode].button} {tr('exports (')}{list.length})</summary>
        <ol className="video-list">{list.map(f => (
          <li key={f.name} className={shown[mode]?.name === f.name ? 'on' : undefined}>
            <button type="button" className="quiet" onClick={() => setShown(s => ({ ...s, [mode]: f }))} aria-pressed={shown[mode]?.name === f.name}>{shown[mode]?.name === f.name ? tr('Playing') : tr('Play')}</button>
            <span className={`badge ${modeTag(f.name)}`}>{BADGE[modeTag(f.name)!]}</span> <span className="mono">{f.name}</span> <span className="when">{mb(f.bytes)} · {new Date(f.created).toLocaleString(lang)}</span>
            {f.subtitles && <> · <a href={f.subtitles} download>{tr('.srt')}</a></>}
            <span className="row-actions"><a href={f.url} download={f.name}>{tr('Download')}</a><button type="button" className="quiet" onClick={() => remove(f)} disabled={busy}>{tr('Delete')}</button></span>
          </li>
        ))}</ol>
      </details>
    );
  };

  const exportButton = (mode: Mode, disabled: boolean) => {
    const here = running?.mode === mode;
    return (
      <>
        <div className="actions">
          {here
            ? <button className="go stop" onClick={() => { if (videoJob) void pageJobs.cancel(videoJob); }}>{tr('Cancel')}</button>
            : <button className="go" onClick={() => run(mode)} disabled={busy || disabled} title={busy && !here ? tr('Another export is running') : undefined}>{tr('Export')} {SECTION[mode].button} {tr('MP4 ·')} {size.id}</button>}
          <span className="hint">{size.width} × {size.height} · {settings.fps} {tr('fps · H.264')}{withVoice || withMusic || withEffects ? tr(' + AAC sound') : tr(', silent')} · {timecode(from)}–{timecode(to)}</span>
        </div>
        {running?.mode === mode && running.progress && (
          <div className="progress" role="status">
            <div className="bar"><i style={{ width: `${running.progress.frame / running.progress.frames * 100}%` }} /></div>
            <span className="hint">{running.progress.phase === 'building' ? `${tr('Building the take in Blender')} (${tr('take')} ${running.progress.frame} ${tr('of')} ${running.progress.frames})` : running.progress.phase === 'recording' ? `${tr('Recording the take for Blender: frame')} ${running.progress.frame} ${tr('of')} ${running.progress.frames}` : running.progress.phase === 'blender' ? `${tr('Rendering in Blender: frame')} ${running.progress.frame} ${tr('of')} ${running.progress.frames}` : running.progress.phase === 'muxing' ? tr('Adding the voice-over and writing the MP4…') : `Frame ${running.progress.frame} of ${running.progress.frames}${running.progress.fps ? ` · ${running.progress.fps.toFixed(0)} frames/s` : ''}${running.progress.fps > 0 ? ` · about ${clock((running.progress.frames - running.progress.frame) / running.progress.fps)} left` : ''}`}</span>
          </div>
        )}
        {here && mode === 'blender' && <BlenderLive board={doc.id} />}
        {errors[mode] && <p className="error">{errors[mode]}</p>}
        {player(mode)}
        {history(mode)}
      </>
    );
  };

  const lookCheck = produced && (
    <label className="check"><input type="checkbox" checked={settings.look2d} disabled={busy} onChange={e => set({ look2d: e.target.checked })} /> {tr('The 2D in its look,')} {produced.name} ({doc.scenes.filter(x => sceneLookOf(doc, x.id)?.scenes[x.id]).length} {tr('of')} {doc.scenes.length} {tr('scenes drawn in it; the mock elsewhere)')}</label>
  );

  return (
    <section aria-labelledby="ex-h">
      <h2 className="visually-hidden" id="ex-h">{tr('Export video')}</h2>
      <div className="export">
        <div className="export-grid">
          {languages.length > 1 && <div className="vfield">
            <span className="field-label">{tr('Language')}<span>{dub ? dub.spoken ? tr('the picture slows down where a sentence runs longer') : tr('speak every sentence in Voice-over to export with its voice') : tr('the original voice-over')}</span></span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Language')}>
              {languages.map(l => <button key={l.id} role="radio" aria-checked={(dub?.id ?? '') === l.id} disabled={busy} onClick={() => onLanguage(l.id)}>{l.label}</button>)}
            </div>
          </div>}
          <div className="vfield">
            <span className="field-label">{tr('Size')}</span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Size')}>
              {SIZES.map(s => <button key={s.id} role="radio" aria-checked={settings.size === s.id} disabled={busy} onClick={() => set(s.id === '480p' ? { size: s.id, quality: 'low' } : { size: s.id })} title={`${shaped(s, doc).width} × ${shaped(s, doc).height}`}>{s.id}</button>)}
            </div>
          </div>
          <div className="vfield">
            <span className="field-label">{tr('Frame rate')}</span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Frame rate')}>
              {RATES.map(r => <button key={r} role="radio" aria-checked={settings.fps === r} disabled={busy} onClick={() => set({ fps: r })}>{r} {tr('fps')}</button>)}
            </div>
          </div>
          <div className="vfield">
            <span className="field-label">{tr('Quality')}<span>{tr('up to')} {mb(estimate)}</span></span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Quality')}>
              {QUALITIES.map(q => <button key={q.id} role="radio" aria-checked={settings.quality === q.id} disabled={busy} onClick={() => set({ quality: q.id })}>{q.label}</button>)}
            </div>
          </div>
          <div className="vfield">
            <span className="field-label">{tr('Motion blur')}<span>{tr('8 samples a frame: about 8× as long to export')}</span></span>
            <label className="check"><input type="checkbox" checked={settings.motionBlur} disabled={busy} onChange={e => set({ motionBlur: e.target.checked })} /> {tr('Blur what moves, as a film camera does (a Blender video uses Blender\'s own, along the real motion)')}</label>
          </div>
          <div className="vfield">
            <span className="field-label">{tr('Review copy')}<span>{tr('to share a draft')}</span></span>
            <label className="check"><input type="checkbox" checked={settings.review} disabled={busy} onChange={e => set({ review: e.target.checked })} /> {tr('Scene number and title, the time, and the narration around a slightly smaller picture, so notes can say “SC 12 at 4:07” and nothing in the frame is covered')}</label>
            {settings.review && produced && settings.look2d && <p className="hint">{tr('To share the sketch rather than the look, untick “The 2D in its look” under 2D video.')}</p>}
          </div>
          <div className="vfield">
            <span className="field-label">{tr('Range')}</span>
            <div className="seg-btns" role="radiogroup" aria-label={tr('Range')}>
              <button role="radio" aria-checked={settings.range === 'all'} disabled={busy} onClick={() => set({ range: 'all' })}>{tr('Whole video ·')} {timecode(doc.duration)}</button>
              <button role="radio" aria-checked={settings.range === 'chapter'} disabled={busy} onClick={() => set({ range: 'chapter' })}>{tr('Chapter')}</button>
              <button role="radio" aria-checked={settings.range === 'scene'} disabled={busy} onClick={() => set({ range: 'scene' })}>{tr('Scene')} {pad2(index + 1)} · {scene.end - scene.start} s</button>
              <button role="radio" aria-checked={settings.range === 'scenes'} disabled={busy} onClick={() => set({ range: 'scenes' })}>{tr('Scenes')}</button>
            </div>
            {settings.range === 'chapter' && (
              <div className="export-span">
                <select aria-label={tr('Chapter')} value={chapterId} disabled={busy} onChange={e => setChapter(e.target.value)}>
                  {chapters.map((c, i) => <option key={c.id} value={c.id}>{i + 1}. {c.title}</option>)}
                </select>
                <span className="hint">{tr('scenes')} {pad2(a + 1)}–{pad2(b + 1)} · {timecode(to - from)}</span>
              </div>
            )}
            {settings.range === 'scenes' && (
              <div className="export-span">
                {/* Moving one end past the other moves the other with it, so the range is never empty. */}
                <select aria-label={tr('First scene')} value={first} disabled={busy} onChange={e => { const v = Number(e.target.value); setSpan([v, Math.max(v, final)]); }}>
                  {doc.scenes.map((s, i) => <option key={s.id} value={i}>{pad2(i + 1)} {s.short}</option>)}
                </select>
                <span>{tr('to')}</span>
                <select aria-label={tr('Last scene')} value={final} disabled={busy} onChange={e => { const v = Number(e.target.value); setSpan([Math.min(first, v), v]); }}>
                  {doc.scenes.map((s, i) => <option key={s.id} value={i}>{pad2(i + 1)} {s.short}</option>)}
                </select>
                <span className="hint">{final - first + 1} {tr('of')} {doc.scenes.length} · {timecode(to - from)}</span>
              </div>
            )}
          </div>
          <div className="vfield">
            <span className="field-label">{tr('Sound')}<span>{hasTrack ? tr('the video\'s voice-over, as generated') : voice?.manifest?.track ? tr('Narration changed — regenerate in Voice-over') : tr('no voice-over yet')}</span></span>
            <label className="check"><input type="checkbox" checked={withVoice} disabled={busy || !hasTrack} onChange={e => set({ voice: e.target.checked })} /> {tr('Voice-over')}</label>
            <label className="check"><input type="checkbox" checked={withVoice && settings.subtitles} disabled={busy || !withVoice} onChange={e => set({ subtitles: e.target.checked })} /> {tr('Subtitles from the script (a track in the MP4, and an .srt)')}</label>
            <label className="check"><input type="checkbox" checked={withMusic} disabled={busy || !hasMusic} onChange={e => set({ music: e.target.checked })} /> {tr('Background music')}{hasMusic ? '' : tr(' · none yet')}</label>
            <label className="check"><input type="checkbox" checked={withEffects} disabled={busy || !effectCount} onChange={e => set({ effects: e.target.checked })} /> {tr('Sound effects')} · {effectCount} {tr('ready')}</label>
          </div>
        </div>

        <div className="export-mode" id="export-2d">
          <h3>{SECTION['2d'].title}</h3>
          <p className="hint">{SECTION['2d'].about}</p>
          {lookCheck}
          {exportButton('2d', false)}
        </div>

        <div className="export-mode" id="export-blender">
          <h3>{tr(SECTION.blender.title)}</h3>
          <p className="hint">{tr(SECTION.blender.about)}</p>
          <div className="export-grid">
            <div className="vfield">
              <span className="field-label">{tr('Engine')}</span>
              <div className="seg-btns" role="radiogroup" aria-label={tr('Engine')}>
                {(['cycles', 'eevee'] as const).map(e => <button key={e} role="radio" aria-checked={settings.engine === e} disabled={busy} onClick={() => set({ engine: e })}
                  title={e === 'cycles' ? tr('Path traced: real light and shadow, slower') : tr('Fast, rasterised: samples only (no noise threshold or denoiser)')}>{e === 'cycles' ? 'Cycles' : 'EEVEE'}</button>)}
              </div>
            </div>
            <div className="vfield">
              <span className="field-label">{tr('Noise')}<span>{settings.samples} {tr('samples')}{settings.engine === 'cycles' ? ` · ${tr('threshold')} ${settings.threshold} · ${settings.denoise ? tr('denoised') : tr('raw')}` : ''}</span></span>
              <div className="seg-btns" role="radiogroup" aria-label={tr('Noise')}>
                {(Object.keys(NOISE) as (keyof typeof NOISE)[]).map(id => <button key={id} role="radio" aria-checked={settings.noise === id} disabled={busy} title={tr(NOISE[id].tip)}
                  onClick={() => set({ noise: id, samples: NOISE[id].samples, threshold: NOISE[id].noise, denoise: NOISE[id].denoise, scale: NOISE[id].scale })}>{tr(NOISE[id].label)}</button>)}
                <button role="radio" aria-checked={settings.noise === 'custom'} disabled={busy} onClick={() => set({ noise: 'custom' })} title={tr('Set the samples, threshold and denoiser below')}>{tr('Custom')}</button>
              </div>
              <div className="export-span">
                <label title={tr('The most samples a pixel gets')}>{tr('Samples')} <input type="number" min={1} max={4096} step={1} value={settings.samples} disabled={busy}
                  onChange={e => set({ noise: 'custom', samples: Math.max(1, Math.min(4096, Math.round(Number(e.target.value) || 1))) })} /></label>
                <label title={tr('Cycles stops sampling a pixel once its noise is under this: higher is faster and noisier (.01 final, .1 preview)')}>{tr('Noise threshold')} <input type="number" min={0.001} max={0.5} step={0.005} value={settings.threshold} disabled={busy || settings.engine !== 'cycles'}
                  onChange={e => set({ noise: 'custom', threshold: Math.max(0.001, Math.min(0.5, Number(e.target.value) || 0.01)) })} /></label>
                <label className="check" title={tr('Off leaves the noise in, to judge how many samples a shot needs')}><input type="checkbox" checked={settings.denoise} disabled={busy || settings.engine !== 'cycles'} onChange={e => set({ noise: 'custom', denoise: e.target.checked })} /> {tr('Denoise')}</label>
              </div>
            </div>
            <div className="vfield">
              <span className="field-label">{tr('Render size')}<span>{Math.round(size.width * settings.scale / 2) * 2} × {Math.round(size.height * settings.scale / 2) * 2}{settings.scale < 1 ? `, ${tr('scaled up to')} ${size.id}` : ''}</span></span>
              <div className="seg-btns" role="radiogroup" aria-label={tr('Render size')}>
                {SCALES.map(k => <button key={k} role="radio" aria-checked={settings.scale === k} disabled={busy} onClick={() => set({ noise: settings.noise === 'custom' || NOISE[settings.noise].scale === k ? settings.noise : 'custom', scale: k })}>{Math.round(k * 100)}%</button>)}
              </div>
            </div>
          </div>
          <label className="check" title={tr('Ten one-second clips picked at random where 3D plays in the range, cut together: a quick check that the render works before the whole video')}><input type="checkbox" checked={settings.sample} disabled={busy} onChange={e => set({ sample: e.target.checked })} /> {tr('Sample only: 10 random 1-second clips (10 s)')}</label>
          <label className="check" title={tr('Blender\'s own motion blur, over half a frame (a 180° shutter) along the take\'s real motion, in the frames themselves: it is in the exported video. The same box as under Motion blur above')}><input type="checkbox" checked={settings.motionBlur} disabled={busy} onChange={e => set({ motionBlur: e.target.checked })} /> {tr('Motion blur')}</label>
          <label className="check" title={tr('If the last Blender render with these settings and this range stopped (stopped by you, or failed), the next one carries on from its last whole frame and keeps the frames already rendered. Untick it to render everything again, after changing the board')}><input type="checkbox" checked={settings.resume} disabled={busy} onChange={e => set({ resume: e.target.checked })} /> {tr('Carry on an unfinished render from its last frame')}</label>
          {exportButton('blender', !has3d)}
        </div>

        <div className="export-mode" id="export-sheets">
          <h3>{tr('Key frames for a review')}</h3>
          <p className="hint">{tr('One image per scene in the range: up to 16 frames where the picture changes, one where it holds still, each with its time. The narration goes beside them as narration.txt, naming the frames on screen while each line plays. Hand both to another model for a visual review. Drawn as the 2D video is.')}</p>
          <div className="actions">
            {sheets
              ? <button className="go stop" onClick={() => { if (sheetsJob) void pageJobs.cancel(sheetsJob); }}>{tr('Cancel')}</button>
              : <>
                <button className="go" onClick={() => runSheets()} disabled={busy} title={running ? tr('Another export is running') : undefined}>{tr('Export key frames')} · {b - a + 1} {b === a ? tr('scene') : tr('scenes')}</button>
                <button className="go" onClick={() => runSheets(true)} disabled={busy} title={tr('Frames spaced evenly over the whole range, 16 to a sheet: the video at a glance')}>{tr('Export overview')} · {spread} {tr('frames')}</button>
                <input type="number" min={4} max={400} step={4} value={spread} disabled={busy} aria-label={tr('Overview frames')} style={{ width: '5em' }}
                  onChange={e => setSpread(Math.max(1, Math.min(400, Math.round(Number(e.target.value) || 1))))} />
              </>}
            <span className="hint">{tr('JPEG per scene + narration.txt')} · {timecode(from)}–{timecode(to)}</span>
          </div>
          {sheets?.progress && (
            <div className="progress" role="status">
              <div className="bar"><i style={{ width: `${(sheets.progress.scene - (sheets.progress.phase === 'sampling' ? 1 : 0.5)) / sheets.progress.scenes * 100}%` }} /></div>
              <span className="hint">{tr('Scene')} {sheets.progress.scene} {tr('of')} {sheets.progress.scenes} · {sheets.progress.id} · {sheets.progress.phase === 'sampling' ? tr('finding where it changes') : tr('drawing its sheet')}</span>
            </div>
          )}
          {sheetsError && <p className="error">{sheetsError}</p>}
          {sheetsShown && (
            <div className="sheets-out">
              <div className="actions">
                <button className="go" onClick={() => reveal(sheetsShown)}>{tr('Open folder')}</button>
                {sheetsShown.files.filter(f => f.name.endsWith('.txt')).map(f => <a key={f.name} href={f.url} target="_blank" rel="noreferrer">{f.name}</a>)}
                <span className="hint mono">{tr('renders/frame-sheets/')}{sheetsShown.name} · {sheetsSummary(sheetsShown)}</span>
              </div>
              <ul className="sheet-thumbs">{sheetsShown.files.filter(f => f.name.endsWith('.jpg')).map(f => (
                <li key={f.name}><a href={f.url} target="_blank" rel="noreferrer" title={f.name}><img src={f.url} alt={f.name} loading="lazy" /></a></li>
              ))}</ul>
            </div>
          )}
          {!!sheetsList.length && (
            <details className="runs">
              <summary>{tr('Key frame exports (')}{sheetsList.length})</summary>
              <ol className="video-list">{sheetsList.map(x => (
                <li key={x.name} className={sheetsShown?.name === x.name ? 'on' : undefined}>
                  <button type="button" className="quiet" onClick={() => setSheetsShown(x)} aria-pressed={sheetsShown?.name === x.name}>{sheetsShown?.name === x.name ? tr('Shown') : tr('Show')}</button>
                  <span className="mono">{x.name}</span> <span className="when">{sheetsSummary(x)}</span>
                  <span className="row-actions"><button type="button" className="quiet" onClick={() => reveal(x)}>{tr('Open folder')}</button><button type="button" className="quiet" onClick={() => removeSheets(x)} disabled={busy}>{tr('Delete')}</button></span>
                </li>
              ))}</ol>
            </details>
          )}
        </div>

        {show3d() && <div className="export-mode" id="export-3d">
          <h3>{SECTION['3d'].title}</h3>
          <p className="hint">{SECTION['3d'].about}</p>
          <p className="hint"><strong>{built} {tr('of')} {doc.scenes.length} {tr('scenes built in 3D.')}</strong>{' '}
            {built === doc.scenes.length ? tr('The whole video is 3D.') : built === 0 ? tr('Nothing is built in 3D yet, so this would be a 2D video: build a scene or render the sequence first.') : `${doc.scenes.length - built} scene${doc.scenes.length - built === 1 ? ' is' : 's are'} still 2D.`}</p>
          {built < doc.scenes.length && lookCheck}
          {drafts > 0 && <p className="hint">{drafts} {tr('Blender render')}{drafts === 1 ? tr(' is') : tr('s are')} {tr('smaller than')} {size.id}{tr(', and will be scaled up: render')} {drafts === 1 ? tr('it') : tr('them')} {tr('final for a sharp export.')}</p>}
          {exportButton('3d', built === 0)}
          <div className="blender-renders">
            <span className="field-label">{tr('Blender renders in this video')}<span>{tr('Each scene\'s draft or final MP4')}</span></span>
            {takes.some(Boolean) ? (
              <ul className="take-list">{doc.scenes.map((s, i) => takes[i] && (
                <li key={s.id}>
                  <span className="mono">{pad2(i + 1)} {s.short}</span> <span className="when">{takes[i]!.quality} · {takes[i]!.width}×{takes[i]!.height}</span>
                  <a href={takeUrl(shotName(doc, i), takes[i]!, 'preview.mp4')} target="_blank" rel="noreferrer">{tr('MP4 ↗')}</a>
                </li>
              ))}</ul>
            ) : <p className="hint">{tr('No scene has a Blender render yet. Render a scene in its Build tab, or the whole sequence in 3D sequence.')}</p>}
          </div>
        </div>}

        {!!files.filter(f => !modeTag(f.name)).length && (
          <details className="runs">
            <summary>{tr('Earlier exports, mode not recorded (')}{files.filter(f => !modeTag(f.name)).length})</summary>
            <ol className="video-list">{files.filter(f => !modeTag(f.name)).map(f => (
              <li key={f.name}>
                <span className="mono">{f.name}</span> <span className="when">{mb(f.bytes)} · {new Date(f.created).toLocaleString(lang)}</span>
                <span className="row-actions"><a href={f.url} download={f.name}>{tr('Download')}</a><button type="button" className="quiet" onClick={() => remove(f)} disabled={busy}>{tr('Delete')}</button></span>
              </li>
            ))}</ol>
          </details>
        )}
      </div>
    </section>
  );
}
