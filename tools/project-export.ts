// A storyboard as one project file to take to another computer (or another copy of the app) and open there: a zip of
// everything made for it, laid out as the data folder lays it out, with cs-motion-project.json at its head saying
// what it is. Importing it writes each file back where it came from, under this computer's data folder.
//
// What goes in, by part (the board part always; the others when asked for):
//   board   the storyboard, its motion graph (takes, components, code, history, 3D stills, ops log), revision log,
//           sources, WebGL rerenders, asset pictures, stills, component sheets, reviews, Shorts, the chat's decisions;
//           and what it uses that other boards share: the library looks it names and the reference pictures
//           (scenes/refs/) and other boards' asset pictures any of its files point at
//   voice   its voice-over (and dubs), music and sound effects
//   chats   its chats with the agent: their transcripts, pictures and sketches
//   blender its Blender shots, sequence, look tests and their renders
// Exported videos (renders/video) stay out: they are named by the label typed when exporting, not by the board, and
// download from the Export panel.
//
// On import the board's own files replace what this computer has of the parts the project carries (a board that
// is already here is replaced only when asked). Shared things are added, never replaced: a reference picture that
// is here already stays, and a library look that is here already gains the versions it lacks and keeps its own.
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, open, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { Readable, type Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { LIBRARY_LOOK_ID, type LibraryLook } from '../src/looks/library.ts';
import { BOARD_NAME, shotName, type StoryboardDoc } from '../src/storyboard/types.ts';
import { BLENDER_SHOTS_DIR, TAKES_DIR, sequenceDir } from './blender-shot-store.ts';
import { LOOKS_DIR, LOOK_RENDERS_DIR } from './look-test.ts';
import { LIBRARY_DIR } from './look-library-store.ts';
import { DATA_ROOT, RENDERS_DIR, ROOT, SCENES_DIR } from './paths.ts';
import { STORYBOARDS_DIR } from './storyboard-store.ts';
import { fail } from './http.ts';

export const PROJECT_FORMAT = 'cs-motion-project';
export const PROJECT_VERSION = 1;
const MANIFEST = 'cs-motion-project.json';

export const PROJECT_PARTS = ['board', 'voice', 'chats', 'blender'] as const;
export type ProjectPart = typeof PROJECT_PARTS[number];
/** What a file is to the board: its own, or shared with other boards (a reference picture, a library look). */
type Kind = 'own' | 'ref' | 'look' | 'look3d';

interface ProjectFile {
  /** Where it sits in the zip and, from the data folder (or the code, for a 3D look), on disk: POSIX separators. */
  rel: string; abs: string; bytes: number; part: ProjectPart; kind: Kind;
}
export interface ProjectManifest {
  format: typeof PROJECT_FORMAT; version: number; board: string; title: string; exported: string;
  parts: ProjectPart[]; files: number; bytes: number;
}
export interface ProjectSummary {
  board: string; title: string;
  parts: { id: ProjectPart; files: number; bytes: number }[];
}
export interface ProjectImported {
  board: string; title: string; replaced: boolean; written: number;
  /** Shared files left as this computer has them, and why. */
  kept: { file: string; why: string }[];
}

/** fflate writes no ZIP64: a project stays under 4 GiB and 65,535 files. */
const MAX_ZIP_BYTES = 4 * 1024 ** 3 - 64 * 1024 ** 2;
const MAX_ENTRIES = 65_000;
/** Kinds of file that are compressed already: stored as they are. */
const STORED = /\.(png|jpe?g|webp|gif|avif|mp4|mov|webm|m4a|mp3|aac|ogg|opus|flac|zip|gz|blend|exr|glb|woff2?)$/i;
const JUNK = (name: string) => name === '.DS_Store' || name.endsWith('.tmp') || name.endsWith('.import-tmp');
/** A file the board names as a reference picture: "refs/<file>" anywhere in its text. */
const REF = /(?:^|[^A-Za-z0-9_.-])refs\/([A-Za-z0-9][A-Za-z0-9._-]{0,200}\.(?:png|jpe?g|webp|gif|avif|svg|mp4|webm))/g;
/** A picture of another board's assets it reuses: "assets/<board>/<file>" (a callback, or the chat's copy_assets). */
const ASSET = /(?:^|[^A-Za-z0-9_.-])(?:scenes\/)?assets\/([a-z0-9][a-z0-9_-]{0,47})\/([A-Za-z0-9_.@-][A-Za-z0-9_.@/-]{0,300})/g;
/** A library look it names. */
const LOOK = /"library"\s*:\s*"([a-z0-9][a-z0-9-]{1,47})"/g;
const MAX_SCAN_BYTES = 300 * 1024 ** 2;
const posix = (p: string) => p.split(path.sep).join('/');
const fromData = (abs: string) => posix(path.relative(DATA_ROOT, abs));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out: string[] = [];
  for (const e of entries) {
    if (JUNK(e.name)) continue;
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await filesUnder(abs));
    else if (e.isFile()) out.push(abs);
  }
  return out;
}

/** The shots named after the board (as deleting it reads them): a shot that goes by another name is not its. */
function shotsOf(doc: StoryboardDoc | null, board: string) {
  return doc ? [...new Set(doc.scenes.map((_, i) => shotName(doc, i)).filter(n => n.startsWith(`${board}-`) && !n.includes('/') && !n.includes('..')))] : [];
}

/** The board's own folders and files by part, as absolute paths (folders taken whole). */
function ownPlaces(board: string, doc: StoryboardDoc | null): Record<ProjectPart, string[]> {
  const motion = path.join(STORYBOARDS_DIR, 'motion');
  const shots = shotsOf(doc, board);
  return {
    board: [
      path.join(STORYBOARDS_DIR, `${board}.json`), path.join(motion, `${board}.json`), path.join(motion, `${board}.ops.jsonl`), path.join(motion, `${board}.produce.json`),
      path.join(motion, board), path.join(STORYBOARDS_DIR, 'revisions', `${board}.json`), path.join(STORYBOARDS_DIR, 'sources', board), path.join(STORYBOARDS_DIR, 'webgl', board),
      path.join(SCENES_DIR, 'assets', board), path.join(RENDERS_DIR, 'stills', board), path.join(RENDERS_DIR, 'mg-components', board), path.join(RENDERS_DIR, 'review', board),
      path.join(RENDERS_DIR, 'shorts', board), path.join(RENDERS_DIR, 'chats', board, 'decisions.json'),
    ],
    voice: [path.join(RENDERS_DIR, 'voice', board), path.join(RENDERS_DIR, 'sound', board)],
    chats: [path.join(RENDERS_DIR, 'chats', board)],
    blender: [sequenceDir(board), path.join(LOOKS_DIR, board), path.join(LOOK_RENDERS_DIR, board), ...shots.flatMap(s => [path.join(BLENDER_SHOTS_DIR, s), path.join(TAKES_DIR, s), path.join(RENDERS_DIR, s)])],
  };
}

async function readDoc(board: string): Promise<StoryboardDoc | null> {
  return JSON.parse(await readFile(path.join(STORYBOARDS_DIR, `${board}.json`), 'utf8').catch(() => 'null')) as StoryboardDoc | null;
}

/** Every file of the board in the parts asked for, with the shared files they point at. */
async function projectFiles(board: string, parts: ReadonlySet<ProjectPart>): Promise<{ doc: StoryboardDoc; files: ProjectFile[] }> {
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  const doc = await readDoc(board);
  if (!doc) throw fail(404, `No storyboard "${board}".`);
  const places = ownPlaces(board, doc), files: ProjectFile[] = [], seen = new Set<string>();
  const add = async (abs: string, part: ProjectPart, kind: Kind, rel = fromData(abs)) => {
    if (seen.has(rel)) return;
    const info = await stat(abs).catch(() => null);
    if (!info?.isFile()) return;
    seen.add(rel);
    files.push({ rel, abs, bytes: info.size, part, kind });
  };
  for (const part of PROJECT_PARTS) {
    if (!parts.has(part)) continue;
    for (const place of places[part]) {
      const info = await stat(place).catch(() => null);
      if (info?.isDirectory()) for (const f of await filesUnder(place)) await add(f, part, 'own');
      else if (info?.isFile()) await add(place, part, 'own');
    }
  }
  // What the board's text points at that other boards share: reference pictures and library looks.
  const refs = new Set<string>(), looks = new Set<string>(), borrowed = new Set<string>();
  const scan = (text: string, withLooks: boolean) => {
    for (const m of text.matchAll(REF)) refs.add(m[1]);
    for (const m of text.matchAll(ASSET)) if (m[1] !== board && !m[2].split('/').some(s => !s || s === '.' || s === '..')) borrowed.add(`${m[1]}/${m[2].replace(/[.]+$/, '')}`);
    if (withLooks) for (const m of text.matchAll(LOOK)) looks.add(m[1]);
  };
  for (const f of [...files]) {
    if (!/\.(json|jsonl|js)$/.test(f.rel) || f.bytes > MAX_SCAN_BYTES) continue;
    // the board's looks are named by the storyboard and its motion graph; refs by anything
    scan(await readFile(f.abs, 'utf8'), /^storyboards\/(motion\/)?[^/]+\.json$/.test(f.rel));
  }
  for (const id of looks) {
    if (!LIBRARY_LOOK_ID.test(id)) continue;
    const json = path.join(LIBRARY_DIR, `${id}.json`), look3d = path.join(ROOT, 'library', 'looks3d', id);
    if (existsSync(json)) {
      await add(json, 'board', 'look', `library/looks/${id}.json`);
      scan(await readFile(json, 'utf8'), false);
      for (const f of await filesUnder(path.join(LIBRARY_DIR, id))) await add(f, 'board', 'look', `library/looks/${posix(path.relative(LIBRARY_DIR, f))}`);
    } else if (existsSync(look3d)) {
      for (const f of await filesUnder(look3d)) await add(f, 'board', 'look3d', `library/looks3d/${id}/${posix(path.relative(look3d, f))}`);
    }
  }
  for (const name of refs) await add(path.join(SCENES_DIR, 'refs', name), 'board', 'ref', `scenes/refs/${name}`);
  // another board's pictures go as shared files: added on import where missing, never over that board's own
  for (const rel of borrowed) await add(path.join(SCENES_DIR, 'assets', ...rel.split('/')), 'board', 'ref', `scenes/assets/${rel}`);
  return { doc, files };
}

/** What each part of a board's project holds: its files and their size before compression. */
export async function projectSummary(board: string): Promise<ProjectSummary> {
  const { doc, files } = await projectFiles(board, new Set(PROJECT_PARTS));
  return {
    board, title: doc.title,
    parts: PROJECT_PARTS.map(id => { const of = files.filter(f => f.part === id); return { id, files: of.length, bytes: of.reduce((s, f) => s + f.bytes, 0) }; }),
  };
}

/** Checks a project can be written before anything is sent: says what it will be. */
export async function prepareProject(board: string, parts: ProjectPart[]) {
  const asked = new Set<ProjectPart>(['board', ...parts]);
  const { doc, files } = await projectFiles(board, asked);
  const bytes = files.reduce((s, f) => s + f.bytes, 0);
  if (bytes > MAX_ZIP_BYTES) throw fail(413, `The project would be ${(bytes / 1024 ** 3).toFixed(1)} GB: a project file holds at most 4 GB. Leave out a part (voice-over, chats or Blender).`);
  if (files.length > MAX_ENTRIES) throw fail(413, `The project has ${files.length} files: a project file holds at most ${MAX_ENTRIES}. Leave out a part.`);
  const manifest: ProjectManifest = {
    format: PROJECT_FORMAT, version: PROJECT_VERSION, board, title: doc.title, exported: new Date().toISOString(),
    parts: PROJECT_PARTS.filter(p => asked.has(p)), files: files.length, bytes,
  };
  return { manifest, files };
}

/** Streams the project zip into `out` (an HTTP response), minding its pace; ends it. */
export async function writeProject(project: Awaited<ReturnType<typeof prepareProject>>, out: Writable) {
  let failed: Error | null = null, waiting = false;
  const zip = new Zip((err, chunk, final) => {
    if (err) { failed = err; return; }
    if (!out.write(chunk)) waiting = true;
    if (final) out.end();
  });
  // a download cancelled half way closes the response: no drain comes then
  const drain = async () => {
    if (waiting && !out.destroyed) { waiting = false; await Promise.race([once(out, 'drain'), once(out, 'close')]); }
    if (failed) throw failed;
    if (out.destroyed) throw new Error('The download was cancelled.');
  };
  const manifest = new ZipDeflate(MANIFEST, { level: 6 });
  zip.add(manifest);
  manifest.push(Buffer.from(JSON.stringify(project.manifest, null, 2)), true);
  for (const f of project.files) {
    const entry = STORED.test(f.rel) ? new ZipPassThrough(f.rel) : new ZipDeflate(f.rel, { level: 6 });
    entry.mtime = (await stat(f.abs).catch(() => null))?.mtime ?? new Date();
    zip.add(entry);
    // a file that changed size while it was read is taken as it was read
    for await (const chunk of createReadStream(f.abs)) { entry.push(chunk as Buffer); await drain(); }
    entry.push(new Uint8Array(0), true);
    await drain();
  }
  zip.end();
  await drain();
}

// ——— Import ———

/** Uploads kept for a moment, when the board is here already and the creator is asked whether to replace it. */
const UPLOADS_DIR = path.join(RENDERS_DIR, 'project-import');
const UPLOAD_ID = /^[a-z0-9]{8,32}$/;
const UPLOAD_TTL_MS = 60 * 60 * 1000;

/** Saves an upload to disk as it arrives (a project can be far bigger than memory should hold); returns its id. */
export async function saveUpload(body: Readable): Promise<string> {
  await mkdir(UPLOADS_DIR, { recursive: true });
  // uploads left from an hour ago go
  for (const f of await readdir(UPLOADS_DIR).catch(() => [] as string[])) {
    const p = path.join(UPLOADS_DIR, f), info = await stat(p).catch(() => null);
    if (info && Date.now() - info.mtimeMs > UPLOAD_TTL_MS) await rm(p, { force: true });
  }
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, file = path.join(UPLOADS_DIR, `${id}.zip`);
  let bytes = 0;
  body.on('data', (c: Buffer) => { bytes += c.length; if (bytes > MAX_ZIP_BYTES + 64 * 1024 ** 2) body.destroy(fail(413, 'A project file is at most 4 GB.')); });
  try { await pipeline(body, createWriteStream(file)); }
  catch (e) { await rm(file, { force: true }); throw e; }
  return id;
}
const uploadFile = (id: string) => {
  if (!UPLOAD_ID.test(id)) throw fail(400, 'Invalid upload.');
  const file = path.join(UPLOADS_DIR, `${id}.zip`);
  if (!existsSync(file)) throw fail(404, 'The uploaded project has gone (uploads are kept for an hour): import it again.');
  return file;
};
export const dropUpload = (id: string) => rm(path.join(UPLOADS_DIR, `${UPLOAD_ID.test(id) ? id : 'x'}.zip`), { force: true });

interface Entry { name: string; method: number; crc: number; compressed: number; size: number; offset: number }

/** The zip's table of contents (its central directory): the sizes and checks a streamed zip has only there. */
async function entriesOf(file: string): Promise<Entry[]> {
  const fh = await open(file, 'r');
  try {
    const { size } = await fh.stat(), tail = Math.min(size, 65_557), buf = Buffer.alloc(tail);
    await fh.read(buf, 0, tail, size - tail);
    let end = -1;
    for (let i = tail - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { end = i; break; }
    if (end < 0) throw fail(400, 'Not a project file: it is not a zip.');
    const count = buf.readUInt16LE(end + 10), dirBytes = buf.readUInt32LE(end + 12), dirAt = buf.readUInt32LE(end + 16);
    if (count === 0xffff || dirAt === 0xffffffff) throw fail(400, 'This zip is in the ZIP64 format, which a project file never is.');
    const dir = Buffer.alloc(dirBytes);
    await fh.read(dir, 0, dirBytes, dirAt);
    const out: Entry[] = [];
    for (let p = 0, n = 0; n < count; n++) {
      if (dir.readUInt32LE(p) !== 0x02014b50) throw fail(400, 'The project file is damaged (its table of contents does not read).');
      const nameLen = dir.readUInt16LE(p + 28), extraLen = dir.readUInt16LE(p + 30), commentLen = dir.readUInt16LE(p + 32);
      out.push({ name: dir.toString('utf8', p + 46, p + 46 + nameLen), method: dir.readUInt16LE(p + 10), crc: dir.readUInt32LE(p + 16), compressed: dir.readUInt32LE(p + 20), size: dir.readUInt32LE(p + 24), offset: dir.readUInt32LE(p + 42) });
      p += 46 + nameLen + extraLen + commentLen;
    }
    return out;
  } finally { await fh.close(); }
}

/** An entry's bytes as a stream, inflated when it was compressed. */
async function entryStream(file: string, e: Entry) {
  if (e.method !== 0 && e.method !== 8) throw fail(400, `The project file packs "${e.name}" in a way this app does not read.`);
  const fh = await open(file, 'r'), head = Buffer.alloc(30);
  try { await fh.read(head, 0, 30, e.offset); } finally { await fh.close(); }
  if (head.readUInt32LE(0) !== 0x04034b50) throw fail(400, `The project file is damaged at "${e.name}".`);
  const start = e.offset + 30 + head.readUInt16LE(26) + head.readUInt16LE(28);
  if (!e.compressed) return Readable.from([]);
  const raw = createReadStream(file, { start, end: start + e.compressed - 1 });
  return e.method === 8 ? raw.pipe(zlib.createInflateRaw()) : raw;
}
async function entryText(file: string, e: Entry): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of await entryStream(file, e)) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}

/** Writes an entry to its place: beside it first, checked, then moved in, so a half-written file never stands. */
async function extract(file: string, e: Entry, target: string) {
  await mkdir(path.dirname(target), { recursive: true });
  const temp = `${target}.import-tmp`;
  let crc = 0, bytes = 0;
  const stream = await entryStream(file, e);
  stream.on('data', (c: Buffer) => { bytes += c.length; if (typeof zlib.crc32 === 'function') crc = zlib.crc32(c, crc); });
  try {
    await pipeline(stream, createWriteStream(temp));
    if (bytes !== e.size || (typeof zlib.crc32 === 'function' && crc >>> 0 !== e.crc >>> 0)) throw fail(400, `The project file is damaged: "${e.name}" does not read back as it was packed.`);
    await rename(temp, target);
  } catch (err) { await rm(temp, { force: true }); throw err; }
}

/**
 * Where an entry of the project goes, and what it is to the board, or null when it is not a place this board's
 * project may write (anything outside its own folders and the shared ones: never code, never another board's files).
 */
function placeOf(rel: string, board: string, shots: string[]): { abs: string; kind: Kind; part: ProjectPart } | null {
  const parts = rel.split('/');
  if (rel.length > 400 || parts.some(s => !s || s === '.' || s === '..' || /[\\:\0]/.test(s)) || JUNK(parts.at(-1)!)) return null;
  const b = escape(board);
  const inData = (kind: Kind, part: ProjectPart) => ({ abs: path.join(DATA_ROOT, ...parts), kind, part });
  if (/^scenes\/refs\/[^/]+$/.test(rel)) return inData('ref', 'board');
  const look = /^library\/looks\/([^/]+?)(?:\.json$|\/)/.exec(rel);
  if (look) return LIBRARY_LOOK_ID.test(look[1]) ? { abs: path.join(LIBRARY_DIR, ...parts.slice(2)), kind: 'look', part: 'board' } : null;
  const look3d = /^library\/looks3d\/([^/]+)\/./.exec(rel);
  if (look3d) return LIBRARY_LOOK_ID.test(look3d[1]) ? { abs: path.join(ROOT, ...parts), kind: 'look3d', part: 'board' } : null;
  const own: [RegExp, ProjectPart][] = [
    [new RegExp(`^storyboards/${b}\\.json$`), 'board'],
    [new RegExp(`^storyboards/motion/${b}\\.(json|ops\\.jsonl|produce\\.json)$`), 'board'],
    [new RegExp(`^storyboards/(motion|sources|webgl)/${b}/.`), 'board'],
    [new RegExp(`^storyboards/revisions/${b}\\.json$`), 'board'],
    [new RegExp(`^scenes/assets/${b}/.`), 'board'],
    [new RegExp(`^renders/(stills|mg-components|review|shorts)/${b}/.`), 'board'],
    [new RegExp(`^renders/chats/${b}/decisions\\.json$`), 'board'],
    [new RegExp(`^renders/chats/${b}/.`), 'chats'],
    [new RegExp(`^renders/(voice|sound)/${b}/.`), 'voice'],
  ];
  for (const [re, part] of own) if (re.test(rel)) return inData('own', part);
  // pictures it reuses from another board's assets: shared, so only ever added
  const other = /^scenes\/assets\/([^/]+)\/./.exec(rel);
  if (other && BOARD_NAME.test(other[1]) && other[1] !== board) return inData('ref', 'board');
  // Blender: its folders, as the data folder of this computer places them
  const blender = [sequenceDir(board), path.join(LOOKS_DIR, board), path.join(LOOK_RENDERS_DIR, board), ...shots.flatMap(s => [path.join(BLENDER_SHOTS_DIR, s), path.join(TAKES_DIR, s), path.join(RENDERS_DIR, s)])];
  if (blender.some(dir => rel.startsWith(`${fromData(dir)}/`))) return inData('own', 'blender');
  return null;
}

/** Adds a project's look to this computer's: a look that is not here comes whole; one that is gains the versions it lacks. */
async function mergeLook(file: string, e: Entry, target: string, kept: ProjectImported['kept']): Promise<boolean> {
  const theirs = JSON.parse(await entryText(file, e)) as LibraryLook;
  if (!existsSync(target)) { await extract(file, e, target); return true; }
  const ours = JSON.parse(await readFile(target, 'utf8')) as LibraryLook;
  if (!Array.isArray(ours.versions) || !Array.isArray(theirs.versions)) return false;
  const have = new Map(ours.versions.map(v => [v.id, JSON.stringify(v)]));
  const added = theirs.versions.filter(v => !have.has(v.id));
  for (const v of theirs.versions) if (have.has(v.id) && have.get(v.id) !== JSON.stringify(v)) kept.push({ file: `${e.name} (${v.id})`, why: 'this computer’s look has its own version by that name: kept' });
  if (!added.length) return false;
  ours.versions.push(...added);
  const temp = `${target}.import-tmp`;
  await writeFile(temp, JSON.stringify(ours, null, 2));
  await rename(temp, target);
  return true;
}

/**
 * Imports an uploaded project. A board that is here already is replaced only with `replace` (and `beforeReplace`
 * says whether it may be: nothing may be running on it); replacing removes what this computer has of the parts the
 * project carries first, so nothing of the old board stays mixed in.
 */
export async function importProject(upload: string, o: { replace: boolean; beforeReplace(board: string): Promise<void>; removeOwn(board: string, parts: ProjectPart[]): Promise<void> }): Promise<ProjectImported | { exists: true; board: string; title: string; upload: string }> {
  const file = uploadFile(upload);
  // a project refused (or failed) is not kept: importing again uploads it again
  try { return await importFrom(file, upload, o); }
  catch (e) { await dropUpload(upload); throw e; }
}

async function importFrom(file: string, upload: string, o: Parameters<typeof importProject>[1]): ReturnType<typeof importProject> {
  const entries = await entriesOf(file);
  const head = entries.find(e => e.name === MANIFEST);
  if (!head) throw fail(400, 'Not a project file: it has no cs-motion-project.json. Export one from the storyboards page (… > Export project).');
  const manifest = JSON.parse(await entryText(file, head)) as ProjectManifest;
  if (manifest.format !== PROJECT_FORMAT) throw fail(400, 'Not a project file of this app.');
  if (!(manifest.version <= PROJECT_VERSION)) throw fail(400, 'This project was exported by a newer version of the app: update the app, then import it.');
  const board = manifest.board;
  if (typeof board !== 'string' || !BOARD_NAME.test(board)) throw fail(400, 'The project names no storyboard this app can keep.');
  const docEntry = entries.find(e => e.name === `storyboards/${board}.json`);
  if (!docEntry) throw fail(400, 'The project has no storyboard in it.');
  const doc = JSON.parse(await entryText(file, docEntry)) as StoryboardDoc;
  if (doc?.id !== board || !Array.isArray(doc.scenes)) throw fail(400, 'The project’s storyboard does not read.');

  const here = existsSync(path.join(STORYBOARDS_DIR, `${board}.json`));
  if (here && !o.replace) return { exists: true, board, title: (await readDoc(board).catch(() => null))?.title ?? board, upload };

  const shots = shotsOf(doc, board), kept: ProjectImported['kept'] = [];
  const placed = entries.filter(e => e !== head && !e.name.endsWith('/')).map(e => ({ e, at: placeOf(e.name, board, shots) }));
  const stray = placed.filter(p => !p.at).map(p => p.e.name);
  if (stray.length) throw fail(400, `The project has files outside its storyboard’s folders, so nothing was imported: ${stray.slice(0, 3).join(', ')}${stray.length > 3 ? ` and ${stray.length - 3} more` : ''}.`);
  const parts = PROJECT_PARTS.filter(p => (manifest.parts ?? ['board']).includes(p));
  if (here) { await o.beforeReplace(board); await o.removeOwn(board, parts); }

  let written = 0;
  // the storyboard last: a board shows in the list only once all of it is here
  const order = [...placed.filter(p => p.e !== docEntry), ...placed.filter(p => p.e === docEntry)];
  for (const { e, at } of order) {
    const { abs, kind } = at!;
    if (kind === 'own') { await extract(file, e, abs); written++; continue; }
    if (kind === 'look' && e.name.endsWith('.json') && e.name.split('/').length === 3) { if (await mergeLook(file, e, abs, kept)) written++; continue; }
    if (existsSync(abs)) {
      const info = await stat(abs);
      if (info.size !== e.size) kept.push({ file: e.name, why: kind === 'ref' ? 'a different file by that name is here: kept' : 'this computer has its own: kept' });
      continue;
    }
    try { await extract(file, e, abs); written++; }
    catch (err) {
      // the desktop app's 3D looks are part of its code, which it cannot write
      if (kind === 'look3d') { kept.push({ file: e.name, why: 'this copy of the app cannot add 3D looks: update the app to one that has it' }); continue; }
      throw err;
    }
  }
  await dropUpload(upload);
  return { board, title: doc.title, replaced: here, written, kept };
}

/**
 * Removes this computer's own files of the board's parts the project carries: the board's place cleared for it. The
 * storyboard itself stays until the import overwrites it last, so an import that fails part way leaves it listed.
 */
export async function removeOwnParts(board: string, parts: ProjectPart[]) {
  const doc = await readDoc(board).catch(() => null), places = ownPlaces(board, doc), keep = path.join(STORYBOARDS_DIR, `${board}.json`);
  for (const part of parts) for (const place of places[part]) {
    if (place === keep) continue;
    // the chat's decisions go with the board part; the chats part takes the rest of the folder
    if (part === 'chats' && !parts.includes('board')) {
      for (const f of await readdir(place).catch(() => [] as string[])) if (f !== 'decisions.json') await rm(path.join(place, f), { recursive: true, force: true });
      continue;
    }
    await rm(place, { recursive: true, force: true });
  }
}
