// Lineage: what in a board was copied from what, so a change to the original reaches its copies (the creator's ask,
// 2026-11-15: "when a component got copied or extended, keep a graph, so when changes are made the agent checks the
// copies and applies them"). Kept per board in storyboards/motion/<board>/lineage.json; the original as it was when
// copied (or last brought over) in .lineage/<id>.base, so a later change to it can be merged into a copy that has
// changes of its own (git merge-file, three ways).
//
//   kind "fork"        a board part's code copied into one take (motion/fork)
//   kind "take-copy"   a take's file copied under a new take (motion/copy): its take.json, clips, own code
//   kind "copy"        anything copied by hand or by a chat (studio deps add <source> <copy>)
//   kind "generated"   a take a script writes (scripts/memory-chapters.mjs): its files by the script; a take edited by
//                      hand since is never written over (guardGenerated), a script changed since is said
//
// Live links need no record and are found from the graph each time (dependentsOf): a take that carries from another
// (Sequence.carry), a part that extends another, a take's own part that shadows a board part of the same name.
//
// Paths are relative to the data folder (the one holding storyboards/), so a copy across boards is one link. A part
// kept as a folder is one unit, its files joined as the store joins them ("//# file: <name>" lines).
// Dependency-free (node: built-ins only), so the store, the API and plain scripts share it.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fmt, readProject, uncarried, writeProject } from './project-files.ts';

export type LinkKind = 'fork' | 'take-copy' | 'copy' | 'generated';
export interface Link {
  id: string;
  kind: LinkKind;
  /** The original: a file or a folder (a part of several files, a take). */
  source: string;
  /** The copy. */
  copy: string;
  by: string;
  at: number;
  note?: string;
  /** The original's hash when copied or last brought over (its text then kept in .lineage/<id>.base). */
  base: string;
  /** The copy's hash then; null: it was already changed by hand when recorded. */
  mine: string | null;
}
export type LinkState =
  | 'same'          // neither changed
  | 'own-edits'     // the copy changed, the original did not: nothing to bring over
  | 'behind'        // the original changed, the copy did not: bring it over as it is
  | 'diverged'      // both changed: merge the original's change into the copy
  | 'hand-edited'   // generated: edited by hand since the script wrote it (the script must not write it again)
  | 'script-changed' // generated: the script changed since it wrote it, the take did not (write it again if it concerns it)
  | 'source-gone' | 'copy-gone';
export interface LinkStatus extends Link { state: LinkState }

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const sha = (t: string) => createHash('sha1').update(t).digest('hex').slice(0, 12);

/** The data folder (holding storyboards/) from the motion folder (storyboards/motion). */
export const dataRoot = (motionDir: string) => path.resolve(motionDir, '..', '..');
const boardDir = (motionDir: string, board: string) => path.join(motionDir, board);
const fileOf = (motionDir: string, board: string) => path.join(boardDir(motionDir, board), 'lineage.json');
const baseOf = (motionDir: string, board: string, id: string) => path.join(boardDir(motionDir, board), '.lineage', `${id}.base`);
const abs = (motionDir: string, rel: string) => path.join(dataRoot(motionDir), rel);
/** A path relative to the data folder, from an absolute one or one relative to the board's folder. */
export function relPath(motionDir: string, board: string, p: string): string {
  // relative: from the board's folder when it is there, else from the data folder (storyboards/…, scripts/…)
  const inBoard = path.join(boardDir(motionDir, board), p);
  const a = path.isAbsolute(p) ? p : existsSync(inBoard) || !existsSync(path.join(dataRoot(motionDir), p)) ? inBoard : path.join(dataRoot(motionDir), p);
  return path.relative(dataRoot(motionDir), a).split(path.sep).join('/');
}

/** A take's folder (storyboards/motion/<board>/takes/<key>): its board folder and key. */
const takeOf = (file: string) => { const m = /^(.*[\\/]storyboards[\\/]motion[\\/][^\\/]+)[\\/]takes[\\/]([^\\/]+)[\\/]?$/.exec(file); return m ? { dir: m[1], key: m[2] } : null; };
const CLIPS_MARK = '\n//# clips\n';
/**
 * A take as text to compare and merge: what it says itself (carried nodes left out), its fields one per line and its
 * clips one per line in id order, so the store moving clips between scene files is no change.
 */
function takeText(dir: string, key: string): string | null {
  const g = readProject(dir), q = g && (uncarried(g).sequences as Record<string, Record<string, unknown>>)?.[key];
  if (!q) return null;
  const { clips, ...rest } = q, list = (Array.isArray(clips) ? clips : []) as Record<string, unknown>[];
  return `${fmt(rest)}${CLIPS_MARK}${[...list].sort((a, b) => String(a.id).localeCompare(String(b.id))).map(c => JSON.stringify(c)).join('\n')}\n`;
}
function writeTakeText(dir: string, key: string, text: string) {
  const i = text.indexOf(CLIPS_MARK);
  if (i < 0) throw Object.assign(new Error(`The merged ${key} lost its clips line: settle it by hand.`), { status: 422 });
  const rest = JSON.parse(text.slice(0, i)), clips = text.slice(i + CLIPS_MARK.length).split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
  const g = readProject(dir)!, seqs = g.sequences as Record<string, unknown>;
  seqs[key] = { ...rest, clips };
  writeProject(dir, g);
}

/** A unit's text: a take's (takeText), a file's, or a part folder's files joined in name order as the store joins them. */
function unitText(file: string): string | null {
  const take = takeOf(file);
  if (take) return takeText(take.dir, take.key);
  let st;
  try { st = statSync(file); } catch { return null; }
  if (st.isFile()) return readFileSync(file, 'utf8');
  if (!st.isDirectory()) return null;
  const names = readdirSync(file).filter(n => !n.startsWith('.')).sort();
  const js = names.filter(n => n.endsWith('.js'));
  if (js.length && js.length === names.filter(n => statSync(path.join(file, n)).isFile()).length) {
    const texts = js.map(n => readFileSync(path.join(file, n), 'utf8'));
    return js.length === 1 ? texts[0] : js.map((n, i) => `//# file: ${n}\n${texts[i].endsWith('\n') ? texts[i] : `${texts[i]}\n`}`).join('');
  }
  const walk = (d: string, pre: string): string[] => readdirSync(d).filter(n => !n.startsWith('.')).sort().flatMap(n => {
    const f = path.join(d, n);
    return statSync(f).isDirectory() ? walk(f, `${pre}${n}/`) : [`//# path: ${pre}${n}\n${readFileSync(f, 'utf8')}`];
  });
  return walk(file, '').join('');
}
/** A unit's text written back: a file, or a part's folder split at its "//# file:" lines. */
function writeUnit(file: string, text: string) {
  const take = takeOf(file);
  if (take) return writeTakeText(take.dir, take.key, text);
  let dir = false;
  try { dir = statSync(file).isDirectory(); } catch { /* new */ }
  if (!dir) { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); return; }
  const parts = text.split(/^\/\/# file: ([\w.@-]+\.js)[ \t]*\n/m);
  if (parts.length < 3) { const js = readdirSync(file).filter(n => n.endsWith('.js')); writeFileSync(path.join(file, js[0] ?? 'part.js'), text); return; }
  for (let i = 1; i < parts.length; i += 2) writeFileSync(path.join(file, parts[i]), parts[i + 1]);
}

export function readLinks(motionDir: string, board: string): Link[] {
  try { const j = JSON.parse(readFileSync(fileOf(motionDir, board), 'utf8')); return Array.isArray(j?.links) ? j.links : []; } catch { return []; }
}
function writeLinks(motionDir: string, board: string, links: Link[]) {
  const file = fileOf(motionDir, board);
  if (!links.length) { rmSync(file, { force: true }); return; }
  writeFileSync(file, `{\n "$about": "What was copied from what (tools/motion/lineage.ts): studio deps lists what changed since.",\n "links": [\n${links.map(l => `  ${JSON.stringify(l)}`).join(',\n')}\n ]\n}\n`);
}

/**
 * Records that `copy` was made from `source` (paths relative to the data folder, or absolute): the original kept as it
 * is now, to merge its later changes from. A link for the same pair is renewed. handEdited: the copy already differs
 * on purpose (a generated take edited by hand before it was tracked).
 */
export function record(motionDir: string, board: string, l: { kind: LinkKind; source: string; copy: string; by?: string; note?: string; handEdited?: boolean }): Link {
  const source = relPath(motionDir, board, l.source), copy = relPath(motionDir, board, l.copy);
  const st = unitText(abs(motionDir, source)), ct = unitText(abs(motionDir, copy));
  if (st === null) throw Object.assign(new Error(`No ${source} to record as an original.`), { status: 404 });
  if (ct === null) throw Object.assign(new Error(`No ${copy} to record as a copy.`), { status: 404 });
  const links = readLinks(motionDir, board), had = links.find(x => x.source === source && x.copy === copy);
  const id = had?.id ?? `${l.kind}-${sha(`${source}>${copy}`).slice(0, 8)}`;
  const link: Link = { id, kind: l.kind, source, copy, by: l.by ?? 'hand', at: Date.now(), ...(l.note && { note: l.note }), base: sha(st), mine: l.handEdited ? null : sha(ct) };
  mkdirSync(path.dirname(baseOf(motionDir, board, id)), { recursive: true });
  writeFileSync(baseOf(motionDir, board, id), st);
  writeLinks(motionDir, board, [...links.filter(x => x.id !== id), link]);
  return link;
}

export function stateOf(motionDir: string, board: string, l: Link): LinkState {
  const st = unitText(abs(motionDir, l.source)), ct = unitText(abs(motionDir, l.copy));
  if (ct === null) return 'copy-gone';
  if (st === null) return 'source-gone';
  const srcMoved = sha(st) !== l.base, copyMoved = l.mine === null || sha(ct) !== l.mine;
  if (l.kind === 'generated') return copyMoved ? 'hand-edited' : srcMoved ? 'script-changed' : 'same';
  return srcMoved ? (copyMoved ? 'diverged' : 'behind') : copyMoved ? 'own-edits' : 'same';
}
export const status = (motionDir: string, board: string): LinkStatus[] =>
  readLinks(motionDir, board).map(l => ({ ...l, state: stateOf(motionDir, board, l) }));

function linkById(motionDir: string, board: string, id: string): Link {
  const l = readLinks(motionDir, board).find(x => x.id === id || x.copy.endsWith(id));
  if (!l) throw Object.assign(new Error(`No link "${id}" on ${board}: studio deps lists them.`), { status: 404 });
  return l;
}
function tmpFile(name: string, text: string) {
  const d = path.join(os.tmpdir(), 'studio-lineage'); mkdirSync(d, { recursive: true });
  const f = path.join(d, `${process.pid}-${Date.now()}-${name}`); writeFileSync(f, text); return f;
}
function git(args: string[]): { out: string; code: number } {
  try { return { out: execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 }), code: 0 }; } catch (e) { const x = e as { stdout?: string; status?: number }; return { out: x.stdout ?? '', code: x.status ?? 1 }; }
}

/** What changed in the original since it was copied (or last brought over): a unified diff, base → now. */
export function diff(motionDir: string, board: string, id: string): string {
  const l = linkById(motionDir, board, id), base = readFileSync(baseOf(motionDir, board, l.id), 'utf8'), now = unitText(abs(motionDir, l.source)) ?? '';
  if (base === now) return `${l.source}: unchanged since ${l.kind === 'generated' ? 'the script wrote ' : 'copied into '}${l.copy}.`;
  const a = tmpFile('base', base), b = tmpFile('now', now);
  const { out } = git(['diff', '--no-index', '--no-color', '-U2', a, b]);
  rmSync(a, { force: true }); rmSync(b, { force: true });
  return `${l.source} since ${new Date(l.at).toISOString().slice(0, 16)} (copy: ${l.copy})\n${out.split('\n').slice(4).join('\n')}`;
}

/**
 * Brings the original's change since the copy was made into the copy: as it is when the copy has no changes of its
 * own, merged three ways when it has. Conflicts: nothing written, the merge with its markers returned for the agent to
 * settle by hand (then ack). Generated takes are never applied here (the script writes them).
 */
export function apply(motionDir: string, board: string, id: string): { link: string; state: LinkState; wrote: boolean; conflicts?: number; merged?: string } {
  const l = linkById(motionDir, board, id), state = stateOf(motionDir, board, l);
  if (l.kind === 'generated') throw Object.assign(new Error(`${l.copy} is written by ${l.source}: change the script and write it again, or edit the take by hand.`), { status: 409 });
  if (state === 'same' || state === 'own-edits') return { link: l.id, state, wrote: false };
  if (state === 'source-gone' || state === 'copy-gone') throw Object.assign(new Error(`${state}: drop the link (studio deps drop ${l.id}).`), { status: 409 });
  const src = unitText(abs(motionDir, l.source))!;
  if (state === 'behind') { writeUnit(abs(motionDir, l.copy), src); ack(motionDir, board, l.id); return { link: l.id, state, wrote: true }; }
  const mine = tmpFile('copy', unitText(abs(motionDir, l.copy))!), base = tmpFile('base', readFileSync(baseOf(motionDir, board, l.id), 'utf8')), theirs = tmpFile('source', src);
  const { out, code } = git(['merge-file', '-p', '-L', l.copy, '-L', 'base', '-L', l.source, mine, base, theirs]);
  for (const f of [mine, base, theirs]) rmSync(f, { force: true });
  if (code !== 0) return { link: l.id, state, wrote: false, conflicts: code, merged: out };
  writeUnit(abs(motionDir, l.copy), out);
  ack(motionDir, board, l.id);
  return { link: l.id, state, wrote: true };
}

/** The original as it is now taken as seen: what changed in it is not to be brought over (or was, by hand). */
export function ack(motionDir: string, board: string, id: string): Link {
  const links = readLinks(motionDir, board), l = links.find(x => x.id === id) ?? linkById(motionDir, board, id);
  const st = unitText(abs(motionDir, l.source)), ct = unitText(abs(motionDir, l.copy));
  if (st === null || ct === null) throw Object.assign(new Error(`${st === null ? l.source : l.copy} is gone: drop the link.`), { status: 409 });
  writeFileSync(baseOf(motionDir, board, l.id), st);
  const next: Link = { ...l, base: sha(st), ...(l.kind !== 'generated' || l.mine !== null ? { mine: sha(ct) } : {}), at: Date.now() };
  writeLinks(motionDir, board, links.map(x => (x.id === l.id ? next : x)));
  return next;
}
export function drop(motionDir: string, board: string, id: string) {
  const l = linkById(motionDir, board, id);
  writeLinks(motionDir, board, readLinks(motionDir, board).filter(x => x.id !== l.id));
  rmSync(baseOf(motionDir, board, l.id), { force: true });
  return l;
}

/**
 * Before a script writes a take: refuses one edited by hand since that script wrote it (unless force), so a hand edit
 * is never thrown away by writing again. After writing, call wroteGenerated to renew the link.
 */
export function guardGenerated(motionDir: string, board: string, key: string, force = false) {
  const copy = relPath(motionDir, board, `takes/${key}`);
  const l = readLinks(motionDir, board).find(x => x.kind === 'generated' && x.copy === copy);
  if (!l || force) return;
  if (stateOf(motionDir, board, l) === 'hand-edited') throw Object.assign(new Error(`${key} was edited by hand since ${l.source} wrote it: writing it again would lose those edits. Port them into the script, or write it anyway with FORCE=1.`), { status: 409 });
}
export function wroteGenerated(motionDir: string, board: string, key: string, script: string) {
  return record(motionDir, board, { kind: 'generated', source: script, copy: `takes/${key}`, by: path.basename(script) });
}

/** Live links found from the graph: what depends on a take or a part without a copy. */
export interface LiveLink { kind: 'carry' | 'extends' | 'shadow'; from: string; to: string; note: string }
export function liveLinks(graph: Record<string, unknown>): LiveLink[] {
  const out: LiveLink[] = [], seqs = isObj(graph.sequences) ? graph.sequences as Record<string, Record<string, unknown>> : {}, comps = isObj(graph.components) ? graph.components as Record<string, Record<string, unknown>> : {};
  for (const [key, q] of Object.entries(seqs)) {
    const c = isObj(q.carry) ? q.carry : null;
    if (c) out.push({ kind: 'carry', from: `take ${String(c.from)}`, to: `take ${key}`, note: `${key} opens on ${String(c.from)}'s last frame (${(c.ids as string[] ?? []).length} nodes); a change there reaches it by itself: check the cut` });
    for (const type of Object.keys(isObj(q.components) ? q.components : {})) if (comps[type]) out.push({ kind: 'shadow', from: `part ${type}`, to: `take ${key}`, note: `${key} draws its own copy of ${type}, not the board's: a change to the board's part does not reach it` });
  }
  for (const [type, d] of Object.entries(comps)) if (typeof d.extends === 'string') out.push({ kind: 'extends', from: `part ${d.extends}`, to: `part ${type}`, note: `${type} extends ${d.extends} (calls its draw as base): a change to ${d.extends} changes it too: check it` });
  return out;
}

/**
 * What depends on a file of the board (an absolute path or one relative to its folder): recorded copies of it, takes
 * that carry from its take, parts that extend its part, takes with their own copy of it. Lines to tell an agent that
 * just changed it; empty when nothing does.
 */
export function dependentsOf(motionDir: string, board: string, file: string, graph: Record<string, unknown> | null): string[] {
  const rel = relPath(motionDir, board, file), out: string[] = [];
  for (const l of readLinks(motionDir, board)) {
    const inSource = rel === l.source || rel.startsWith(`${l.source.replace(/\/$/, '')}/`), inCopy = rel === l.copy || rel.startsWith(`${l.copy.replace(/\/$/, '')}/`);
    if (inSource && l.kind !== 'generated') out.push(`${l.copy} is a copy of it (${l.kind} ${l.id}): studio deps diff ${l.id}, then apply ${l.id} (merges this change into the copy) or ack ${l.id} (not wanted there)`);
    if (inCopy && l.kind === 'generated') out.push(`${l.copy.split('/').slice(-1)[0]} is written by ${l.source}: this hand edit makes the script refuse to write it again; port the change into the script if it should stay`);
  }
  const m = /(?:^|\/)storyboards\/motion\/[^/]+\/(takes|parts)\/([^/]+)\//.exec(rel);
  if (m && graph) {
    const name = m[2], live = liveLinks(graph);
    const who = m[1] === 'takes' ? `take ${name}` : `part ${name}`;
    for (const x of live) if (x.from === who) out.push(x.note);
  }
  return out;
}
