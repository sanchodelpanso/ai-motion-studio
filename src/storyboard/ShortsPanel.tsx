// The Shorts workspace: vertical Shorts cut from the long video. The creator gives YouTube Studio's audience retention
// exports and says where the upload starts on the board; the model picks the moments the audience proved and writes a
// camera for each from the board's own drawing, and review passes recut them (tools/shorts.ts). Each Short opens in a
// player that draws the board live through its camera, its stretches one after another, with the voice-over and
// music, as the export will (shorts-render.ts); comments on it at a moment are answered by the next pass; the export
// encodes it at the size and quality picked.
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { lang, tr } from '../i18n/index.ts';
import type { Program } from '../editor/program.ts';
import { ProgramPlayer } from '../editor/ProgramPlayer.ts';
import { currentSoundEffects, type SoundStatus } from '../sound/api.ts';
import { videoApi, type VideoFile, type VoiceStatus } from '../voice/api.ts';
import { shortsApi, type ShortsView } from './api.ts';
import { EngineNote, useEngine, type EngineChoice } from './engine.tsx';
import { exportVideo, type ExportProgress, type VideoQuality } from './export-video.ts';
import RetentionChart, { RetentionSpark } from './RetentionChart.tsx';
import { ShortFrames, drawShortFrame, prepareBoard } from './shorts-render.ts';
import {
  MAX_FADE, MAX_PASSES, MAX_SEGMENTS, MAX_SHORTS, SHORT_LIMITS, clockOf, fillWidth, mainCurve, momentAt, retentionRows, segmentStarts, shortDuration, shortLabel, shortSpan,
  viewersOf, windowAt, type CameraKey, type ShortPlan, type ShortSegment, type ShortsState,
} from './shorts.ts';
import { compact, cutsOf, isBoardPiece, lengthProblem, piecesOf, placed, spanOnYoutube, toYoutube, uploadLength, type UploadPiece } from './upload.ts';
import { Numbers } from './YouTubeUpload.tsx';
import { youtubeTime } from './youtube.ts';
import { frameOf, type StoryboardDoc } from './types.ts';
import { voiceTrackMatchesIn } from './voice-timing.ts';

const mb = (bytes: number) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;
const signed = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);

interface Props {
  doc: StoryboardDoc;
  /** The cut as it plays: what the player hears. */
  program: Program;
  voice: VoiceStatus | null;
  sound: SoundStatus | null;
  /** Opens the YouTube tab, where the video is linked and the upload's edits are set. */
  onOpenYoutube?(): void;
}

export default function ShortsPanel({ doc, program, voice, sound, onOpenYoutube }: Props) {
  const choice = useEngine({ tools: false });
  const [view, setView] = useState<ShortsView | null>(null);
  const [error, setError] = useState('');
  const [count, setCount] = useState(3);
  const [passes, setPasses] = useState(MAX_PASSES);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<VideoFile[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const running = view?.status.job ?? null;

  const load = () => shortsApi.get(doc.id).then(v => { setView(v); return v; });
  const loadFiles = () => videoApi.list(doc.id).then(f => setFiles(f.filter(x => x.name.startsWith(`${doc.id}-short-`)))).catch(() => undefined);
  useEffect(() => {
    load().catch(e => setError((e as Error).message));
    loadFiles();
    // A run started from the command line (npm run shorts) keeps what it makes as it goes: it shows when the window is back.
    const refresh = () => { load().catch(() => undefined); loadFiles(); };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [doc.id]);

  // While a run goes, its step and what it has kept so far are followed; when it ends, everything is read again.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => load().catch(() => undefined), 2500);
    return () => clearInterval(timer);
  }, [running?.id, doc.id]);

  const apply = (state: ShortsState) => setView(v => v && { ...v, ...state });
  const act = async (call: () => Promise<unknown>, reload = false) => {
    setError('');
    try {
      const r = await call();
      if (r && typeof r === 'object' && 'shorts' in r) apply(r as ShortsState);
      const errors = (r as { errors?: string[] } | null)?.errors;
      if (errors?.length) setError(errors.join(' '));
      if (reload) await load();
    }
    catch (e) { setError((e as Error).message); }
  };
  const readFiles = async (list: FileList | null) => {
    const csvs = [...(list ?? [])].filter(f => /\.csv$/i.test(f.name) || f.type === 'text/csv');
    if (!csvs.length) return setError(tr('Drop the .csv files YouTube Studio exports from Analytics → Advanced mode → Audience retention.'));
    await act(async () => shortsApi.setup(doc.id, { files: await Promise.all(csvs.map(async f => ({ name: f.name, text: await f.text() }))) }));
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setDragging(false); readFiles(e.dataTransfer.files); };
  const engine = () => ({ engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });

  if (!view) return <div className="shorts-panel">{error ? <p className="error" role="alert">{error}</p> : <p className="hint">{tr('Loading…')}</p>}</div>;

  const { setup, shorts, status } = view;
  const pieces = piecesOf(setup, doc.duration), length = uploadLength(pieces), problem = lengthProblem(pieces, setup.video?.seconds), cuts = cutsOf(pieces, doc.duration);
  const main = mainCurve(setup.curves), viewers = main && viewersOf(main.values);
  const ready = !!main && length > SHORT_LIMITS[0];
  const last = status.last;

  return <div className="shorts-panel">
    <section className="tag-card shorts-setup" aria-labelledby="shorts-video-h">
      <div className="yt-head">
        <h2 id="shorts-video-h">{tr('The video on YouTube')}</h2>
        <span className="hint">{setup.video ? setup.video.title : tr('not linked: link it on the YouTube tab to read its retention from YouTube')}</span>
        {setup.video && <button className="quiet" onClick={() => act(() => shortsApi.refreshYoutube(doc.id))} disabled={!!running}>{tr('Refresh from YouTube')}</button>}
        {onOpenYoutube && <button className="quiet" onClick={onOpenYoutube}>{tr('Link and edits')}</button>}
      </div>
      <p className={problem ? 'error' : 'hint'}>{problem || tr('As uploaded: {length} of the board{extra}{cut}.', {
        length: youtubeTime(length), extra: pieces.some(p => !isBoardPiece(p)) ? ` ${tr('with footage only on YouTube')}` : '',
        cut: cuts.length ? ` · ${tr('cut')}: ${cuts.map(c => `${clockOf(c.from)}–${clockOf(c.to)}`).join(', ')}` : '',
      })}{setup.stats ? ` · ${tr('{n} views', { n: compact(setup.stats.live.views) })}` : ''}</p>
      {!setup.stats && <div className="shorts-fields">
        <label className="shorts-field">
          <span className="field-label">{tr('Views when exported')}</span>
          <input type="number" min={1} step={1} defaultValue={setup.views ?? ''} key={setup.views ?? 'none'} disabled={!!running} placeholder={tr('optional')}
            onBlur={e => { const v = e.target.value ? Math.round(Number(e.target.value)) : null; if (v !== (setup.views ?? null) && (v === null || v > 0)) act(() => shortsApi.setup(doc.id, { views: v })); }} />
        </label>
      </div>}

      <div className={`shorts-drop${dragging ? ' over' : ''}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
        <div>
          <strong>{main ? tr('Audience retention: {n} curves', { n: setup.curves.length }) : tr('Audience retention from YouTube Studio')}</strong>
          <p className="hint">{main
            ? `${setup.curvesFrom === 'api' ? tr('from YouTube Analytics{through}', { through: setup.stats?.through ? ` ${tr('through {d}', { d: setup.stats.through })}` : '' }) : setup.files.join(', ')}${viewers ? ` · ${tr('about {n} viewers counted: each step of {s}% is one viewer', { n: viewers, s: (100 / viewers).toFixed(2) })}` : ''}${setup.updated ? ` · ${new Date(setup.updated).toLocaleString(lang)}` : ''}`
            : tr('Read from YouTube once the video is linked, or from Studio: Analytics → Advanced mode → Audience retention → Export, and drop every .csv here.')}</p>
        </div>
        <button className="quiet" onClick={() => fileInput.current?.click()} disabled={!!running}>{main ? tr('Replace CSVs') : tr('Choose CSVs')}</button>
        <input ref={fileInput} type="file" accept=".csv,text/csv" multiple hidden onChange={e => { readFiles(e.target.files); e.target.value = ''; }} />
      </div>
    </section>

    {main && length > 0 && <RetentionChart rows={retentionRows(setup.curves, pieces)} length={length} joins={placed(pieces).slice(1).map(p => p.start)} onPick={id => setOpen(id)}
      bands={shorts.map((s, i) => ({ id: s.id, label: String(shorts.length - i), title: s.title, spans: s.segments.flatMap(g => spanOnYoutube(pieces, g.from, g.to)) }))} />}

    <section className="tag-card shorts-suggest" aria-labelledby="shorts-suggest-h">
      <h2 id="shorts-suggest-h" className="yt-head">{tr('Suggest Shorts')}<span className="hint">{tr('the model picks the moments the audience proved, frames each from the board\'s drawing, then a reviewer and an editor recut it')}</span></h2>
      <EngineNote choice={choice} />
      {!choice.vision && <p className="error">{tr('This model cannot look at pictures: the camera is written from the drawing, so pick Claude, Codex or a vision model.')}</p>}
      <div className="shorts-fields">
        <label className="shorts-field">
          <span className="field-label">{tr('How many')}</span>
          <select value={count} onChange={e => setCount(Number(e.target.value))} disabled={!!running}>
            {Array.from({ length: MAX_SHORTS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <label className="shorts-field">
          <span className="field-label">{tr('Review passes')}<span>{tr('each')}</span></span>
          <select value={passes} onChange={e => setPasses(Number(e.target.value))} disabled={!!running}>
            {Array.from({ length: MAX_PASSES + 1 }, (_, i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </label>
        <label className="shorts-field shorts-note">
          <span className="field-label">{tr('Note')}<span>{tr('optional: a chapter to favour, a length, a kind of moment')}</span></span>
          <textarea rows={2} value={note} maxLength={1000} onChange={e => setNote(e.target.value)} disabled={!!running} />
        </label>
      </div>
      <div className="actions">
        {running
          ? <button className="go stop" onClick={() => act(() => shortsApi.cancel(doc.id))}>{tr('Stop')}</button>
          : <button className="go" onClick={() => act(() => shortsApi.suggest(doc.id, { ...engine(), count, passes, ...(note.trim() && { note: note.trim() }) }), true)}
            disabled={!ready || !choice.ready || !choice.vision}>{count === 1 ? tr('Suggest a Short') : tr('Suggest {n} Shorts', { n: count })}</button>}
        {!ready && <span className="hint">{!main ? tr('Add the retention first: link the video on the YouTube tab, or drop Studio\'s CSVs.') : tr('Check the upload\'s edits on the YouTube tab.')}</span>}
      </div>
      {running && <p className="hint" role="status">{running.step}</p>}
      {!running && last && (last.ok
        ? <p className="hint" role="status">{last.kind === 'suggest' ? tr('{n} made in {s} s{cost}.', { n: last.made ?? 0, s: Math.round(last.seconds), cost: last.cost ? ` · $${last.cost.toFixed(2)}` : '' })
          : tr('Done in {s} s{cost}.', { s: Math.round(last.seconds), cost: last.cost ? ` · $${last.cost.toFixed(2)}` : '' })}</p>
        : <p className="error" role="alert">{last.error}</p>)}
      {error && <p className="error" role="alert">{error}</p>}
    </section>

    {shorts.length > 0 && <ol className="shorts-list">
      {shorts.map((plan, i) => <ShortCard key={plan.id} n={shorts.length - i} plan={plan} doc={doc} program={program} voice={voice} sound={sound} pieces={pieces}
        open={open === plan.id} onOpen={() => setOpen(open === plan.id ? null : plan.id)} choice={choice} running={!!running} working={running?.short === plan.id ? running.step : ''}
        files={files.filter(f => f.name.startsWith(shortLabel(doc.id, plan.id)))} onFiles={loadFiles} act={act}
        onReview={n => act(() => shortsApi.review(doc.id, { ...engine(), id: plan.id, passes: n }), true)} />)}
    </ol>}
  </div>;
}

/** Where a Short plays, on YouTube's clock and the board's: its one stretch, or how many it is cut from. */
const whereText = (plan: ShortPlan, pieces: UploadPiece[]) => {
  const d = shortDuration(plan.segments);
  if (plan.segments.length === 1) {
    const [g] = plan.segments, a = toYoutube(pieces, g.from), b = toYoutube(pieces, g.to);
    return `${a !== null && b !== null && b > a ? `${tr('YouTube')} ${clockOf(a)}–${clockOf(b)}` : tr('cut from the upload')} · ${tr('board')} ${clockOf(g.from)}–${clockOf(g.to)} · ${d.toFixed(1)} s`;
  }
  return `${tr('{n} stretches', { n: plan.segments.length })}: ${plan.segments.map(g => `${clockOf(g.from)}–${clockOf(g.to)}`).join(', ')} · ${d.toFixed(1)} s`;
};

interface CardProps {
  n: number; plan: ShortPlan; doc: StoryboardDoc; program: Program; voice: VoiceStatus | null; sound: SoundStatus | null; pieces: UploadPiece[];
  open: boolean; choice: EngineChoice; running: boolean; working: string; files: VideoFile[];
  onOpen(): void; onFiles(): void; onReview(passes: number): void; act(call: () => Promise<unknown>, reload?: boolean): Promise<void>;
}

function ShortCard({ n, plan, doc, program, voice, sound, pieces, open, choice, running, working, files, onOpen, onFiles, onReview, act }: CardProps) {
  const openComments = (plan.comments ?? []).filter(c => !c.done).length;
  return <li className={`tag-card shorts-card${open ? ' open' : ''}`}>
    <div className="yt-head">
      <h3><span className="shorts-n">{n}</span> {plan.title}</h3>
      <span className="hint mono">{whereText(plan, pieces)}</span>
      <button className={open ? 'quiet' : 'go'} onClick={onOpen} aria-expanded={open}>{open ? tr('Close') : tr('Open')}</button>
    </div>
    {plan.hook && <p className="shorts-hook">“{plan.hook}”</p>}
    {!open && <p className="hint">{plan.why}{plan.passes?.length ? ` · ${tr('{n} review passes', { n: plan.passes.length })}` : ''}{openComments ? ` · ${tr('{n} open comments', { n: openComments })}` : ''}{files.length ? ` · ${tr('{n} exports', { n: files.length })}` : ''}{onYoutubeLine(plan)}</p>}
    {working && <p className="hint" role="status">{working}</p>}
    {open && <ShortEditor plan={plan} doc={doc} program={program} voice={voice} sound={sound} choice={choice} running={running} files={files} onFiles={onFiles} onReview={onReview} act={act} />}
  </li>;
}

/** How the Short does on YouTube, in a few words, for its closed card. */
const onYoutubeLine = (plan: ShortPlan) => {
  const st = plan.youtube?.stats;
  if (!plan.youtube) return '';
  if (!st) return ` · ${tr('on YouTube')}`;
  return ` · ▶ ${tr('{n} views', { n: compact(st.live.views) })}${st.totals ? ` · ${tr('{p}% viewed', { p: st.totals.averagePercent.toFixed(0) })}` : ''}`;
};

/** The Short's upload: linked by its link, its numbers and retention over its own length, and whether its length matches the cut. */
function ShortYoutube({ plan, doc, running, act }: { plan: ShortPlan; doc: StoryboardDoc; running: boolean; act(call: () => Promise<unknown>, reload?: boolean): Promise<void> }) {
  const [link, setLink] = useState(''), [busy, setBusy] = useState(false);
  const yt = plan.youtube, duration = shortDuration(plan.segments);
  const go = (call: () => Promise<unknown>) => { setBusy(true); return act(call).finally(() => setBusy(false)); };
  const off = yt && Math.abs(yt.video.seconds - duration) > 1.5;
  return <section className="shorts-youtube" aria-labelledby={`shorts-yt-${plan.id}`}>
    <h4 id={`shorts-yt-${plan.id}`}>{tr('On YouTube')}{yt && <span className="hint">{youtubeTime(yt.video.seconds)}{yt.stats?.through ? ` · ${tr('Analytics through {d}', { d: yt.stats.through })}` : ''}</span>}</h4>
    {yt
      ? <>
        <p className="shorts-yt-title"><a href={`https://www.youtube.com/shorts/${yt.video.id}`} target="_blank" rel="noreferrer">{yt.video.title}</a>
          <span className="row-actions">
            <button type="button" className="quiet" disabled={busy || running} onClick={() => go(() => shortsApi.refreshYoutube(doc.id, plan.id))}>{busy ? tr('Reading…') : tr('Refresh')}</button>
            <button type="button" className="quiet" disabled={busy || running} onClick={() => go(() => shortsApi.edit(doc.id, plan.id, { youtube: null }))}>{tr('Unlink')}</button>
          </span></p>
        {off && <p className="error">{tr('The upload runs {theirs}; this cut runs {ours}: its retention is read over the upload\'s length.', { theirs: youtubeTime(yt.video.seconds), ours: `${duration.toFixed(1)} s` })}</p>}
        {yt.stats && <Numbers stats={yt.stats} compactView />}
        {yt.retention && <RetentionSpark values={yt.retention} label={tr('Retention over the Short')} />}
        {yt.stats?.note && <p className="hint">{yt.stats.note}</p>}
      </>
      : <form className="yt-link" onSubmit={e => { e.preventDefault(); if (link.trim()) go(() => shortsApi.edit(doc.id, plan.id, { youtube: link.trim() })).then(() => setLink('')); }}>
        <input value={link} onChange={e => setLink(e.target.value)} placeholder={tr('Its link once uploaded: youtube.com/shorts/…')} aria-label={tr('The Short\'s YouTube link')} disabled={busy || running} />
        <button className="quiet" type="submit" disabled={busy || running || !link.trim()}>{busy ? tr('Linking…') : tr('Link')}</button>
      </form>}
  </section>;
}

type Size = '720p' | '1080p' | '1440p' | '4K';
const SIZES: { id: Size; width: number; height: number }[] = [{ id: '720p', width: 720, height: 1280 }, { id: '1080p', width: 1080, height: 1920 }, { id: '1440p', width: 1440, height: 2560 }, { id: '4K', width: 2160, height: 3840 }];
const RATES = [24, 30, 60] as const;
const QUALITIES: { id: VideoQuality; label: string }[] = [{ id: 'low', label: tr('Smallest') }, { id: 'draft', label: tr('Draft') }, { id: 'standard', label: tr('Standard') }, { id: 'high', label: tr('High') }];
interface ExportChoice { size: Size; fps: (typeof RATES)[number]; quality: VideoQuality; voice: boolean; music: boolean; effects: boolean; subtitles: boolean }
const EXPORT_DEFAULTS: ExportChoice = { size: '1080p', fps: 30, quality: 'high', voice: true, music: true, effects: true, subtitles: true };
const EXPORT_KEY = 'cs-motion.shorts.export';
const loadExport = (): ExportChoice => { try { return { ...EXPORT_DEFAULTS, ...JSON.parse(localStorage.getItem(EXPORT_KEY) ?? '{}') }; } catch { return EXPORT_DEFAULTS; } };

type EditorProps = Pick<CardProps, 'plan' | 'doc' | 'program' | 'voice' | 'sound' | 'choice' | 'running' | 'files' | 'onFiles' | 'onReview' | 'act'>;

/** One Short open: its player, its comments at moments of it, its review passes, its stretches and title, and its export. */
function ShortEditor({ plan, doc, program, voice, sound, choice, running, files, onFiles, onReview, act }: EditorProps) {
  const [time, setTime] = useState(0);
  const [comment, setComment] = useState('');
  const [passes, setPasses] = useState(1);
  const [exporting, setExporting] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState('');
  const [settings, setSettings] = useState<ExportChoice>(loadExport);
  const [shown, setShown] = useState<string | null>(null);
  const seekTo = useRef<(t: number) => void>(() => undefined);
  const abort = useRef<AbortController | null>(null);
  const duration = shortDuration(plan.segments), comments = plan.comments ?? [], open = comments.filter(c => !c.done), answered = comments.filter(c => c.done);
  useEffect(() => { try { localStorage.setItem(EXPORT_KEY, JSON.stringify(settings)); } catch { /* a convenience */ } }, [settings]);
  useEffect(() => () => abort.current?.abort(), []);

  const hasTrack = voiceTrackMatchesIn(doc, voice?.manifest, plan.segments), hasMusic = !!sound?.manifest?.music;
  const effects = currentSoundEffects(doc, sound?.manifest).filter(e => plan.segments.some(g => e.at >= g.from && e.at < g.to)).length;
  const size = SIZES.find(s => s.id === settings.size) ?? SIZES[1];
  const latest = files.find(f => f.name === shown) ?? files[0];
  const saveSegments = (segments: ShortSegment[]) => act(() => shortsApi.edit(doc.id, plan.id, { segments }));
  const commentRow = (c: (typeof comments)[number]) => <li key={c.id} className={c.done ? 'done' : undefined}>
    <button type="button" className="shorts-at mono" onClick={() => seekTo.current(c.at)}>{c.at.toFixed(1)} s</button>
    <span className="shorts-comment-text">{c.by === 'reviewer' && <span className="shorts-by">{tr('Reviewer · pass {n}', { n: c.pass ?? 1 })}</span>}{c.text}</span>
    <span className="row-actions">
      <button type="button" className="quiet" onClick={() => act(() => shortsApi.changeComment(doc.id, plan.id, c.id, { done: !c.done }))}>{c.done ? tr('Reopen') : tr('Done')}</button>
      <button type="button" className="quiet" onClick={() => act(() => shortsApi.removeComment(doc.id, plan.id, c.id))} aria-label={tr('Delete the comment at {t} s', { t: c.at.toFixed(1) })}>×</button>
    </span>
  </li>;

  const runExport = async () => {
    setExportError('');
    const controller = new AbortController();
    abort.current = controller;
    setExporting({ frame: 0, frames: 1, fps: 0, phase: 'rendering' });
    try {
      const flat = await prepareBoard(doc), withVoice = settings.voice && hasTrack, span = shortSpan(plan.segments);
      const file = await exportVideo(flat, {
        width: size.width, height: size.height, fps: settings.fps, from: span.from, to: span.to, quality: settings.quality, shots3d: false,
        subtitles: withVoice && settings.subtitles, ...(withVoice && { volume: 1 }), music: settings.music && hasMusic, effects: settings.effects && effects > 0,
        label: `${shortLabel(doc.id, plan.id)}-${slug(plan.title)}`, short: { segments: plan.segments, camera: plan.camera },
      }, { signal: controller.signal, onProgress: setExporting });
      setShown(file.name);
      onFiles();
    } catch (e) { if ((e as Error).name !== 'AbortError') setExportError((e as Error).message); }
    finally { setExporting(null); abort.current = null; }
  };

  return <div className="shorts-editor">
    <div className="shorts-stage">
      <ShortPlayer plan={plan} doc={doc} program={program} onTime={setTime} seek={seekTo} />
      <div className="shorts-side">
        <section className="shorts-comments" aria-labelledby={`shorts-comments-${plan.id}`}>
          <h4 id={`shorts-comments-${plan.id}`}>{tr('Comments')}<span className="hint">{open.length ? tr('{n} open', { n: open.length }) : tr('none open')}</span></h4>
          <form className="shorts-comment-new" onSubmit={e => { e.preventDefault(); if (comment.trim()) act(() => shortsApi.comment(doc.id, plan.id, time, comment)).then(() => setComment('')); }}>
            <textarea rows={2} value={comment} onChange={e => setComment(e.target.value)} maxLength={2000}
              placeholder={tr('At {t} s: “pull back to show both cards”, “cut to the chip line from 3:10”, “start on the question”…', { t: time.toFixed(1) })} aria-label={tr('Comment at {t} s', { t: time.toFixed(1) })} />
            <button className="quiet" type="submit" disabled={!comment.trim()}>{tr('Comment at {t} s', { t: time.toFixed(1) })}</button>
          </form>
          {open.length > 0 && <ol className="shorts-comment-list">{open.map(commentRow)}</ol>}
          {answered.length > 0 && <details className="shorts-answered">
            <summary>{tr('{n} answered', { n: answered.length })}</summary>
            <ol className="shorts-comment-list">{answered.map(commentRow)}</ol>
          </details>}
          <div className="actions">
            <select value={passes} onChange={e => setPasses(Number(e.target.value))} aria-label={tr('Review passes')} disabled={running}>
              {Array.from({ length: MAX_PASSES }, (_, i) => <option key={i} value={i + 1}>{i + 1} {i ? tr('passes') : tr('pass')}</option>)}
            </select>
            <button className="go" onClick={() => onReview(passes)} disabled={running || !choice.ready || !choice.vision}>{open.length ? tr('Review & edit, with {n} comments', { n: open.length }) : tr('Review & edit')}</button>
          </div>
          <p className="hint">{tr('A reviewer watches it as a viewer would; an editor answers its notes and your open comments: recuts its stretches, picks from anywhere in the video, sets cuts and crossfades, moves the camera. The drawing stays as it is.')}</p>
          {plan.cameraWhy && <details className="shorts-more">
            <summary>{tr('Why it is cut and framed this way')}</summary>
            <p className="hint shorts-why">{plan.cameraWhy}</p>
          </details>}
        </section>

        {!!plan.passes?.length && <details className="shorts-passes">
          <summary>{tr('Review passes ({n})', { n: plan.passes.length })}</summary>
          <ol>{plan.passes.map(p => <li key={p.pass}>
            <strong>{tr('Pass {n}', { n: p.pass })}</strong> {p.changed.length ? <span className="hint">{tr('changed')}: {p.changed.join(', ')}</span> : <span className="hint">{tr('nothing changed')}</span>}{p.cost ? <span className="hint"> · ${p.cost.toFixed(2)}</span> : null}
            <p className="hint">{p.verdict}</p>
            {!!p.notes.length && <ul>{p.notes.map((x, i) => <li key={i}><span className="mono">{x.at.toFixed(1)} s</span> {x.note}</li>)}</ul>}
            {p.reply && <p className="shorts-reply">{p.reply}</p>}
          </li>)}</ol>
        </details>}

        <ShortYoutube plan={plan} doc={doc} running={running} act={act} />

        <section className="shorts-ends" aria-label={tr('Title and stretches')}>
          <label className="shorts-field"><span className="field-label">{tr('Title')}</span>
            <input defaultValue={plan.title} key={`t${plan.title}`} maxLength={100} onBlur={e => e.target.value.trim() && e.target.value !== plan.title && act(() => shortsApi.edit(doc.id, plan.id, { title: e.target.value }))} /></label>
          <span className="field-label">{tr('Stretches of the board')}<span>{tr('played in order; seconds of the board')}</span></span>
          <ol className="shorts-segments">{plan.segments.map((g, i) => <li key={`${i}:${g.from}:${g.to}:${g.fade ?? 0}`}>
            <input type="number" step={0.1} defaultValue={g.from} aria-label={tr('Stretch {n} starts at', { n: i + 1 })} disabled={running}
              onBlur={e => { const v = Number(e.target.value); if (Number.isFinite(v) && Math.abs(v - g.from) > 0.001) saveSegments(plan.segments.map((x, k) => k === i ? { ...x, from: v } : x)); }} />
            <span>–</span>
            <input type="number" step={0.1} defaultValue={g.to} aria-label={tr('Stretch {n} ends at', { n: i + 1 })} disabled={running}
              onBlur={e => { const v = Number(e.target.value); if (Number.isFinite(v) && Math.abs(v - g.to) > 0.001) saveSegments(plan.segments.map((x, k) => k === i ? { ...x, to: v } : x)); }} />
            {i > 0 ? <select value={g.fade ?? 0} disabled={running} aria-label={tr('How stretch {n} comes in', { n: i + 1 })} onChange={e => saveSegments(plan.segments.map((x, k) => k === i ? { ...x, fade: Number(e.target.value) } : x))}>
              <option value={0}>{tr('cut')}</option>{[0.25, 0.5, MAX_FADE].map(f => <option key={f} value={f}>{tr('crossfade {s} s', { s: f })}</option>)}
            </select> : <span className="hint">{tr('opens')}</span>}
            {plan.segments.length > 1 && <button type="button" className="quiet" disabled={running} onClick={() => saveSegments(plan.segments.filter((_, k) => k !== i))} aria-label={tr('Leave out stretch {n}', { n: i + 1 })}>×</button>}
          </li>)}</ol>
          {plan.segments.length < MAX_SEGMENTS && <button type="button" className="quiet" disabled={running}
            onClick={() => { const lastOne = plan.segments[plan.segments.length - 1]; saveSegments([...plan.segments, { from: lastOne.to, to: Math.min(doc.duration, lastOne.to + 5) }]); }}>{tr('Add a stretch')}</button>}
          <p className="hint">{plan.why}</p>
        </section>
      </div>
    </div>

    <section className="shorts-export" aria-labelledby={`shorts-export-${plan.id}`}>
      <h4 id={`shorts-export-${plan.id}`}>{tr('Export')}<span className="hint">{size.width} × {size.height} · {settings.fps} {tr('fps')} · {duration.toFixed(1)} s</span></h4>
      <div className="shorts-fields">
        <div className="seg-btns" role="radiogroup" aria-label={tr('Size')}>{SIZES.map(s => <button key={s.id} role="radio" aria-checked={settings.size === s.id} disabled={!!exporting} onClick={() => setSettings(v => ({ ...v, size: s.id }))}>{s.id}</button>)}</div>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Frame rate')}>{RATES.map(r => <button key={r} role="radio" aria-checked={settings.fps === r} disabled={!!exporting} onClick={() => setSettings(v => ({ ...v, fps: r }))}>{r} {tr('fps')}</button>)}</div>
        <div className="seg-btns" role="radiogroup" aria-label={tr('Quality')}>{QUALITIES.map(q => <button key={q.id} role="radio" aria-checked={settings.quality === q.id} disabled={!!exporting} onClick={() => setSettings(v => ({ ...v, quality: q.id }))}>{q.label}</button>)}</div>
      </div>
      <div className="shorts-fields">
        <label className="check"><input type="checkbox" checked={settings.voice && hasTrack} disabled={!!exporting || !hasTrack} onChange={e => setSettings(v => ({ ...v, voice: e.target.checked }))} /> {tr('Voice-over')}{hasTrack ? '' : tr(' · a sentence in it changed since it was spoken: speak it again in Voice-over')}</label>
        <label className="check"><input type="checkbox" checked={settings.voice && hasTrack && settings.subtitles} disabled={!!exporting || !hasTrack || !settings.voice} onChange={e => setSettings(v => ({ ...v, subtitles: e.target.checked }))} /> {tr('Subtitles (a track, and an .srt)')}</label>
        <label className="check"><input type="checkbox" checked={settings.music && hasMusic} disabled={!!exporting || !hasMusic} onChange={e => setSettings(v => ({ ...v, music: e.target.checked }))} /> {tr('Music')}</label>
        <label className="check"><input type="checkbox" checked={settings.effects && effects > 0} disabled={!!exporting || !effects} onChange={e => setSettings(v => ({ ...v, effects: e.target.checked }))} /> {tr('Sound effects')} · {effects}</label>
      </div>
      <div className="actions">
        {exporting
          ? <button className="go stop" onClick={() => abort.current?.abort()}>{tr('Cancel')}</button>
          : <button className="go" onClick={runExport} disabled={running}>{tr('Export the Short')} · {size.id}</button>}
        {exporting && <span className="hint" role="status">{exporting.phase === 'muxing' ? tr('Adding the sound and writing the MP4…') : tr('Frame {n} of {of}', { n: exporting.frame, of: exporting.frames })}</span>}
      </div>
      {exporting && <div className="progress"><div className="bar"><i style={{ width: `${exporting.frame / Math.max(1, exporting.frames) * 100}%` }} /></div></div>}
      {exportError && <p className="error" role="alert">{exportError}</p>}
      {latest && <div className="shorts-exported">
        <video key={latest.url} controls preload="metadata" src={latest.url} />
        <div className="shorts-exports">
          <a className="go" href={latest.url} download={latest.name}>{tr('Download MP4')}</a>
          {latest.subtitles && <a href={latest.subtitles} download>{tr('Subtitles (.srt)')}</a>}
          <ol className="video-list">{files.map(f => <li key={f.name} className={f.name === latest.name ? 'on' : undefined}>
            <button type="button" className="quiet" onClick={() => setShown(f.name)} aria-pressed={f.name === latest.name}>{f.name === latest.name ? tr('Playing') : tr('Play')}</button>
            <span className="when">{mb(f.bytes)} · {new Date(f.created).toLocaleString(lang)}</span>
            <button type="button" className="quiet" disabled={!!exporting} onClick={() => { if (confirm(tr('Delete {name}?', { name: f.name }))) videoApi.remove(f.name).then(onFiles, e => setExportError((e as Error).message)); }}>{tr('Delete')}</button>
          </li>)}</ol>
        </div>
      </div>}
    </section>
  </div>;
}

/**
 * The Short played as the export draws it: the board live through the camera, its stretches one after another, the
 * voice-over and music with it. Beside it, the whole 16:9 frame with the window on it; under it, the time line with
 * its cuts, the camera's keys and the comments.
 */
function ShortPlayer({ plan, doc, program, onTime, seek }: { plan: ShortPlan; doc: StoryboardDoc; program: Program; onTime(t: number): void; seek: { current(t: number): void } }) {
  const tall = useRef<HTMLCanvasElement>(null), wide = useRef<HTMLCanvasElement>(null);
  const [board, setBoard] = useState<StoryboardDoc | null>(null);
  const [playing, setPlaying] = useState(false), [t, setT] = useState(0), [showMeasured, setShowMeasured] = useState(false);
  const audio = useRef<ProgramPlayer | null>(null);
  audio.current ??= new ProgramPlayer();
  const clock = useRef(0);
  const duration = shortDuration(plan.segments), keys: CameraKey[] = showMeasured && plan.measured?.length ? plan.measured : plan.camera;
  const [FW, FH] = frameOf(doc), cuts = segmentStarts(plan.segments).slice(1), segmentsKey = JSON.stringify(plan.segments);
  const drawer = useMemo(() => board && {
    frames: new ShortFrames(board, plan.segments),
    stage: Object.assign(document.createElement('canvas'), { width: Math.round(FW * 1.2), height: Math.round(FH * 1.2) }),
    scratch: document.createElement('canvas'),
  }, [board, segmentsKey]);
  const boardAt = (at: number) => momentAt(plan.segments, Math.min(at, duration - 0.001)).at;

  useEffect(() => { let live = true; prepareBoard(doc).then(b => live && setBoard(b)); return () => { live = false; }; }, [doc]);
  useEffect(() => { audio.current!.load(doc.id, program, boardAt(clock.current)); }, [doc.id, program]);
  useEffect(() => () => audio.current?.dispose(), []);
  useEffect(() => { if (clock.current > duration) clock.current = 0; }, [duration]);

  const draw = (at: number) => {
    const out = tall.current?.getContext('2d'), mini = wide.current?.getContext('2d');
    if (!drawer || !out || !mini) return;
    const { frames, stage, scratch } = drawer, sc = stage.getContext('2d')!;
    frames.draw(sc, Math.min(at, duration - 0.001));
    const win = windowAt(keys, at, stage);
    drawShortFrame(out, stage, win, scratch);
    const mw = mini.canvas.width, mh = mini.canvas.height, s = mw / stage.width;
    mini.setTransform(1, 0, 0, 1, 0, 0);
    mini.drawImage(stage, 0, 0, mw, mh);
    mini.fillStyle = 'rgba(0,0,0,.42)';
    mini.beginPath(); mini.rect(0, 0, mw, mh); mini.rect(win.left * s, win.top * s, win.width * s, win.height * s); mini.fill('evenodd');
    mini.strokeStyle = '#fff'; mini.lineWidth = 2; mini.strokeRect(win.left * s, win.top * s, win.width * s, win.height * s);
  };
  const moveTo = (at: number) => {
    clock.current = Math.min(duration, Math.max(0, at));
    audio.current!.jump();
    setT(clock.current); onTime(clock.current);
    draw(clock.current);
  };
  seek.current = moveTo;

  useEffect(() => { draw(clock.current); }, [drawer, keys]);
  useEffect(() => {
    if (!playing) { audio.current!.sync(boardAt(clock.current), false, 1); return; }
    // The picture leads: across a cut the board's time jumps, and the sound starts again where the picture is.
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      clock.current = Math.min(duration, clock.current + (now - last) / 1000);
      last = now;
      const going = clock.current < duration;
      if (!going) setPlaying(false);
      audio.current!.sync(boardAt(clock.current), going, 1);
      draw(clock.current);
      setT(clock.current); onTime(clock.current);
      if (going) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, drawer, keys]);

  const toggle = () => {
    audio.current!.unlock();
    if (!playing && clock.current >= duration - 0.05) moveTo(0);
    setPlaying(p => !p);
  };

  return <div className="shorts-player">
    <div className="shorts-screens">
      <canvas ref={tall} width={720} height={1280} className="shorts-tall" aria-label={tr('The vertical Short')} onClick={toggle} />
      <div className="shorts-overview">
        <canvas ref={wide} width={640} height={Math.round(640 * FH / FW)} className="shorts-wide" aria-label={tr('The whole frame, the camera\'s window on it')} />
        {!board && <p className="hint">{tr('Preparing the drawing…')}</p>}
        <p className="hint">{tr('Stretch {n} of {of} · board {at}', { n: momentAt(plan.segments, Math.min(t, duration - 0.001)).segment + 1, of: plan.segments.length, at: clockOf(boardAt(t)) })}</p>
        <p className="hint">{tr('w {w} fills the height; wider shows the picture blurred above and below.', { w: fillWidth({ width: FW, height: FH }).toFixed(3) })}</p>
        {!!plan.measured?.length && <label className="check"><input type="checkbox" checked={showMeasured} onChange={e => setShowMeasured(e.target.checked)} /> {tr('Play the measured path instead')}</label>}
        {!!plan.sheets?.length && <details className="shorts-more">
          <summary>{tr('Frames the agents worked from')}</summary>
          <div className="shorts-sheets">{[...plan.sheets, ...(plan.passes?.length ? ['view-1.jpg'] : [])].map(s => {
            const url = `/api/storyboards/${encodeURIComponent(doc.id)}/shorts/file/${plan.id}/${s}?v=${plan.passes?.length ?? 0}`;
            return <a key={s} href={url} target="_blank" rel="noreferrer"><img src={url} alt={s.startsWith('view') ? tr('The Short as the reviewer last saw it') : tr('Frames of the Short, sheet {n}', { n: s.replace(/\D/g, '') })} loading="lazy" /></a>;
          })}</div>
        </details>}
      </div>
    </div>
    <div className="shorts-controls">
      <button className="quiet" onClick={toggle}>{playing ? tr('Pause') : tr('Play')}</button>
      <div className="shorts-timeline">
        <input type="range" min={0} max={duration} step={0.04} value={t} aria-label={tr('Time in the Short')} onChange={e => { setPlaying(false); moveTo(Number(e.target.value)); }} />
        <div className="shorts-marks" aria-hidden="true">
          {cuts.map((c, i) => <i key={`c${i}`} className="join" style={{ left: `${c / duration * 100}%` }} />)}
          {plan.camera.map((k, i) => <i key={i} className={`key${k.jump ? ' jump' : ''}`} style={{ left: `${k.t / duration * 100}%` }} />)}
          {(plan.comments ?? []).map(c => <button key={c.id} type="button" tabIndex={-1} className={`pin${c.done ? ' done' : ''}${c.by ? ' reviewer' : ''}`} style={{ left: `${Math.min(1, c.at / duration) * 100}%` }} title={c.text} onClick={() => { setPlaying(false); moveTo(c.at); }} />)}
        </div>
      </div>
      <span className="hint mono">{t.toFixed(1)} / {duration.toFixed(1)} s</span>
    </div>
  </div>;
}
