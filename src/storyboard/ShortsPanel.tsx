// The Shorts workspace: vertical Shorts cut from the long video, picked from how its audience watched it on YouTube.
// Across the top, the video as linked on the YouTube tab, its numbers and the uploads linked to the board. On the left,
// its retention (chapters along the top, each Short's band on it), the Suggest run (the model picks the moments the
// audience proved and writes a camera for each from the board's drawing; review passes recut them: tools/shorts.ts),
// and the Shorts with how each stands: a draft, exported, under review, or on YouTube with its numbers. On the right,
// the Short picked: its player drawing the board live through its camera with the voice-over and music, as the export
// will (shorts-render.ts), or as a loop (shorts-loop.ts); the review and its comments at moments of it; its export; and its stretches as a timeline
// of the board's frames over the voice-over's waveform.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { lang, tr } from '../i18n/index.ts';
import { EmptyState } from './Navigation.tsx';
import { Smartphone } from 'lucide-react';
import type { BoardAnalysis } from '../editor/analysis.ts';
import { editApi } from '../editor/api.ts';
import type { Program } from '../editor/program.ts';
import { ProgramPlayer } from '../editor/ProgramPlayer.ts';
import { currentSoundEffects, type SoundStatus } from '../sound/api.ts';
import { videoApi, type VideoFile, type VoiceStatus } from '../voice/api.ts';
import { shortsApi, youtubeApi, type ShortsView, type YoutubeConnection } from './api.ts';
import { EngineNote, useEngine, type EngineChoice } from './engine.tsx';
import type { ExportProgress } from './export-video.ts';
import { QUALITIES, RATES, SIZES, useShortRender } from './short-export.ts';
import RetentionChart, { RetentionSpark } from './RetentionChart.tsx';
import { BoardThumb } from './short-frames.tsx';
import { LoopSeam, ShortFrames, drawShortFrame, prepareBoard } from './shorts-render.ts';
import { LOOP_BLEND, loopFits, loopProgram, playedCut } from './shorts-loop.ts';
import {
  MAX_PASSES, MAX_SHORTS, SHORT_LIMITS, clockOf, fillWidth, mainCurve, momentAt, retentionRows, segmentStarts, shortDuration, shortLabel, shortSpan, viewersOf, windowAt,
  type CameraKey, type RetentionRow, type ShortPlan, type ShortsJob, type ShortsSetup, type ShortsState, type UploadJob,
} from './shorts.ts';
import StretchTimeline from './StretchTimeline.tsx';
import { chaptersOnYoutube, compact, lengthProblem, piecesOf, placed, spanOnYoutube, uploadLength, type UploadPiece } from './upload.ts';
import VideoPicker from './VideoPicker.tsx';
import { Numbers } from './YouTubeUpload.tsx';
import PublishDialog from './PublishDialog.tsx';
import { youtubeChapters, youtubeTime } from './youtube.ts';
import { frameOf, type StoryboardDoc } from './types.ts';
import { voiceTrackMatchesIn } from './voice-timing.ts';

const mb = (bytes: number) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`;
const signed = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
type Act = (call: () => Promise<unknown>, reload?: boolean) => Promise<void>;

/** Closes a popover when the pointer goes down outside `ref` or Esc is pressed, while `open`. */
function useDismiss(ref: { current: HTMLElement | null }, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', down);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', down); window.removeEventListener('keydown', esc); };
  }, [open]);
}

/** Draws again every second while `on`: for a running time. */
function useTick(on: boolean) {
  const [, set] = useState(0);
  useEffect(() => { if (!on) return; const t = setInterval(() => set(n => n + 1), 1000); return () => clearInterval(t); }, [on]);
}
const sinceText = (from: number) => { const s = Math.max(0, Math.round((Date.now() - from) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** A run going, unmistakably: a spinner, what it is and does now, how far, how long and what it has spent, a moving bar, and Stop. */
function RunBanner({ job, onStop }: { job: ShortsJob; onStop(): void }) {
  useTick(true);
  const pr = job.progress;
  return <div className="run-banner" role="status" aria-live="polite">
    <span className="run-spinner" aria-hidden="true" />
    <span className="run-main">
      <strong>{job.title}{pr && pr.of > 1 ? ` · ${tr('{n} of {of} {unit}', { n: Math.min(pr.of, pr.done + 1), of: pr.of, unit: pr.unit })}` : ''}</strong>
      <span className="run-step">{job.step}</span>
    </span>
    <span className="run-time mono">{sinceText(job.started)}{job.cost ? ` · $${job.cost.toFixed(2)}` : ''}</span>
    <button className="quiet" onClick={onStop}>{tr('Stop')}</button>
    <span className="run-bar" aria-hidden="true">{pr && pr.of > 1 && <b style={{ width: `${pr.done / pr.of * 100}%` }} />}<i /></span>
  </div>;
}

/** An upload going, on its Short: which step it is at, how much is in, Stop, and the steps in full. */
function UploadBanner({ job, onStop, onOpen }: { job: UploadJob; onStop(): void; onOpen(): void }) {
  useTick(true);
  const active = job.steps.find(st => st.state === 'active'), k = job.steps.findIndex(st => st === active) + 1;
  const pct = job.sent / Math.max(1, job.bytes) * 100;
  return <div className="run-banner upload" role="status" aria-live="polite">
    <span className="run-spinner" aria-hidden="true" />
    <span className="run-main">
      <strong>{tr('Uploading to YouTube')} · {tr('step {n} of 3', { n: Math.max(1, k) })}</strong>
      <span className="run-step">{active?.detail ?? tr('Starting…')}</span>
    </span>
    <span className="run-time mono">{sinceText(job.started)}{active?.id === 'upload' ? ` · ${Math.round(pct)}%` : ''}</span>
    <span className="row-actions"><button className="quiet" onClick={onOpen}>{tr('Steps')}</button><button className="quiet" onClick={onStop}>{tr('Stop')}</button></span>
    <span className="run-bar" aria-hidden="true">{active?.id === 'upload' && <b style={{ width: `${pct}%` }} />}<i /></span>
  </div>;
}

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
  const [looped, setLooped] = useState(false);
  /** The Short open on the right: undefined for the newest, null for none. */
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const [files, setFiles] = useState<VideoFile[]>([]);
  const [conn, setConn] = useState<YoutubeConnection | null>(null);
  const [board, setBoard] = useState<StoryboardDoc | null>(null);
  const [analysis, setAnalysis] = useState<BoardAnalysis | null>(null);
  /** The Short whose upload is being picked. */
  const [linking, setLinking] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  /** The upload going (and the last one), and the Short whose publish dialog is open. */
  const [upload, setUpload] = useState<{ job: UploadJob | null; last: UploadJob | null }>({ job: null, last: null });
  const [publishing, setPublishing] = useState<string | null>(null);
  const readUpload = () => shortsApi.uploadStatus(doc.id).then(u => { setUpload(u); return u; }, () => null);
  const running = view?.status.job ?? null;

  const load = () => shortsApi.get(doc.id).then(v => { setView(v); return v; });
  const loadFiles = () => videoApi.list(doc.id).then(f => setFiles(f.filter(x => x.name.startsWith(`${doc.id}-short-`)))).catch(() => undefined);
  useEffect(() => {
    load().catch(e => setError((e as Error).message));
    loadFiles();
    youtubeApi.status().then(setConn, () => undefined);
    editApi.analysis(doc.id).then(setAnalysis, () => undefined);
    readUpload();
    // A run started from the command line (npm run shorts) keeps what it makes as it goes: it shows when the window is back.
    const refresh = () => { load().catch(() => undefined); loadFiles(); };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [doc.id]);
  // The board as the export draws it, once for the player, the thumbnails and the filmstrips.
  useEffect(() => { let live = true; prepareBoard(doc).then(b => live && setBoard(b)); return () => { live = false; }; }, [doc]);

  // An upload is followed every second and a half while it goes; when it ends, the Short (now linked) is read again.
  useEffect(() => {
    if (!upload.job) return;
    const timer = setInterval(() => readUpload().then(u => { if (u && !u.job) load().catch(() => undefined); }), 1500);
    return () => clearInterval(timer);
  }, [upload.job?.id, doc.id]);

  // While a run goes, its step and what it has kept so far are followed; when it ends, everything is read again.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => load().catch(() => undefined), 2500);
    return () => clearInterval(timer);
  }, [running?.id, doc.id]);

  const apply = (state: ShortsState) => setView(v => v && { ...v, ...state });
  const act: Act = async (call, reload = false) => {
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
  const engine = () => ({ engine: choice.engine, model: choice.model, ...(choice.effort && { effort: choice.effort }) });

  if (!view) return <div className="shorts-panel">{error ? <p className="error" role="alert">{error}</p> : <p className="hint">{tr('Loading…')}</p>}</div>;

  const { setup, shorts, status } = view;
  const pieces = piecesOf(setup, doc.duration), length = uploadLength(pieces), problem = lengthProblem(pieces, setup.video?.seconds);
  const main = mainCurve(setup.curves), viewers = main && viewersOf(main.values);
  const rows = main ? retentionRows(setup.curves, pieces) : [];
  const chapters = chaptersOnYoutube(youtubeChapters(doc), pieces, doc.duration).map(c => ({ ...c, n: doc.chapters.findIndex(x => x.id === c.id) + 1 }));
  const ready = !!main && length > SHORT_LIMITS[0];
  /** What each upload on the board is linked to, for the picker to mark. */
  const linked: Record<string, string> = Object.fromEntries([...(setup.video ? [[setup.video.id, tr('the long video')]] : []), ...shorts.filter(p => p.youtube).map(p => [p.youtube!.video.id, p.title])]);
  const numberOf = (id: string) => shorts.length - shorts.findIndex(p => p.id === id);
  const plan = picked === null ? null : shorts.find(p => p.id === picked) ?? shorts[0] ?? null;
  const filesOf = (id: string) => files.filter(f => f.name.startsWith(shortLabel(doc.id, id)));
  const linkingPlan = linking ? shorts.find(p => p.id === linking) : undefined;
  const last = status.last;

  // Not linked and nothing made yet: Shorts are picked from the video's retention, so the one thing to do is link it.
  if (!setup.video && !shorts.length) return <div className="shorts-panel">
    <EmptyState icon={<Smartphone />} title={tr('Link the video on YouTube first')} {...(onOpenYoutube && { action: { label: tr('Open the YouTube tab'), onClick: onOpenYoutube } })}>
      {tr('Shorts are picked from where viewers stay in the long video, so they need its retention from YouTube. Link the board to its upload on the YouTube tab; the retention comes a few days after it goes up.')}
    </EmptyState>
  </div>;

  return <div className="shorts-panel">
    <VideoBar setup={setup} conn={conn} problem={problem} viewers={viewers} busy={refreshing} running={!!running} shorts={shorts} numberOf={numberOf}
      onRefresh={() => { setRefreshing(true); act(() => shortsApi.refreshYoutube(doc.id)).finally(() => setRefreshing(false)); }}
      onOpenYoutube={onOpenYoutube} onLink={setLinking} onUnlink={id => act(() => shortsApi.edit(doc.id, id, { youtube: null }))} />
    {error && <p className="error shorts-error" role="alert">{error}</p>}

    <div className="shorts-split">
      <div className="shorts-left">
        {main && length > 0
          ? <RetentionChart compact rows={rows} length={length} chapters={chapters} joins={placed(pieces).slice(1).map(p => p.start)} picked={plan?.id} onPick={setPicked}
            bands={shorts.map(s => ({ id: s.id, label: String(numberOf(s.id)), title: s.title, spans: s.segments.flatMap(g => spanOnYoutube(pieces, g.from, g.to)) }))} />
          : <section className="tag-card shorts-chart compact"><h2 className="yt-head">{tr('Audience retention')}</h2>
            <p className="hint">{setup.video ? tr('YouTube has no retention for it yet: it comes a few days after upload.') : tr('Link the board to its video on the YouTube tab: its retention is read from YouTube.')}</p></section>}

        <section className="tag-card shorts-suggest" aria-labelledby="shorts-suggest-h">
          <h2 id="shorts-suggest-h" className="yt-head" data-tooltip={tr('The model reads YouTube again, picks the moments the audience proved, frames each from the board\'s drawing, then a reviewer and an editor recut it.')}>{tr('Suggest Shorts')}</h2>
          {!choice.vision && <p className="error">{tr('This model cannot look at pictures: the camera is written from the drawing, so pick Claude, Codex or a vision model.')}</p>}
          <div className="shorts-sliders">
            <Slider label={tr('How many Shorts?')} min={1} max={MAX_SHORTS} value={count} onChange={setCount} disabled={!!running} />
            <Slider label={tr('Review passes')} min={0} max={MAX_PASSES} value={passes} onChange={setPasses} disabled={!!running} />
          </div>
          <div className="actions">
            <input className="shorts-note" value={note} maxLength={1000} onChange={e => setNote(e.target.value)} disabled={!!running}
              placeholder={tr('Note (optional): a chapter to favour, a length, a kind of moment')} aria-label={tr('Note for the model')} />
            <label className="check" data-tooltip={tr('Picks moments that lead back to their start, then voices each one\'s last line to run into its first.')}><input type="checkbox" checked={looped} disabled={!!running} onChange={e => setLooped(e.target.checked)} /> {tr('Looped')}</label>
            <button className="go" onClick={() => act(() => shortsApi.suggest(doc.id, { ...engine(), count, passes, ...(looped && { loop: true }), ...(note.trim() && { note: note.trim() }) }), true)}
              disabled={!!running || !ready || !choice.ready || !choice.vision}>{count === 1 ? tr('Suggest a Short') : tr('Suggest {n} Shorts', { n: count })}</button>
          </div>
          {running?.kind === 'suggest' && <RunBanner job={running} onStop={() => act(() => shortsApi.cancel(doc.id))} />}
          {running && running.kind !== 'suggest' && <p className="hint run-elsewhere"><span className="run-dot" aria-hidden="true" />{running.title}: {tr('suggesting waits until it ends.')}
            {running.short && running.short !== plan?.id && <button className="quiet" onClick={() => setPicked(running.short!)}>{tr('Show it')}</button>}</p>}
          <EngineNote choice={choice} />
          {!ready && <p className="hint">{!main ? tr('Link the video on the YouTube tab first: its retention is read from YouTube.') : tr('Check the upload\'s edits on the YouTube tab.')}</p>}
          {!running && last && (last.ok
            ? <p className="hint" role="status">{last.kind === 'suggest' ? tr('{n} made in {s} s{cost}.', { n: last.made ?? 0, s: Math.round(last.seconds), cost: last.cost ? ` · $${last.cost.toFixed(2)}` : '' })
              : tr('Done in {s} s{cost}.', { s: Math.round(last.seconds), cost: last.cost ? ` · $${last.cost.toFixed(2)}` : '' })}</p>
            : <p className="error" role="alert">{last.error}</p>)}
        </section>

        {shorts.length > 0 && <ol className="short-rows" aria-label={tr('Shorts')}>
          {shorts.map(p => <ShortRow key={p.id} n={numberOf(p.id)} plan={p} board={board} rows={rows} pieces={pieces} exported={filesOf(p.id).length > 0}
            working={running?.short === p.id ? running.step : ''} uploading={upload.job?.short === p.id ? upload.job : null} picked={plan?.id === p.id} onPick={() => setPicked(p.id)} />)}
        </ol>}
      </div>

      <div className="shorts-right">
        {plan
          ? <ShortInspector key={plan.id} n={numberOf(plan.id)} plan={plan} doc={doc} board={board} program={program} analysis={analysis} voice={voice} sound={sound} choice={choice}
            running={!!running} job={running} onStop={() => act(() => shortsApi.cancel(doc.id))} files={filesOf(plan.id)} onFiles={loadFiles} act={act}
            onLoop={n => act(() => shortsApi.loop(doc.id, { ...engine(), id: plan.id, ...(n && { note: n }) }), true)} onReview={n => act(() => shortsApi.review(doc.id, { ...engine(), id: plan.id, passes: n }), true)} onClose={() => setPicked(null)} onLink={() => setLinking(plan.id)}
            upload={upload.job?.short === plan.id ? upload.job : null} onPublish={() => setPublishing(plan.id)} onStopUpload={() => act(() => shortsApi.cancelUpload(doc.id)).then(readUpload)} />
          : <section className="tag-card short-inspector empty"><p className="hint">{shorts.length ? tr('Pick a Short on the left to open it here.') : tr('The Shorts suggested open here.')}</p></section>}
      </div>
    </div>

    {publishing && (() => {
      const p = shorts.find(x => x.id === publishing);
      return p && <PublishDialog n={numberOf(p.id)} plan={p} doc={doc} board={board} voice={voice} sound={sound} files={filesOf(p.id)} onFiles={loadFiles} video={setup.video}
        choice={choice} upload={upload} onUploading={readUpload} onState={apply} onClose={() => setPublishing(null)} />;
    })()}
    {linkingPlan && <VideoPicker kind="short" title={tr('Which upload is “{title}”?', { title: linkingPlan.title })}
      subtitle={`${shortDuration(linkingPlan.segments).toFixed(1)} s · ${linkingPlan.youtube ? tr('linked to “{t}”', { t: linkingPlan.youtube.video.title }) : tr('not linked yet')}`}
      seconds={shortDuration(linkingPlan.segments)} after={linkingPlan.created}
      linked={Object.fromEntries(Object.entries(linked).filter(([id]) => id !== linkingPlan.youtube?.video.id))}
      onClose={() => setLinking(null)} onPick={id => { const target = linkingPlan.id; setLinking(null); act(() => shortsApi.edit(doc.id, target, { youtube: id })); }} />}
  </div>;
}

function Slider({ label, min, max, value, onChange, disabled }: { label: string; min: number; max: number; value: number; onChange(v: number): void; disabled: boolean }) {
  return <label className="shorts-slider">
    <span className="shorts-slider-label">{label}<b className="mono">{value}</b></span>
    <input type="range" min={min} max={max} step={1} value={value} disabled={disabled} onChange={e => onChange(Number(e.target.value))}
      style={{ ['--fill' as string]: `${(value - min) / Math.max(1, max - min) * 100}%` }} />
    <span className="range-ends mono"><span>{min}</span><span>{max}</span></span>
  </label>;
}

/** The long video as linked: its title, numbers and picture, a refresh, and the uploads linked to the board. */
function VideoBar({ setup, conn, problem, viewers, busy, running, shorts, numberOf, onRefresh, onOpenYoutube, onLink, onUnlink }: {
  setup: ShortsSetup; conn: YoutubeConnection | null; problem: string; viewers?: number; busy: boolean; running: boolean; shorts: ShortPlan[]; numberOf(id: string): number;
  onRefresh(): void; onOpenYoutube?(): void; onLink(id: string): void; onUnlink(id: string): void;
}) {
  const v = setup.video, st = setup.stats, t = st?.totals;
  const [menu, setMenu] = useState(false);
  const anchor = useRef<HTMLDivElement>(null);
  useDismiss(anchor, menu, () => setMenu(false));
  const facts = st ? [
    tr('{n} views', { n: compact(st.live.views) }), tr('{n} likes', { n: compact(st.live.likes) }),
    t && tr('average view {t} ({p}%)', { t: clockOf(t.averageSeconds), p: t.averagePercent.toFixed(0) }),
    t && tr('+{n} subscribers', { n: compact(t.subscribersGained) }),
    st.through && tr('Analytics through {d}', { d: st.through }),
    setup.curves.length && tr('retention: {curves}', { curves: setup.curves.map(c => c.name).join(', ') }),
    viewers && tr('about {n} viewers counted', { n: viewers }),
  ].filter(Boolean) : [];
  return <section className="tag-card shorts-bar" aria-labelledby="shorts-bar-h">
    <div className="shorts-bar-main">
      <div className="shorts-bar-title">
        <h2 id="shorts-bar-h">{tr('The video on YouTube')}</h2>
        {v ? <span className={`pick-chip ${conn?.connected === false ? 'taken' : 'connected'}`}>{conn?.connected === false ? tr('YouTube not connected') : tr('Connected to YouTube')}</span>
          : <span className="pick-chip taken">{tr('Not linked')}</span>}
      </div>
      {v
        ? <p className="shorts-bar-video"><a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">{v.title}</a>
          <span className="hint"> · {youtubeTime(v.seconds)} · {tr('uploaded {d}', { d: new Date(v.publishedAt).toLocaleDateString(lang, { month: 'short', day: 'numeric', year: 'numeric' }) })}</span></p>
        : <p className="hint">{tr('Link the board to its video on the YouTube tab: the Shorts are picked from its retention.')}</p>}
      {facts.length > 0 && <p className="hint">{facts.join(' · ')}{st ? ` · ${tr('read {when}', { when: new Date(st.fetched).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) })}` : ''}</p>}
      {problem && <p className="error">{problem}</p>}
    </div>
    {v?.thumbnail && <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer"><img className="shorts-bar-thumb" src={v.thumbnail} alt="" /></a>}
    <div className="shorts-bar-actions">
      <button className="quiet" onClick={onRefresh} disabled={busy || running || !v} data-tooltip={running && !busy ? tr('A Shorts run is going: it reads YouTube itself when it needs to.') : undefined}>{busy ? tr('Reading…') : tr('Refresh YouTube data')} ↻</button>
      <div className="menu-anchor" ref={anchor}>
        <button className="quiet" onClick={() => setMenu(m => !m)} aria-expanded={menu}>{tr('Manage linked uploads')} ▾</button>
        {menu && <div className="link-menu" role="menu">
          <div className="link-menu-row">
            <span className="link-menu-what"><strong>{tr('The long video')}</strong><span className="hint">{v?.title ?? tr('not linked')}</span></span>
            {onOpenYoutube && <button className="quiet" onClick={() => { setMenu(false); onOpenYoutube(); }}>{v ? tr('Change…') : tr('Link…')}</button>}
          </div>
          {shorts.map(p => <div key={p.id} className="link-menu-row">
            <span className="link-menu-what"><strong>{numberOf(p.id)}. {p.title}</strong><span className="hint">{p.youtube ? `${p.youtube.video.title}${p.youtube.stats ? ` · ${tr('{n} views', { n: compact(p.youtube.stats.live.views) })}` : ''}` : tr('not linked')}</span></span>
            <button className="quiet" onClick={() => { setMenu(false); onLink(p.id); }}>{p.youtube ? tr('Change…') : tr('Link…')}</button>
            {p.youtube && <button className="quiet" onClick={() => onUnlink(p.id)}>{tr('Unlink')}</button>}
          </div>)}
          {!shorts.length && <p className="hint">{tr('No Shorts yet.')}</p>}
        </div>}
      </div>
    </div>
  </section>;
}

/** The point of the retention a Short plays that stands most above the never-rising curve, if any. */
function spikeOf(plan: ShortPlan, rows: RetentionRow[], pieces: UploadPiece[]): RetentionRow | null {
  const spans = plan.segments.flatMap(g => spanOnYoutube(pieces, g.from, g.to));
  const inside = rows.filter(r => !r.off && spans.some(s => r.yt + 0.01 >= s.start && r.yt < s.end));
  const best = inside.reduce<RetentionRow | null>((a, r) => !a || r.extra > a.extra ? r : a, null);
  return best && best.extra > 0 ? best : null;
}

/** A Short in the list: its first frame, title, how it stands, and on YouTube or not. */
function ShortRow({ n, plan, board, rows, pieces, exported, working, uploading, picked, onPick }: {
  n: number; plan: ShortPlan; board: StoryboardDoc | null; rows: RetentionRow[]; pieces: UploadPiece[]; exported: boolean; working: string; uploading: UploadJob | null; picked: boolean; onPick(): void;
}) {
  const state = uploading ? 'uploading' : working ? 'reviewing' : plan.youtube ? 'published' : exported ? 'exported' : 'draft';
  const label = { uploading: tr('Uploading {p}%', { p: Math.round(uploading ? uploading.sent / Math.max(1, uploading.bytes) * 100 : 0) }), reviewing: tr('Reviewing'), published: tr('Published'), exported: tr('Exported'), draft: tr('Draft') }[state];
  const d = shortDuration(plan.segments), st = plan.youtube?.stats;
  let sub: ReactNode;
  if (working) sub = working;
  else if (st) sub = `${tr('{n} views', { n: compact(st.live.views) })} · ${tr('{n} likes', { n: compact(st.live.likes) })}${st.totals?.views ? ` · ${tr('{p}% viewed', { p: st.totals.averagePercent.toFixed(0) })}` : ''} · ${d.toFixed(1)} s`;
  else if (exported) sub = `${tr('Exported · pending upload')} · ${d.toFixed(1)} s`;
  else {
    const spike = spikeOf(plan, rows, pieces);
    sub = spike ? <><span className="spike">▲ {signed(spike.extra)}% {tr('spike')}</span> ({clockOf(spike.yt)}) · {d.toFixed(1)} s</> : `${d.toFixed(1)} s`;
  }
  return <li>
    <button type="button" className={`short-row${picked ? ' on' : ''}${working || uploading ? ' busy' : ''}`} onClick={onPick} aria-pressed={picked}>
      <span className="short-row-n">{n}</span>
      <BoardThumb board={board} t={plan.segments[0].from + Math.min(1, (plan.segments[0].to - plan.segments[0].from) / 2)} className="short-row-thumb" />
      <span className="short-row-main"><span className="short-row-title">{plan.loop?.on && <span data-tooltip={tr('Plays as a loop')}>⟲ </span>}{plan.title}</span><span className="hint">{sub}</span></span>
      {plan.youtube && <span className="pick-chip connected">{tr('Linked to YouTube')}</span>}
      <span className={`status-chip ${state === 'uploading' ? 'reviewing' : state}`}>{(working || uploading) && <span className="run-dot" aria-hidden="true" />}{label}</span>
    </button>
  </li>;
}


interface InspectorProps {
  n: number; plan: ShortPlan; doc: StoryboardDoc; board: StoryboardDoc | null; program: Program; analysis: BoardAnalysis | null;
  voice: VoiceStatus | null; sound: SoundStatus | null; choice: EngineChoice; running: boolean; files: VideoFile[];
  /** The Shorts run going, if any: this Short's own shows here in full, another's only as why Review waits. */
  job: ShortsJob | null; onStop(): void;
  /** This Short's upload going, if any; opening the publish dialog; stopping the upload. */
  upload: UploadJob | null; onPublish(): void; onStopUpload(): void;
  onFiles(): void; act: Act; onReview(passes: number): void; onLoop(note: string): void; onClose(): void; onLink(): void;
}

/** One Short open: its title, link and export; its player beside the review and comments; its stretches as a timeline. */
function ShortInspector({ n, plan, doc, board, program, analysis, voice, sound, choice, running, job, onStop, files, onFiles, act, onReview, onLoop, onClose, onLink, upload, onPublish, onStopUpload }: InspectorProps) {
  const [time, setTime] = useState(0);
  const [comment, setComment] = useState('');
  const [passes, setPasses] = useState(1);
  const [title, setTitle] = useState(plan.title);
  const [exportOpen, setExportOpen] = useState(false);
  const [loopOpen, setLoopOpen] = useState(false);
  const loopAnchor = useRef<HTMLDivElement>(null);
  useDismiss(loopAnchor, loopOpen, () => setLoopOpen(false));
  const cut = playedCut(plan);
  const exportAnchor = useRef<HTMLDivElement>(null);
  useDismiss(exportAnchor, exportOpen, () => setExportOpen(false));
  useEffect(() => setTitle(plan.title), [plan.title]);
  const seekTo = useRef<(t: number) => void>(() => undefined);
  const duration = shortDuration(cut.segments), comments = plan.comments ?? [], open = comments.filter(c => !c.done), answered = comments.filter(c => c.done);
  // What is typed in the comment box is the creator's note even before it is saved: Review & edit sends it first, so a
  // run never starts without it (a comment typed and then Review & edit pressed used to stay in the box, unread).
  const typed = comment.trim(), asked = open.filter(c => !c.by).length + (typed ? 1 : 0);
  const sendComment = async () => {
    if (!typed) return true;
    let saved = false;
    await act(async () => { const r = await shortsApi.comment(doc.id, plan.id, time, typed); saved = true; return r; });
    if (saved) setComment('');
    return saved;
  };
  const review = async () => { if (await sendComment()) onReview(passes); };
  /** This Short's own run, and the last pass it got (what it changed). */
  const mine = job && job.short === plan.id ? job : null, lastPass = plan.passes?.at(-1);
  useTick(!!mine);
  const saveTitle = () => { const t = title.trim(); if (t && t !== plan.title) act(() => shortsApi.edit(doc.id, plan.id, { title: t })); else setTitle(plan.title); };
  const commentRow = (c: (typeof comments)[number]) => <li key={c.id} className={c.done ? 'done' : undefined}>
    <button type="button" className="shorts-at mono" onClick={() => seekTo.current(c.at)}>{c.at.toFixed(1)} s</button>
    <span className="shorts-comment-text">{c.by === 'reviewer' && <span className="shorts-by">{tr('Reviewer · pass {n}', { n: c.pass ?? 1 })}</span>}{c.text}</span>
    <span className="row-actions">
      <button type="button" className="quiet" onClick={() => act(() => shortsApi.changeComment(doc.id, plan.id, c.id, { done: !c.done }))}>{c.done ? tr('Reopen') : tr('Done')}</button>
      <button type="button" className="quiet" onClick={() => act(() => shortsApi.removeComment(doc.id, plan.id, c.id))} aria-label={tr('Delete the comment at {t} s', { t: c.at.toFixed(1) })}>×</button>
    </span>
  </li>;

  return <section className="tag-card short-inspector" aria-label={tr('Short {n}', { n })}>
    <header className="short-insp-head">
      <span className="shorts-n">{n}</span>
      <input className="short-insp-title" value={title} maxLength={100} onChange={e => setTitle(e.target.value)} onBlur={saveTitle}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setTitle(plan.title); }} aria-label={tr('The Short\'s title')} />
      <span className="dur-chip mono">{duration.toFixed(1)} s</span>
      {plan.youtube
        ? <a className="pick-chip connected" href={`https://www.youtube.com/shorts/${plan.youtube.video.id}`} target="_blank" rel="noreferrer">{tr('On YouTube')} ↗</a>
        : <button className="quiet" onClick={onLink} disabled={running}>{tr('Link upload…')}</button>}
      <button className="quiet icon-close" onClick={onClose} aria-label={tr('Close the Short')} data-tooltip={tr('Close the Short')}>×</button>
      <button className={`go${upload ? ' busy' : ''}`} onClick={onPublish}>{upload ? <><span className="run-spinner" aria-hidden="true" />{tr('Uploading {p}%', { p: Math.round(upload.sent / Math.max(1, upload.bytes) * 100) })}</> : tr('Publish to YouTube')}</button>
      <div className="menu-anchor" ref={loopAnchor}>
        <button className="quiet" onClick={() => setLoopOpen(o => !o)} aria-expanded={loopOpen}>{plan.loop?.on && cut.loop ? tr('Loop on') : tr('Loop')} ▾</button>
        {loopOpen && <div className="export-pop loop-pop"><LoopMenu plan={plan} program={program} running={running} ready={choice.ready} job={mine} act={act} board={doc.id} onLoop={onLoop} /></div>}
      </div>
      <div className="menu-anchor" ref={exportAnchor}>
        <button className="quiet" onClick={() => setExportOpen(o => !o)} aria-expanded={exportOpen}>{tr('Export')} ▾</button>
        {/* Kept mounted while closed: an export carries on, and its progress shows when it is opened again. */}
        <div className="export-pop" hidden={!exportOpen}><ShortExport plan={plan} doc={doc} board={board} voice={voice} sound={sound} running={running} files={files} onFiles={onFiles} /></div>
      </div>
    </header>
    {mine && <RunBanner job={mine} onStop={onStop} />}
    {upload && <UploadBanner job={upload} onStop={onStopUpload} onOpen={onPublish} />}

    <div className="short-insp-body">
      <div className={`short-preview${mine ? ' busy' : ''}`}>
        <h3>{tr('Visual preview')}</h3>
        {mine && <span className="preview-busy"><span className="run-dot" aria-hidden="true" />{tr('Being edited: the cut and camera update when the pass ends')}</span>}
        <ShortPlayer plan={plan} doc={doc} board={board} program={program} onTime={setTime} seek={seekTo} disabled={running} onLoop={on => act(() => shortsApi.edit(doc.id, plan.id, { loop: { on } }))} />
      </div>
      <div className="short-review">
        <h3>{tr('AI & editor review')}</h3>
        <div className="actions">
          <select value={passes} onChange={e => setPasses(Number(e.target.value))} aria-label={tr('Review passes')} disabled={running}>
            {Array.from({ length: MAX_PASSES }, (_, i) => <option key={i} value={i + 1}>{i + 1} {i ? tr('passes') : tr('pass')}</option>)}
          </select>
          {mine
            ? <button className="go busy" disabled><span className="run-spinner" aria-hidden="true" />{mine.kind === 'review' ? tr('Reviewing & editing…') : tr('Working…')} <span className="mono">{sinceText(mine.started)}</span></button>
            : <button className="go" onClick={review} disabled={running || !choice.ready || !choice.vision}
              data-tooltip={job ? tr('{what} is going: Review waits until it ends.', { what: job.title }) : typed ? tr('Saves the comment in the box at {t} s first', { t: time.toFixed(1) }) : undefined}>{asked ? (asked === 1 ? tr('Review & edit, with your comment') : tr('Review & edit, with your {n} comments', { n: asked })) : tr('Review & edit')}</button>}
        </div>
        {!mine && lastPass && <p className={`hint last-pass${lastPass.changed.length ? ' changed' : ''}`}>{tr('Last pass ({n}) {when}: {what}', {
          n: lastPass.pass, when: new Date(lastPass.at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
          what: lastPass.changed.length ? tr('changed the {parts}', { parts: lastPass.changed.join(', ') }) : tr('nothing changed'),
        })}</p>}
        <h4>{tr('Comments')}<span className="hint">{open.length ? tr('{n} open', { n: open.length }) : tr('none open')}</span></h4>
        <form className="shorts-comment-new" onSubmit={e => { e.preventDefault(); sendComment(); }}>
          <textarea rows={3} value={comment} onChange={e => setComment(e.target.value)} maxLength={2000}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); sendComment(); } }}
            placeholder={tr('At {t} s: “pull back to show both cards”, “cut to the chip line from 3:10”, “start on the question”…', { t: time.toFixed(1) })} aria-label={tr('Comment at {t} s', { t: time.toFixed(1) })} />
          <button className="quiet" type="submit" disabled={!comment.trim()}>{tr('Comment at {t} s', { t: time.toFixed(1) })}</button>
        </form>
        {open.length > 0 && <ol className="shorts-comment-list">{open.map(commentRow)}</ol>}
        {answered.length > 0 && <details className="shorts-answered"><summary>{tr('{n} answered', { n: answered.length })}</summary><ol className="shorts-comment-list">{answered.map(commentRow)}</ol></details>}
        <p className="hint">{tr('A reviewer watches it as a viewer would; an editor answers its notes and your open comments: recuts its stretches, picks from anywhere in the video, sets cuts and crossfades, moves the camera. The drawing stays as it is.')}</p>
        {plan.cameraWhy && <details className="shorts-more"><summary>{tr('Why it is cut and framed this way')}</summary><p className="hint shorts-why">{plan.cameraWhy}</p></details>}
        <details className="shorts-passes">
          <summary>{tr('Review passes ({n})', { n: plan.passes?.length ?? 0 })}</summary>
          <ol>{(plan.passes ?? []).map(p => <li key={p.pass}>
            <strong>{tr('Pass {n}', { n: p.pass })}</strong> {p.changed.length ? <span className="hint">{tr('changed')}: {p.changed.join(', ')}</span> : <span className="hint">{tr('nothing changed')}</span>}{p.cost ? <span className="hint"> · ${p.cost.toFixed(2)}</span> : null}
            <p className="hint">{p.verdict}</p>
            {!!p.notes.length && <ul>{p.notes.map((x, i) => <li key={i}><span className="mono">{x.at.toFixed(1)} s</span> {x.note}</li>)}</ul>}
            {p.reply && <p className="shorts-reply">{p.reply}</p>}
          </li>)}</ol>
        </details>
        {plan.youtube && <ShortOnYoutube plan={plan} doc={doc} running={running} act={act} />}
      </div>
    </div>

    <StretchTimeline segments={plan.segments} board={board} doc={doc} program={program} analysis={analysis} disabled={running}
      onChange={segments => act(() => shortsApi.edit(doc.id, plan.id, { segments }))} onSeek={t => seekTo.current(t)} />
  </section>;
}

/** How the Short does on YouTube: its numbers, its retention over its length, and whether its length matches the cut. */
function ShortOnYoutube({ plan, doc, running, act }: { plan: ShortPlan; doc: StoryboardDoc; running: boolean; act: Act }) {
  const [busy, setBusy] = useState(false);
  const yt = plan.youtube!, duration = shortDuration(playedCut(plan).segments), off = Math.abs(yt.video.seconds - duration) > 1.5;
  const go = (call: () => Promise<unknown>) => { setBusy(true); return act(call).finally(() => setBusy(false)); };
  return <details className="shorts-more shorts-youtube" open>
    <summary>{tr('On YouTube')}<span className="hint"> · {yt.stats ? tr('{n} views', { n: compact(yt.stats.live.views) }) : yt.video.title}{yt.stats?.through ? ` · ${tr('Analytics through {d}', { d: yt.stats.through })}` : ''}</span></summary>
    <p className="shorts-yt-title"><a href={`https://www.youtube.com/shorts/${yt.video.id}`} target="_blank" rel="noreferrer">{yt.video.title}</a>
      <span className="row-actions">
        <button type="button" className="quiet" disabled={busy || running} onClick={() => go(() => shortsApi.refreshYoutube(doc.id, plan.id))}>{busy ? tr('Reading…') : tr('Refresh')}</button>
        <button type="button" className="quiet" disabled={busy || running} onClick={() => go(() => shortsApi.edit(doc.id, plan.id, { youtube: null }))}>{tr('Unlink')}</button>
      </span></p>
    {off && <p className="error">{tr('The upload runs {theirs}; this cut runs {ours}: its retention is read over the upload\'s length.', { theirs: youtubeTime(yt.video.seconds), ours: `${duration.toFixed(1)} s` })}</p>}
    {yt.stats && <Numbers stats={yt.stats} compactView />}
    {yt.retention && <RetentionSpark values={yt.retention} label={tr('Retention over the Short')} />}
    {yt.stats?.note && <p className="hint">{yt.stats.note}</p>}
  </details>;
}

/**
 * The Short's loop: the sentence that runs over its seam, whether the end blends into the opening picture, and voicing
 * it (again, by a note). The player's loop button turns it on and off.
 */
function LoopMenu({ plan, program, running, ready, job, act, board, onLoop }: { plan: ShortPlan; program: Program; running: boolean; ready: boolean; job: ShortsJob | null; act: Act; board: string; onLoop(note: string): void }) {
  const [note, setNote] = useState('');
  const loop = plan.loop, stale = !!loop && !loopFits(plan, program);
  const line = (role: 'opening' | 'closing') => loop?.voice.find(v => v.role === role)?.text;
  return <div className="loop-menu">
    <h4 data-tooltip={tr('The picture stays. The last line is written to run into the first, and the board\'s voice speaks them as one sentence, cut where the Short replays.')}>{tr('Loop')}{loop && <span className="hint">{shortDuration(loop.segments).toFixed(1)} s · {stale ? tr('out of date') : loop.on ? tr('on') : tr('off')}</span>}</h4>
    {loop && <p className="loop-seam" data-tooltip={loop.why}>…{line('closing')} <b aria-label={tr('replays')}>⟲</b> {line('opening')}</p>}
    {loop?.voice.filter(v => v.role === 'line').map(v => <p key={v.at} className="hint"><span className="mono">{v.at.toFixed(1)} s</span> {v.text}</p>)}
    {stale && <p className="error">{tr('The cut or the narration changed since it was voiced: voice it again.')}</p>}
    <label className="check"><input type="checkbox" checked={(loop?.blend ?? LOOP_BLEND) > 0} disabled={!loop || running} onChange={e => act(() => shortsApi.edit(board, plan.id, { loop: { blend: e.target.checked ? LOOP_BLEND : 0 } }))} /> {tr('Blend the end into the opening picture')}</label>
    <textarea rows={2} value={note} maxLength={1000} disabled={running} onChange={e => setNote(e.target.value)} placeholder={tr('Note (optional): how the loop should join, a line to keep')} aria-label={tr('Note for the loop')} />
    <div className="actions">
      <button className="go" disabled={running || !ready} onClick={() => onLoop(note.trim())}>{job?.kind === 'loop' ? <><span className="run-spinner" aria-hidden="true" />{tr('Voicing…')}</> : loop ? tr('Voice the loop again') : tr('Make it loop')}</button>
    </div>
  </div>;
}

/** The Short's export: size, frame rate, quality and sound, its progress, and the files made. */
function ShortExport({ plan, doc, board, voice, sound, running, files, onFiles }: { plan: ShortPlan; doc: StoryboardDoc; board: StoryboardDoc | null; voice: VoiceStatus | null; sound: SoundStatus | null; running: boolean; files: VideoFile[]; onFiles(): void }) {
  const [waiting, setExporting] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState('');
  const [shown, setShown] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const duration = shortDuration(playedCut(plan).segments);
  const { settings, setSettings, hasTrack, hasMusic, effects, size, render, cancel, going } = useShortRender(plan, doc, board, voice, sound);
  // (it runs in the jobs window: leaving the page only stops the wait, and the export shows again when the page is back)
  const exporting = waiting ?? going;
  const latest = files.find(f => f.name === shown) ?? files[0];

  const runExport = async () => {
    setExportError('');
    const controller = new AbortController();
    abort.current = controller;
    setExporting({ frame: 0, frames: 1, fps: 0, phase: 'rendering' });
    try {
      const file = await render(setExporting, controller.signal);
      setShown(file.name);
      onFiles();
    } catch (e) { if ((e as Error).name !== 'AbortError') setExportError((e as Error).message); }
    finally { setExporting(null); abort.current = null; }
  };

  return <div className="shorts-export">
    <h4>{tr('Export')}<span className="hint">{size.width} × {size.height} · {settings.fps} {tr('fps')} · {duration.toFixed(1)} s</span></h4>
    <div className="seg-btns" role="radiogroup" aria-label={tr('Size')}>{SIZES.map(s => <button key={s.id} role="radio" aria-checked={settings.size === s.id} disabled={!!exporting} onClick={() => setSettings(v => ({ ...v, size: s.id }))}>{s.id}</button>)}</div>
    <div className="seg-btns" role="radiogroup" aria-label={tr('Frame rate')}>{RATES.map(r => <button key={r} role="radio" aria-checked={settings.fps === r} disabled={!!exporting} onClick={() => setSettings(v => ({ ...v, fps: r }))}>{r} {tr('fps')}</button>)}</div>
    <div className="seg-btns" role="radiogroup" aria-label={tr('Quality')}>{QUALITIES.map(q => <button key={q.id} role="radio" aria-checked={settings.quality === q.id} disabled={!!exporting} onClick={() => setSettings(v => ({ ...v, quality: q.id }))}>{q.label}</button>)}</div>
    <label className="check"><input type="checkbox" checked={settings.voice && hasTrack} disabled={!!exporting || !hasTrack} onChange={e => setSettings(v => ({ ...v, voice: e.target.checked }))} /> {tr('Voice-over')}{hasTrack ? '' : tr(' · a sentence in it changed since it was spoken: speak it again in Voice-over')}</label>
    <label className="check"><input type="checkbox" checked={settings.voice && hasTrack && settings.subtitles} disabled={!!exporting || !hasTrack || !settings.voice} onChange={e => setSettings(v => ({ ...v, subtitles: e.target.checked }))} /> {tr('Subtitles (a track, and an .srt)')}</label>
    <label className="check"><input type="checkbox" checked={settings.music && hasMusic} disabled={!!exporting || !hasMusic} onChange={e => setSettings(v => ({ ...v, music: e.target.checked }))} /> {tr('Music')}</label>
    <label className="check"><input type="checkbox" checked={settings.effects && effects > 0} disabled={!!exporting || !effects} onChange={e => setSettings(v => ({ ...v, effects: e.target.checked }))} /> {tr('Sound effects')} · {effects}</label>
    <div className="actions">
      {exporting
        ? <button className="go stop" onClick={cancel}>{tr('Cancel')}</button>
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
  </div>;
}

/**
 * The Short played as the export draws it: the board live through the camera, its stretches one after another, the
 * voice-over and music with it. Beside it, the whole 16:9 frame with the window on it; under them, the play bar with
 * its cuts, the camera's keys and the comments.
 */
function ShortPlayer({ plan, doc, board, program: original, onTime, seek, disabled, onLoop }: { plan: ShortPlan; doc: StoryboardDoc; board: StoryboardDoc | null; program: Program; onTime(t: number): void; seek: { current(t: number): void }; disabled: boolean; onLoop(on: boolean): void }) {
  const tall = useRef<HTMLCanvasElement>(null), wide = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false), [t, setT] = useState(0), [showMeasured, setShowMeasured] = useState(false);
  const audio = useRef<ProgramPlayer | null>(null);
  audio.current ??= new ProgramPlayer();
  const clock = useRef(0);
  // As its loop while that is on and still fits; memoised, so the sound is loaded again only when it changes.
  const cut = useMemo(() => playedCut(plan), [plan.segments, plan.camera, plan.loop]);
  const loop = cut.loop && loopFits(plan, original) ? cut.loop : undefined;
  const segments = loop ? cut.segments : plan.segments, program = useMemo(() => loop ? loopProgram(original, loop) : original, [original, loop]);
  const duration = shortDuration(segments), keys: CameraKey[] = showMeasured && plan.measured?.length ? plan.measured : loop ? cut.camera : plan.camera;
  const [FW, FH] = frameOf(doc), cuts = segmentStarts(segments).slice(1), segmentsKey = JSON.stringify(segments);
  const [drawer, setDrawer] = useState<{ frames: ShortFrames; stage: HTMLCanvasElement; scratch: HTMLCanvasElement } | null>(null);
  useEffect(() => {
    setDrawer(board && {
      frames: new ShortFrames(board, segments),
      stage: Object.assign(document.createElement('canvas'), { width: Math.round(FW * 1.2), height: Math.round(FH * 1.2) }),
      scratch: document.createElement('canvas'),
    });
  }, [board, segmentsKey]);
  const boardAt = (at: number) => momentAt(segments, Math.min(at, duration - 0.001)).at;

  useEffect(() => { audio.current!.load(doc.id, program, boardAt(clock.current)); }, [doc.id, program]);
  useEffect(() => () => audio.current?.dispose(), []);
  useEffect(() => { if (clock.current > duration) clock.current = 0; }, [duration]);

  const blend = loop?.blend ?? 0;
  const seam = useMemo(() => drawer && blend ? new LoopSeam(drawer.frames, keys, duration, blend) : null, [drawer, keys, duration, blend]);
  const draw = (at: number) => {
    const out = tall.current?.getContext('2d'), mini = wide.current?.getContext('2d');
    if (!drawer || !out || !mini) return;
    const { frames, stage, scratch } = drawer, sc = stage.getContext('2d')!;
    frames.draw(sc, Math.min(at, duration - 0.001));
    const win = windowAt(keys, at, stage);
    drawShortFrame(out, stage, win, scratch);
    seam?.over(out, stage, scratch, at);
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

  useEffect(() => { draw(clock.current); }, [drawer, keys, seam]);
  useEffect(() => {
    if (!playing) { audio.current!.sync(boardAt(clock.current), false, 1); return; }
    // The picture leads: across a cut the board's time jumps, and the sound starts again where the picture is.
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      // A loop runs on into its start; the sound follows the picture there.
      const next = clock.current + (now - last) / 1000;
      clock.current = loop ? next % duration : Math.min(duration, next);
      if (loop && next >= duration) audio.current!.jump();
      last = now;
      const going = !!loop || clock.current < duration;
      if (!going) setPlaying(false);
      audio.current!.sync(boardAt(clock.current), going, 1);
      draw(clock.current);
      setT(clock.current); onTime(clock.current);
      if (going) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, drawer, keys, seam, loop]);

  const toggle = () => {
    audio.current!.unlock();
    if (!playing && clock.current >= duration - 0.05) moveTo(0);
    setPlaying(p => !p);
  };
  const at = momentAt(segments, Math.min(t, duration - 0.001));

  return <div className="shorts-player">
    <div className="shorts-screens">
      <canvas ref={tall} width={720} height={1280} className="shorts-tall" aria-label={tr('The vertical Short')} onClick={toggle} />
      <div className="shorts-overview">
        <canvas ref={wide} width={640} height={Math.round(640 * FH / FW)} className="shorts-wide" aria-label={tr('The whole frame, the camera\'s window on it')} />
        {!board && <p className="hint">{tr('Preparing the drawing…')}</p>}
        <p className="hint">{tr('board {at}', { at: clockOf(at.at) })} · {tr('stretch {n} of {of}', { n: at.segment + 1, of: segments.length })}</p>
        <p className="hint" data-tooltip={tr('w {w} fills the height; wider shows the picture blurred above and below.', { w: fillWidth({ width: FW, height: FH }).toFixed(3) })}>{tr('{n} camera keys', { n: keys.length })}</p>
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
      <button className={`quiet loop-toggle${loop ? ' on' : ''}`} onClick={() => onLoop(!plan.loop?.on)} disabled={disabled || !plan.loop} aria-pressed={!!loop} aria-label={tr('Play as a loop')}
        data-tooltip={!plan.loop ? tr('Make it loop first (Loop, above)') : plan.loop.on && !loop ? tr('The loop is out of date: voice it again') : tr('Play as a loop')}>⟲</button>
      <div className="shorts-timeline">
        <input type="range" min={0} max={duration} step={0.04} value={t} aria-label={tr('Time in the Short')} onChange={e => { setPlaying(false); moveTo(Number(e.target.value)); }} />
        <div className="shorts-marks" aria-hidden="true">
          {cuts.map((c, i) => <i key={`c${i}`} className="join" style={{ left: `${c / duration * 100}%` }} />)}
          {keys.map((k, i) => <i key={i} className={`key${k.jump ? ' jump' : ''}`} style={{ left: `${k.t / duration * 100}%` }} />)}
          {(plan.comments ?? []).map(c => <button key={c.id} type="button" tabIndex={-1} className={`pin${c.done ? ' done' : ''}${c.by ? ' reviewer' : ''}`} style={{ left: `${Math.min(1, c.at / duration) * 100}%` }} title={c.text} onClick={() => { setPlaying(false); moveTo(c.at); }} />)}
        </div>
      </div>
      <span className="hint mono">{t.toFixed(1)} / {duration.toFixed(1)} s</span>
    </div>
  </div>;
}
