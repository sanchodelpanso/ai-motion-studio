// A storyboard as plain files for the chat to work on with its file tools (Read, Edit, Write, Grep, Glob), then commit:
// its scenes' plans, its stills' code, its motion graph (each take's graph, each part's code, overlays), its look's
// style, or a canvas look's scenes and shared code. Nothing a file says reaches the app until the chat commits it:
// the commit tool (mcp/chat-server.ts) applies each changed file the way the tool for it would (checked, drawn, kept
// with what it replaced), and keeps the commit as a version to look back on and revert.
//
//   renders/workspaces/<board>/files/   the files, the chat's working directory
//   renders/workspaces/<board>/meta/    base.json (each file as the app had it when last written or committed),
//                                       versions.jsonl (the commits, newest last) and blobs/ (their texts, by hash)
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { scriptOf } from '../../src/storyboard/graph-plan.ts';
import { ownCode } from '../../src/storyboard/shared-code.ts';
import { durationOf, frameOf, type StoryboardDoc, type StoryScene } from '../../src/storyboard/types.ts';
import { codePath, lookCodeOf, readCode, readMotion, sayWords } from '../motion/store.ts';
import { graphFormat } from '../../src/mg/sequence-prompt.ts';
import { DATA_ROOT } from '../paths.ts';
import { readStoryboard } from '../storyboard-store.ts';

export const WORKSPACES_DIR = path.join(DATA_ROOT, 'renders', 'workspaces');
export const workspaceDir = (board: string) => path.join(WORKSPACES_DIR, board, 'files');
const metaDir = (board: string) => path.join(WORKSPACES_DIR, board, 'meta');
const baseFile = (board: string) => path.join(metaDir(board), 'base.json');
const versionsFile = (board: string) => path.join(metaDir(board), 'versions.jsonl');
const blobDir = (board: string) => path.join(metaDir(board), 'blobs');

export const hashOf = (text: string) => createHash('sha1').update(text).digest('hex');

/** The fields of a scene's plan its file holds: those edit_scene changes, as it reads them. */
export const GRAPH_PLAN_FIELDS = ['title', 'script', 'nodes', 'dim', 'duration'];
export const PLAN_FIELDS = ['title', 'narration', 'beats', 'type', 'sfx', 'motion', 'composition', 'keep', 'purpose', 'assumes', 'establishes', 'link', 'duration'];
export const planFieldsOf = (s: StoryScene) => (s.draft ? GRAPH_PLAN_FIELDS : PLAN_FIELDS);

/** A field of a scene's plan as edit_scene reads and takes it. */
export function fieldOf(s: StoryScene, k: string): unknown {
  if (k === 'duration') return Math.round(durationOf(s) * 10) / 10;
  if (k === 'script') return scriptOf(s);
  if (k === 'nodes') return s.draft?.nodes ?? [];
  if (k === 'dim') return s.draft?.dim ?? '2d';
  if (['beats', 'type', 'sfx', 'motion', 'keep', 'assumes', 'establishes'].includes(k)) return (s as unknown as Record<string, unknown>)[k] ?? [];
  if (['purpose', 'link', 'composition'].includes(k)) return (s as unknown as Record<string, unknown>)[k] ?? '';
  return (s as unknown as Record<string, unknown>)[k];
}

const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const pad = (n: number) => String(n).padStart(2, '0');

/** What a file of the workspace is, read from its path: how a commit applies it. */
export type FileKind =
  | { kind: 'plan'; scene: string }
  | { kind: 'stills'; scene: string }
  | { kind: 'type'; type: string }
  | { kind: 'type-def'; type: string }
  | { kind: 'own-type'; key: string; type: string }
  | { kind: 'overlay'; key: string }
  | { kind: 'graph'; key: string }
  | { kind: 'look' }
  | { kind: 'drawing'; scene: string }
  | { kind: 'shared'; id: string };

export function kindOf(file: string): FileKind | null {
  let m: RegExpExecArray | null;
  if ((m = /^plan\/scenes\/\d+-(.+)\.json$/.exec(file))) return { kind: 'plan', scene: m[1] };
  if ((m = /^stills\/([^/]+)\.js$/.exec(file))) return { kind: 'stills', scene: m[1] };
  if ((m = /^motion\/types\/([^/]+)\.js$/.exec(file))) return { kind: 'type', type: m[1] };
  if ((m = /^motion\/types\/([^/]+)\.json$/.exec(file))) return { kind: 'type-def', type: m[1] };
  if ((m = /^motion\/takes\/([^/]+)\/overlay\.js$/.exec(file))) return { kind: 'overlay', key: m[1] };
  if ((m = /^motion\/takes\/([^/]+)\/([^/]+)\.js$/.exec(file))) return { kind: 'own-type', key: m[1], type: m[2] };
  if ((m = /^motion\/graph\/([^/]+)\.json$/.exec(file))) return { kind: 'graph', key: m[1] };
  if (file === 'look/style.js') return { kind: 'look' };
  if ((m = /^scenes\/([^/]+)\.js$/.exec(file))) return { kind: 'drawing', scene: m[1] };
  if ((m = /^shared\/([^/]+)\.js$/.exec(file))) return { kind: 'shared', id: m[1] };
  return null;
}

/** What a board type's description file holds: what its code is written to, and what a clip can drive on it. */
export const typeDefText = (d: { about?: string; size?: unknown; params?: unknown; channels?: unknown }) => json({ about: d.about ?? '', size: d.size, params: d.params ?? {}, channels: d.channels ?? {} });

/** A take's graph as its file holds it: everything but its own types (their code is files of their own). */
export function graphText(seq: Record<string, unknown>): string {
  const { components: _, ...rest } = seq;
  return json(rest);
}

export interface StoreFiles {
  files: Map<string, string>;
  /** The library look whose style look/<look>.style.js is, and its version. */
  versions: Record<string, string>;
  /** The scene ids, in order, each with its plan file's path. */
  plans: Record<string, string>;
}

/** The storyboard as the app has it now, as the workspace's files. */
export async function storeFiles(board: string): Promise<StoreFiles> {
  const doc = await readStoryboard(board), files = new Map<string, string>(), versions: Record<string, string> = {}, plans: Record<string, string> = {};
  for (const [i, s] of doc.scenes.entries()) {
    const file = `plan/scenes/${pad(i + 1)}-${s.id}.json`;
    plans[s.id] = file;
    files.set(file, json(Object.fromEntries(planFieldsOf(s).map(k => [k, fieldOf(s, k)]))));
  }
  for (const [scene, st] of Object.entries(doc.stills?.scenes ?? {})) {
    if (!st.code) continue;
    const code = await readFile(path.join(DATA_ROOT, 'renders', 'stills', board, st.code), 'utf8').catch(() => null);
    if (code !== null) files.set(`stills/${scene}.js`, code);
  }
  const motion = await readMotion(board).catch(() => null);
  if (motion) {
    const read = (file: string) => readCode(board, file).catch(() => null);
    for (const [type, def] of Object.entries(motion.components)) {
      if (def.parts) continue;
      const code = def.code ? await read(def.code.file) : null;
      if (code !== null) files.set(`motion/types/${type}.js`, code);
      files.set(`motion/types/${type}.json`, typeDefText(def));
    }
    for (const [key, seq] of Object.entries(motion.sequences)) {
      files.set(`motion/graph/${key}.json`, graphText(seq as unknown as Record<string, unknown>));
      for (const [type, c] of Object.entries(seq.components ?? {})) {
        const code = c.code ? await read(c.code.file) : null;
        if (code !== null) files.set(`motion/takes/${key}/${type}.js`, code);
      }
      const overlay = seq.overlay ? await read(seq.overlay.file) : null;
      if (overlay !== null) files.set(`motion/takes/${key}/overlay.js`, overlay);
    }
    // the video's look as its parts draw on it (a library look's style with the board's turn, or the board's own): a
    // commit of it makes it the video's own look, and the library look is never changed
    if (!(typeof motion.look === 'object' && motion.look.dim === '3d')) {
      const style = await lookCodeOf(doc, motion).then(l => l.style, () => null);
      if (style) files.set('look/style.js', style);
    }
  }
  // a canvas look (a storyboard drawn as scenes of code): the video's look, its scenes each with shared copies folded
  const look = doc.looks2d?.find(l => l.id === doc.look2d && !l.graph);
  if (look) {
    for (const [scene, drawn] of Object.entries(look.scenes)) files.set(`scenes/${scene}.js`, ownCode(drawn.code));
    for (const [id, sh] of Object.entries(look.shared ?? {})) files.set(`shared/${id}.js`, sh.code);
  }
  return { files, versions, plans };
}

async function walk(dir: string, at = ''): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(path.join(dir, at), { withFileTypes: true }).catch(() => [])) {
    const rel = at ? `${at}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await walk(dir, rel));
    else if (e.isFile()) out.push(rel);
  }
  return out;
}

interface Base { files: Record<string, string>; versions: Record<string, string> }
const readBase = async (board: string): Promise<Base> => ({ files: {}, versions: {}, ...JSON.parse(await readFile(baseFile(board), 'utf8').catch(() => '{}')) as Partial<Base> });
const writeBase = async (board: string, b: Base) => { await mkdir(metaDir(board), { recursive: true }); await writeFile(baseFile(board), JSON.stringify(b)); };

/** Files the workspace holds that are not the app's, written at each checkout and never committed: guides and the voice's words. */
const own = (f: string) => f === 'README.md' || f === 'GRAPH.md' || f.startsWith('voice/');

export interface Status {
  /** Changed since the app's version was written there (or last committed). */
  changed: string[];
  /** Made in the workspace, not in the app. */
  added: string[];
  /** Taken out of the workspace while the app still has them. */
  removed: string[];
}

/** What the chat changed and has not committed. */
export async function workspaceStatus(board: string): Promise<Status> {
  const dir = workspaceDir(board), base = await readBase(board), out: Status = { changed: [], added: [], removed: [] };
  const there = new Set((await walk(dir)).filter(f => !own(f)));
  for (const f of there) {
    const known = base.files[f];
    if (known === undefined) out.added.push(f);
    else if (hashOf(await readFile(path.join(dir, f), 'utf8')) !== known) out.changed.push(f);
  }
  for (const f of Object.keys(base.files)) if (!there.has(f)) out.removed.push(f);
  return out;
}

/**
 * Bring the workspace up to the app: every file the chat has not changed is written as the app has it now (one the
 * app no longer has is taken out); a file it changed and did not commit stays as it left it. Returns what stays
 * changed, and which of those the app changed too since.
 */
export async function checkout(board: string): Promise<Status & { conflicts: string[]; dir: string }> {
  const dir = workspaceDir(board), store = await storeFiles(board), base = await readBase(board), st = await workspaceStatus(board);
  const dirty = new Set([...st.changed, ...st.added, ...st.removed]), conflicts: string[] = [];
  await mkdir(dir, { recursive: true });
  const next: Base = { files: {}, versions: store.versions };
  for (const [f, text] of store.files) {
    if (dirty.has(f)) {
      next.files[f] = base.files[f] ?? hashOf(text);
      if (base.files[f] !== undefined && base.files[f] !== hashOf(text)) conflicts.push(f);
      continue;
    }
    const file = path.join(dir, f);
    await mkdir(path.dirname(file), { recursive: true });
    const now = existsSync(file) ? await readFile(file, 'utf8') : null;
    if (now !== text) await writeFile(file, text);
    next.files[f] = hashOf(text);
  }
  for (const f of Object.keys(base.files)) if (!store.files.has(f) && !dirty.has(f)) await rm(path.join(dir, f), { force: true });
  const doc = await readStoryboard(board), motion = await readMotion(board).catch(() => null);
  await writeFile(path.join(dir, 'README.md'), guide(doc));
  if (motion) await writeRefs(dir, doc, motion);
  await writeBase(board, next);
  return { ...st, conflicts, dir };
}

/**
 * The read-only files a chat on a storyboard reads beside what it changes: GRAPH.md (how a take's graph is written)
 * and voice/<scene>.txt (each scene's words numbered as clips start on them, with their times), into dir.
 */
export async function writeRefs(dir: string, doc: StoryboardDoc, motion: NonNullable<Awaited<ReturnType<typeof readMotion>>>) {
  await writeFile(path.join(dir, 'GRAPH.md'), `# How a take's graph is written (motion/graph/<scene>@<take>.json)\n\nA file: {"length": seconds, "instances": [nodes, the camera first], "clips": [...], "transition"?: {...}}. Its types are the board's (motion/types) and the kit's below.\n\n${graphFormat(frameOf(doc), typeof motion.look === 'object' && motion.look.dim === '3d' ? '3d' : undefined)}`);
  await rm(path.join(dir, 'voice'), { recursive: true, force: true });
  await mkdir(path.join(dir, 'voice'), { recursive: true });
  for (const s of doc.scenes) {
    const parts = sayWords(doc, s.id);
    await writeFile(path.join(dir, 'voice', `${s.id}.txt`), `${s.id}: ${s.title} (${Math.round(durationOf(s) * 100) / 100} s)${s.voiceTiming ? '' : ' (not voiced yet: words have no times, clips are solved onto the voice once it is made)'}\n${parts.map(p => p.pause ? `- ${p.id} (${p.start.toFixed(2)}–${p.end.toFixed(2)} s): pause ${p.pause}` : `- part ${p.id} (${p.start.toFixed(2)}–${p.end.toFixed(2)} s): "${p.say ?? ''}"\n  ${p.words.map(w => `${w.i} ${w.text}${w.t != null ? ` @${w.t.toFixed(2)}` : ''}`).join(' · ')}`).join('\n')}\n`);
  }
}

/**
 * After files were applied: the app's version of each written back (it may be formatted otherwise) and made its base;
 * returned, as the version keeps them.
 */
export async function settle(board: string, files: string[]): Promise<Record<string, string | null>> {
  const out: Record<string, string | null> = {};
  for (const f of files) out[f] = null;
  const store = await storeFiles(board), base = await readBase(board), dir = workspaceDir(board);
  for (const f of files) {
    const text = store.files.get(f);
    if (text === undefined) { delete base.files[f]; continue; }
    await writeFile(path.join(dir, f), text);
    base.files[f] = hashOf(text);
    out[f] = text;
  }
  base.versions = { ...base.versions, ...store.versions };
  await writeBase(board, base);
  return out;
}

/** Put files back as the app has them, dropping what the chat changed in them. */
export async function discard(board: string, files: string[]): Promise<string[]> {
  const store = await storeFiles(board), base = await readBase(board), dir = workspaceDir(board), out: string[] = [];
  for (const f of files) {
    const text = store.files.get(f), file = path.join(dir, f);
    if (text === undefined) { await rm(file, { force: true }); delete base.files[f]; out.push(f); continue; }
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
    base.files[f] = hashOf(text);
    out.push(f);
  }
  await writeBase(board, base);
  return out;
}

export const readWorkspaceFile = (board: string, file: string) => readFile(path.join(workspaceDir(board), file), 'utf8');
export const baseVersions = async (board: string) => (await readBase(board)).versions;
export const baseHash = async (board: string, file: string) => (await readBase(board)).files[file];

// ---------------------------------------------------------------------------------------------------------------
// Versions: each commit, what it changed (each file before and after, kept by hash), to look back on and revert.

export interface WorkspaceVersion {
  id: string; at: number; message: string; chat?: string;
  files: { path: string; before: string | null; after: string | null }[];
  /** The version this one reverted. */
  reverts?: string;
}

export async function keepBlob(board: string, text: string | null): Promise<string | null> {
  if (text === null) return null;
  const h = hashOf(text), file = path.join(blobDir(board), h);
  if (!existsSync(file)) { await mkdir(blobDir(board), { recursive: true }); await writeFile(file, text); }
  return h;
}
export const readBlob = (board: string, h: string) => readFile(path.join(blobDir(board), h), 'utf8');

export async function recordVersion(board: string, v: Omit<WorkspaceVersion, 'id' | 'at' | 'files'> & { files: { path: string; before: string | null; after: string | null }[] }): Promise<WorkspaceVersion> {
  const files = await Promise.all(v.files.map(async f => ({ path: f.path, before: await keepBlob(board, f.before), after: await keepBlob(board, f.after) })));
  const out: WorkspaceVersion = { ...v, id: `v${Date.now().toString(36)}`, at: Date.now(), files };
  await mkdir(metaDir(board), { recursive: true });
  await appendFile(versionsFile(board), `${JSON.stringify(out)}\n`);
  return out;
}

export async function listVersions(board: string): Promise<WorkspaceVersion[]> {
  const text = await readFile(versionsFile(board), 'utf8').catch(() => '');
  return text.split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l) as WorkspaceVersion]; } catch { return []; } });
}

/** The guide the workspace opens on: what each file is and how its changes reach the app. */
function guide(doc: StoryboardDoc): string {
  return `# ${doc.title}: the storyboard as files

Change these with your file tools (Read, Edit, Write, Grep, Glob), then call commit with a message.
GRAPH.md says how a take's graph is written, voice/<scene>.txt each scene's words as clips start on them: both read-only.
Nothing here reaches the app until you commit. A commit applies each changed file the way its tool would:
code is checked and drawn before it is kept, stills are drawn again, plans are kept as a revision. A file
that fails stays changed here, with the reason, for you to fix and commit again. Every commit is a version
(versions lists them, shows one, reverts one). A file the app changed since you read it is refused: read
it again (commit with discard puts it back as the app has it).

- plan/scenes/NN-<scene>.json   a scene's plan: only the fields it holds, as edit_scene takes them
- stills/<scene>.js             the code a scene's stills are drawn from, draw(c, s, d), at the same moments
- look/style.js                 the video's look: P, LOOK and the helpers every part draws with. Committed, it is the
                                video's own look (the library look it came from is never changed). Make it if it is missing.
- motion/types/<type>.js        a part's code, the board's: every scene that places it
                                (a part kept in several files reads as one, each file after a "//# file: <name>.js" line:
                                keep those lines; a new one makes a new file of the part, in name order)
- motion/types/<type>.json      its description: about, size [w, h], params, channels (about and channels change; a new
                                part is a new .json and .js, committed together)
- motion/graph/<scene>@<take>.json a take's graph: instances, clips, length, transition (other fields are read-only);
                                a new file is a new take of that scene, checked and kept, not played
- motion/takes/<take>/<type>.js a take's own copy of a part
- motion/takes/<take>/overlay.js a 3D take's overlay
- scenes/<scene>.js             a scene's drawing in the video's canvas look (shared copies folded to one line)
- shared/<id>.js                code several scenes share

What the video draws more than once goes in look/style.js (a helper) or a board part, written once: never copied into
each scene. Scenes, assets and pictures are made with the tools, not as files.
`;
}

// ---------------------------------------------------------------------------------------------------------------
// A take's graph file, edited, as the ops that make the take so: what the ops route checks, logs and undoes.

/** The fields of a take's graph its file changes; the rest are read from it, never written back. */
const GRAPH_EDITABLE = new Set(['instances', 'clips', 'length', 'transition']);
type Item = Record<string, unknown> & { id: string };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function graphOps(before: Record<string, unknown>, after: Record<string, unknown>): { ops: Record<string, unknown>[] } | { error: string } {
  const { components: _, ...was } = before;
  for (const k of new Set([...Object.keys(was), ...Object.keys(after)])) {
    if (!GRAPH_EDITABLE.has(k) && !same(was[k], after[k])) return { error: `"${k}" is read-only in the file (it changes: ${[...GRAPH_EDITABLE].join(', ')}): put it back as it was, or change it with its tool.` };
  }
  const list = (v: unknown, what: string): Item[] | string => {
    if (!Array.isArray(v)) return `${what} is not a list`;
    const bad = v.find(x => !x || typeof x !== 'object' || typeof (x as Item).id !== 'string');
    if (bad) return `every one of ${what} needs an id`;
    const ids = v.map(x => (x as Item).id), twice = ids.find((id, i) => ids.indexOf(id) !== i);
    return twice ? `${what} has "${twice}" twice` : v as Item[];
  };
  const oldN = list(was.instances, 'instances'), newN = list(after.instances, 'instances'), oldC = list(was.clips, 'clips'), newC = list(after.clips, 'clips');
  for (const x of [oldN, newN, oldC, newC]) if (typeof x === 'string') return { error: x };
  const [n0, n1, c0, c1] = [oldN, newN, oldC, newC] as Item[][];
  const ops: Record<string, unknown>[] = [];
  const gone = new Set(n0.filter(n => !n1.some(x => x.id === n.id)).map(n => n.id));
  // clips that go first (a node removed takes its own with it), then nodes removed, added and changed, then clips
  for (const c of c0) if (!c1.some(x => x.id === c.id) && !gone.has(String(c.target))) ops.push({ op: 'unclip', id: c.id });
  for (const id of gone) ops.push({ op: 'remove', id });
  for (const [i, n] of n1.entries()) {
    const old = n0.find(x => x.id === n.id);
    if (!old) { ops.push({ op: 'add', instance: n, index: i }); continue; }
    for (const k of new Set([...Object.keys(old), ...Object.keys(n)])) if (k !== 'id' && !same(old[k], n[k])) ops.push({ op: 'set', path: `instances.${n.id}.${k}`, ...(n[k] !== undefined && { value: n[k] }) });
  }
  for (const k of ['length', 'transition']) if (!same(was[k], after[k])) ops.push({ op: 'set', path: k, ...(after[k] !== undefined && { value: after[k] }) });
  for (const [i, c] of c1.entries()) {
    const old = c0.find(x => x.id === c.id);
    // a clip of a node removed is gone with it: one kept in the file is added back
    if (!old || gone.has(String(old.target)) || !same(old, c)) ops.push({ op: 'clip', clip: c, ...(!old && { index: i }) });
  }
  return { ops };
}
