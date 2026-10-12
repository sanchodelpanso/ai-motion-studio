// The look library on disk: library/looks/<id>.json, one file per look with all its versions. Reference pictures
// stay in scenes/refs/ where every board's are, so a version's pictures go to a board as they are.
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { LIBRARY_LOOK_ID, LOOK_VERSION_ID, type LibraryLook, type LibraryLookSummary, type LookVersion } from '../src/looks/library.ts';
import { DATA_ROOT } from './scene-store.ts';

export const LIBRARY_DIR = path.join(DATA_ROOT, 'library', 'looks');
export const LIBRARY_RENDERS_DIR = path.join(DATA_ROOT, 'renders', 'library');

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

export function libraryLookPath(id: string) {
  if (!LIBRARY_LOOK_ID.test(id)) throw fail(400, `Invalid look "${id}".`);
  return path.join(LIBRARY_DIR, `${id}.json`);
}

export async function readLibraryLook(id: string): Promise<LibraryLook> {
  try { return JSON.parse(await readFile(libraryLookPath(id), 'utf8')) as LibraryLook; }
  catch (e) { throw (e as NodeJS.ErrnoException).code === 'ENOENT' ? fail(404, `No look "${id}" in the library.`) : e; }
}

/** Every look in full, for what reads across the library (what its showcases already show). */
export async function readLibraryLooks(): Promise<LibraryLook[]> {
  const names = (await readdir(LIBRARY_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json'));
  return (await Promise.all(names.map(f => readLibraryLook(f.slice(0, -5)).catch(() => null)))).filter((l): l is LibraryLook => !!l);
}

/**
 * The renders a version names that are on disk. Renders are not checked in, so a look can arrive without its 3D
 * files: previewing those would show nothing, where its 2D drawing can show instead.
 */
const onDisk = (files: string[]) => files.filter(f => existsSync(path.join(DATA_ROOT, f)));

export async function listLibraryLooks(): Promise<LibraryLookSummary[]> {
  const names = (await readdir(LIBRARY_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json'));
  const looks = await Promise.all(names.map(f => readLibraryLook(f.slice(0, -5)).catch(() => null)));
  return looks.filter((l): l is LibraryLook => !!l).sort((a, b) => b.at - a.at).map(l => {
    const shown = l.versions.find(v => v.id === l.current) ?? l.versions[0];
    const built = shown?.blender?.ok ? shown : l.versions.find(v => v.blender?.ok);
    return {
      id: l.id, name: l.name, at: l.at, versions: l.versions.length, ...(l.current && { current: l.current }), refs: shown?.refs.slice(0, 4) ?? [],
      version: shown?.id ?? 'v1', stills: onDisk(Object.values(built?.blender?.stills ?? {})).slice(0, 4), loops: onDisk(Object.values(built?.blender?.loops ?? {})).slice(0, 4),
      drawn: Object.keys(shown?.sketch?.scenes ?? {}).length, ...(shown?.sketch && { drawnAt: shown.sketch.at }),
    };
  });
}

async function write(look: LibraryLook) {
  const file = libraryLookPath(look.id), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(LIBRARY_DIR, { recursive: true });
  await writeFile(tmp, `${JSON.stringify(look, null, 2)}\n`);
  await rename(tmp, file);
}

// One change at a time per look: a run saving drawn applications and the page editing never lose each other's work.
const queues = new Map<string, Promise<unknown>>();

export function updateLibraryLook(id: string, change: (look: LibraryLook) => LibraryLook): Promise<LibraryLook> {
  const next = (queues.get(id) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const look = change(await readLibraryLook(id));
    await write(look);
    return look;
  });
  queues.set(id, next);
  return next;
}

export async function createLibraryLook(name: string, notes: string, refs: string[]): Promise<LibraryLook> {
  const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'look';
  const taken = new Set((await readdir(LIBRARY_DIR).catch(() => [] as string[])).map(f => f.replace(/\.json$/, '')));
  let id = base.length < 2 ? `${base}-look` : base;
  for (let k = 2; taken.has(id); k++) id = `${base}-${k}`;
  const at = Date.now();
  const look: LibraryLook = { id, name, at, versions: [{ id: 'v1', at, notes, refs, applications: [] }] };
  await write(look);
  return look;
}

/** A look gone, with its 3D showcases and their renders. */
export async function deleteLibraryLook(id: string) {
  await rm(libraryLookPath(id), { force: true });
  await rm(path.join(LIBRARY_DIR, id), { recursive: true, force: true });
  await rm(path.join(LIBRARY_RENDERS_DIR, id), { recursive: true, force: true });
}

/** A version's 3D showcase: its source and .blend, and where its stills and loops are rendered. */
export function showcaseDir(look: string, version: string) {
  libraryLookPath(look);
  if (!LOOK_VERSION_ID.test(version)) throw fail(400, `Invalid version "${version}".`);
  return path.join(LIBRARY_DIR, look, version);
}
export const showcaseSource = (look: string, version: string) => path.join(showcaseDir(look, version), 'src');
export const showcaseFile = (look: string, version: string) => path.join(showcaseDir(look, version), 'showcase.blend');
export const showcaseRenders = (look: string, version: string) => path.join(LIBRARY_RENDERS_DIR, look, version);

/** A version of a look, or a 404. */
export function versionOf(look: LibraryLook, id: string): LookVersion {
  const v = LOOK_VERSION_ID.test(id) ? look.versions.find(x => x.id === id) : undefined;
  if (!v) throw fail(404, `The look "${look.name}" has no version ${id}.`);
  return v;
}

/** The next version's id: one past the highest. */
export const nextVersionId = (look: LibraryLook) => `v${look.versions.reduce((n, v) => Math.max(n, Number(v.id.slice(1))), 0) + 1}`;

/**
 * A new draft made from `from`: its words, pictures, parts and applications, carrying the director's ask and
 * notes on applications. Drawing it revises the showcase of `from` rather than starting it over.
 */
export function branchVersion(look: LibraryLook, from: LookVersion, o: { ask?: string; notes?: Record<string, string>; keepSketch?: boolean } = {}): { look: LibraryLook; version: LookVersion } {
  const version: LookVersion = {
    id: nextVersionId(look), at: Date.now(), from: from.id, ...(o.ask?.trim() && { ask: o.ask.trim() }),
    notes: from.notes, refs: [...from.refs], ...(from.spec && { spec: from.spec }), ...(from.deck && { deck: from.deck }), ...(from.board && { board: from.board }),
    applications: from.applications.map(({ note: _, ...a }) => ({ ...a, ...(o.notes?.[a.id]?.trim() && { note: o.notes[a.id].trim() }) })),
    // A change made in 3D leaves the 2D drawing as it was.
    ...(o.keepSketch && from.sketch && { sketch: from.sketch }),
  };
  return { look: { ...look, versions: [version, ...look.versions] }, version };
}
