// WebGL rerenders on disk, one file each, beside what they rerender: a look version's under
// library/looks/<look>/<version>/webgl/, a storyboard 2D look's under storyboards/webgl/<board>/<look>/. A rerender
// only ever adds a file; deleting a file is the creator's action (or deleting what it belongs to).
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { LIBRARY_LOOK_ID, LOOK_VERSION_ID } from '../src/looks/library.ts';
import { sourceKey, type WebglRender, type WebglSource } from '../src/look-renderer/renders.ts';
import { BOARD_NAME, LOOK_ID } from '../src/storyboard/types.ts';
import { LIBRARY_DIR } from './look-library-store.ts';
import { STORYBOARDS_DIR } from './storyboard-store.ts';

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const RENDER_ID = /^w[a-z0-9]{4,24}$/;

/** A board's rerenders, every 2D look's. */
export const boardWebglDir = (board: string) => path.join(STORYBOARDS_DIR, 'webgl', board);

export function webglDir(s: WebglSource): string {
  if (s.kind === 'library') {
    if (!LIBRARY_LOOK_ID.test(s.look) || !LOOK_VERSION_ID.test(s.version)) throw fail(400, `Invalid look version "${s.look}/${s.version}".`);
    return path.join(LIBRARY_DIR, s.look, s.version, 'webgl');
  }
  if (!BOARD_NAME.test(s.board) || !LOOK_ID.test(s.look)) throw fail(400, `Invalid 2D look "${s.board}/${s.look}".`);
  return path.join(boardWebglDir(s.board), s.look);
}

/** The source a query names, as sourceKey wrote it. */
export function parseSource(key: unknown): WebglSource {
  const parts = typeof key === 'string' ? key.split('/') : [];
  const s: WebglSource | null = parts.length === 3 && parts[0] === 'library' ? { kind: 'library', look: parts[1], version: parts[2] }
    : parts.length === 3 && parts[0] === 'board' ? { kind: 'board', board: parts[1], look: parts[2] } : null;
  if (!s) throw fail(400, 'source must be library/<look>/<version> or board/<board>/<look>.');
  webglDir(s);
  return s;
}

/** A source sent as an object, checked the same way. */
export const sourceOf = (v: unknown): WebglSource => parseSource(v && typeof v === 'object' ? sourceKey(v as WebglSource) : v);

const fileOf = (s: WebglSource, id: string) => {
  if (!RENDER_ID.test(id)) throw fail(400, `Invalid rerender "${id}".`);
  return path.join(webglDir(s), `${id}.json`);
};

export const newRenderId = () => `w${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Every rerender of a source, newest first. A file that does not read is skipped, never removed. */
export async function listRenders(s: WebglSource): Promise<WebglRender[]> {
  const dir = webglDir(s);
  const names = (await readdir(dir).catch(() => [] as string[])).filter(f => f.endsWith('.json'));
  const all = await Promise.all(names.map(f => readFile(path.join(dir, f), 'utf8').then(t => JSON.parse(t) as WebglRender).catch(() => null)));
  return all.filter((r): r is WebglRender => !!r).sort((a, b) => b.n - a.n || b.at - a.at);
}

export async function readRender(s: WebglSource, id: string): Promise<WebglRender> {
  try { return JSON.parse(await readFile(fileOf(s, id), 'utf8')) as WebglRender; }
  catch (e) { throw (e as NodeJS.ErrnoException).code === 'ENOENT' ? fail(404, 'That rerender is gone.') : e; }
}

/** Atomic, so the page polling never reads half a file. */
export async function writeRender(r: WebglRender) {
  const file = fileOf(r.source, r.id), tmp = `${file}.${process.pid}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(tmp, `${JSON.stringify(r, null, 1)}\n`);
  await rename(tmp, file);
}

export async function deleteRender(s: WebglSource, id: string) {
  await rm(fileOf(s, id), { force: true });
}

/** Everything rerendered from a source, when the creator deletes the source itself. */
export async function deleteRenders(s: WebglSource) {
  await rm(webglDir(s), { recursive: true, force: true });
}
