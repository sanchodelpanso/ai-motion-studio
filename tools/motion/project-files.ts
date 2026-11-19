// A board's motion graph kept as files (format 2, docs/chat-agent-plan.md): storyboards/motion/<board>/ holds the
// whole store, each thing in a file of its own, small enough to read, grep and edit alone. It replaces
// storyboards/motion/<board>.json for the boards moved to it (scripts/migrate-project.ts) and for boards made since.
//
//   project.json                    the graph's small fields; each large one points at where it is kept
//   parts/<type>/part.json          a part's description (its code stays where its code.file says)
//   takes/<key>/take.json           a take: everything but its clips
//   takes/<key>/clips.jsonl         its clips, one per line; a shot's (a take spanning several scenes) one file per
//                                   scene, takes/<key>/clips/01-<scene>.jsonl …, each clip in the scene it starts in
//   stills/<id>.json                a 3D still
//   look/patch.json, look/history.jsonl   the board's turn of the look, and the turns it had
//
// A large field is replaced, in the place it had, by where it is kept: {"$files": "takes/*/take.json", "order": [...]}
// for a collection (each file names its own key as "$name"), {"$file": …} for one value, {"$lines": …} for a list
// kept one entry per line. Reading puts each back where it stood, so the graph comes back exactly as it was written.
//
// A take may open on another take's last frame (carry, below): what it carries is not kept in its files but put in
// when the graph is read, from where the other take ends now, and taken out again when it is written.
//
// Pure and dependency-free (node: built-ins only), so the store (tools/motion/store.ts) and plain node scripts
// (scripts/*.mjs) read and write the same files the same way.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

export const PROJECT = 'project.json';
export const FORMAT = 2;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/** Where each large field of the graph is kept, and how: a collection of files, one file, or one entry per line. */
const COLLECTIONS: Record<string, string> = { components: 'parts/*/part.json', sequences: 'takes/*/take.json', stills: 'stills/*.json' };
const SINGLE: Record<string, string> = { lookPatch: 'look/patch.json', lookKnobs: 'look/knobs.json' };
const LINES: Record<string, string> = { lookHistory: 'look/history.jsonl', lookKnobsHistory: 'look/knobs-history.jsonl' };
/** Inside a take: its clips, one per line. */
const TAKE_LINES: Record<string, string> = { clips: 'clips.jsonl' };

/** Is this board's motion graph kept as files? */
export const isProject = (dir: string) => existsSync(path.join(dir, PROJECT));

/** A name safe as a file or folder name, the same for the same name. */
export const safeName = (s: string) => s.replace(/^local:/, 'local-').replace(/[^\w.@-]+/g, '-').replace(/^\.+/, '_') || '_';

/**
 * JSON laid out to be read and edited a line at a time: a list of objects one per line, a list of plain values on one
 * line, an object opened a key per line until what is left fits on a line. Parsed, it is the value as JSON keeps it.
 */
export function fmt(v: unknown, indent = ''): string {
  const one = JSON.stringify(v);
  if (one === undefined) return 'null';
  if (v === null || typeof v !== 'object' || one.length <= 110) return one;
  const inner = `${indent} `;
  if (Array.isArray(v)) {
    if (v.every(x => x === null || typeof x !== 'object')) return one;
    if (v.every(isObj)) return `[\n${v.map(x => inner + JSON.stringify(x)).join(',\n')}\n${indent}]`;
    return `[\n${v.map(x => inner + fmt(x, inner)).join(',\n')}\n${indent}]`;
  }
  const entries = Object.entries(v).filter(([, x]) => x !== undefined);
  return `{\n${entries.map(([k, x]) => `${inner}${JSON.stringify(k)}: ${fmt(x, inner)}`).join(',\n')}\n${indent}}`;
}
const jsonText = (v: unknown) => `${fmt(v)}\n`;
const linesText = (xs: unknown[]) => xs.map(x => `${JSON.stringify(x)}\n`).join('');

/** Folders for names, one each, in order: names that come out the same on disk get ~2, ~3. */
function dirsFor(names: string[]): Map<string, string> {
  const out = new Map<string, string>(), used = new Set<string>();
  for (const n of names) {
    const base = safeName(n);
    let d = base, i = 2;
    while (used.has(d.toLowerCase())) d = `${base}~${i++}`;
    used.add(d.toLowerCase());
    out.set(n, d);
  }
  return out;
}

/**
 * Which scene of a shot each of its clips belongs to, as the store works it out from the voice (tools/motion/store.ts):
 * the span's scenes with where each starts on the shot's clock, and each clip's scene by id. Without it (a script
 * writing the graph), a clip stays in the scene file it was in, a new one goes where its start says.
 */
export interface ClipScenes { scenes: { scene: string; at: number }[]; of: Map<string, string> }
export interface WriteContext { clipScenes?: (key: string, seq: Obj) => ClipScenes | null }
type SceneFile = { scene: string; at: number; file: string };

/** A shot's clips by scene file, or null for a take of one scene (its clips in one clips.jsonl). */
function clipGroups(key: string, seq: Obj, takeRel: string, ctx?: WriteContext, dir?: string): { scenes: SceneFile[]; groups: Map<string, unknown[]> } | null {
  const span = Array.isArray(seq.span) ? seq.span.map(String) : [];
  if (span.length < 2 || !Array.isArray(seq.clips)) return null;
  const given = ctx?.clipScenes?.(key, seq) ?? null, prev = new Map<string, string>();
  let offsets = given?.scenes;
  if (!given && dir) {
    // as the files have them now: the scenes' starts, and which file each clip is in
    const was = readText(path.join(dir, takeRel)), ref = was ? (parseIn(takeRel, was) as Obj).clips : null;
    if (isObj(ref) && Array.isArray(ref.$scenes)) {
      offsets = (ref.$scenes as SceneFile[]).map(x => ({ scene: x.scene, at: x.at }));
      for (const x of ref.$scenes as SceneFile[]) for (const c of readLines(path.join(dir, path.dirname(takeRel), x.file)) ?? []) if (isObj(c)) prev.set(String(c.id), x.scene);
    }
  }
  if (!offsets) return null;
  const at = new Map(offsets.map(o => [o.scene, o.at])), byId = new Map((seq.clips as Obj[]).map(c => [String(c.id), c]));
  const scenes: SceneFile[] = span.map((sc, i) => ({ scene: sc, at: at.get(sc) ?? 0, file: `clips/${String(i + 1).padStart(2, '0')}-${safeName(sc)}.jsonl` }));
  const sceneAt = (t: number) => [...scenes].reverse().find(x => x.at <= t + 1e-6)?.scene ?? span[0];
  const sceneOf = (c: Obj, seen = new Set<string>()): string => {
    const id = String(c.id), known = given?.of.get(id) ?? prev.get(id);
    if (known && span.includes(known)) return known;
    const st = isObj(c.start) ? c.start : {}, ref = typeof st.with === 'string' ? st.with : typeof st.after === 'string' ? st.after : null;
    if (ref && byId.has(ref) && !seen.has(ref)) return sceneOf(byId.get(ref)!, seen.add(id));
    return typeof st.at === 'number' ? sceneAt(st.at) : span[0];
  };
  const groups = new Map(scenes.map(x => [x.file, [] as unknown[]])), fileOf = new Map(scenes.map(x => [x.scene, x.file]));
  for (const c of seq.clips as unknown[]) groups.get(isObj(c) ? fileOf.get(sceneOf(c))! : scenes[0].file)!.push(c);
  return { scenes, groups };
}

/** The graph as the files that keep it: path (inside the board's folder) → text. */
export function projectFiles(doc: Obj, ctx?: WriteContext, dir?: string): Map<string, string> {
  const files = new Map<string, string>(), top: Obj = { $format: FORMAT };
  doc = uncarried(doc);
  for (const [k, v] of Object.entries(doc)) {
    if (v === undefined) continue;
    if (k in COLLECTIONS && isObj(v)) {
      const pattern = COLLECTIONS[k], names = Object.keys(v), dirs = dirsFor(names);
      for (const n of names) { const rel = pattern.replace('*', dirs.get(n)!); files.set(rel, jsonText(itemFor(k, n, v[n], rel, files, ctx, dir))); }
      top[k] = { $files: pattern, order: names };
    } else if (k in SINGLE) {
      files.set(SINGLE[k], jsonText(v));
      top[k] = { $file: SINGLE[k] };
    } else if (k in LINES && Array.isArray(v)) {
      files.set(LINES[k], linesText(v));
      top[k] = { $lines: LINES[k] };
    } else top[k] = v;
  }
  files.set(PROJECT, jsonText(top));
  return files;
}
/** One item of a collection as its file holds it: its key first, a take's clips kept beside it. */
function itemFor(kind: string, name: string, v: unknown, file: string, files: Map<string, string>, ctx?: WriteContext, dir?: string): Obj {
  if (!isObj(v)) return { $name: name, $value: v };
  const out: Obj = { $name: name }, split = kind === 'sequences' ? clipGroups(name, v, file, ctx, dir) : null;
  for (const [k, x] of Object.entries(v)) {
    if (x === undefined) continue;
    if (k === 'clips' && split) {
      for (const [f, clips] of split.groups) files.set(path.posix.join(path.posix.dirname(file), f), linesText(clips));
      out[k] = { $scenes: split.scenes };
    } else if (kind === 'sequences' && k in TAKE_LINES && Array.isArray(x)) {
      files.set(path.posix.join(path.posix.dirname(file), TAKE_LINES[k]), linesText(x));
      out[k] = { $lines: TAKE_LINES[k] };
    } else out[k] = x;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Reading. Texts are kept by size and time per file, so a long-running process reads again only what changed.

const texts = new Map<string, { at: number; size: number; text: string }>();
function readText(file: string): string | null {
  let info;
  try { info = statSync(file); } catch { texts.delete(file); return null; }
  if (!info.isFile()) return null;
  const had = texts.get(file);
  if (had && had.at === info.mtimeMs && had.size === info.size) return had.text;
  const text = readFileSync(file, 'utf8');
  texts.set(file, { at: info.mtimeMs, size: info.size, text });
  return text;
}
const parseIn = (file: string, text: string): unknown => {
  try { return JSON.parse(text); } catch (e) { throw Object.assign(new Error(`${file} is not JSON: ${(e as Error).message}`), { status: 500 }); }
};
const readLines = (file: string): unknown[] | null => {
  const t = readText(file);
  if (t === null) return null;
  return t.split('\n').flatMap((l, i) => (l.trim() ? [parseIn(`${file}:${i + 1}`, l)] : []));
};
/** The files a pattern ("takes/*\/take.json") finds in a folder. */
function matching(dir: string, pattern: string): string[] {
  const i = pattern.indexOf('*'), head = pattern.slice(0, i), tail = pattern.slice(i + 1);
  let names: string[];
  try { names = readdirSync(path.join(dir, head)); } catch { return []; }
  // "stills/*.json": files of that ending; "takes/*/take.json": folders holding that file
  return names.filter(n => !n.startsWith('.'))
    .map(n => (tail.startsWith('/') ? `${head}${n}${tail}` : n.endsWith(tail) ? `${head}${n}` : ''))
    .filter(rel => rel && existsSync(path.join(dir, rel)));
}
/** The key of a collection's file that does not name its own: its folder's name, or its file's. */
const nameOf = (pattern: string, rel: string) => (pattern.includes('/*/') ? path.basename(path.dirname(rel)) : path.basename(rel).replace(/\.json$/, ''));
/** A value put back from where it is kept, if it says it is kept elsewhere. */
function resolve(dir: string, v: unknown): unknown {
  if (!isObj(v)) return v;
  if (typeof v.$file === 'string') return parseIn(v.$file, readText(path.join(dir, v.$file)) ?? 'null');
  if (typeof v.$lines === 'string') return readLines(path.join(dir, v.$lines)) ?? [];
  if (Array.isArray(v.$scenes)) {
    // a shot's clips, scene file by scene file in its span's order; a file added by hand in clips/ after them
    const listed = (v.$scenes as SceneFile[]).map(x => x.file), extra = matching(dir, 'clips/*.jsonl').filter(f => !listed.includes(f)).sort();
    return [...listed, ...extra].flatMap(f => readLines(path.join(dir, f)) ?? []);
  }
  if (typeof v.$files === 'string') {
    const order = Array.isArray(v.order) ? v.order.map(String) : [], found = new Map<string, unknown>();
    for (const rel of matching(dir, v.$files)) {
      const file = path.join(dir, rel), text = readText(file);
      if (text === null) continue;
      const item = parseIn(rel, text);
      if (!isObj(item)) continue;
      const { $name, $value, ...rest } = item, name = typeof $name === 'string' ? $name : nameOf(v.$files, rel);
      if ('$value' in item) { found.set(name, $value); continue; }
      const itemDir = path.dirname(file), out: Obj = {};
      for (const [k, x] of Object.entries(rest)) out[k] = resolve(itemDir, x);
      found.set(name, out);
    }
    // in the order kept; things added by hand since (a folder written with no change to project.json) after them
    const out: Obj = {};
    for (const n of order) if (found.has(n)) { out[n] = found.get(n); found.delete(n); }
    for (const n of [...found.keys()].sort()) out[n] = found.get(n);
    return out;
  }
  return v;
}

/** The graph kept in a board's folder, or null when it is not kept as files. */
export function readProject(dir: string): Obj | null {
  const text = readText(path.join(dir, PROJECT));
  if (text === null) return null;
  const top = parseIn(PROJECT, text);
  if (!isObj(top)) throw Object.assign(new Error(`${path.join(dir, PROJECT)} is not an object.`), { status: 500 });
  const doc: Obj = {};
  for (const [k, v] of Object.entries(top)) if (k !== '$format') doc[k] = resolve(dir, v);
  return carried(doc);
}

// ---------------------------------------------------------------------------------------------------------------
// Writing: only the files whose text changed, each through a file of its own renamed into place; files of things
// gone are taken away; project.json last, so a reader that sees the new index finds the files it names.

let tmpN = 0;
function put(file: string, text: string) {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${++tmpN}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}
/** Every file the store keeps in a board's folder now (the files it would take away when their thing is gone). */
function managed(dir: string): string[] {
  const out: string[] = [];
  for (const pattern of Object.values(COLLECTIONS)) for (const rel of matching(dir, pattern)) {
    out.push(rel);
    if (pattern.startsWith('takes/')) {
      const take = path.posix.dirname(rel);
      for (const lines of Object.values(TAKE_LINES)) { const l = path.posix.join(take, lines); if (existsSync(path.join(dir, l))) out.push(l); }
      out.push(...matching(path.join(dir, take), 'clips/*.jsonl').map(f => path.posix.join(take, f)));
    }
  }
  for (const rel of [...Object.values(SINGLE), ...Object.values(LINES)]) if (existsSync(path.join(dir, rel))) out.push(rel);
  return out;
}
/**
 * For scripts that write a board's graph themselves (scripts/*.mjs): the graph of a board under storyboards/motion
 * (motionDir), kept as files or, on an older board, as one file; written back the way it is kept.
 */
export function readGraph(motionDir: string, board: string): Obj | null {
  const dir = path.join(motionDir, board);
  if (isProject(dir)) return readProject(dir);
  const file = path.join(motionDir, `${board}.json`);
  return existsSync(file) ? parseIn(file, readFileSync(file, 'utf8')) as Obj : null;
}
export function writeGraph(motionDir: string, board: string, doc: Obj) {
  const dir = path.join(motionDir, board), file = path.join(motionDir, `${board}.json`);
  if (isProject(dir) || !existsSync(file)) writeProject(dir, doc);
  else put(file, `${JSON.stringify(doc, null, 1)}\n`);
}

/** Writes the graph into a board's folder as files; returns the paths written and taken away. */
export function writeProject(dir: string, doc: Obj, ctx?: WriteContext): { wrote: string[]; removed: string[] } {
  const files = projectFiles(doc, ctx, dir), wrote: string[] = [], removed: string[] = [];
  for (const [rel, text] of files) {
    if (rel === PROJECT) continue;
    const file = path.join(dir, rel);
    if (readText(file) === text) continue;
    put(file, text);
    wrote.push(rel);
  }
  for (const rel of managed(dir)) {
    if (files.has(rel)) continue;
    const file = path.join(dir, rel);
    rmSync(file, { force: true });
    texts.delete(file);
    removed.push(rel);
    // a folder left empty goes too (one holding anything else stays): a shot's clips/, then its take's
    for (let d = path.dirname(file); d.startsWith(dir) && d !== dir; d = path.dirname(d)) { try { rmdirSync(d); } catch { break; } }
  }
  const project = path.join(dir, PROJECT);
  if (readText(project) !== files.get(PROJECT)) { put(project, files.get(PROJECT)!); wrote.push(PROJECT); }
  return { wrote, removed };
}

// ---------------------------------------------------------------------------------------------------------------
// Carry: a take that opens on another take's last frame. Its take.json says
//   "carry": {"from": "ladder@ch", "ids": ["road", "core", "tag-*", "arrow", "camera"], "params": {"clock": {…}}}
// and those nodes are not kept in it. Reading puts each one in as the other take leaves it at its end (its place,
// params with `params` over them, the camera's view) and holds every channel the other take drove at its end value
// from the start (clips "carry~<id>~<channel>", before the take's own, so its own clips take over where they start; a
// key of null starts from the carried value). A node the take keeps itself (same id in its instances) is its own and
// only its channels are held. Writing takes carried nodes and holds out again; one changed since it was put in (the
// take restaged it) is kept as the take's own. So a change to the take before reaches this one the next time it is read.

export interface Carry { from: string; ids: string[]; params?: Record<string, Obj> }
const CARRY = 'carry~';
const canon = (v: unknown): string => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : isObj(v) ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v) ?? 'null');
/** The same for the same value whatever order its keys come in (an editor that writes a node back may reorder them). */
const fingerprint = (v: unknown) => createHash('sha1').update(canon(v)).digest('hex').slice(0, 10);
const idMatch = (ids: string[], id: string) => ids.some(p => (p.endsWith('*') ? id.startsWith(p.slice(0, -1)) : p === id));
const channelOfClip = (c: Obj) => (c.verb === 'enter' || c.verb === 'exit' ? 'in' : String(c.channel ?? ''));

/** Each clip's [start, end] in the take's layout seconds (a word's start is where the layout put it). */
function laidWindows(clips: Obj[]): Map<string, [number, number]> {
  const byId = new Map(clips.map(c => [String(c.id), c])), out = new Map<string, [number, number]>();
  const win = (c: Obj, seen: Set<string>): [number, number] => {
    const id = String(c.id), had = out.get(id);
    if (had) return had;
    const st = isObj(c.start) ? c.start : {}, len = Number(c.length) || 0;
    let t0 = 0;
    const ref = (k: string) => { const r = byId.get(String(st[k])); return r && !seen.has(String(r.id)) ? win(r, new Set([...seen, id])) : null; };
    if (typeof st.with === 'string') t0 = (ref('with')?.[0] ?? 0) + (Number(st.offset) || 0);
    else if (typeof st.after === 'string') t0 = (ref('after')?.[1] ?? 0) + (Number(st.gap) || 0);
    else if (typeof st.at === 'number') t0 = st.at;
    const w: [number, number] = [t0, t0 + len];
    out.set(id, w);
    return w;
  };
  for (const c of clips) win(c, new Set());
  return out;
}

/** The value a clip leaves its property at when it is over (undefined: it says nothing). */
function clipEnd(c: Obj): unknown {
  if (c.verb === 'keys') { const keys = Array.isArray(c.keys) ? c.keys as unknown[][] : []; for (let i = keys.length - 1; i >= 0; i--) if (keys[i]?.[1] != null) return keys[i][1]; return undefined; }
  if (c.verb === 'drive') return c.to ?? 1;
  if (c.verb === 'enter') return c.to ?? 1;
  if (c.verb === 'exit') return c.to ?? 0;
  return undefined;
}

/**
 * Every node of a take as its last frame has it: its place (at, with each at.* clip's last value), params (a
 * camera's view among them) and the channels its clips drove, at their end values. For a take kept as files, read
 * (with its own carry put in) by readGraph / readMotion.
 */
export function endState(seq: Obj): Record<string, { node: Obj; ch: Record<string, unknown> }> {
  const insts = (Array.isArray(seq.instances) ? seq.instances : []) as Obj[], clips = (Array.isArray(seq.clips) ? seq.clips : []) as Obj[];
  const out: Record<string, { node: Obj; ch: Record<string, unknown> }> = {};
  for (const n of insts) out[String(n.id)] = { node: { ...n, at: { ...(n.at as Obj) }, params: { ...(n.params as Obj ?? {}) } }, ch: {} };
  const camera = insts.find(n => n.type === 'camera')?.id ?? 'camera', win = laidWindows(clips);
  const groups = new Map<string, Obj[]>();
  for (const c of clips) { const k = `${c.target}|${channelOfClip(c)}`; groups.set(k, [...groups.get(k) ?? [], c]); }
  for (const [k, list] of groups) {
    const [target, channel] = k.split('|'), o = out[target];
    if (!o) continue;
    // the take's own clips decide; a hold carried in only when none of its own drives that channel
    const own = list.filter(c => !String(c.id).startsWith(CARRY)), pool = own.length ? own : list;
    let best: Obj | null = null, bestEnd = -Infinity;
    pool.forEach(c => { const e = win.get(String(c.id))?.[1] ?? 0; if (e >= bestEnd) { best = c; bestEnd = e; } });
    const v = best ? clipEnd(best) : undefined;
    if (v === undefined) continue;
    if (channel.startsWith('at.')) (o.node.at as Obj)[channel.slice(3)] = v;
    else if (target === camera) (o.node.params as Obj)[channel] = v;
    else o.ch[channel] = v;
  }
  return out;
}

/** The graph with every take's carry put in (takes in any order; a carry from a take that carries is resolved first). */
export function carried(doc: Obj): Obj {
  const seqs = isObj(doc.sequences) ? doc.sequences as Record<string, Obj> : null;
  if (!seqs || !Object.values(seqs).some(q => isObj(q) && isObj(q.carry))) return doc;
  const done = new Set<string>(), busy = new Set<string>();
  const resolveTake = (key: string) => {
    const seq = seqs[key];
    if (done.has(key) || !isObj(seq) || !isObj(seq.carry)) { done.add(key); return; }
    if (busy.has(key)) throw Object.assign(new Error(`Takes carry from each other in a ring: ${[...busy, key].join(' → ')}.`), { status: 500 });
    busy.add(key);
    const carry = seq.carry as unknown as Carry, from = String(carry.from ?? ''), src = seqs[from];
    if (!isObj(src)) { busy.delete(key); done.add(key); seq.carryProblem = `carries from "${from}", which is not a take of this board`; return; }
    resolveTake(from);
    const end = endState(src), ids = Array.isArray(carry.ids) ? carry.ids.map(String) : [];
    const insts = (Array.isArray(seq.instances) ? seq.instances : []) as Obj[], own = new Set(insts.map(n => String(n.id)));
    const added: Obj[] = [], holds: Obj[] = [];
    for (const n of (src.instances as Obj[] ?? [])) {
      const id = String(n.id);
      if (!idMatch(ids, id) || !end[id]) continue;
      const e = end[id];
      if (!own.has(id)) {
        const { carried: _c, ...node } = e.node; void _c;
        const params = { ...(node.params as Obj), ...(carry.params?.[id] ?? {}) }, inst: Obj = { ...node, params };
        if (!Object.keys(params).length) delete inst.params;
        added.push({ ...inst, carried: `${from}#${fingerprint(inst)}` });
      }
      if (n.type === 'camera') continue;
      for (const [chn, v] of Object.entries(e.ch)) {
        const clip: Obj = { id: `${CARRY}${id}~${chn}`, target: id, verb: 'keys', channel: chn, keys: [[0, v], [1, v]], start: { at: 0 }, length: Number(seq.length) || 1, by: 'hand' };
        holds.push({ ...clip, carried: `${from}#${fingerprint(clip)}` });
      }
    }
    // carried nodes first (they are the world the take opens in), then its own; holds before its own clips
    seq.instances = [...added, ...insts];
    seq.clips = [...holds, ...((Array.isArray(seq.clips) ? seq.clips : []) as Obj[])];
    busy.delete(key); done.add(key);
  };
  for (const key of Object.keys(seqs)) resolveTake(key);
  return doc;
}

/** The graph as its files keep it: carried nodes and holds out of every take, those the take changed since kept as its own. */
export function uncarried(doc: Obj): Obj {
  const seqs = isObj(doc.sequences) ? doc.sequences as Record<string, Obj> : null;
  if (!seqs) return doc;
  const same = (x: Obj) => { const { carried: mark, ...rest } = x; const h = String(mark ?? '').split('#')[1]; return !!h && fingerprint(rest) === h; };
  let changed = false;
  const out: Record<string, Obj> = {};
  for (const [key, seq] of Object.entries(seqs)) {
    if (!isObj(seq) || !((seq.instances as Obj[] ?? []).some(n => n?.carried) || (seq.clips as Obj[] ?? []).some(c => c?.carried) || 'carryProblem' in seq)) { out[key] = seq; continue; }
    changed = true;
    const { carryProblem: _p, ...q } = seq; void _p;
    q.instances = (seq.instances as Obj[]).flatMap(n => (!n.carried ? [n] : same(n) ? [] : [(({ carried: _m, ...r }) => r)(n)]));
    q.clips = (seq.clips as Obj[]).flatMap(c => (!c.carried ? [c] : same(c) ? [] : [(({ carried: _m, ...r }) => ({ ...r, id: String(r.id).replace(CARRY, 'held-').replace(/~/g, '-') }))(c)]));
    out[key] = q;
  }
  return changed ? { ...doc, sequences: out } : doc;
}
