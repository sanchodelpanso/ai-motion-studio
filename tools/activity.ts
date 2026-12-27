// Everything the API process is doing for a storyboard, and how each kind of work last ended, in one list: the
// storyboard page's status bar and notifications read this rather than each job's own status. Work answered within
// its request (a scene rewritten from a note, a plan prepared for review) is counted here while it goes on.
import type { Activity, ActivityStatus } from '../src/storyboard/api.ts';
import { animaticJobStatus } from './animatic-job.ts';
import { assetJobStatus } from './asset-job.ts';
import { takeRenderStatus } from './blender-shot-render.ts';
import { variantsJobStatus } from './look-variants-job.ts';
import { look2DJobStatus } from './look2d-job.ts';
import { shotJobStatus } from './shot-job.ts';
import { boardJobStatus } from './storyboard-job.ts';
import { componentsJobStatus } from './motion/components-job.ts';
import { voiceJobStatus } from './voice.ts';
import { shortsStatus } from './shorts.ts';
import { uploadStatus } from './shorts-publish.ts';

const requests = new Map<string, Activity>();
/** How each kind of request on each board last ended, by board and title. */
const requestLasts = new Map<string, Activity>();

/** Count `work`, answered within a request on `board`, as going on until it settles. It may say what it is doing
 * (`say`: its phase, and the last lines of its log), and set its progress once it knows it (`act.progress`); `more`
 * adds what it works on (its scenes). */
export async function during<T>(board: string, title: string, work: (say: (line: string) => void, act: Activity) => Promise<T>, more: Partial<Activity> = {}): Promise<T> {
  const started = Date.now(), a: Activity = { id: `${started.toString(36)}${Math.random().toString(36).slice(2, 6)}`, kind: 'request', board, title, started, ...more };
  requests.set(a.id, a);
  const say = (line: string) => { a.phase = line.length > 160 ? `${line.slice(0, 159)}…` : line; a.log = [...(a.log ?? []), line].slice(-8); };
  const end = (error?: string) => {
    requests.delete(a.id);
    const finished = Date.now();
    requestLasts.set(`${board}\n${title}`, { ...a, finished, seconds: (finished - started) / 1000, ok: !error, ...(error && { error }) });
  };
  try { const r = await work(say, a); end(); return r; } catch (e) { end((e as Error).message); throw e; }
}

export function activityOf(board: string): ActivityStatus {
  const running: Activity[] = [], finished: Activity[] = [];
  // Where this board's own runs are stopped.
  const here = `/api/storyboards/${encodeURIComponent(board)}`;
  const add = (a: Activity | null | false | undefined) => { if (a && (!a.board || a.board === board)) (a.finished ? finished : running).push(a); };

  // A storyboard being written belongs to no board yet: every page shows it.
  const nb = boardJobStatus();
  if (nb.job) add({ id: nb.job.id, kind: 'board', title: 'Writing a new storyboard', started: nb.job.started,
    phase: `${nb.job.phase}${nb.job.attempt > 1 ? ` (try ${nb.job.attempt})` : ''}`, progress: { done: nb.job.scenes, unit: 'scenes written' }, stop: { path: '/api/storyboards-new/cancel' } });
  if (nb.last) add({ id: nb.last.id, kind: 'board', ...(nb.last.name && { board: nb.last.name }), title: 'Writing a new storyboard', finished: nb.last.finished,
    ok: nb.last.ok, seconds: nb.last.seconds, ...(nb.last.cost && { cost: nb.last.cost }), ...(nb.last.error && { error: nb.last.error }),
    ...(nb.last.ok && { summary: `“${nb.last.title}”, ${nb.last.scenes} scenes.` }) });

  // One agent run at a time: a shot, the whole-video sequence or a look test. Its job stays set once it has ended.
  const shot = shotJobStatus(Number.MAX_SAFE_INTEGER);
  const shotTitle = (j: { look?: boolean; sequence?: boolean; scene: string }) => j.look ? 'Testing a look' : j.sequence ? 'Building the whole video in Blender' : 'Building a shot';
  const shotKind = (j: { look?: boolean; sequence?: boolean }) => j.look ? 'look-test' as const : j.sequence ? 'sequence' as const : 'shot' as const;
  if (shot.job && shot.last?.id !== shot.job.id) {
    const j = shot.job;
    add({ id: j.id, kind: shotKind(j), board: j.board, title: `${shotTitle(j)}${j.batch ? ` (${j.batch.index + 1} of ${j.batch.of})` : ''}`, started: j.started,
      ...(j.scene && { scenes: [j.scene], drawing: [j.scene] }), ...(j.sequence && j.shots && { scenes: j.shots }),
      phase: j.activity ? (j.activity.phase === 'thinking' ? 'thinking' : j.activity.phase === 'writing' ? `writing ${j.activity.tool ?? 'a tool call'}` : 'writing its answer') : 'working',
      stop: { path: '/api/shots/cancel' } });
  }
  if (shot.last) {
    const l = shot.last;
    add({ id: l.id, kind: shotKind(l), board: l.board, title: shotTitle(l), finished: l.finished, ok: l.ok, seconds: l.seconds, ...(l.scene && { scenes: [l.scene] }),
      ...(l.cost && { cost: l.cost }), ...(l.error && { error: l.error }), ...(l.summary && { summary: l.summary }),
      ...(l.ok && l.scene && { done: [l.scene] }), ...(!l.ok && l.scene && { failed: [{ scene: l.scene, error: l.error ?? 'It did not finish.' }] }) });
  }

  const v = variantsJobStatus();
  if (v.job) add({ id: v.job.id, kind: 'variants', board: v.job.board, title: `Writing ${v.job.count} art direction${v.job.count === 1 ? '' : 's'}`, started: v.job.started,
    phase: v.job.phase, progress: { done: v.job.chars, unit: 'characters' }, stop: { path: '/api/looks/variants/cancel' } });
  if (v.last) add({ id: v.last.id, kind: 'variants', board: v.last.board, title: 'Writing art directions', finished: v.last.finished, ok: v.last.ok, seconds: v.last.seconds,
    ...(v.last.cost && { cost: v.last.cost }), ...(v.last.error && { error: v.last.error }), ...(v.last.variants && { summary: `${v.last.variants.length} written.` }) });

  // Per-board drawing jobs: the animatic and the video in a 2D look.
  const an = animaticJobStatus(board);
  const anTitle = (relook?: unknown) => relook ? 'Redoing the animatic’s look' : 'Drawing the 2D animatic';
  if (an.job) add({ id: an.job.id, kind: 'animatic', board, title: anTitle(an.job.relook), started: an.job.started,
    phase: an.job.phase === 'style' ? 'writing the style' : 'drawing scenes', scenes: an.job.scenes, done: an.job.done, drawing: an.job.drawing, failed: an.job.failed,
    stop: { path: '/api/animatics/cancel', body: { board } } });
  if (an.last) add({ id: an.last.id, kind: 'animatic', board, title: anTitle(an.last.relook), finished: an.last.finished, ok: an.last.ok, seconds: an.last.seconds,
    failed: an.last.failed, ...(an.last.cost && { cost: an.last.cost }), ...(an.last.error && { error: an.last.error }), summary: `${an.last.drawn} scene${an.last.drawn === 1 ? '' : 's'} drawn.` });

  const l2 = look2DJobStatus(board);
  const l2Title = (kind: string, name?: string) => `${kind === 'try' ? 'Trying' : kind === 'produce' ? 'Producing the video in' : kind === 'fix' ? 'Fixing timeline notes in' : kind === 'connect' ? 'Connecting scenes in' : 'Drawing scenes in'} ${name ? `“${name}”` : 'a look'}${kind === 'try' || kind === 'produce' ? ' in 2D' : ''}`;
  const l2Phase = { setup: 'setting up the look', direction: 'directing the video', style: 'writing the style', objects: 'making the video\'s objects', scenes: 'drawing scenes', connect: 'connecting cuts' } as const;
  // Every run going: tries run side by side.
  for (const j of l2.jobs) add({ id: j.id, kind: 'look2d', board, title: l2Title(j.kind, j.name), started: j.started,
    phase: `${l2Phase[j.phase]}${j.queued ? ` · ${j.queued} more look${j.queued === 1 ? '' : 's'} to try after it` : ''}`,
    scenes: j.scenes, done: j.done, drawing: j.drawing, failed: j.failed, log: j.log.slice(-8).map(l => l.text), ...(j.cost && { cost: j.cost }), ...(j.usage && { usage: j.usage }),
    stop: { path: `${here}/look2d/cancel`, body: { id: j.id } } });
  if (l2.last) add({ id: l2.last.id, kind: 'look2d', board, title: l2Title(l2.last.kind), finished: l2.last.finished, ok: l2.last.ok, seconds: l2.last.seconds,
    failed: l2.last.failed, ...(l2.last.cost && { cost: l2.last.cost }), ...(l2.last.usage && { usage: l2.last.usage }), ...(l2.last.error && { error: l2.last.error }), summary: `${l2.last.drawn} scene${l2.last.drawn === 1 ? '' : 's'} drawn.` });

  // A run that was paused, stopped or cut off waits to be carried on: it is not a failure, and not forgotten.
  if (l2.paused && l2.paused.why !== 'failed') {
    const p = l2.paused, why = { paused: 'Paused', stopped: 'Stopped', limit: 'Paused at the engine\'s usage limit', interrupted: 'Cut off', failed: 'Ended' }[p.why];
    add({ id: p.id, kind: 'look2d', board, title: l2Title(p.kind, p.name), finished: p.at, ok: true, paused: true, seconds: (p.at - p.started) / 1000, ...(p.cost && { cost: p.cost }), ...(p.usage && { usage: p.usage }),
      scenes: p.scenes, done: p.done, failed: p.failed, summary: `${why} at ${p.done.length} of ${p.scenes.length} scenes: continue it from the storyboard's Look & style or 2D animatic tab.` });
  }

  const take = takeRenderStatus();
  if (take.job) {
    const t = take.job, frames = t.sequence ? { done: t.sequence.frame, of: t.sequence.frames } : { done: t.frame, of: t.frames };
    add({ id: t.id, kind: 'render', board: t.board, title: t.sequence ? 'Rendering the whole video' : `Rendering a ${t.quality} take`, started: t.started,
      phase: t.phase, scenes: t.sequence?.shots ?? [t.scene], drawing: [t.scene], ...(t.sequence && { done: t.sequence.shots.slice(0, t.sequence.done) }),
      progress: { ...frames, unit: 'frames' }, stop: { path: '/api/blender-renders/cancel' } });
  }
  if (take.last) add({ id: take.last.id, kind: 'render', board: take.last.board, title: take.last.sequence ? 'Rendering the whole video' : `Rendering a ${take.last.quality} take`,
    finished: take.last.finished, ok: take.last.ok, seconds: take.last.seconds, ...(take.last.error && { error: take.last.error }),
    ...(take.last.sequence && take.last.takes !== undefined && { summary: `${take.last.takes} shot${take.last.takes === 1 ? '' : 's'} rendered.` }) });

  const as = assetJobStatus(board);
  const asTitle = (kind: string, n: number) => kind === 'vector' ? 'Redrawing an asset as an SVG' : `Finding pictures for ${n} asset${n === 1 ? '' : 's'}`;
  if (as.job) add({ id: as.job.id, kind: 'assets', board, title: asTitle(as.job.kind, as.job.assets.length), started: as.job.started,
    phase: as.job.working.length ? `working on ${as.job.working.join(', ')}` : 'starting', progress: { done: as.job.done.length + as.job.failed.length, of: as.job.assets.length, unit: 'assets' },
    ...(as.job.cost && { cost: as.job.cost }), stop: { path: `${here}/assets/cancel` } });
  if (as.last) add({ id: as.last.id, kind: 'assets', board, title: as.last.kind === 'vector' ? 'Redrawing an asset as an SVG' : 'Finding pictures for assets', finished: as.last.finished,
    ok: as.last.ok, seconds: as.last.seconds, ...(as.last.cost && { cost: as.last.cost }), ...(as.last.error && { error: as.last.error }),
    summary: as.last.kind === 'vector' ? (as.last.kept ? 'Redrawn as an SVG.' : 'Nothing kept.') : `${as.last.kept} found${as.last.missed ? `, ${as.last.missed} with nothing right` : ''}.` });

  // The code of a take's parts, written one after another in the background (POST …/motion/components).
  const cj = componentsJobStatus(board), sceneOf = (key: string) => key.split('@')[0];
  if (cj.running) {
    const j = cj.running;
    add({ id: `components-${j.started}`, kind: 'components', board, title: 'Writing parts\' code', started: j.started, scenes: [sceneOf(j.key)], drawing: [sceneOf(j.key)],
      phase: j.current ? `writing ${j.current}` : 'starting', progress: { done: j.done, of: j.types.length, unit: 'parts' }, ...(j.cost && { cost: j.cost }) });
  }
  if (cj.last) {
    const j = cj.last;
    add({ id: `components-${j.started}`, kind: 'components', board, title: 'Writing parts\' code', finished: j.ended, ok: !j.failed.length, seconds: (j.ended! - j.started) / 1000, scenes: [sceneOf(j.key)],
      ...(j.cost && { cost: j.cost }), ...(j.failed.length && { error: j.failed.map(f => `${f.type}: ${f.error}`).join(' · ') }),
      summary: `${j.written.length ? `${j.written.join(', ')} written` : 'Nothing written'}${j.failed.length ? `; ${j.failed.map(f => f.type).join(', ')} not` : ''}.` });
  }

  const vo = voiceJobStatus();
  if (vo.job) add({ id: vo.job.id, kind: 'voice', board: vo.job.board, title: vo.job.kind === 'noise' ? 'Cleaning the voice' : 'Speaking the voice-over', started: vo.job.started,
    progress: { done: vo.job.done.length, of: vo.job.total, unit: 'clips' }, ...(vo.job.phase && { phase: vo.job.phase }), stop: { path: '/api/voice/cancel' } });
  if (vo.last) add({ id: vo.last.id, kind: 'voice', board: vo.last.board, title: vo.last.kind === 'noise' ? 'Cleaning the voice' : 'Speaking the voice-over', finished: vo.last.finished, ok: !vo.last.error, ...(vo.last.error && { error: vo.last.error }) });

  // Shorts: a suggestion, or a review or reframe of one Short (tools/shorts.ts).
  const sh = shortsStatus(board);
  if (sh.job) add({ id: sh.job.id, kind: 'shorts', board, title: sh.job.title, started: sh.job.started, phase: sh.job.step,
    ...(sh.job.progress && { progress: sh.job.progress }), ...(sh.job.cost && { cost: sh.job.cost }), stop: { path: `${here}/shorts/cancel` } });
  if (sh.last) add({ id: sh.last.id, kind: 'shorts', board, title: sh.last.kind === 'suggest' ? 'Suggesting Shorts' : sh.last.kind === 'review' ? 'Reviewing a Short' : 'Framing a Short again',
    finished: sh.last.finished, ok: sh.last.ok, seconds: sh.last.seconds, ...(sh.last.cost && { cost: sh.last.cost }), ...(sh.last.error && { error: sh.last.error }),
    ...(sh.last.ok && { summary: sh.last.kind === 'suggest' ? `${sh.last.made ?? 0} Short${sh.last.made === 1 ? '' : 's'} made.` : `${sh.last.made ?? 0} pass${sh.last.made === 1 ? '' : 'es'} made.` }) });

  const up = uploadStatus(board);
  if (up.job) add({ id: `upload-${up.job.id}`, kind: 'shorts', board, title: `Uploading “${up.job.title}” to YouTube`, started: up.job.started,
    phase: up.job.steps.find(s => s.state === 'active')?.detail ?? 'Starting…', progress: { done: Math.round(up.job.sent / 1e6), of: Math.max(1, Math.round(up.job.bytes / 1e6)), unit: 'MB' },
    stop: { path: `${here}/shorts/upload/cancel` } });
  if (up.last) add({ id: `upload-${up.last.id}`, kind: 'shorts', board, title: `Uploading “${up.last.title}” to YouTube`, finished: up.last.finished, ok: up.last.ok,
    seconds: ((up.last.finished ?? up.last.started) - up.last.started) / 1000, ...(up.last.error && { error: up.last.error }),
    ...(up.last.ok && { summary: `On YouTube as ${up.last.privacy ?? up.last.requested}: youtube.com/shorts/${up.last.videoId}` }) });

  for (const r of requests.values()) add(r);
  for (const r of requestLasts.values()) add(r);
  return { running: running.sort((a, b) => (a.started ?? 0) - (b.started ?? 0)), finished: finished.sort((a, b) => b.finished! - a.finished!) };
}
