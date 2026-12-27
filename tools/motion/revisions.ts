// Revisions of a scene's picture, to switch between. A revision is what the scene draws with, copied whole: for a video
// scene the take it plays, the code of the parts that take places and its overlay; for a lesson, a step's own entry in
// lesson.json, and (apart, since every step draws with it) the lesson's drawing. One is kept whenever a board's files
// have settled after a change, whoever made it (watchRevisions), and the first time a board is asked for, one for each
// commit of its folder in git. The creator may name any. Kept in renders/revisions/<board>/: index.json (each list of
// revisions, newest first) and blobs/ (each revision's copy, by the hash of what it draws).
//
// Switched to, a video scene's revision is played by that scene alone: by a take that already draws exactly it, else by
// a take made from the copy ("<scene>@rev-<hash>"), with a copy of its own of each part that differs from the board's;
// the other scenes, and the board's parts, stay as they are. A step's entry goes back into lesson.json for that step
// alone. The lesson's drawing goes back for every step. What is switched away from is kept first, so it can be
// switched back to.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { watch } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { LESSON_FILE, type LessonFile } from '../../src/lesson/build.ts';
import { resolveDefs, sequenceDefs } from '../../src/mg/validate.ts';
import type { ComponentDef, MotionDoc, Sequence } from '../../src/mg/types.ts';
import { BOARD_NAME } from '../../src/storyboard/types.ts';
import { DATA_ROOT } from '../paths.ts';
import { readStoryboard, STORYBOARDS_DIR } from '../storyboard-store.ts';
import { readProject, safeName } from './project-files.ts';
import { codeFile, codeOfFile, componentsOf, motionPlay, overlayFile, projectDir, readCode, readMotion, updateMotion, writeCode } from './store.ts';

const run = promisify(execFile);
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
/** The most revisions a list keeps; named ones are never dropped. */
const MOST = 60;
/** The most commits read from git, the newest. */
const COMMITS = 30;
/** How long a board's files must be still before what they draw is kept: a burst of saves is one revision. */
const QUIET_MS = 15_000;

export interface Revision { id: string; at: number; hash: string; label: string; name?: string }
export interface RevisionList { id: string; title: string; about: string; entries: (Revision & { current: boolean })[] }
interface Index { version: 1; backfilled?: boolean; lists: Record<string, Revision[]> }

interface PartCopy { def: Record<string, unknown>; code: string | null; uses?: string[] }
interface DrawingCopy { kind: 'drawing'; play: string; seq: Sequence; parts: Record<string, PartCopy>; overlay: string | null }
type Copy = DrawingCopy | { kind: 'none' } | { kind: 'step'; step: Record<string, unknown> };

const canon = (v: unknown): string => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object'
  ? `{${Object.keys(v).filter(k => (v as Record<string, unknown>)[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(',')}}`
  : JSON.stringify(v) ?? 'null');
const sha = (v: unknown) => createHash('sha1').update(canon(v)).digest('hex').slice(0, 16);
/** What a copy draws, hashed: not the take's name; for a lesson's drawing not what lesson.json sets (its scenes and length). */
function hashOfCopy(c: Copy, lesson = false): string {
  if (c.kind !== 'drawing') return sha(c);
  const { play: _, seq, ...rest } = c;
  const { scene, span, length, ...drawn } = seq;
  return sha({ ...rest, seq: lesson ? drawn : { ...drawn, scene, span, length } });
}
const bare = (def: Record<string, unknown>) => { const { code: _c, made: _m, ...d } = def; return d; };

/** Where a board's code and lesson.json are read from: the board's folder, or a commit of it set out elsewhere. */
type Reader = (file: string) => Promise<string>;

/** A take copied: its graph (what it carries put in, so it stands alone), the code of each part it places, its overlay. */
async function copyTake(motion: MotionDoc, play: string, defs: Record<string, ComponentDef>, read: Reader): Promise<DrawingCopy | null> {
  const take = motion.sequences[play];
  if (!take) return null;
  const { components: own = {}, made: _made, carry: _carry, carryProblem: _problem, overlay, ...graph } = take;
  const unmarked = <T extends object>(x: T) => { const { carried: _, ...rest } = x as T & { carried?: unknown }; return rest as T; };
  const seq = { ...graph, instances: graph.instances.map(unmarked), clips: graph.clips.map(unmarked) } as Sequence;
  const all = resolveDefs(sequenceDefs(defs, take)), need = new Set<string>();
  const add = (t: string) => {
    if (need.has(t)) return;
    need.add(t);
    const d = all[t] as ComponentDef | undefined;
    if (d?.extends) add(d.extends);
    for (const p of d?.parts ?? []) add(p.type);
  };
  for (const n of take.instances) add(n.type);
  const parts: Record<string, PartCopy> = {};
  for (const type of [...need].sort()) {
    const d = own[type] ?? motion.components[type];
    if (!d) continue;   // one of the kit's
    parts[type] = { def: bare(d), code: d.code ? await read(d.code.file).catch(() => null) : null, ...(d.code?.uses && { uses: d.code.uses }) };
  }
  return JSON.parse(JSON.stringify({ kind: 'drawing', play, seq, parts, overlay: overlay ? await read(overlay.file).catch(() => null) : null })) as DrawingCopy;
}

const dirOf = (board: string) => path.join(DATA_ROOT, 'renders', 'revisions', board);
const indexFile = (board: string) => path.join(dirOf(board), 'index.json');
const blobFile = (board: string, hash: string) => path.join(dirOf(board), 'blobs', `${hash}.json`);
async function readIndex(board: string): Promise<Index> {
  const text = await readFile(indexFile(board), 'utf8').catch(() => null);
  return text ? JSON.parse(text) as Index : { version: 1, lists: {} };
}
async function writeIndex(board: string, index: Index) {
  await mkdir(dirOf(board), { recursive: true });
  const tmp = `${indexFile(board)}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(index, null, 1)}\n`);
  await rename(tmp, indexFile(board));
}

/** One thing at a time for a board: a capture never writes over a switch's. */
const queues = new Map<string, Promise<unknown>>();
function inTurn<T>(board: string, work: () => Promise<T>): Promise<T> {
  const next = (queues.get(board) ?? Promise.resolve()).catch(() => undefined).then(work);
  queues.set(board, next);
  return next;
}

/** What changed between two copies, in words. */
function changed(was: Copy | null, now: Copy, first: string): string {
  if (now.kind === 'none') return 'no take';
  if (!was || was.kind !== now.kind) return first;
  if (now.kind === 'step') {
    const a = (was as Extract<Copy, { kind: 'step' }>).step, b = now.step;
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => canon(a[k]) !== canon(b[k]));
    return keys.length ? `changed: ${keys.join(', ')}` : first;
  }
  const a = was as DrawingCopy, said: string[] = [];
  const parts = [...new Set([...Object.keys(a.parts), ...Object.keys(now.parts)])].filter(t => canon(a.parts[t]) !== canon(now.parts[t]));
  if (parts.length) said.push(`${parts.length > 1 ? 'parts' : 'part'} ${parts.slice(0, 4).join(', ')}${parts.length > 4 ? ` and ${parts.length - 4} more` : ''}`);
  if (canon(a.seq.instances) !== canon(now.seq.instances)) said.push('what is on screen');
  if (canon(a.seq.clips) !== canon(now.seq.clips)) said.push('motion');
  if (a.overlay !== now.overlay) said.push('overlay');
  return said.length ? `changed: ${said.join(', ')}` : 'changed: the take';
}

interface Found { list: string; copy: Copy; lesson: boolean }

/** What every scene (or a lesson's every step, and its drawing) draws with, in a board's files. */
async function copies(motion: MotionDoc, scenes: string[], lesson: LessonFile | null, read: Reader, defs: Record<string, ComponentDef>): Promise<Found[]> {
  const out: Found[] = [], taken = new Map<string, Promise<DrawingCopy | null>>();
  const take = (key: string) => { let t = taken.get(key); if (!t) taken.set(key, t = copyTake(motion, key, defs, read)); return t; };
  if (lesson) {
    for (const step of lesson.steps) out.push({ list: `step:${step.id}`, copy: { kind: 'step', step: step as unknown as Record<string, unknown> }, lesson: true });
    const drawing = await take(lesson.take);
    if (drawing) out.push({ list: 'drawing', copy: drawing, lesson: true });
    return out;
  }
  for (const scene of scenes) {
    const key = motion.play?.[scene], copy = key ? await take(key) : null;
    if (copy) out.push({ list: `scene:${scene}`, copy, lesson: false });
  }
  return out;
}

/** The copies not yet in their lists added to them, each as of `at`; true when any was. */
async function keep(board: string, index: Index, found: Found[], at: number, subject?: string): Promise<boolean> {
  let added = false;
  for (const f of found) {
    const entries = index.lists[f.list] ??= [], hash = hashOfCopy(f.copy, f.lesson);
    if (entries.some(e => e.hash === hash)) continue;
    const before = entries.find(e => e.at <= at);
    const was = before ? JSON.parse(await readFile(blobFile(board, before.hash), 'utf8').catch(() => 'null')) as Copy | null : null;
    await mkdir(path.dirname(blobFile(board, hash)), { recursive: true });
    await writeFile(blobFile(board, hash), JSON.stringify(f.copy));
    const what = changed(was, f.copy, 'as first kept');
    entries.push({ id: `${at.toString(36)}-${hash.slice(0, 6)}`, at, hash, label: subject ? `${subject} (${what})`.slice(0, 200) : what });
    entries.sort((a, b) => b.at - a.at);
    // the oldest unnamed go first
    for (let i = entries.length - 1; i >= 0 && entries.length > MOST; i--) if (!entries[i].name) entries.splice(i, 1);
    added = true;
  }
  return added;
}

async function lessonOfFolder(read: Reader): Promise<LessonFile | null> {
  const text = await read(LESSON_FILE).catch(() => null);
  if (!text) return null;
  try { const f = JSON.parse(text) as LessonFile; return Array.isArray(f.steps) && typeof f.take === 'string' ? f : null; } catch { return null; }
}

/** A board's drawing as it is now. */
async function now(board: string): Promise<Found[]> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  if (!motion) return [];
  const read: Reader = file => (file === LESSON_FILE ? readFile(path.join(projectDir(board), file), 'utf8') : readCode(board, file));
  return copies(motion, doc.scenes.map(s => s.id), doc.kind === 'lesson' ? await lessonOfFolder(read) : null, read, (await componentsOf(board, motion)).defs);
}

/** A revision for each of the newest commits of the board's folder, oldest first (a commit that cannot be read is passed over). */
async function backfill(board: string, index: Index) {
  const dir = projectDir(board), git = (args: string[], cwd: string) => run('git', args, { cwd, maxBuffer: 16_000_000 }).then(r => r.stdout);
  const root = (await git(['rev-parse', '--show-toplevel'], dir).catch(() => '')).trim();
  if (!root) return;
  const folder = path.relative(root, dir);
  const log = await git(['log', '-n', String(COMMITS), '--format=%H%x09%ct%x09%s', '--', folder], root).catch(() => '');
  const doc = await readStoryboard(board);
  for (const line of log.split('\n').filter(Boolean).reverse()) {
    const [commit, ct, ...subject] = line.split('\t'), tmp = await mkdtemp(path.join(os.tmpdir(), 'studio-rev-'));
    try {
      const tar = path.join(tmp, 'at.tar');
      await git(['archive', '--format=tar', '-o', tar, commit, '--', folder], root);
      await run('tar', ['-xf', tar, '-C', tmp]);
      const at = path.join(tmp, folder), motion = readProject(at) as unknown as MotionDoc | null;
      if (!motion) continue;
      const read: Reader = file => (file === LESSON_FILE ? readFile(path.join(at, file), 'utf8') : codeOfFile(path.join(at, file)));
      const { defs } = await componentsOf(board, { ...motion, components: Object.fromEntries(Object.entries(motion.components).map(([t, { code: _, ...d }]) => [t, d])) });
      await keep(board, index, await copies(motion, doc.scenes.map(s => s.id), doc.kind === 'lesson' ? await lessonOfFolder(read) : null, read, defs), Number(ct) * 1000, subject.join('\t').slice(0, 110));
    } catch (e) { console.warn(`[revisions] ${board} at ${commit.slice(0, 9)}: ${(e as Error).message.split('\n')[0]}`); }
    finally { await rm(tmp, { recursive: true, force: true }); }
  }
}

/** What the board draws now kept (its past from git first, once); call within inTurn. */
async function capture(board: string): Promise<{ index: Index; found: Found[] }> {
  const index = await readIndex(board);
  let write = false;
  if (!index.backfilled) { await backfill(board, index); index.backfilled = true; write = true; }
  const found = await now(board);
  if (await keep(board, index, found, Date.now()) || write) await writeIndex(board, index);
  return { index, found };
}

/** A scene's lists of revisions: its picture's, or for a lesson's step the step's own and the lesson's drawing's. */
export function revisions(board: string, scene: string): Promise<{ lists: RevisionList[] }> {
  return inTurn(board, async () => {
    const doc = await readStoryboard(board), i = doc.scenes.findIndex(s => s.id === scene);
    if (i < 0) throw fail(404, `No scene "${scene}".`);
    if (!await readMotion(board)) throw fail(404, 'Revisions are kept for scenes drawn by the motion graph, and for lessons.');
    const { index, found } = await capture(board);
    const wanted = doc.kind === 'lesson'
      ? [{ id: `step:${scene}`, title: 'This step', about: 'Its words, controls and task. Switching changes this step only.' },
        { id: 'drawing', title: 'Drawing: all steps', about: 'The 3D picture every step draws with. Switching changes every step.' }]
      : [{ id: `scene:${scene}`, title: 'This scene', about: 'Its picture and motion. Switching changes this scene only.' }];
    return { lists: wanted.map(w => {
      const at = found.find(f => f.list === w.id), current = at && hashOfCopy(at.copy, at.lesson);
      return { ...w, entries: (index.lists[w.id] ?? []).map(e => ({ ...e, current: e.hash === current })) };
    }) };
  });
}

/** What is drawn now, kept and given a name. */
export function saveRevision(board: string, list: string, name: string) {
  return inTurn(board, async () => {
    const { index, found } = await capture(board), at = found.find(f => f.list === list);
    const entry = at && index.lists[list]?.find(e => e.hash === hashOfCopy(at.copy, at.lesson));
    if (!entry) throw fail(409, 'This scene draws nothing to save yet.');
    entry.name = clean(name) || entry.name;
    await writeIndex(board, index);
  });
}
const clean = (name: string) => name.trim().slice(0, 60);

/** A revision named, or its name taken off. */
export function nameRevision(board: string, list: string, id: string, name: string) {
  return inTurn(board, async () => {
    const index = await readIndex(board), entry = index.lists[list]?.find(e => e.id === id);
    if (!entry) throw fail(404, 'That revision is gone.');
    if (clean(name)) entry.name = clean(name); else delete entry.name;
    await writeIndex(board, index);
  });
}

/** A scene (a step, or the lesson's drawing) switched to a revision; what it drew is kept first. */
export function switchRevision(board: string, list: string, id: string) {
  return inTurn(board, async () => {
    const { index } = await capture(board), entry = index.lists[list]?.find(e => e.id === id);
    if (!entry) throw fail(404, 'That revision is gone.');
    const copy = JSON.parse(await readFile(blobFile(board, entry.hash), 'utf8')) as Copy;
    if (list.startsWith('step:') && copy.kind === 'step') await switchStep(board, list.slice(5), copy.step);
    else if (list === 'drawing' && copy.kind === 'drawing') await switchDrawing(board, copy);
    else if (list.startsWith('scene:') && copy.kind === 'drawing') await switchScene(board, list.slice(6), copy, entry.hash);
    else throw fail(400, 'That revision is not of this list.');
  });
}

async function switchStep(board: string, id: string, step: Record<string, unknown>) {
  const file = path.join(projectDir(board), LESSON_FILE), text = await readFile(file, 'utf8');
  const lesson = JSON.parse(text) as LessonFile, i = lesson.steps.findIndex(s => s.id === id);
  if (i < 0) throw fail(404, `lesson.json has no step "${id}".`);
  const missing = ((step.controls as string[] | undefined) ?? []).filter(k => !lesson.knobs?.[k]);
  if (missing.length) throw fail(409, `Not switched: that revision uses controls the lesson no longer has (${missing.join(', ')}).`);
  lesson.steps[i] = step as unknown as LessonFile['steps'][number];
  await writeFile(file, `${JSON.stringify(lesson, null, /^\{\n( +)"/.exec(text)?.[1].length ?? 1)}\n`);
}

/** A part as the board (or a take) has it now, to see whether a revision's copy differs. */
async function asCopy(board: string, d: MotionDoc['components'][string] | undefined): Promise<PartCopy | null> {
  if (!d) return null;
  return JSON.parse(JSON.stringify({ def: bare(d), code: d.code ? await readCode(board, d.code.file).catch(() => null) : null, ...(d.code?.uses && { uses: d.code.uses }) })) as PartCopy;
}

/** The lesson's drawing put back: its take's graph, each part's code where it is kept now, its overlay. */
async function switchDrawing(board: string, copy: DrawingCopy) {
  const file = await lessonOfFolder(f => readFile(path.join(projectDir(board), f), 'utf8'));
  if (!file) throw fail(404, `No ${LESSON_FILE}.`);
  await updateMotion(board, async motion => {
    const take = motion?.sequences[file.take];
    if (!motion || !take) throw fail(404, `The lesson's take "${file.take}" is gone.`);
    const own = { ...(take.components ?? {}) };
    for (const [type, part] of Object.entries(copy.parts)) {
      const local = type in own, had = local ? own[type] : motion.components[type];
      if (canon(await asCopy(board, had)) === canon(part)) continue;
      const at = had?.code?.file ?? codeFile(type, local ? file.take : undefined);
      if (part.code !== null) await writeCode(board, at, part.code);
      (local ? own : motion.components)[type] = { ...part.def, ...(part.code !== null && { code: { file: at, ...(part.uses && { uses: part.uses }) } }) } as MotionDoc['components'][string];
    }
    let overlay = take.overlay;
    if (copy.overlay !== null) { overlay = { file: overlay?.file ?? overlayFile(file.take) }; await writeCode(board, overlay.file, copy.overlay); } else overlay = undefined;
    const { overlay: _, components: _c, ...graph } = copy.seq;
    // which steps it spans and how long it is are lesson.json's to say
    motion.sequences[file.take] = { ...graph, scene: take.scene, length: take.length, ...(take.span ? { span: take.span } : {}), ...(Object.keys(own).length && { components: own }), ...(overlay && { overlay }), ...(take.made && { made: take.made }) };
    if (!take.span) delete motion.sequences[file.take].span;
  });
}

/** A take made for a switched revision. */
const MADE = /@rev-[0-9a-f]+(-\d+)?$/;

async function switchScene(board: string, scene: string, copy: DrawingCopy, hash: string) {
  let before: string | undefined, played = '';
  await updateMotion(board, async motion => {
    if (!motion) throw fail(404, 'This storyboard has no motion graph.');
    const { defs } = await componentsOf(board, motion), read: Reader = f => readCode(board, f);
    before = motion.play?.[scene];
    // a take that already draws exactly this (the one it came from, unchanged) plays it
    for (const key of [copy.play, ...Object.keys(motion.sequences)]) {
      const take = motion.sequences[key];
      if (!take || !(take.span ?? [take.scene]).includes(scene)) continue;
      const as = await copyTake(motion, key, defs, read);
      if (as && hashOfCopy(as) === hash) { played = key; break; }
    }
    if (!played) {
      const base = `${copy.seq.scene}@rev-${hash.slice(0, 6)}`;
      let key = base;
      for (let n = 2; motion.sequences[key]; n++) key = `${base}-${n}`;
      const own: NonNullable<Sequence['components']> = {};
      for (const [type, part] of Object.entries(copy.parts)) {
        // the board's own part where it is still the same: later fixes to it reach this scene too
        if (canon(await asCopy(board, motion.components[type])) === canon(part)) continue;
        const file = codeFile(type, key);
        if (part.code !== null) await writeCode(board, file, part.code);
        own[type] = { ...part.def, ...(part.code !== null && { code: { file, ...(part.uses && { uses: part.uses }) } }) } as NonNullable<Sequence['components']>[string];
      }
      let overlay: Sequence['overlay'];
      if (copy.overlay !== null) { overlay = { file: overlayFile(key) }; await writeCode(board, overlay.file, copy.overlay); }
      motion.sequences[key] = { ...copy.seq, ...(Object.keys(own).length && { components: own }), ...(overlay && { overlay }) };
      played = key;
    }
    motion.play = { ...(motion.play ?? {}), [scene]: played };
  });
  // the scene must still draw (its words may have changed since); else it goes back to what it played
  const why = (await motionPlay(await readStoryboard(board))).left.find(l => l.scene === scene)?.why;
  const gone: string[] = [];
  await updateMotion(board, motion => {
    if (!motion) return;
    if (why) { if (before) motion.play![scene] = before; else delete motion.play![scene]; }
    // takes made for revisions and played no longer go (each can be made again from its copy)
    const used = new Set([...Object.values(motion.play ?? {}), ...Object.values(motion.sequences).map(q => q.carry?.from)]);
    for (const key of Object.keys(motion.sequences)) if (MADE.test(key) && !used.has(key)) { delete motion.sequences[key]; gone.push(key); }
  });
  // with the code that was its own
  for (const key of gone) await rm(path.join(projectDir(board), 'takes', safeName(key)), { recursive: true, force: true });
  if (why) throw fail(409, `Not switched: that revision no longer draws on this scene (${why}).`);
}

/**
 * The boards' motion folders watched: a board whose files have been still a while after a change has what it draws kept.
 * For the API process, once.
 */
export function watchRevisions() {
  const motionDir = path.join(STORYBOARDS_DIR, 'motion'), waiting = new Map<string, NodeJS.Timeout>();
  try {
    watch(motionDir, { recursive: true }, (_, file) => {
      if (!file) return;
      const [top, ...inside] = file.split(path.sep), board = inside.length ? top : top.replace(/\.json$/, '');
      // not a chat's own folders, nor code history
      if (!BOARD_NAME.test(board) || inside.some(p => p.startsWith('.') || p === '_history' || p.endsWith('.tmp'))) return;
      clearTimeout(waiting.get(board));
      const timer = setTimeout(() => {
        waiting.delete(board);
        inTurn(board, () => capture(board)).catch(e => console.warn(`[revisions] ${board}: ${(e as Error).message}`));
      }, QUIET_MS);
      timer.unref();
      waiting.set(board, timer);
    });
  } catch (e) { console.warn(`[revisions] not watching: ${(e as Error).message}`); }
}
