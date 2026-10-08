// Where a storyboard shot built in Blender lives. Its project is blender/shots/<shot>/shot.blend, with its
// simulation caches beside it (cache/), and it outlives every run: each agent run opens it, changes it and
// saves it again, and the user can open the same file in Blender. Every state worth going back to is kept as a
// version beside it (versions/v1.blend…). Its rendered takes are output, each kept in
// renders/blender/<shot>/takes/<id>/ as numbered frames plus a preview.mp4 the page plays.
//
// The whole video can also be one project, blender/sequences/<board>/sequence.blend: every scene a frame range
// on one timeline. It keeps versions the same way, and its renders are cut into each scene's takes.
import { constants } from 'node:fs';
import { copyFile, cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ShotVersion } from '../src/storyboard/api.ts';
import { BLENDER_FPS, BOARD_NAME, TAKE_ID, VERSION_ID, blenderFrames, sequenceFrames, sequenceShots, shotCues, shotName, type BlenderTake, type LookFamily, type LookKitInfo, type SequenceShot, type ShotCues, type StoryboardDoc, type TakeQuality } from '../src/storyboard/types.ts';
import { RENDERS_DIR, DATA_ROOT } from './scene-store.ts';

export const BLENDER_SHOTS_DIR = path.join(DATA_ROOT, 'blender', 'shots');
export const BLENDER_SEQUENCES_DIR = path.join(DATA_ROOT, 'blender', 'sequences');
export const TAKES_DIR = path.join(RENDERS_DIR, 'blender');
const SHOT_NAME = /^[a-z0-9][a-z0-9_-]{0,63}$/;

/** The storyboard's say over a shot's .blend: which file, and the length, rate and frame it renders at. */
export interface ShotSetup {
  path: string;
  name: string;
  fps: number;
  frames: number;
  width: number;
  height: number;
  /** Start the shot over instead of opening what is saved. */
  fresh?: boolean;
  /** The file is the whole video: each scene's frame range on its timeline, marked there on every open, with its named moments. */
  shots?: (SequenceShot & { cues?: ShotCues })[];
  /** A single shot's named moments (beats, sound effects, type) as frames of its file, for the library's shot(). */
  cues?: ShotCues;
  /** A look test: each of `shots` is a still, one frame of the file, built without motion. */
  still?: boolean;
  /** The look's family: a stylised one adds its recipes to the guide. */
  family?: LookFamily;
  /** How the output is rendered: blender_view previews with this engine, and a detail is at this size. */
  output?: { engine: string; width: number; height: number };
  /** A look kit loaded into the file on open, when it is not in it yet (the bridge marks the scene). */
  kit?: { id: string; path: string; info: LookKitInfo };
  /** A sequence built from source: the folder of its files (the look's layers, the world, a file per shot). */
  src?: string;
}

/** The environment variable that puts the Blender MCP server in shot mode, as JSON ShotSetup. */
export const SHOT_ENV = 'CS_MOTION_BLENDER_SHOT';

function checked(name: string) {
  if (!SHOT_NAME.test(name)) throw Object.assign(new Error(`Invalid shot name "${name}".`), { status: 400 });
  return name;
}

export const shotDir = (name: string) => path.join(BLENDER_SHOTS_DIR, checked(name));
export const shotFile = (name: string) => path.join(shotDir(name), 'shot.blend');
export const takeDir = (name: string, quality: TakeQuality) => path.join(TAKES_DIR, checked(name), quality);
/** Where a take's frames are: its own folder, or its quality's for a take from before every take was kept. */
export function takeFolder(name: string, take: Pick<BlenderTake, 'id' | 'quality'>) {
  if (!take.id) return takeDir(name, take.quality);
  if (!TAKE_ID.test(take.id)) throw Object.assign(new Error(`Invalid take "${take.id}".`), { status: 400 });
  return path.join(TAKES_DIR, checked(name), 'takes', take.id);
}

export const sequenceDir = (board: string) => {
  if (!BOARD_NAME.test(board)) throw Object.assign(new Error(`Invalid storyboard name "${board}".`), { status: 400 });
  return path.join(BLENDER_SEQUENCES_DIR, board);
};
export const sequenceFile = (board: string) => path.join(sequenceDir(board), 'sequence.blend');
/** The source a sequence is built from: surface.py, form.py, motion.py, lib.py, world.py and shots/NN-<id>.py. */
export const sequenceSource = (board: string) => path.join(sequenceDir(board), 'src');
/** Whether a source folder has its world: what makes a project built from source. */
export const srcHasWorld = (src: string) => stat(path.join(src, 'world.py')).then(() => true, () => false);
/** Whether a sequence is built from source (a sequence built before sources is not). */
export const builtFromSource = (board: string) => srcHasWorld(sequenceSource(board));

/** The shots of a source folder that have a file, by number. */
export async function srcShots(src: string): Promise<Set<number>> {
  const names = await readdir(path.join(src, 'shots')).catch(() => [] as string[]);
  return new Set(names.flatMap(n => /^\d{2,3}-.*\.py$/.test(n) ? [Number(n.slice(0, n.indexOf('-')))] : []));
}
export const sourceShots = (board: string) => srcShots(sequenceSource(board));

/**
 * The session a build from source is in, kept in its folder until the session ends. One cut off (the run stopped,
 * or the process running it) leaves it behind with its shots half written: the next build does them again.
 */
export interface SourceSession { kind: string; title: string; indices?: number[]; started: number }
const sessionFile = (src: string) => path.join(src, '.session.json');
export async function markSession(src: string, session: SourceSession) {
  await mkdir(src, { recursive: true });
  await writeFile(sessionFile(src), JSON.stringify(session));
}
export const clearSession = (src: string) => rm(sessionFile(src), { force: true });
export const cutSession = (src: string): Promise<SourceSession | null> => readFile(sessionFile(src), 'utf8').then(t => JSON.parse(t) as SourceSession, () => null);

/** A Blender project: a storyboard shot's, by its shot name, or a storyboard's whole-video sequence. */
export type BlenderProject = string | { sequence: string };
const locate = (project: BlenderProject) => typeof project === 'string'
  ? { dir: shotDir(project), file: shotFile(project) }
  : { dir: sequenceDir(project.sequence), file: sequenceFile(project.sequence) };

export function shotSetup(doc: StoryboardDoc, index: number, fresh = false): ShotSetup {
  const name = shotName(doc, index);
  return { path: shotFile(name), name, fps: BLENDER_FPS, frames: blenderFrames(doc.scenes[index]), width: 1920, height: 1080, cues: shotCues(doc.scenes[index]), ...(fresh && { fresh }) };
}

/** The whole video as one .blend: its frames are every scene's, end to end. */
export function sequenceSetup(doc: StoryboardDoc, fresh = false): ShotSetup {
  return { path: sequenceFile(doc.id), name: doc.id, fps: BLENDER_FPS, frames: sequenceFrames(doc), width: 1920, height: 1080,
    shots: sequenceShots(doc).map((s, i) => ({ ...s, cues: shotCues(doc.scenes[i], s.start) })), ...(fresh && { fresh }) };
}

/** The project's .blend as it is on disk: whether there is one, and when it was last saved. */
export async function shotFileInfo(project: BlenderProject): Promise<{ exists: boolean; modified?: number; bytes?: number }> {
  const info = await stat(locate(project).file).catch(() => null);
  return info ? { exists: true, modified: info.mtimeMs, bytes: info.size } : { exists: false };
}


// ---- versions: every state of the .blend worth going back to ----

const versionsDir = (project: BlenderProject) => path.join(locate(project).dir, 'versions');
/** A sequence version's source files, beside its .blend. */
const sourceVersion = (project: { sequence: string }, id: string) => path.join(versionsDir(project), `${id}.src`);
export const versionFile = (project: BlenderProject, id: string) => {
  if (!VERSION_ID.test(id)) throw Object.assign(new Error(`Invalid version "${id}".`), { status: 400 });
  return path.join(versionsDir(project), `${id}.blend`);
};

interface Manifest {
  versions: ShotVersion[];
  /** The version the working file was when it was last saved as one or restored, and its mtime then. */
  working?: { version: string; mtime: number };
}

async function readManifest(project: BlenderProject): Promise<Manifest> {
  try { return JSON.parse(await readFile(path.join(versionsDir(project), 'versions.json'), 'utf8')) as Manifest; }
  catch { return { versions: [] }; }
}

async function writeManifest(project: BlenderProject, manifest: Manifest) {
  const file = path.join(versionsDir(project), 'versions.json'), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(versionsDir(project), { recursive: true });
  await writeFile(tmp, `${JSON.stringify(manifest, null, 2)}\n`);
  await rename(tmp, file);
}

/** Changes to one project's versions run one after another: a run ending and a render starting can meet. */
const queues = new Map<string, Promise<unknown>>();
function serial<T>(project: BlenderProject, work: () => Promise<T>): Promise<T> {
  const key = locate(project).dir;
  const run = (queues.get(key) ?? Promise.resolve()).catch(() => undefined).then(work);
  queues.set(key, run);
  return run;
}

const mtimeOf = (project: BlenderProject) => stat(locate(project).file).then(s => s.mtimeMs, () => null);
const isWorking = (m: Manifest, mtime: number | null) => !!m.working && mtime !== null && Math.abs(m.working.mtime - mtime) < 1;

/** A copy that costs no space until one of them changes, where the disk can clone (APFS); a plain copy otherwise. */
const clone = (from: string, to: string) => copyFile(from, to, constants.COPYFILE_FICLONE);

/** The saved versions, newest first, and which one the working file is (null: changed since, or never saved). */
export async function shotVersions(project: BlenderProject): Promise<{ versions: ShotVersion[]; working: string | null }> {
  const [m, mtime] = await Promise.all([readManifest(project), mtimeOf(project)]);
  return { versions: m.versions, working: isWorking(m, mtime) ? m.working!.version : null };
}

async function snapshot(project: BlenderProject, m: Manifest, what: Pick<ShotVersion, 'label' | 'kind' | 'run'>): Promise<ShotVersion> {
  const n = m.versions.reduce((max, v) => Math.max(max, Number(v.id.slice(1))), 0) + 1, id = `v${n}`, file = locate(project).file;
  await mkdir(versionsDir(project), { recursive: true });
  await clone(file, versionFile(project, id));
  // A sequence built from source keeps its source with the file: the two are one version.
  if (typeof project !== 'string' && await builtFromSource(project.sequence)) {
    await cp(sequenceSource(project.sequence), sourceVersion(project, id), { recursive: true });
  }
  const info = await stat(file);
  const version: ShotVersion = { id, at: Date.now(), label: what.label.trim().slice(0, 200) || id, kind: what.kind, ...(what.run !== undefined && { run: what.run }), bytes: info.size };
  await writeManifest(project, { versions: [version, ...m.versions], working: { version: id, mtime: info.mtimeMs } });
  return version;
}

/** Save the working file as a new version, whether or not it changed: what a run left, or a version asked for. */
export function saveVersion(project: BlenderProject, what: Pick<ShotVersion, 'label' | 'kind' | 'run'>): Promise<ShotVersion | null> {
  return serial(project, async () => (await mtimeOf(project)) === null ? null : snapshot(project, await readManifest(project), what));
}

/**
 * The version the working file is, saving it as one first when it has changed since the last: before a run,
 * a render or a restore, so whatever the user did by hand in Blender is never lost. Null when there is no file.
 */
export function ensureVersion(project: BlenderProject, label = 'Changed outside a run (edits in Blender)'): Promise<string | null> {
  return serial(project, async () => {
    const [m, mtime] = await Promise.all([readManifest(project), mtimeOf(project)]);
    if (mtime === null) return null;
    if (isWorking(m, mtime)) return m.working!.version;
    const first = typeof project === 'string' ? 'The shot as it was before versions were kept' : 'The sequence as it was before versions were kept';
    return (await snapshot(project, m, { label: m.versions.length ? label : first, kind: 'edits' })).id;
  });
}

const what = (project: BlenderProject) => typeof project === 'string' ? 'this shot' : 'the sequence';

/** Make a version the working file again. The caller saves what is there first (ensureVersion). */
export function restoreVersion(project: BlenderProject, id: string): Promise<ShotVersion> {
  return serial(project, async () => {
    const m = await readManifest(project), version = m.versions.find(v => v.id === id), file = locate(project).file;
    if (!version) throw Object.assign(new Error(`There is no version ${id} of ${what(project)}.`), { status: 404 });
    // Through a temporary file, so Blender never sees half a file.
    const tmp = `${file}.restoring`;
    await clone(versionFile(project, id), tmp);
    await rename(tmp, file);
    if (typeof project !== 'string' && await stat(sourceVersion(project, id)).then(() => true, () => false)) {
      const src = sequenceSource(project.sequence);
      await rm(src, { recursive: true, force: true });
      await cp(sourceVersion(project, id), src, { recursive: true });
    }
    await writeManifest(project, { ...m, working: { version: id, mtime: (await stat(file)).mtimeMs } });
    return version;
  });
}

export function deleteVersion(project: BlenderProject, id: string): Promise<void> {
  return serial(project, async () => {
    const m = await readManifest(project);
    if (!m.versions.some(v => v.id === id)) throw Object.assign(new Error(`There is no version ${id} of ${what(project)}.`), { status: 404 });
    await rm(versionFile(project, id), { force: true });
    if (typeof project !== 'string') await rm(sourceVersion(project, id), { recursive: true, force: true });
    await writeManifest(project, { ...m, versions: m.versions.filter(v => v.id !== id), ...(m.working?.version === id ? { working: undefined } : {}) });
  });
}
