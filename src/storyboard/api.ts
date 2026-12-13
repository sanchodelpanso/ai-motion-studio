import type { BoardPreview } from './board-preview.ts';
import type { Op } from '../mg/ops.ts';
import type { MotionDoc, MotionSceneView, MotionView } from '../mg/types.ts';
import type { CandidatePatch, ExtractRequest, HelpersRequest, ObjectLibrary, ObjectProposal, ObjectReview, ObjectsJob, ObjectsRequest, ObjectsStatus, ReviseRequest } from './canvas-objects.ts';
import type { ThumbnailJob, ThumbnailRequest, ThumbnailStatus } from './thumbnail.ts';
import type { AssetChange, AssetFindRequest, AssetGenerateRequest, AssetJob, AssetProposeRequest, AssetStatus, AssetVectorRequest } from './assets.ts';
import type { Spend } from '../agents/spend.ts';
import type { VisualReviewRun, VisualReviewStatus } from './animatic-review.ts';
import type { TagGenerateRequest, TagGeneration, TagScore, TagScoreRequest } from './tag-explorer.ts';
import type { YoutubeGenerateRequest, YoutubeGeneration } from './youtube.ts';
import type { Privacy, ShortPublish, ShortSegment, ShortsJob, ShortsLoopRequest, ShortsReframeRequest, ShortsReviewRequest, ShortsSetup, ShortsState, ShortsStatus, ShortsSuggestRequest, UploadJob } from './shorts.ts';
import type { UploadPiece, YoutubeVideo } from './upload.ts';
// The storyboard page's side of /api/storyboards and /api/shots. A shot is built by an agent in the dev
// server, so it keeps going if the page is closed; the page follows it by polling for new events.
import type { AgentEvent, AgentProgress } from '../agents/agent-events.ts';
import type { SceneEdit } from './edit.ts';
import type { RewriteOrigin } from './types.ts';
import type { ProduceState } from '../../tools/motion/produce.ts';
import type { Preparation } from './prepare.ts';
import type { RegenerationStatus } from './regenerate.ts';
import type { VersionsRun, VersionsStatus } from './versions.ts';
import type { Look2DClaim } from './look-claims.ts';

export interface RegenerateRequest { engine?: Exclude<ShotEngine, 'ollama'>; model?: string; effort?: string; extra?: string }
import type { AudienceProfile, BlenderTake, ExplanationBrief, LookMoment, LookRender, PlanRef, PresentationAttachment, PresentationSlide, ProductionTarget, RestyleLayer, RevisionLog, StoryboardDoc, StoryboardPatch, TakeQuality } from './types.ts';
export type { PresentationAttachment, PresentationSlide };

export type ShotEngine = import('../agents/engines.ts').EngineId;

import type { StoryboardSummary } from '../../tools/storyboard-store.ts';
import type { Series, SeriesPatch } from '../../tools/series-store.ts';
import { apiFetch, serverError } from '../api-fetch.ts';
export type { Series, SeriesPatch, StoryboardSummary };

/** Fractions of a scene at which its blocking frames are drawn for the agent. */
export const BLOCKING_AT = [0.1, 0.38, 0.66, 0.94];
/** Each blocking frame is a PNG data URL of about 960 × 540. */
export const MAX_BLOCKING_CHARS = 4_000_000;
/** A Blender run sees the animatic at every beat (keyMoments), up to this many frames. */
export const MAX_KEY_FRAMES = 10;

export interface ShotRequest {
  board: string;
  /** The storyboard scene's id. */
  scene: string;
  engine: ShotEngine;
  model: string;
  effort?: string;
  direction: string;
  /** Build it again from scratch instead of revising the existing shot. */
  fresh: boolean;
  /** The animatic at `blockingAt` (BLOCKING_AT when left out), as PNG data URLs. */
  blocking: string[];
  /** The fractions of the scene the blocking frames were drawn at. */
  blockingAt?: number[];
  /** Continue the stopped run with this `at`: its direction, and a brief that says where it got to. */
  continues?: number;
  /** A local model that can see pictures. */
  vision?: boolean;
  numCtx?: number;
}

export interface ShotJob {
  id: string;
  board: string;
  /** The scene it builds; empty for a run on the whole video. */
  scene: string;
  /** The Blender project it writes: the shot's, or the storyboard's for the whole video; a look test's id. */
  name: string;
  engine: ShotEngine;
  model: string;
  direction: string;
  /** A run on the whole video, as one Blender sequence, and the scenes it works on (left out: all). */
  sequence?: boolean;
  shots?: string[];
  /** A look test (its id is `name`), the generated art direction it tests, and its place in a run of several. */
  look?: boolean;
  variant?: string;
  batch?: { index: number; of: number };
  started: number;
  events: AgentEvent[];
  /** What the model is producing right now, and since when (epoch ms); none between turns or for a local model. */
  activity?: AgentProgress & { since: number };
}

export interface ShotDone {
  id: string;
  board: string;
  scene: string;
  name: string;
  finished: number;
  ok: boolean;
  /** Whether the Blender file changed. */
  written: boolean;
  summary: string;
  error?: string;
  seconds: number;
  cost?: number;
  /** A run on the whole video. */
  sequence?: boolean;
  /** A look test (its id is `name`). */
  look?: boolean;
  /** A draft render of the Blender shot (or of the sequence's shots) was started when the run ended. */
  rendering?: boolean;
}

export interface ShotStatus { job: ShotJob | null; last: ShotDone | null }

/** The kinds of work the API process does for a storyboard. */
export type ActivityKind = 'board' | 'shot' | 'look-test' | 'sequence' | 'variants' | 'animatic' | 'sketch' | 'stills' | 'look2d' | 'render' | 'voice' | 'assets' | 'request' | 'rewrite' | 'components' | 'shorts';

/** One piece of work going on in the API process, or how it last ended: what the page's status bar lists. */
export interface Activity {
  /** The job's id; an ended one keeps it. */
  id: string;
  kind: ActivityKind;
  /** The storyboard it works on; none for a storyboard still being written. */
  board?: string;
  /** What it does, in a few words. */
  title: string;
  started?: number;
  /** What it is doing now. */
  phase?: string;
  /** The scenes it works on (ids), the ones done, the ones in hand now, and the ones given up on. */
  scenes?: string[];
  done?: string[];
  drawing?: string[];
  failed?: AnimaticFailure[];
  /** Steps that are not scenes: frames, clips, characters written. */
  progress?: { done: number; of?: number; unit: string };
  /** Once it has ended: when, whether it worked, why not, and what it left. */
  finished?: number;
  ok?: boolean;
  error?: string;
  summary?: string;
  seconds?: number;
  cost?: number;
  /** The tokens its model calls used and the plan's meters, where the job reports them. */
  usage?: Spend;
  /** Its latest lines: what it has been doing, oldest first. */
  log?: string[];
  /** Its model calls made outside the API process are the ones whose source names this (a look's graph id). */
  calls?: string;
  /** It ended with work left that can be carried on: paused, stopped, out of the engine's allowance, or cut off. */
  paused?: boolean;
  /** While it runs, where it can be stopped: the route it is POSTed to (a cancel or stop route) and what to send. */
  stop?: { path: string; body?: Record<string, unknown> };
}

export interface ActivityStatus { running: Activity[]; finished: Activity[] }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
  return res.json() as Promise<T>;
}
const send = (method: string, body: unknown) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** A board's project file (tools/project-export.ts): its parts, and what importing one did. */
export type ProjectPart = 'board' | 'voice' | 'chats' | 'blender';
export interface ProjectSummary { board: string; title: string; parts: { id: ProjectPart; files: number; bytes: number }[] }
export interface ProjectImported { board: string; title: string; replaced: boolean; written: number; kept: { file: string; why: string }[] }
export interface ProjectExists { exists: true; board: string; title: string; upload: string }

export const boardApi = {
  list: () => apiFetch('/api/storyboards').then(r => json<StoryboardSummary[]>(r)),
  /** Series group boards on the storyboards page (tools/series-store.ts); a board is in one at most. */
  series: () => apiFetch('/api/storyboards-series').then(r => json<Series[]>(r)),
  newSeries: (title: string, boards: string[] = []) => apiFetch('/api/storyboards-series', send('POST', { title, boards })).then(r => json<Series>(r)),
  patchSeries: (id: string, patch: SeriesPatch) => apiFetch(`/api/storyboards-series/${encodeURIComponent(id)}`, send('PATCH', patch)).then(r => json<Series>(r)),
  removeSeries: (id: string) => apiFetch(`/api/storyboards-series/${encodeURIComponent(id)}`, { method: 'DELETE' }).then(r => json<{ deleted: string }>(r)),
  /** The still its card shows (board-preview.ts), or null. */
  preview: (name: string) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}/preview`).then(r => json<BoardPreview | null>(r)),
  read: (name: string) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}`).then(r => json<StoryboardDoc>(r)),
  /** Replace a storyboard with a newer cut; the look and each surviving scene's shot carry over. */
  import: (doc: StoryboardDoc) => apiFetch(`/api/storyboards/${encodeURIComponent(doc.id)}`, send('PUT', doc)).then(r => json<StoryboardDoc>(r)),
  patch: (name: string, patch: StoryboardPatch) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}`, send('PATCH', patch)).then(r => json<StoryboardDoc>(r)),
  /** Delete a storyboard and everything made for it; says which files went. */
  remove: (name: string) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}`, { method: 'DELETE' }).then(r => json<{ removed: string[] }>(r)),
  /** Everything running for it, and how each kind of work last ended. */
  activity: (name: string) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}/activity`).then(r => json<ActivityStatus>(r)),
  /** What each part of its project file holds (tools/project-export.ts). */
  project: (name: string) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}/project`).then(r => json<ProjectSummary>(r)),
  /** Where its project file downloads from, with the parts besides the board's own. */
  projectZip: (name: string, parts: ProjectPart[]) => `/api/storyboards/${encodeURIComponent(name)}/project.zip${parts.length ? `?parts=${parts.join(',')}` : ''}`,
  /**
   * Imports a project file. When its board is here already, nothing is written: the answer says so and names the
   * upload, kept for an hour, to replace it with (`replace`) or to drop (`dropUpload`).
   */
  importProject: async (file: File | null, replace?: { upload: string }): Promise<ProjectImported | ProjectExists> => {
    const res = await apiFetch(`/api/storyboards/import-project${replace ? `?upload=${encodeURIComponent(replace.upload)}&replace=1` : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: replace ? null : file });
    if (res.status === 409) { const b = await res.json() as ProjectExists & { error?: string }; if (b.exists) return b; throw new Error(b.error ?? serverError(res)); }
    return json<ProjectImported>(res);
  },
  dropUpload: (upload: string) => apiFetch(`/api/storyboards/import-project?upload=${encodeURIComponent(upload)}`, { method: 'DELETE' }).then(() => undefined),
  /** Stop running work by the route it names (Activity.stop). */
  stop: (a: Activity) =>a.stop ? apiFetch(a.stop.path, send('POST', a.stop.body ?? {})).then(r => json<{ ok?: boolean }>(r)) : Promise.reject(new Error('This work cannot be stopped from here.')),
};

/** The board's motion graph (docs/motion-graph-plan.md): its scenes as nodes and clips, and its components compiled to draw one. */
export const motionApi = {
  /** The whole video produced from its reference pictures (tools/motion/produce.ts): its state, started, or stopped. */
  produce: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/produce`).then(r => json<{ state: ProduceState | null }>(r)),
  startProduce: (board: string, r: { engine: string; model: string; effort?: string; rounds: number }) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/produce`, send('POST', r)).then(r => json<{ started: boolean }>(r)),
  stopProduce: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/produce`, { method: 'DELETE' }).then(r => json<{ stopping: boolean }>(r)),
  view: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion`).then(r => json<MotionView>(r)),
  /** The board's takes in short: each one's scene, the scenes it spans when it is one shot, and those it plays. */
  takes: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/takes`).then(r => json<{ takes: { key: string; scene: string; dim: '2d' | '3d'; span?: string[]; plays: string[] }[] }>(r)),
  /** One frame of a 3D take rendered in Blender (Cycles or EEVEE); answers once it is drawn (seconds to a minute). */
  blenderFrame: (board: string, key: string, t: number, engine: 'cycles' | 'eevee') => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(key)}/blender-frame`, send('POST', { t, engine }))
    .then(r => json<{ url: string; seconds: number; t: number; engine: string }>(r)),
  /** The look's components compiled for a scene; with `version`, one type drawn with an earlier version of its code (`take`: the take whose own type it is). */
  source: (board: string, scene: string, version?: { type: string; id: string; take?: string }) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/${encodeURIComponent(scene)}/source${version ? `?type=${encodeURIComponent(version.type)}&version=${encodeURIComponent(version.id)}${version.take ? `&key=${encodeURIComponent(version.take)}` : ''}` : ''}`).then(r => json<{ source: string; missing: string[] }>(r)),
  /** A type's earlier code for the studio's filmstrip, newest first: the changes kept under _history/ and the commits of its file. */
  versions: (board: string, type: string, key?: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/versions?type=${encodeURIComponent(type)}${key ? `&key=${encodeURIComponent(key)}` : ''}`).then(r => json<{ versions: TypeVersion[] }>(r)),
  /** One of those versions put back: checked like any change of the code, the code now kept in turn. */
  restoreVersion: (board: string, type: string, id: string, key?: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/versions/restore`, send('POST', { type, id, key })).then(r => json<unknown>(r)),
  /** The sequence agent writes a scene as a new take; answers once it is saved (a minute or two). */
  write: (board: string, scene: string, fresh: boolean) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/write`, send('POST', { scene, fresh }))
    .then(r => json<{ key: string; problems: { level: string; where: string; message: string }[]; cost: number; spend?: Spend }>(r)),
  /** A take written from a 3D still: it keeps the still's nodes and camera at its moment. */
  writeFromStill: (board: string, scene: string, still: string, take: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/write`, send('POST', { scene, still, take })).then(r => json<{ key: string }>(r)),
  /** A take from each of several 3D stills, written side by side. */
  writeMany: (board: string, scene: string, stills: string[]) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/write-many`, send('POST', { scene, stills })).then(r => json<{ takes: { still: string; key?: string; error?: string }[] }>(r)),
  /** A 3D still's own copies of parts made the video's. */
  applyStillParts: (board: string, asset: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/still/apply-parts`, send('POST', { asset })).then(r => json<{ parts: string[] }>(r)),
  /** The board's turn of its 3D look: a still's, or back to the one before. */
  applyLook: (board: string, body: { from?: string; back?: boolean; clear?: boolean }) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look/apply`, send('POST', body)).then(r => json<{ look: unknown; earlier: number }>(r)),
  /** The component job writes a type's code in the look (key: the take whose own type it is); answers once it is saved. */
  component: (board: string, type: string, key?: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/component`, send('POST', { type, key }))
    .then(r => json<{ file: string; sheet: string | null; problems: { level: string; where: string; message: string }[]; cost: number; spend?: Spend }>(r)),
  /** Ops on a scene's graph, kept by hand (MG-12): the scene comes back solved, with the ops that undo them. */
  ops: (board: string, key: string, ops: Op[]) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/ops`, send('POST', { key, ops }))
    .then(r => json<{ view: MotionSceneView; inverse: Op[] }>(r)),
  /** The take a scene plays in the video (null: its drawing again); cut: a take inside a shot cuts the shot around it. */
  play: (board: string, scene: string, key: string | null, cut?: boolean) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/play`, send('POST', { scene, key, ...(cut && { cut }) }))
    .then(r => json<{ play: Record<string, string> }>(r)),
  /** A take's own types (all of them, or those named) made the board's, for every scene to place. */
  share: (board: string, key: string, types?: string[]) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/share`, send('POST', { key, types }))
    .then(r => json<{ shared: string[]; kept: { type: string; why: string }[] }>(r)),
  /** The look the board's graphs are made in, whether it can still change, and the looks it can be made in. */
  looks: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look`).then(r => json<MotionLooks>(r)),
  /** The board made a motion graph in a look (or its look changed, while it has no take). */
  setLook: (board: string, look: MotionDoc['look']) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look`, send('POST', { look }))
    .then(r => json<{ look: MotionDoc['look'] }>(r)),
  /** The 3D world a board that mixes 2D and 3D makes its 3D scenes in (null: none), until one is written. */
  setWorld: (board: string, look3d: { library: string } | null) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/motion/look`, send('POST', { look3d }))
    .then(r => json<{ look: MotionDoc['look']; look3d: MotionDoc['look3d'] | null }>(r)),
  /** How the board is shown (an approach of the library), until its first take is written. */
  setApproach: (board: string, approach: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/approach`, send('POST', { approach }))
    .then(r => json<{ approach: string; doc: StoryboardDoc }>(r)),
};
/** One earlier version of a component's code: a change kept under _history/ ("h:<at>") or a commit of its file ("g:<commit>"). */
export interface TypeVersion { id: string; at: number; label: string; lines: number }
export interface MotionLooks {
  look: MotionDoc['look'] | null; look3d?: MotionDoc['look3d'] | null; open: boolean;
  board: { look: string; name: string }[];
  library: { look: { library: string; version: string }; name: string }[];
  worlds: { look: { library: string; version: string; dim: '3d' }; name: string; notes: string; palette?: string[] }[];
}

/** AI tag ideas and TubeBuddy scores. Neither results nor credentials are written to the storyboard. */
/** Objects lifted out of a canvas look's scenes into the look library, and copied into a board look. */
export const objectsApi = {
  status: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/status`).then(r => json<ObjectsStatus>(r)),
  library: (board: string, libraryLook: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/library?look=${encodeURIComponent(libraryLook)}`).then(r => json<ObjectLibrary>(r)),
  /** Step one: a model names the objects the scenes draw and the code that draws each. */
  analyze: (board: string, request: ObjectsRequest) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/analyze`, send('POST', request)).then(r => json<ObjectsJob>(r)),
  /** Step two: the approved candidates become library objects, and the scenes call them. */
  extract: (board: string, request: ExtractRequest) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/extract`, send('POST', request)).then(r => json<ObjectsJob>(r)),
  /** The candidates of the last analysis of a look, null when there are none. */
  review: (board: string, look: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/review?look=${encodeURIComponent(look)}`).then(r => json<{ review: ObjectReview | null }>(r)).then(r => r.review),
  /** The creator's review and the page's measure of the candidates; the review as it is now. */
  patchReview: (board: string, look: string, candidates: CandidatePatch[]) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/review`, send('POST', { look, candidates })).then(r => json<{ review: ObjectReview }>(r)).then(r => r.review),
  /** Delete things' helpers from the look's style (with what only they used). */
  removeThings: (board: string, look: string, things: string[]) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/things-remove`, send('POST', { look, things })).then(r => json<StoryboardDoc>(r)),
  /** Write things' helpers from their depictions: a run, followed through status. */
  writeThings: (board: string, request: HelpersRequest) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/things-write`, send('POST', request)).then(r => json<ObjectsJob>(r)),
  /** Merge candidates into the first: pieces of one thing in its scene, the same object in others. */
  mergeCandidates: (board: string, look: string, into: string, from: string[]) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/review`, send('POST', { look, merge: { into, from } })).then(r => json<{ review: ObjectReview }>(r)).then(r => r.review),
  clearReview: (board: string, look: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/review`, send('POST', { look, clear: true })).then(r => json<unknown>(r)),
  cancel: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/cancel`, send('POST', {})).then(r => json<{ ok: boolean }>(r)),
  /** One object revised from a note: proposed, not kept. */
  revise: (board: string, request: ReviseRequest) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/revise`, send('POST', request)).then(r => json<ObjectProposal>(r)),
  keep: (board: string, look: string, p: Pick<ObjectProposal, 'name' | 'code' | 'note'>) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/keep`, send('POST', { look, ...p })).then(r => json<StoryboardDoc>(r)),
  putBack: (board: string, look: string, name: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/put-back`, send('POST', { look, name })).then(r => json<StoryboardDoc>(r)),
  sync: (board: string, look: string, names?: string[]) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/objects/sync`, send('POST', { look, ...(names && { names }) })).then(r => json<StoryboardDoc>(r)),
};

export const tagExplorerApi = {
  generate: (name: string, request: TagGenerateRequest) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}/tags/generate`, send('POST', request)).then(r => json<TagGeneration>(r)),
  score: (name: string, request: TagScoreRequest, signal?: AbortSignal) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}/tags/score`, { ...send('POST', request), signal }).then(r => json<TagScore>(r)),
  /** Titles, description, chapter titles and hashtags for YouTube (src/storyboard/youtube.ts), not written to the storyboard. */
  youtube: (name: string, request: YoutubeGenerateRequest) => apiFetch(`/api/storyboards/${encodeURIComponent(name)}/youtube/generate`, send('POST', request)).then(r => json<YoutubeGeneration>(r)),
};

/** Vertical Shorts cut from the board, picked from its YouTube retention (src/storyboard/shorts.ts, tools/shorts.ts). */
export interface ShortsView extends ShortsState { status: ShortsStatus }
const shortsUrl = (board: string, rest = '') => `/api/storyboards/${encodeURIComponent(board)}/shorts${rest}`;
export const shortsApi = {
  get: (board: string) => apiFetch(shortsUrl(board)).then(r => json<ShortsView>(r)),
  status: (board: string) => apiFetch(shortsUrl(board, '/status')).then(r => json<ShortsStatus>(r)),
  /**
   * How the upload was cut from the board (pieces; null goes back to the offset), and the video on YouTube (a link or
   * id, read at once with its retention; null unlinks).
   */
  setup: (board: string, patch: Partial<Pick<ShortsSetup, 'offset'>> & { length?: number | null; pieces?: UploadPiece[] | null; video?: string | null }) =>
    apiFetch(shortsUrl(board, '/setup'), send('PUT', patch)).then(r => json<ShortsState>(r)),
  /** The linked videos' numbers read again from YouTube: the long one and every Short on it, or one Short. */
  refreshYoutube: (board: string, short?: string) => apiFetch(shortsUrl(board, '/youtube'), send('POST', short ? { short } : {})).then(r => json<ShortsState & { errors: string[] }>(r)),
  suggest: (board: string, request: ShortsSuggestRequest) => apiFetch(shortsUrl(board, '/suggest'), send('POST', request)).then(r => json<ShortsJob>(r)),
  /** A new camera for one Short by its open comments. */
  reframe: (board: string, request: ShortsReframeRequest) => apiFetch(shortsUrl(board, '/reframe'), send('POST', request)).then(r => json<ShortsJob>(r)),
  /** One Short voiced as a loop: its last line runs into its first. */
  loop: (board: string, request: ShortsLoopRequest) => apiFetch(shortsUrl(board, '/loop'), send('POST', request)).then(r => json<ShortsJob>(r)),
  cancel: (board: string) => apiFetch(shortsUrl(board, '/cancel'), send('POST', {})).then(r => json<{ ok: boolean }>(r)),
  /** Review passes on one Short: the reviewer watches it, the editor recuts it and moves its camera. */
  review: (board: string, request: ShortsReviewRequest) => apiFetch(shortsUrl(board, '/review'), send('POST', request)).then(r => json<ShortsJob>(r)),
  /** The model's titles, description, tags and hashtags for a Short's upload (not saved: the draft is, through edit). */
  writePublish: (board: string, id: string, request: { engine: string; model: string; effort?: string }) =>
    apiFetch(shortsUrl(board, `/${id}/publish/write`), send('POST', request)).then(r => json<{ titles: string[]; description: string; tags: string[]; hashtags: string[]; engine: string; model: string; cost?: number; seconds: number }>(r)),
  /** Sends an export of the Short to YouTube as a new video: a job in the API process, followed through uploadStatus. */
  upload: (board: string, id: string, request: { file: string; title: string; description: string; tags: string[]; privacy: Privacy }) =>
    apiFetch(shortsUrl(board, `/${id}/upload`), send('POST', request)).then(r => json<UploadJob>(r)),
  uploadStatus: (board: string) => apiFetch(shortsUrl(board, '/upload')).then(r => json<{ job: UploadJob | null; last: UploadJob | null }>(r)),
  cancelUpload: (board: string) => apiFetch(shortsUrl(board, '/upload/cancel'), send('POST', {})).then(r => json<{ ok: boolean }>(r)),
  edit: (board: string, id: string, patch: { title?: string; segments?: ShortSegment[]; youtube?: string | null; publish?: ShortPublish; loop?: { on?: boolean; blend?: number } }) => apiFetch(shortsUrl(board, `/${id}`), send('PATCH', patch)).then(r => json<ShortsState>(r)),
  remove: (board: string, id: string) => apiFetch(shortsUrl(board, `/${id}`), { method: 'DELETE' }).then(r => json<ShortsState>(r)),
  comment: (board: string, id: string, at: number, text: string) => apiFetch(shortsUrl(board, `/${id}/comments`), send('POST', { at, text })).then(r => json<ShortsState>(r)),
  changeComment: (board: string, id: string, comment: string, patch: { done?: boolean; text?: string }) => apiFetch(shortsUrl(board, `/${id}/comments/${comment}`), send('PATCH', patch)).then(r => json<ShortsState>(r)),
  removeComment: (board: string, id: string, comment: string) => apiFetch(shortsUrl(board, `/${id}/comments/${comment}`), { method: 'DELETE' }).then(r => json<ShortsState>(r)),
};

/** The board's long video sent to YouTube as a new video (tools/video-publish.ts): a job, followed through uploadStatus. */
export interface VideoUploadRequest { file: string; title: string; description: string; tags: string[]; privacy: Privacy; thumbnail?: { type: 'image/jpeg' | 'image/png'; data: string } }
export const videoPublishApi = {
  upload: (board: string, request: VideoUploadRequest) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/youtube/upload`, send('POST', request)).then(r => json<UploadJob>(r)),
  status: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/youtube/upload`).then(r => json<{ job: UploadJob | null; last: UploadJob | null }>(r)),
  cancel: (board: string) => apiFetch(`/api/storyboards/${encodeURIComponent(board)}/youtube/upload/cancel`, send('POST', {})).then(r => json<{ ok: boolean }>(r)),
};

/** The YouTube sign-in (tools/vite-youtube.ts): the OAuth client, the connection, and the channel's uploads. */
export interface YoutubeConnection { client: { set: boolean; id?: string }; connected: boolean; canUpload: boolean; channel?: { id: string; title: string; thumbnail?: string }; redirect: string }
export const youtubeApi = {
  status: () => apiFetch('/api/youtube/status').then(r => json<YoutubeConnection>(r)),
  setClient: (body: { json: string } | { clientId: string; clientSecret: string }) => apiFetch('/api/youtube/client', send('PUT', body)).then(r => json<YoutubeConnection>(r)),
  forgetClient: () => apiFetch('/api/youtube/client', { method: 'DELETE' }).then(r => json<YoutubeConnection>(r)),
  connect: () => apiFetch('/api/youtube/connect', send('POST', {})).then(r => json<{ url: string }>(r)),
  disconnect: () => apiFetch('/api/youtube/disconnect', send('POST', {})).then(r => json<YoutubeConnection>(r)),
  videos: () => apiFetch('/api/youtube/videos').then(r => json<{ videos: YoutubeVideo[] }>(r)),
};

export const shotApi = {
  status: (since = 0) => apiFetch(`/api/shots/status?since=${since}`).then(r => json<ShotStatus>(r)),
  build: (request: ShotRequest) => apiFetch('/api/shots/build', send('POST', request)).then(r => json<ShotJob>(r)),
  /** Build or revise the whole video as one Blender sequence. Followed through `status`, like a shot run. */
  buildSequence: (request: SequenceRequest) => apiFetch('/api/shots/sequence', send('POST', request)).then(r => json<ShotJob>(r)),
  cancel: () => apiFetch('/api/shots/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
};

/**
 * A designed 3D shot is many more steps than a scene, and every look at it is an image: a Claude run may spend
 * up to this much (a cap, not a target; scene runs keep the CLI default).
 */
export const BLENDER_SHOT_BUDGET_USD = 10;
/** What a Claude run on the whole video may spend: as much as a shot run for each shot it works on, within a cap. */
export const sequenceBudget = (shots: number) => Math.min(40, BLENDER_SHOT_BUDGET_USD * Math.max(1, shots));

/** How a look test's stills are rendered: fast, or with the renderer of the final video. */
export const LOOK_PRESETS: Record<LookRender, { label: string; width: number; height: number; engine: 'BLENDER_EEVEE' | 'CYCLES'; samples: number; ext: 'jpg'; note: string }> = {
  eevee: { label: 'EEVEE', width: 1280, height: 720, engine: 'BLENDER_EEVEE', samples: 32, ext: 'jpg', note: 'a few seconds a still' },
  cycles: { label: 'Cycles', width: 1280, height: 720, engine: 'CYCLES', samples: 64, ext: 'jpg', note: 'like the final video; about half a minute a still' },
};
/** What a Claude look test may spend: a still costs a fraction of a shot. */
export const lookBudget = (stills: number) => Math.min(6, 1 + stills);

export interface LookTestRequest {
  board: string;
  engine: ShotEngine;
  model: string;
  effort?: string;
  /** The art direction to test: the field as it is now, saved or not. */
  notes: string;
  moments: LookMoment[];
  render: LookRender;
  /** Restyle this earlier test's stills (it must have the same moments) instead of building them again. */
  from?: string;
  /**
   * Test generated art directions (LookVariant ids) instead of `notes`, one after another: the first builds the
   * stills (or restyles `from`), each next one restyles the first one's.
   */
  variants?: string[];
  /** The animatic at each moment, as a JPEG or PNG data URL, in the order of `moments`. */
  frames: string[];
  /** Review the stills against the look references and fix once when they miss (on unless false). */
  review?: boolean;
  vision?: boolean;
  numCtx?: number;
}

export const lookApi = {
  /** Start a look test. Followed through shotApi.status, like a shot run: it takes the same one place. */
  test: (request: LookTestRequest) => apiFetch('/api/looks/test', send('POST', request)).then(r => json<ShotJob>(r)),
  /** Make a test's look the one every run reads: its words and parts, and its kit for every shot to load. */
  apply: (board: string, test: string) => apiFetch('/api/looks/apply', send('POST', { board, test })).then(r => json<StoryboardDoc>(r)),
  remove: (board: string, test: string) => apiFetch('/api/looks/delete', send('POST', { board, test })).then(r => json<StoryboardDoc>(r)),
};

/** Writing art directions to try. */
export interface VariantsJobRequest {
  board: string;
  engine: ShotEngine;
  model: string;
  effort?: string;
  count: number;
  /** What the variants should explore, in the director's words. */
  ask?: string;
  /** Pictures to write them from (refs/… paths, uploaded as look references are), beside the look references. */
  refs?: string[];
  /** Read the look from the look references (and `refs`): one art direction that reproduces them. */
  read?: boolean;
}

export interface VariantsJob {
  id: string;
  board: string;
  count: number;
  read?: boolean;
  engine: ShotEngine;
  model: string;
  started: number;
  phase: 'thinking' | 'writing';
  chars: number;
}

export interface VariantsDone {
  id: string;
  board: string;
  finished: number;
  seconds: number;
  ok: boolean;
  /** The new variants' ids. */
  variants?: string[];
  cost?: number;
  error?: string;
}

export interface VariantsStatus { job: VariantsJob | null; last: VariantsDone | null }

export const variantsApi = {
  start: (request: VariantsJobRequest) => apiFetch('/api/looks/variants/start', send('POST', request)).then(r => json<VariantsJob>(r)),
  status: () => apiFetch('/api/looks/variants/status').then(r => json<VariantsStatus>(r)),
  cancel: () => apiFetch('/api/looks/variants/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  remove: (board: string, variant: string) => apiFetch('/api/looks/variants/delete', send('POST', { board, variant })).then(r => json<StoryboardDoc>(r)),
};

/** A sequence run sees each scene's animatic at up to this many of its key moments. */
export const MAX_SEQUENCE_FRAMES = 4;
/** Each sequence animatic frame is a JPEG data URL of about 768 × 432. */
export const MAX_SEQUENCE_FRAME_CHARS = 1_000_000;

export interface SequenceRequest {
  board: string;
  engine: ShotEngine;
  model: string;
  effort?: string;
  direction: string;
  /** Build the whole video again from scratch. */
  fresh: boolean;
  /** The scenes this run works on, by id; empty for every one. */
  shots: string[];
  /** The open edit notes to address, by id. Their shots are worked on too. */
  notes?: string[];
  /** Per scene id: the fractions of the scene its animatic was drawn at, and the frames as PNG or JPEG data URLs. */
  blocking: Record<string, { at: number[]; frames: string[] }>;
  continues?: number;
  vision?: boolean;
  numCtx?: number;
  /** Change one layer of the look across the video instead of building shots: a video built from source only. */
  restyle?: RestyleLayer;
}

/** How a Blender shot is rendered: a quick EEVEE draft to judge it by, or the final Cycles render for the video. */
export const TAKE_PRESETS: Record<TakeQuality, { label: string; width: number; height: number; engine: 'BLENDER_EEVEE' | 'CYCLES'; samples: number; ext: 'jpg' | 'png'; note: string }> = {
  draft: { label: 'Draft', width: 960, height: 540, engine: 'BLENDER_EEVEE', samples: 16, ext: 'jpg', note: 'EEVEE · 960 × 540 · about a second a frame or less' },
  final: { label: 'Final', width: 1920, height: 1080, engine: 'CYCLES', samples: 128, ext: 'png', note: 'Cycles on the GPU · 1920 × 1080 · denoised, many seconds a frame' },
};

/**
 * A saved state of a shot's .blend (blender/shots/<shot>/versions/<id>.blend): what a run left behind, the
 * user's own edits caught before something changed the file, or one saved by hand.
 */
export interface ShotVersion {
  /** "v1", "v2"…, in the order they were saved. */
  id: string;
  at: number;
  label: string;
  kind: 'run' | 'edits' | 'manual';
  /** The run (its `at`) that made it. */
  run?: number;
  bytes: number;
}

/** A shot's Blender project as the dev server sees it. */
export interface BlenderShotStatus {
  /** Every saved version, newest first. */
  versions: ShotVersion[];
  /** The version the working file is, or null when it has changed since (or was never saved as one). */
  working: string | null;
  /** blender/shots/<shot>/shot.blend, absolute. */
  file: string;
  exists: boolean;
  modified?: number;
  bytes?: number;
  /** Whether the user's open Blender (with its MCP add-on) has this shot open, another file, or is not running. */
  live: 'open' | 'other' | 'none';
  blender: { ready: boolean; version?: string; problems: { message: string; fix?: string }[] };
  /** A sequence built from source (its look's layers, its world, a file per shot), which can be restyled. */
  source?: boolean;
}

export interface TakeJob {
  id: string;
  board: string;
  /** The scene rendering: the shot, or the sequence's shot being rendered now. */
  scene: string;
  name: string;
  quality: TakeQuality;
  started: number;
  /** Frames written so far, of `frames`. */
  frame: number;
  frames: number;
  phase: 'rendering' | 'encoding';
  /** A render of the whole-video sequence: the scenes it renders in turn, how many are done, and its frames over all. */
  sequence?: { shots: string[]; done: number; frame: number; frames: number };
}

export interface TakeDone {
  id: string;
  board: string;
  scene: string;
  name: string;
  quality: TakeQuality;
  finished: number;
  ok: boolean;
  error?: string;
  /** The take it made; a sequence render's last one. */
  take?: BlenderTake;
  seconds: number;
  /** A render of the whole-video sequence, and how many of its shots it rendered and kept. */
  sequence?: boolean;
  takes?: number;
}

export interface TakeStatus { job: TakeJob | null; last: TakeDone | null }

export const blenderShotApi = {
  status: (name: string) => apiFetch(`/api/blender-shots/${encodeURIComponent(name)}/status`).then(r => json<BlenderShotStatus>(r)),
  /** Open the shot in Blender's own window, creating its file first when there is none yet. */
  open: (board: string, scene: string) => apiFetch('/api/blender-shots/open', send('POST', { board, scene })).then(r => json<{ file: string; already: boolean }>(r)),
  render: (board: string, scene: string, quality: TakeQuality) => apiFetch('/api/blender-renders/start', send('POST', { board, scene, quality })).then(r => json<TakeJob>(r)),
  renderStatus: () => apiFetch('/api/blender-renders/status').then(r => json<TakeStatus>(r)),
  /** Keep the working file as a version (an open Blender saves first). */
  saveVersion: (board: string, scene: string, label?: string) => apiFetch('/api/blender-shots/version', send('POST', { board, scene, label })).then(r => json<ShotVersion>(r)),
  /** Make a version the working file again; what is there is kept as a version first. */
  restore: (board: string, scene: string, version: string) => apiFetch('/api/blender-shots/restore', send('POST', { board, scene, version })).then(r => json<{ version: ShotVersion; reloaded?: boolean }>(r)),
  deleteVersion: (board: string, scene: string, version: string) => apiFetch('/api/blender-shots/version-delete', send('POST', { board, scene, version })).then(r => json<{ ok: boolean }>(r)),
  /** Play this take in the storyboard (by its takeKey). */
  pickTake: (board: string, scene: string, take: string) => apiFetch('/api/blender-shots/take', send('POST', { board, scene, take })).then(r => json<StoryboardDoc>(r)),
  deleteTake: (board: string, scene: string, take: string) => apiFetch('/api/blender-shots/take-delete', send('POST', { board, scene, take })).then(r => json<StoryboardDoc>(r)),
  cancelRender: () => apiFetch('/api/blender-renders/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
};

/** The whole video as one Blender project, as the dev server sees it. Versions are the sequence's own. */
export type SequenceStatus = BlenderShotStatus;

export const sequenceApi = {
  status: (board: string) => apiFetch(`/api/blender-sequences/${encodeURIComponent(board)}/status`).then(r => json<SequenceStatus>(r)),
  /** Open the sequence in Blender's own window, creating its file first when there is none yet. */
  open: (board: string) => apiFetch('/api/blender-sequences/open', send('POST', { board })).then(r => json<{ file: string; already: boolean }>(r)),
  /** Render the sequence's shots (all of them when `scenes` is empty), each into a take of its scene. */
  render: (board: string, quality: TakeQuality, scenes: string[]) => apiFetch('/api/blender-renders/sequence', send('POST', { board, quality, scenes })).then(r => json<TakeJob>(r)),
  saveVersion: (board: string, label?: string) => apiFetch('/api/blender-sequences/version', send('POST', { board, label })).then(r => json<ShotVersion>(r)),
  restore: (board: string, version: string) => apiFetch('/api/blender-sequences/restore', send('POST', { board, version })).then(r => json<{ version: ShotVersion; reloaded?: boolean }>(r)),
  deleteVersion: (board: string, version: string) => apiFetch('/api/blender-sequences/version-delete', send('POST', { board, version })).then(r => json<{ ok: boolean }>(r)),
};

/** Planning a new storyboard from a brief, in the API process. */
/** How a video is shown (library/approaches, MG-20): its medium, all 2D, 2D with 3D worlds, or all 3D. */
export type ApproachMedium = '2d' | 'mixed' | '3d';
export interface ApproachSummary { id: string; name: string; description: string; medium: ApproachMedium; own?: boolean }
export interface ApproachText extends ApproachSummary { body: string }

export interface BoardJobRequest {
  /** What the video is about: the brief's topic. */
  prompt: string;
  minutes: number;
  /** The art direction: kept as the storyboard's look for Look & style; the plan is not written to it. */
  look?: string;
  /** What it will be produced in, when decided: kept on the board, not sent to the planner. */
  target?: ProductionTarget;
  /** What to explain and to whom. */
  brief?: ExplanationBrief;
  /** PowerPoint presentation outline attached to guide the video plan. */
  presentation?: PresentationAttachment;
  /** Library looks to try it in first (at most MAX_LOOK_PICKS), each at the version shown when picked: its 2D look. */
  looks?: { look: string; version: string }[];
  /** How it is shown: an approach of library/approaches (MG-20); paper-2d when left out. */
  approach?: string;
  /** Its 3D world look (library/looks3d), for an approach that is mixed or all 3D. */
  world?: string;
  /** The frame it is made in, [width, height] in frame px (FRAMES); 16:9 when left out. */
  frame?: [number, number];
  /** Reference pictures (scenes/refs/…, at most MAX_PLAN_REFS) the planner sizes and places the things from. */
  refs?: PlanRef[];
  engine: ShotEngine;
  model: string;
  effort?: string;
}


export interface BoardJob {
  id: string;
  prompt: string;
  minutes: number;
  engine: ShotEngine;
  model: string;
  started: number;
  /** Thinking before it writes, writing (with the characters and scenes so far), or checking what it wrote. */
  phase: 'thinking' | 'writing' | 'checking';
  /** 1, then 2 and 3 when a reply had to be sent back with what was wrong. */
  attempt: number;
  chars: number;
  scenes: number;
  /** Why each reply before this one was sent back, in order: what was wrong, or how far off the length it ran. */
  sentBack?: string[][];
}

export interface BoardDone {
  id: string;
  finished: number;
  seconds: number;
  ok: boolean;
  /** The new storyboard. */
  name?: string;
  title?: string;
  scenes?: number;
  duration?: number;
  cost?: number;
  error?: string;
  /** Why replies were sent back before the one saved, in order. */
  sentBack?: string[][];
}

export interface BoardStatus { job: BoardJob | null; last: BoardDone | null }

export const newBoardApi = {
  start: (request: BoardJobRequest) => apiFetch('/api/storyboards-new/start', send('POST', request)).then(r => json<BoardJob>(r)),
  status: () => apiFetch('/api/storyboards-new/status').then(r => json<BoardStatus>(r)),
  cancel: () => apiFetch('/api/storyboards-new/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  /** The example briefs the form can start from (library/learning/briefs). */
  briefs: () => apiFetch('/api/storyboards-new/briefs').then(r => json<{ id: string; brief: ExplanationBrief }[]>(r)),
  /** The approaches a video can be shown in, and the 3D world looks (library/looks3d) its 3D scenes can be made in. */
  approaches: () => apiFetch('/api/storyboards-new/approaches').then(r => json<{ approaches: ApproachSummary[]; worlds: { id: string; name: string; notes: string }[] }>(r)),
  approach: (id: string) => apiFetch(`/api/storyboards-new/approaches/${encodeURIComponent(id)}`).then(r => json<ApproachText>(r)),
  saveApproach: (a: Omit<ApproachText, 'own'>) => apiFetch(`/api/storyboards-new/approaches/${encodeURIComponent(a.id)}`, send('PUT', a)).then(r => json<ApproachText>(r)),
  /** A model's draft of an approach from a description and reference videos, to edit before it is saved. */
  draftApproach: (request: { name: string; description: string; references?: string; medium?: ApproachMedium; engine?: string; model?: string; effort?: string }) =>
    apiFetch('/api/storyboards-new/approaches/draft', send('POST', request)).then(r => json<{ body: string; medium: ApproachMedium; cost?: number }>(r)),
  /** Parse a PowerPoint (.pptx) file sent either as raw binary file stream or base64 into a structured presentation attachment. */
  parsePresentation: (payload: { filename: string; file?: File | Blob; data?: string }) => {
    if (payload.file) {
      return apiFetch(`/api/storyboards-new/presentation?filename=${encodeURIComponent(payload.filename)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-filename': encodeURIComponent(payload.filename),
        },
        body: payload.file,
      }).then(r => json<{ ok: boolean; presentation: PresentationAttachment }>(r));
    }
    return apiFetch('/api/storyboards-new/presentation', send('POST', { filename: payload.filename, data: payload.data })).then(r => json<{ ok: boolean; presentation: PresentationAttachment }>(r));
  },
};

/** A finding to add, settle, reopen or remove (tools/plan-review.ts). */
export interface FindingRequest {
  add?: { kind: 'factual' | 'misconception' | 'note'; text: string; misconception?: number; addressed?: boolean; scenes?: string[]; anchor?: import('./types.ts').FindingAnchor; shorten?: import('./types.ts').ShortenAsk; reword?: import('./types.ts').RewordAsk };
  reply?: { id: string; text: string };
  retarget?: { id: string; seconds: number; text?: string };
  resolve?: { id: string; why?: string };
  reopen?: string;
  remove?: string;
}

/** What rewriting the narration did: each sentence reworded, before and after, the seconds it was asked to run (null
 *  when not dragged shorter), how many comments it had, how long it runs now (null when it waits to be spoken); the
 *  sentences taken out; and the synced words that went with it. */
export interface ShortenDone {
  doc: StoryboardDoc;
  lines: { scene: string; part: string; was: string; say: string; asked: number | null; notes: number; before: number; after: number | null; tries: number }[];
  removed: { scene: string; part: string; was: string }[];
  voiced: boolean;
  /** Why the reworded sentences were not spoken again (the text is changed and the comments settled all the same). */
  speakError?: string;
  lost: { scene: string; said: string }[];
}

/** A scene rewritten from a note: the edit that would make it, not saved yet. */
export interface SceneRewrite extends RewriteOrigin { edit: Required<SceneEdit>; cost?: number }

const board = (name: string, what: string) => `/api/storyboards/${encodeURIComponent(name)}/${what}`;

/** Reviewing a planned storyboard: its edits, rewrites, findings and revision log. */
export const planApi = {
  /** Change one scene, made on revision `revision`; refused (409) when the plan has moved on since. */
  edit: (name: string, request: { revision: number; scene: string; edit: SceneEdit; author?: 'creator' | 'rewrite'; note?: string; rewrite?: RewriteOrigin }) =>
    apiFetch(board(name, 'edit'), send('POST', request)).then(r => json<{ doc: StoryboardDoc; warnings: string[] }>(r)),
  /** A scene rewritten from a note by the engine that planned it; nothing is saved until it is kept as an edit. */
  rewrite: (name: string, scene: string, note: string) => apiFetch(board(name, 'rewrite'), send('POST', { scene, note })).then(r => json<SceneRewrite>(r)),
  revisions: (name: string) => apiFetch(board(name, 'revisions')).then(r => json<RevisionLog>(r)),
  findings: (name: string, change: FindingRequest) => apiFetch(board(name, 'findings'), send('POST', change)).then(r => json<StoryboardDoc>(r)),
  /** The narration rewritten by every sentence dragged shorter or commented on in the Editor, put into the plan and spoken again (tools/shorten.ts). */
  shorten: (name: string, engine?: { engine: ShotEngine; model: string; effort?: string }) => apiFetch(board(name, 'shorten'), send('POST', engine ?? {})).then(r => json<ShortenDone>(r)),
  /** The sentences of these voice-over clips taken out of the plan, and the voice laid out again (tools/remove-sentences.ts). */
  removeSentences: (name: string, clips: string[]) => apiFetch(board(name, 'remove-sentences'), send('POST', { clips })).then(r => json<{ doc: StoryboardDoc; removed: number; lost: unknown[] }>(r)),
  /** A plan from before planning v5 prepared for review: entities, links, anchors, pause reasons. Proposed, not saved. */
  preparation: (name: string) => apiFetch(board(name, 'prepare')).then(r => json<{ proposal: Preparation | null }>(r)),
  prepare: (name: string) => apiFetch(board(name, 'prepare'), send('POST', {})).then(r => json<Preparation>(r)),
  keepPreparation: (name: string, revision: number, proposal: string) => apiFetch(board(name, 'prepare/accept'), send('POST', { revision, proposal })).then(r => json<StoryboardDoc>(r)),
  discardPreparation: (name: string, proposal: string) => apiFetch(board(name, 'prepare/discard'), send('POST', { proposal })).then(r => json<{ ok: boolean }>(r)),
  /** The plans regenerated from the creator's instructions, newest first, and whether one is being written. */
  regenerations: (name: string) => apiFetch(board(name, 'regenerate')).then(r => json<RegenerationStatus>(r)),
  regenerate: (name: string, request: RegenerateRequest) => apiFetch(board(name, 'regenerate'), send('POST', request)).then(r => json<{ started: boolean }>(r)),
  keepRegeneration: (name: string, proposal: string, revision: number) => apiFetch(board(name, 'regenerate/keep'), send('POST', { proposal, revision })).then(r => json<StoryboardDoc>(r)),
  discardRegeneration: (name: string, proposal: string) => apiFetch(board(name, 'regenerate/discard'), send('POST', { proposal })).then(r => json<{ ok: boolean }>(r)),
  /** Whether versions of a stretch are being written, how the last run ended, and what it added. */
  versions: (name: string) => apiFetch(board(name, 'versions')).then(r => json<VersionsStatus>(r)),
  /** Write one version of a stretch per direction (202): they wait beside it until one is played. */
  writeVersions: (name: string, run: VersionsRun) => apiFetch(board(name, 'versions/write'), send('POST', run)).then(r => json<{ started: true; title: string }>(r)),
  /** Play a version in its place in the whole video: one revision of the plan, refused once the plan has moved on. */
  playVersion: (name: string, o: VersionChoice) => apiFetch(board(name, 'versions/play'), send('POST', o)).then(r => json<StoryboardDoc>(r)),
  /** Keep a version: it plays, and the others are dropped. */
  keepVersion: (name: string, o: VersionChoice) => apiFetch(board(name, 'versions/keep'), send('POST', o)).then(r => json<StoryboardDoc>(r)),
  dropVersion: (name: string, o: VersionChoice) => apiFetch(board(name, 'versions/drop'), send('POST', o)).then(r => json<StoryboardDoc>(r)),
  renameVersion: (name: string, o: VersionChoice & { label: string }) => apiFetch(board(name, 'versions/rename'), send('POST', o)).then(r => json<StoryboardDoc>(r)),
  /** Remove a set of versions: the one playing stays as it is. */
  removeVersions: (name: string, o: { set: string; revision: number }) => apiFetch(board(name, 'versions/remove'), send('POST', o)).then(r => json<StoryboardDoc>(r)),
};

/** A version of a set, on the plan revision the page shows. */
export interface VersionChoice { set: string; version: string; revision: number }

/** The video in a look, in 2D: tries, more scenes, connecting them, and the look it is produced in. */
export const look2dApi = {
  start: (name: string, request: Look2DRequest) => apiFetch(board(name, 'look2d'), send('POST', request)).then(r => json<Look2DJob>(r)),
  status: (name: string) => apiFetch(board(name, 'look2d/status')).then(r => json<Look2DStatus>(r)),
  /** Stop one run by its id, or every run on the storyboard. */
  cancel: (name: string, id?: string) => apiFetch(board(name, 'look2d/cancel'), send('POST', id ? { id } : {})).then(r => json<{ ok: boolean }>(r)),
  /** Pause the run: the calls in hand finish and are saved, nothing new starts. It can be continued. */
  pause: (name: string) => apiFetch(board(name, 'look2d/pause'), { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  /** Carry on the run that was paused, stopped or cut off, from what it saved; with another engine if one is given. */
  resume: (name: string, engine?: { engine: ShotEngine; model: string; effort?: string }) => apiFetch(board(name, 'look2d/resume'), send('POST', engine ?? {})).then(r => json<Look2DJob>(r)),
  /** Forget the run that was paused: what it drew is kept. */
  discard: (name: string) => apiFetch(board(name, 'look2d/discard'), { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  /** Produce the video in this look from now on; null for none. */
  /** Draw, play and export a scene in another of the board's 2D looks; null puts it back in the video's look. */
  sceneLook: (name: string, scene: string, look: string | null) => apiFetch(board(name, 'look2d/scene-look'), send('POST', { scene, look })).then(r => json<StoryboardDoc>(r)),
  /** Combine the board's 2D looks by role into a new one: no model call; the things look's scenes run on it as they are. */
  compose: (name: string, roles: Record<'ground' | 'things' | 'type' | 'motion', string>) => apiFetch(board(name, 'look2d/compose'), send('POST', { roles })).then(r => json<{ doc: StoryboardDoc; look: string; carried: number; failed: { scene: string; error: string }[] }>(r)),
  use: (name: string, look: string | null) => apiFetch(board(name, 'look2d/use'), send('POST', look ? { look } : {})).then(r => json<StoryboardDoc>(r)),
  remove: (name: string, look: string) => apiFetch(board(name, 'look2d/delete'), send('POST', { look })).then(r => json<StoryboardDoc>(r)),
  /** Put back one of a scene's earlier drawings (0: the one before the last run on it). */
  restore: (name: string, look: string, scene: string, index = 0) => apiFetch(board(name, 'look2d/restore'), send('POST', { look, scene, index })).then(r => json<StoryboardDoc>(r)),
  /** The code of one of a scene's earlier drawings (0: the newest): boards come without it. */
  earlier: (name: string, look: string, scene: string, index: number) => apiFetch(`${board(name, 'look2d/earlier')}?${new URLSearchParams({ look, scene, index: String(index) })}`).then(r => json<{ code: string; at: number }>(r)).then(r => r.code),
  /** Put back one of the look's earlier styles (0: the one before the last thing drawn anew in it). */
  restoreStyle: (name: string, look: string, index = 0) => apiFetch(board(name, 'look2d/restore-style'), send('POST', { look, index })).then(r => json<StoryboardDoc>(r)),
  /** Clear scenes from the look, to be drawn from scratch: their drawings are set aside, to put back. */
  fromStills: (name: string, look: string, on: boolean) => apiFetch(board(name, 'look2d/from-stills'), send('POST', { look, on })).then(r => json<StoryboardDoc>(r)),
  clear: (name: string, look: string, scenes: string[]) => apiFetch(board(name, 'look2d/clear'), send('POST', { look, scenes })).then(r => json<StoryboardDoc>(r)),
  putBackCleared: (name: string, look: string, scene: string) => apiFetch(board(name, 'look2d/put-back-cleared'), send('POST', { look, scene })).then(r => json<StoryboardDoc>(r)),
};

/** Thumbnails drawn from a prompt in one of the video's 2D looks. */
/** The video's assets: proposed from the script, accepted by the creator, found by a model, finished as SVG or cut-out PNG. */
export const assetsApi = {
  propose: (name: string, request: AssetProposeRequest) => apiFetch(board(name, 'assets/propose'), send('POST', request)).then(r => json<{ doc: StoryboardDoc; added: number; cost?: number }>(r)),
  change: (name: string, change: AssetChange) => apiFetch(board(name, 'assets/change'), send('POST', change)).then(r => json<StoryboardDoc>(r)),
  find: (name: string, request: AssetFindRequest) => apiFetch(board(name, 'assets/find'), send('POST', request)).then(r => json<AssetJob>(r)),
  vector: (name: string, request: AssetVectorRequest) => apiFetch(board(name, 'assets/vector'), send('POST', request)).then(r => json<AssetJob>(r)),
  /** Pictures generated on this Mac for a generic prop (never a real person, logo or product), kept as its candidates. */
  generate: (name: string, request: AssetGenerateRequest) => apiFetch(board(name, 'assets/generate'), send('POST', request)).then(r => json<AssetJob>(r)),
  status: (name: string) => apiFetch(board(name, 'assets/status')).then(r => json<AssetStatus>(r)),
  cancel: (name: string) => apiFetch(board(name, 'assets/cancel'), { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  pick: (name: string, asset: string, candidate: string) => apiFetch(board(name, 'assets/pick'), send('POST', { asset, candidate })).then(r => json<StoryboardDoc>(r)),
  use: (name: string, asset: string, src: string) => apiFetch(board(name, 'assets/use'), send('POST', { asset, src })).then(r => json<StoryboardDoc>(r)),
  /** A picture of the creator's (`upload`), or the one in use cut out of its background on this page (`transparent`). */
  upload: (name: string, asset: string, picture: Blob, how: 'upload' | 'transparent') =>
    apiFetch(board(name, `assets/file?asset=${encodeURIComponent(asset)}&how=${how}`), { method: 'POST', headers: { 'Content-Type': picture.type || 'application/octet-stream' }, body: picture }).then(r => json<StoryboardDoc>(r)),
};

export const thumbnailApi = {
  start: (name: string, request: ThumbnailRequest) => apiFetch(board(name, 'thumbnails'), send('POST', request)).then(r => json<ThumbnailJob>(r)),
  status: (name: string) => apiFetch(board(name, 'thumbnails/status')).then(r => json<ThumbnailStatus>(r)),
  cancel: (name: string) => apiFetch(board(name, 'thumbnails/cancel'), { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
  remove: (name: string, id: string) => apiFetch(board(name, 'thumbnails/delete'), send('POST', { id })).then(r => json<StoryboardDoc>(r)),
};

/** The sketch as stills, placed by the chat: a beat's variation picked, and the versions kept to go back to. */
export const stillsApi = {
  /** Pick which variation of a beat the scene shows. */
  pick: (name: string, scene: string, k: number, file: string) => apiFetch(board(name, 'stills/pick'), send('POST', { scene, k, file })).then(r => json<StoryboardDoc>(r)),
  url: (name: string, file: string) => `/api/storyboards/${encodeURIComponent(name)}/stills/file/${encodeURIComponent(file)}`,
  /** Versions: the stills shown now saved to go back to, one shown again, renamed or deleted. */
  saveVersion: (name: string, title?: string) => apiFetch(board(name, 'stills/versions/save'), send('POST', { ...(title && { name: title }) })).then(r => json<{ doc: StoryboardDoc }>(r)),
  useVersion: (name: string, version: string) => apiFetch(board(name, 'stills/versions/use'), send('POST', { version })).then(r => json<{ doc: StoryboardDoc; kept?: { name: string } }>(r)),
  renameVersion: (name: string, version: string, title: string) => apiFetch(board(name, 'stills/versions/rename'), send('POST', { version, name: title })).then(r => json<StoryboardDoc>(r)),
  removeVersion: (name: string, version: string) => apiFetch(board(name, 'stills/versions/remove'), send('POST', { version })).then(r => json<StoryboardDoc>(r)),
};

/** Drawing a storyboard's 2D animatic in the dev server: the style and every scene, or some scenes again. */
export interface AnimaticRequest {
  board: string;
  engine: ShotEngine;
  model: string;
  effort?: string;
  /** What to change, in the director's words. */
  direction?: string;
  /** Only these scenes (ids), in the style the animatic has; left out, the style and every scene. */
  scenes?: string[];
  /**
   * Redo the look in the art direction and keep the blocking: the style is written again from the art direction
   * and the scenes are revised in it from their code, not drawn afresh. 'style' rewrites only the style, and every
   * scene draws in it as it is (one call). With `scenes`, those scenes are revised in the style the animatic has.
   */
  restyle?: AnimaticRestyle;
  /**
   * With `restyle`, per scene id that has no code of the model's yet (a hand-made animatic): its frames as drawn
   * now, as JPEG or PNG data URLs, and the seconds into the scene each shows. The scene keeps the blocking they show.
   */
  blocking?: Record<string, AnimaticFrames>;
}

export type AnimaticRestyle = 'style' | 'scenes';
export interface AnimaticFrames { at: number[]; frames: string[] }
/** A restyle sees each hand-drawn scene at up to this many of its key moments. */
export const MAX_ANIMATIC_FRAMES = 4;

export interface AnimaticFailure { scene: string; error: string }

export interface AnimaticJob {
  id: string;
  board: string;
  engine: ShotEngine;
  model: string;
  started: number;
  /** Writing the style, then drawing the scenes. */
  phase: 'style' | 'scenes';
  /** Whether it writes the style again. */
  restyle: boolean;
  /** Redoing the look and keeping the blocking, rather than drawing. */
  relook?: AnimaticRestyle;
  /** The scenes it draws (ids), in order: being drawn now, drawn, and given up on. */
  scenes: string[];
  drawing: string[];
  done: string[];
  failed: AnimaticFailure[];
  /** Replies sent back with what failed when they were run. */
  repairs: number;
}

export interface AnimaticDone {
  id: string;
  board: string;
  finished: number;
  seconds: number;
  ok: boolean;
  drawn: number;
  failed: AnimaticFailure[];
  cost?: number;
  error?: string;
  relook?: AnimaticRestyle;
}

export interface AnimaticStatus { job: AnimaticJob | null; last: AnimaticDone | null }

/**
 * Drawing the video in a look, in 2D: a new try in a library look or the art direction (`source`), more scenes of
 * one drawn already (`look`), or its scenes connected to the ones before them (`connect`).
 */
/** The parts of a 2D look run that can each have a model of their own. */
export const LOOK2D_PARTS = ['direction', 'style', 'scenes', 'connect'] as const;
export type Look2DPart = typeof LOOK2D_PARTS[number];
/** An engine, its model and (for Claude and Codex) its effort. */
export interface EngineSpec { engine: ShotEngine; model: string; effort?: string }

export type Look2DAgent = 'scene' | 'chapter';
export const LOOK2D_AGENTS: readonly Look2DAgent[] = ['scene', 'chapter'];

export interface Look2DRequest {
  /** A new try: a library look's version, or (left out) the storyboard's own art direction. */
  source?: { library?: { look: string; version: string } };
  /** Draw more of this one (a Look2D id). */
  look?: string;
  /** A new try: staged anew in the look (the default), or in the mock's own layout. */
  staging?: 'free' | 'keep';
  /**
   * A quick try of a library look, as the look library draws an example: the scenes are drawn in one call each, straight on
   * the look's own showcase style, from their plan; no visual direction and no helpers for this video's things yet (they
   * come when more scenes are drawn in it). With `look`, a redraw in that look the same way: one call per scene.
   */
  quick?: boolean;
  /** A new try made for one scene of the video: from its first save, that scene is drawn, played and exported in it (sceneLooks). */
  forScene?: string;
  scenes: string[];
  /**
   * Only connect the cuts into `scenes`, each drawn already in the look as is the scene before it: nothing is drawn.
   * The first scene has no cut into it and is left out. To draw scenes and then connect them, use thenConnect.
   */
  connect?: boolean;
  /** Draw `scenes` (with look), then connect the cut into each of them whose scene before is drawn in the look. */
  thenConnect?: boolean;
  /**
   * Produce the whole video in one run, in a new look (`source`) or one tried already (`look`): its direction and
   * style when it has none, every scene not drawn in it yet (or changed since), then the cuts that carry something
   * over. It becomes the look the video is produced in. `scenes` is not read.
   */
  produce?: boolean;
  /**
   * Fix these timeline notes (EditNote ids) in a look drawn already, and nothing else: a scene a note lies in is
   * revised over its range, a cut it spans connected again; each note fixed is marked addressed. `scenes` is not read.
   */
  notes?: string[];
  /**
   * Change how the look draws one thing in every scene: its helper in the style rewritten from `change`, a scene's own
   * drawing of it (`from`, a scene id) and a picture (`image`, a path under refs/). Then each of `scenes` that draws
   * the thing its own way is brought onto the helper. In a look drawn already, on its own.
   */
  restyle?: { thing: string; change: string; from?: string; image?: string };
  /**
   * Stage `scenes` anew in a look drawn already: the visual director writes their direction again (with `note`, and
   * the rest of the direction kept as it is), then they are drawn from it and the cuts carrying something over are
   * connected. The staging a drawing was drawn from goes with it, to put back together.
   */
  restage?: {
    note?: string;
    /** Of `scenes`, the ones to draw once staged anew; the rest keep their drawing until drawn again. Left out, all of them. */
    draw?: string[];
    /**
     * Change only what `note` asks: the director is shown each scene's staging as it is and keeps the rest of it, and a
     * scene drawn already is revised from its code rather than drawn from scratch.
     */
    revise?: boolean;
  };
  /**
   * Per scene id, the mock as drawn now at a few seconds into the scene; to connect a scene, the last frame of the
   * scene before it and its own first frame. JPEG or PNG data URLs.
   */
  frames?: Record<string, AnimaticFrames>;
  /** A new try only: draw each scene from the board's stills, in the mock's layout staging (Look2D.fromStills). */
  fromStills?: boolean;
  /**
   * Draw (or fix) the scenes with an agent instead of one call per scene (Claude or Codex, canvas code only): it reads
   * the scene's brief and only the helpers it calls, drafts the scene, looks at its frames and saves it once it reads.
   * 'scene' is one agent per scene; 'chapter' one per chapter, drawing its scenes in order. Each looks at the end of
   * the scene before as it draws, so no cut is connected after. The direction and the style are written as without it.
   */
  agent?: Look2DAgent;
  direction?: string;
  /** A new try in a library look: drawn as scene graphs, from the look's graph version (it must have one). */
  graph?: boolean;
  /** A new try only: library looks to try after it, one after another, on the same scenes. */
  next?: { look: string; version: string }[];
  /**
   * A model for each part of the run: the direction, the style's helpers (or a scene graph's objects), the scenes,
   * the cuts. A part left out runs on `engine` and `model`.
   */
  models?: Partial<Record<Look2DPart, EngineSpec>>;
  engine: ShotEngine;
  model: string;
  effort?: string;
}

export interface Look2DJob {
  id: string;
  board: string;
  /** The Look2D it draws, and its name. */
  look: string;
  name: string;
  /** The library version it is drawn in, when it is a library look's. */
  library?: { look: string; version: string };
  kind: 'try' | 'produce' | 'draw' | 'connect' | 'fix' | 'restyle';
  engine: ShotEngine;
  model: string;
  started: number;
  /** Directing the video in the look, writing its style, drawing the scenes, then connecting cuts. */
  phase: 'setup' | 'direction' | 'style' | 'objects' | 'scenes' | 'connect';
  scenes: string[];
  drawing: string[];
  done: string[];
  failed: AnimaticFailure[];
  repairs: number;
  /** Library looks to be tried after this one. */
  queued?: number;
  /** The phases this run goes through, in order; `phase` is the one it is in. */
  plan: Look2DJob['phase'][];
  /** What each model call in hand is doing: by scene id, or by phase for the direction, the style and the objects. */
  live: Record<string, Look2DLive>;
  /** What has happened in it, oldest first (the latest few dozen). */
  log: Look2DLogLine[];
  /** A pause was asked for: the calls in hand finish and are saved, nothing new starts. */
  pausing?: boolean;
  /** Whether it can be paused and continued (a try, more scenes, the whole video; not a note fix or connecting cuts). */
  resumable: boolean;
  /** What it holds while it goes: another run on other scenes goes beside it (src/storyboard/look-claims.ts). */
  claim?: Look2DClaim;
  /** Spent so far, at API prices; and the tokens and the plan's meters. */
  cost?: number;
  usage?: Spend;
}

/** A model call in hand: what it is doing, how much it has thought or written in this turn, and which try it is. */
export interface Look2DLive { state: 'waiting' | 'thinking' | 'writing'; chars: number; attempt: number; since: number }
export interface Look2DLogLine { at: number; text: string; tone?: 'ok' | 'warn' | 'error' }

/**
 * A run that ended with work left, kept (on disk, with what it was asked) so it can be carried on: paused, stopped,
 * out of the engine's allowance, ended with scenes that failed, or cut off when the API process was killed.
 */
export interface Look2DPaused {
  id: string;
  board: string;
  look: string;
  name: string;
  kind: Look2DJob['kind'];
  engine: ShotEngine;
  model: string;
  started: number;
  /** When it stopped, and why. */
  at: number;
  why: 'paused' | 'stopped' | 'limit' | 'failed' | 'interrupted';
  /** The error or the limit's message, when there is one. */
  reason?: string;
  phase: Look2DJob['phase'];
  plan: Look2DJob['phase'][];
  scenes: string[];
  done: string[];
  failed: AnimaticFailure[];
  log: Look2DLogLine[];
  cost?: number;
  usage?: Spend;
}

export interface Look2DDone {
  id: string;
  board: string;
  look: string;
  kind: Look2DJob['kind'];
  finished: number;
  seconds: number;
  ok: boolean;
  drawn: number;
  failed: AnimaticFailure[];
  cost?: number;
  usage?: Spend;
  error?: string;
  /** What each agent said as it ended (Look2DRequest.agent): where it left the plan or the stills, and what it did not check. */
  notes?: { scenes: string[]; text: string }[];
}

/**
 * A look's style held in the provider's prompt cache (Claude Code keeps it an hour from the start of the last scene or
 * cut call that wrote or read it): a scene drawn in the look before `until`, on the same model and effort, reads the
 * style from the cache rather than writing it again. `tokens`: what a call read from it, once one has. `current`: the
 * look's style is still the one cached (a change to it is written again by the next call).
 */
export interface Look2DCache { look: string; engine: ShotEngine; model: string; effort?: string; until: number; tokens?: number; current: boolean }

/** `job` is the run started first; `jobs` every run going (tries run side by side); `caches` the looks whose style is cached. */
export interface Look2DStatus { job: Look2DJob | null; jobs?: Look2DJob[]; last: Look2DDone | null; paused?: Look2DPaused | null; caches?: Look2DCache[] }

/** At most this many mock frames a scene is drawn from. */
export const MAX_LOOK2D_FRAMES = 3;


export const animaticApi = {
  start: (request: AnimaticRequest) => apiFetch('/api/animatics/start', send('POST', request)).then(r => json<AnimaticJob>(r)),
  status: (board: string) => apiFetch(`/api/animatics/${encodeURIComponent(board)}/status`).then(r => json<AnimaticStatus>(r)),
  cancel: (board: string) => apiFetch('/api/animatics/cancel', send('POST', { board })).then(r => json<{ ok: boolean }>(r)),
  /** Swap in the animatic as it was before the last run; this one becomes the one to go back to. */
  restore: (board: string) => apiFetch('/api/animatics/restore', send('POST', { board })).then(r => json<StoryboardDoc>(r)),
};

/** The specialists' review of rendered 2D scenes (how they look, how clearly they explain), on any engine, saved separately from the drawings. */
export const visualReviewApi = {
  status: (name: string) => apiFetch(board(name, 'visual-review')).then(r => json<VisualReviewStatus>(r)),
  start: (name: string, request: VisualReviewRun) => apiFetch(board(name, 'visual-review'), send('POST', request)).then(r => json<{ started: boolean }>(r)),
  cancel: (name: string) => apiFetch(board(name, 'visual-review/cancel'), send('POST', {})).then(r => json<{ ok: boolean }>(r)),
};

/** The visual review of a lesson board (src/storyboard/lesson-review.ts). */
export const lessonReviewApi = {
  status: (name: string) => apiFetch(board(name, 'lesson/review')).then(r => json<import('./lesson-review.ts').LessonReviewStatus>(r)),
  start: (name: string, request: import('./lesson-review.ts').LessonReviewRun) => apiFetch(board(name, 'lesson/review'), send('POST', request)).then(r => json<{ started: boolean }>(r)),
  cancel: (name: string) => apiFetch(board(name, 'lesson/review/cancel'), send('POST', {})).then(r => json<{ ok: boolean }>(r)),
};

/** Exploring a thing's depiction or a scene's staging in a 2D look: ideas drawn side by side, one picked (src/storyboard/explore.ts). */
export const exploreApi = {
  status: (name: string) => apiFetch(board(name, 'explore')).then(r => json<import('./explore.ts').ExploreStatus>(r)),
  start: (name: string, request: import('./explore.ts').ExploreRequest) => apiFetch(board(name, 'explore'), send('POST', request)).then(r => json<import('./explore.ts').ExploreJob>(r)),
  pick: (name: string, exploration: string, option: string) => apiFetch(board(name, 'explore/pick'), send('POST', { exploration, option })).then(r => json<{ doc: StoryboardDoc; redraw: string[] }>(r)),
  cancel: (name: string) => apiFetch(board(name, 'explore/cancel'), send('POST', {})).then(r => json<{ ok: boolean }>(r)),
};

/** A chapter drawn freestyle from a brief and a look, for exploring ideas (src/storyboard/chapter-draft.ts). */
export const chapterDraftApi = {
  status: (name: string) => apiFetch(board(name, 'chapter-drafts')).then(r => json<import('./chapter-draft.ts').ChapterDraftStatus>(r)),
  start: (name: string, request: import('./chapter-draft.ts').ChapterDraftRequest) => apiFetch(board(name, 'chapter-drafts'), send('POST', request)).then(r => json<import('./chapter-draft.ts').ChapterDraftJob>(r)),
  cancel: (name: string) => apiFetch(board(name, 'chapter-drafts/cancel'), send('POST', {})).then(r => json<{ ok: boolean }>(r)),
  remove: (name: string, draft: string) => apiFetch(board(name, 'chapter-drafts/delete'), send('POST', { draft })).then(r => json<{ ok: boolean }>(r)),
};
