// Edits to a motion graph past its data, made by hand (the chat's edit_motion, the routes under …/motion/): a type's code
// read and changed in place (edits or whole), a board type copied into one take to change it there alone, a take copied
// whole under a new name (a version beside the one that plays), a one-off
// type of a take with free code, a take's canvas overlay, a take's own turn of the 3D look and the board's turn of its
// look (2D or 3D), where the helpers of the look the board owns are put anew. Every code change keeps the code it
// replaced under the code folder's _history/, and is checked before it is kept: the contract's rules, and its specimen
// drawn in the look (a type that does not build or draw is not kept; a 2D one also comes back held up to the creator's
// picture, where its ref line says it is in them).
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { code3dProblems, codeProblems } from '../../src/mg/component-prompt.ts';
import { topLevel } from '../../src/storyboard/canvas-objects.ts';
import type { Specimen3DInput } from '../../src/mg/render3d-page.ts';
import { validate } from '../../src/mg/validate.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import type { ChannelSpec, ComponentDef, Instance, LookPatch, MotionDoc, ParamSpec, Value } from '../../src/mg/types.ts';
import { STORYBOARDS_DIR, readStoryboard, updateStoryboard } from '../storyboard-store.ts';
import { checkAnimaticCode } from '../animatic-check.ts';
import { currentVersion } from '../../src/looks/library.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { readLook3d, is3d } from './looks3d.ts';
import { systemOf } from './systems3d.ts';
import { codeFile, codePath, componentsOf, lookCodeOf, overlayFile, readCode, readMotion, sheetFile, writeCode, writeMotion } from './store.ts';
import { mgPageAlive, readyMgPage } from './page.ts';
import { partCheck } from './component-agent.ts';
import { checkLines } from './measures.ts';
import { record as recordCopy } from './lineage.ts';

const MOTION_DIR = path.join(STORYBOARDS_DIR, 'motion');
/** A copy kept in the board's lineage, so the original's later changes are said and can be merged into it (never fails the copy). */
const traced = (board: string, l: Parameters<typeof recordCopy>[2]) => { try { recordCopy(MOTION_DIR, board, l); } catch { /* a board not kept as files: nothing to trace */ } };

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const world = (m: MotionDoc) => is3d(m) || !!m.look3d;

async function motionOf(board: string) {
  const motion = await readMotion(board);
  if (!motion) throw fail(404, 'This storyboard has no motion graph.');
  return motion;
}
function seqOf(motion: MotionDoc, key: string) {
  const seq = motion.sequences[key];
  if (!seq) throw fail(404, `No motion graph "${key}". Takes: ${Object.keys(motion.sequences).join(', ')}.`);
  return seq;
}

/** Where a type's code is, for a take (its own copy, if it has one) or the board: its file, and whether it is the take's. */
export function codeOf(motion: MotionDoc, type: string, key?: string): { file: string; local: boolean; def: Omit<ComponentDef, 'type'> } {
  const own = key ? seqOf(motion, key).components?.[type] : undefined;
  if (own?.code) return { file: own.code.file, local: true, def: own };
  const board = motion.components[type];
  if (!board?.code) {
    // a take's own type sent to the board: it is made the board's by sharing it, not by writing it there
    const owners = key ? [] : Object.entries(motion.sequences).filter(([, q]) => q.components?.[type]?.code).map(([k]) => k);
    if (owners.length) throw fail(404, `"${type}" is not the board's: it is ${owners.join(', ')}'s own. To make it the board's, as it is (every scene that places it then draws it): POST /api/storyboards/<board>/motion/share {"key": "${owners[0]}", "types": ["${type}"]}; to change it in that take: key "${owners[0]}".`);
    throw fail(404, key && own ? `"${type}" of ${key} has no code yet.` : `No type "${type}" with code${key ? ` in ${key} or the board` : ' on the board'}. Types: ${Object.keys(motion.components).join(', ')}.`);
  }
  return { file: board.code.file, local: false, def: board };
}

export async function readTypeCode(board: string, type: string, key?: string) {
  const motion = await motionOf(board), c = codeOf(motion, type, key);
  return { type, ...(key && { key }), file: c.file, local: c.local, made: c.def.made?.by ?? null, about: c.def.about, code: await readCode(board, c.file) };
}

/** The code `edits` make of `code`: each find (exactly once) replaced. */
export function applyEdits(code: string, edits: { find: string; replace: string }[]): string {
  let out = code;
  for (const [i, e] of edits.entries()) {
    const n = e.find ? out.split(e.find).length - 1 : 0;
    if (n !== 1) throw fail(400, `Edit ${i + 1}: its find is ${n ? `in the code ${n} times` : 'not in the code'} (it must be there exactly once, as written): ${JSON.stringify(e.find.slice(0, 120))}`);
    out = out.replace(e.find, () => e.replace);
  }
  return out;
}

async function keepHistory(board: string, file: string, old: string) {
  const dir = codePath(board, '_history');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${file.replace(/[/@]/g, '_')}.${Date.now()}.js`), old);
}

/** A 3D type's specimen sheet in the look: each sample at rest and every channel at 0, ½ and 1. */
export async function specimen3d(board: string, motion: MotionDoc, type: string, code: string, def: Omit<ComponentDef, 'type'>) {
  const doc = await readStoryboard(board), look = await lookCodeOf(doc, motion, '3d');
  const samples = Object.values(motion.sequences).flatMap(q => q.instances.filter(n => n.type === type)).slice(0, 4).map(n => ({ label: n.id, params: n.params ?? {} }));
  const input: Specimen3DInput = { style: look.style, codes: [{ type, code }], type, def: { ...def, type } as ComponentDef, samples: samples.length ? samples : [{ label: type, params: {} }] };
  const page = await readyMgPage();
  try { return await page.evaluate(i => window.__mg3d!.specimens(JSON.parse(i) as Specimen3DInput), JSON.stringify(input)); }
  catch (e) { if (!await mgPageAlive(page)) throw new Error(`The render page stopped while building ${type}'s specimen.`); return { sheet: '', errors: [(e as Error).message.split('\n')[0]], impure: [], readsTime: [] }; }
}

/** A type's code changed by hand: edits ({find, replace}, each found once) or the whole code, checked, then kept. */
export async function editTypeCode(board: string, r: { type: string; key?: string; code?: string; edits?: { find: string; replace: string }[] }) {
  const motion = await motionOf(board), c = codeOf(motion, r.type, r.key), old = await readCode(board, c.file);
  const code = r.code ?? applyEdits(old, r.edits ?? []);
  if (code === old) throw fail(400, 'Nothing changed.');
  const rules = world(motion) ? code3dProblems(code) : codeProblems(code);
  if (rules.length) throw fail(422, `Not kept: ${rules.join(' ')}`);
  const shown = world(motion) ? await specimen3d(board, motion, r.type, code, c.def) : null;
  if (shown?.errors.length) throw fail(422, `Not kept: it does not build: ${shown.errors.join('; ')}`);
  // a 2D type drawn on its sheet before it is kept, and held up to the creator's picture where its ref line says
  const flat = shown ? null : await partCheck({ board, type: r.type, ...(c.local && { key: r.key }), code });
  const broke = flat?.problems.filter(p => p.level === 'error') ?? [];
  if (broke.length) throw fail(422, `Not kept: it does not draw: ${broke.map(p => p.message).join('; ')}`);
  await keepHistory(board, c.file, old);
  await writeCode(board, c.file, code);
  const now = await motionOf(board), made = { by: 'hand', at: Date.now() } as never;
  if (c.local) { const q = seqOf(now, r.key!); q.components = { ...q.components, [r.type]: { ...q.components![r.type], made } }; }
  else now.components[r.type] = { ...now.components[r.type], made };
  await writeMotion(board, now);
  return {
    type: r.type, ...(r.key && { key: r.key }), file: c.file, local: c.local,
    ...(shown && { specimen: shown.sheet, impure: shown.impure, readsTime: shown.readsTime }),
    ...(flat && { specimen: flat.sheet?.sheet, warnings: flat.problems.map(p => p.message) }),
    ...(flat?.compare && { compare: flat.compare.image, palette: flat.compare.palette, aspect: flat.compare.aspect, ...(flat.compare.silhouette && { silhouette: flat.compare.silhouette }) }),
    ...(flat?.measured && { measured: checkLines(flat.measured), measuredImage: flat.measured.image }),
    ...(flat && !flat.ref && !flat.measured && flat.pictures && { ref: 'none: begin the code with a "// ref: <picture> x <left>–<right>, y <top>–<bottom>" line (percent of the creator\'s picture) and it comes back held up to that area' }),
  };
}

/** A board type copied into one take, code and all, so it can change there alone (the take's copy shadows the board's). */
export async function forkType(board: string, key: string, type: string) {
  const motion = await motionOf(board), seq = seqOf(motion, key), def = motion.components[type];
  if (!def?.code) throw fail(404, `No board type "${type}" with code to copy.`);
  if (seq.components?.[type]) throw fail(409, `${key} has its own "${type}" already: edit it (edit_motion code with key).`);
  const file = codeFile(type, key), { code: _code, made: _made, ...rest } = def;
  void _code; void _made;
  // a part kept in several files comes into the take as one, its files' lines kept in it
  await writeCode(board, file, await readCode(board, def.code.file));
  seq.components = { ...seq.components, [type]: { ...rest, code: { file }, made: { by: 'hand', at: Date.now() } as never } };
  await writeMotion(board, motion);
  traced(board, { kind: 'fork', source: codePath(board, def.code.file), copy: codePath(board, file), by: 'motion/fork', note: `${type} into ${key}` });
  return { key, type, file };
}

/** The board's takes in short: each one's scene, the scenes it spans when it is one shot through several, and which it plays. */
export function takesOf(motion: MotionDoc) {
  return Object.entries(motion.sequences).map(([key, s]) => ({
    key, scene: s.scene, dim: s.dim ?? '2d' as const, ...(s.span && s.span.length > 1 && { span: s.span }),
    plays: (s.span ?? [s.scene]).filter(id => motion.play?.[id] === key),
  }));
}

/**
 * A take copied under a new name, beside the one it is copied from and not played: a version to change on its own (its
 * own turn of the look, its own copies of parts, its overlay) while the other plays on as it is. A shot (a take spanning
 * several scenes) copies whole, span and all. Its own types' code and its overlay are copied into its own folder, so
 * an edit of either never reaches the other.
 */
export async function copyTake(board: string, from: string, take: string) {
  const motion = await motionOf(board), seq = seqOf(motion, from);
  if (!/^[a-z0-9][\w-]{0,39}$/i.test(take)) throw fail(400, 'A take\'s name is letters, digits and dashes ("light", "v2").');
  const key = `${seq.scene}@${take}`;
  if (motion.sequences[key]) throw fail(409, `${key} exists already: name the copy otherwise.`);
  const copy = structuredClone(seq), files: string[] = [], pairs: [string, string][] = [];
  const own = async (file: string) => {
    const folder = file.endsWith('/'), name = path.basename(file.replace(/\/$/, ''));
    const inside = [`takes/${from}/`, `${from}/`].find(p => file.startsWith(p));
    const to = `takes/${key}/${inside ? file.slice(inside.length) : `${name}${folder ? '/' : ''}`}`;
    await writeCode(board, to, await readCode(board, file));
    files.push(to); pairs.push([file, to]);
    return to;
  };
  for (const [type, d] of Object.entries(copy.components ?? {})) {
    if (!d.code) continue;
    d.code = { ...d.code, file: await own(d.code.file) };
    // its specimen sheet with it, for the components page (drawn again on its next edit anyway)
    await mkdir(path.dirname(sheetFile(board, type, key)), { recursive: true }).then(() => copyFile(sheetFile(board, type, from), sheetFile(board, type, key))).catch(() => undefined);
  }
  if (copy.overlay) copy.overlay = { file: await own(copy.overlay.file) };
  copy.made = { by: 'hand', at: Date.now(), notes: `a copy of ${from}` };
  motion.sequences[key] = copy;
  await writeMotion(board, motion);
  traced(board, { kind: 'take-copy', source: codePath(board, `takes/${from}`), copy: codePath(board, `takes/${key}`), by: 'motion/copy', note: `${from} copied as ${key}` });
  for (const [a, b] of pairs) traced(board, { kind: 'take-copy', source: codePath(board, a), copy: codePath(board, b), by: 'motion/copy' });
  return { key, from, files, ...(copy.span && copy.span.length > 1 && { span: copy.span }), plays: false };
}

/** A one-off type of a take with free code (3D or 2D as the take is), and a node of it placed, if asked. */
export async function addLocalType(board: string, r: {
  key: string; type: string; about: string; code: string; size?: [number, number];
  params?: Record<string, ParamSpec>; channels?: Record<string, ChannelSpec>;
  node?: { id: string; at: Instance['at']; params?: Record<string, Value>; about?: string };
}) {
  const motion = await motionOf(board), seq = seqOf(motion, r.key);
  if (!/^[a-z][\w:-]*$/.test(r.type)) throw fail(400, 'A type name is lowercase letters, digits and dashes ("cracked-chip", "local:flare").');
  if (seq.components?.[r.type]) throw fail(409, `${r.key} has a type "${r.type}" already: edit its code instead.`);
  const rules = seq.dim === '3d' ? code3dProblems(r.code) : codeProblems(r.code);
  if (rules.length) throw fail(422, `Not kept: ${rules.join(' ')}`);
  const def = { about: r.about, size: r.size ?? [20, 20] as [number, number], params: r.params ?? {}, channels: r.channels ?? { in: { kind: 'number', default: 1, about: 'how far it has come in' } as ChannelSpec } };
  if (seq.dim === '3d') { const shown = await specimen3d(board, motion, r.type, r.code, def); if (shown.errors.length) throw fail(422, `Not kept: it does not build: ${shown.errors.join('; ')}`); }
  const file = codeFile(r.type, r.key);
  await mkdir(path.dirname(codePath(board, file)), { recursive: true });
  await writeFile(codePath(board, file), r.code);
  seq.components = { ...seq.components, [r.type]: { ...def, code: { file }, made: { by: 'hand', at: Date.now() } as never } };
  if (r.node) {
    if (seq.instances.some(n => n.id === r.node!.id)) throw fail(409, `${r.key} has a node "${r.node.id}" already.`);
    seq.instances.push({ id: r.node.id, type: r.type, about: r.node.about ?? r.about, params: r.node.params ?? {}, at: { z: 0, ...r.node.at, y: r.node.at.y ?? 0 } });
  }
  const { defs } = await componentsOf(board, motion);
  const errors = validate(seq, { ...KIT_DEFS, ...Object.fromEntries(Object.entries(defs).map(([t, d]) => [t, { ...d, type: t }])), ...Object.fromEntries(Object.entries(seq.components).map(([t, d]) => [t, { ...d, type: t }])) }).filter(p => p.level === 'error');
  if (errors.length) { await rm(codePath(board, file), { force: true }); throw fail(422, `Not kept: ${errors.map(p => `${p.where}: ${p.message}`).join('; ')}`); }
  await writeMotion(board, motion);
  return { key: r.key, type: r.type, file, ...(r.node && { node: r.node.id }) };
}

/** A take's canvas overlay: its code (edits or whole), or null to take it away. */
export async function setOverlay(board: string, key: string, r: { code?: string; edits?: { find: string; replace: string }[] } | null) {
  const motion = await motionOf(board), seq = seqOf(motion, key);
  if (seq.dim !== '3d') throw fail(400, 'An overlay is for a 3D scene: a 2D scene draws on its canvas with its own types.');
  const file = seq.overlay?.file ?? overlayFile(key), at = codePath(board, file), old = existsSync(at) ? await readFile(at, 'utf8') : '';
  if (!r) { if (old) await keepHistory(board, file, old); delete seq.overlay; await writeMotion(board, motion); return { key, overlay: null }; }
  const code = r.code ?? applyEdits(old, r.edits ?? []);
  if (!/\bfunction\s+draw\s*\(/.test(code)) throw fail(400, 'An overlay defines function draw(c, s, d, x): c the frame\'s canvas in frame px (1600 × 900), s seconds into the scene (a span\'s: the whole shot), d its length, x.scenes and x.word(scene, text, nth) its scenes\' times and its words\'.');
  try { new Function(code); } catch (e) { throw fail(422, `Not kept: it does not parse: ${(e as Error).message}`); }
  if (old) await keepHistory(board, file, old);
  await mkdir(path.dirname(at), { recursive: true });
  await writeFile(at, code);
  seq.overlay = { file };
  await writeMotion(board, motion);
  return { key, overlay: file };
}

const patchOk = (p: unknown): p is LookPatch => !!p && typeof p === 'object' && !Array.isArray(p);

/** A take's own turn of the 3D look (on top of the board's), or null to take it away. */
export async function setSceneLook(board: string, key: string, look: LookPatch | null) {
  const motion = await motionOf(board), seq = seqOf(motion, key);
  if (look !== null && !patchOk(look)) throw fail(400, 'look: {palette?, tune?, code?}, or null.');
  if (look) seq.look = look; else delete seq.look;
  await writeMotion(board, motion);
  return { key, look: seq.look ?? null };
}

/** The look's code as the look has it, without the board's turn. */
async function baseLookCode(board: string, motion: MotionDoc) {
  return (await lookCodeOf(await readStoryboard(board), { ...motion, lookPatch: undefined })).style;
}

/** The turn's code with the look's functions `names` copied into it, so the board owns them: edits there put them anew. */
async function ownHelpers(board: string, motion: MotionDoc, code: string, names: string[]) {
  const decls = topLevel(await baseLookCode(board, motion)), mine = new Set(topLevel(code).map(d => d.name)), out = [code.trim()];
  for (const n of names) {
    if (mine.has(n)) continue;
    const d = decls.find(x => x.name === n);
    if (!d) throw fail(404, `The look's code defines no "${n}". It defines: ${decls.map(x => x.name).join(', ')}.`);
    if (!/^function\b/.test(d.text)) throw fail(400, `"${n}" is a ${d.text.split(/\s/)[0]} of the look, not a function: change it in the turn's code by assigning to it (Object.assign(${n}, {…}), ${n}.key = …) with edits.`);
    out.push(`// the look's ${n}, owned by the board\n${d.text}`);
  }
  return out.filter(Boolean).join('\n\n');
}

/** The functions whose code differs between two versions of a turn's code (new ones included). */
function changedFunctions(was: string, now: string): string[] {
  const before = new Map(topLevel(was).map(d => [d.name, d.text]));
  return topLevel(now).filter(d => before.get(d.name) !== d.text).map(d => d.name);
}

/** The board's types whose drawing goes through any of `names`: they call one, or a helper of the look that does. */
async function typesCalling(board: string, motion: MotionDoc, style: string, names: string[]): Promise<string[]> {
  const word = (n: string) => new RegExp(`(?<![\\w$.])${n.replace(/\$/g, '\\$')}\\s*\\(`);
  const decls = topLevel(style).filter(d => /^function\b/.test(d.text)), hit = new Set(names);
  for (let grew = true; grew;) { grew = false; for (const d of decls) if (!hit.has(d.name) && [...hit].some(n => word(n).test(d.text))) { hit.add(d.name); grew = true; } }
  const { codes } = await componentsOf(board, motion), out: string[] = [];
  for (const k of codes) if (motion.components[k.type]?.code && [...hit].some(n => word(n).test(k.code))) out.push(k.type);
  return out;
}

/**
 * The board's turn of its look, 2D or 3D: a 3D still's (from), one given (look), the look's helpers made the board's own
 * (own: copied into the turn's code) and that code changed (edits), or none (clear); the turn it had is kept to go back
 * to. In a 2D look every board type is drawn with the new turn before it is kept, and the sheets of the types an edited
 * helper draws come back.
 */
export async function applyLook(board: string, r: { from?: string; look?: LookPatch; name?: string; clear?: boolean; back?: boolean; own?: string[]; edits?: { find: string; replace: string }[] }) {
  const motion = await motionOf(board), threeD = world(motion);
  const had = motion.lookPatch, history = [...motion.lookHistory ?? []];
  let next: MotionDoc['lookPatch'] | undefined;
  if (r.back) { if (!history.length) throw fail(409, 'There is no earlier turn of the look to go back to.'); next = history.pop() ?? undefined; }
  else if (r.clear) next = undefined;
  else if (r.own?.length || r.edits?.length) {
    let code = had?.code ?? '';
    if (r.own?.length) code = await ownHelpers(board, motion, code, r.own);
    if (r.edits?.length) code = applyEdits(code, r.edits);
    if (code === (had?.code ?? '')) throw fail(400, 'Nothing changed: the board owns those helpers already.');
    const { at: _at, from: _from, ...kept } = had ?? {};
    void _at; void _from;
    next = { ...kept, code, ...(r.name && { name: r.name }), at: Date.now() };
  } else if (r.from) {
    if (!threeD) throw fail(400, 'A turn from a still is for a 3D world: a 2D look turns by own and edits, or look.');
    const st = motion.stills?.[r.from];
    if (!st) throw fail(404, `No 3D still "${r.from}".`);
    if (!st.look) throw fail(400, `The still "${r.from}" tried no turn of the look: it shows the look as it is.`);
    next = { ...st.look, name: r.name ?? st.title, from: r.from, at: Date.now() };
  } else if (patchOk(r.look)) {
    // A turn of palette/tune alone keeps the code the board's turn already owns (helpers takes and overlays call):
    // replacing it whole once left chapter 1 of Programming Languages v3 with "pageHead is not defined". `code: ''` clears it.
    const code = r.look!.code ?? had?.code;
    next = { ...r.look, ...(code && { code }), ...(r.name && { name: r.name }), at: Date.now() };
  }
  else throw fail(400, '{from: <a 3D still\'s asset>} | {look: {palette?, tune?, code?}, name?} | {own: [helper names], edits?} | {edits: [{find, replace}]} | {clear: true} | {back: true}.');
  // a 2D look's turn runs before every part: each board type must still draw with it
  const sheets: { type: string; sheet: string }[] = [];
  let owned: { names: string[]; drawnBy: string[] } | undefined;
  if (!threeD) {
    const style = (await lookCodeOf(await readStoryboard(board), { ...motion, lookPatch: next })).style;
    const types = Object.entries(motion.components).filter(([, d]) => d.code && !d.parts).map(([t]) => t), broken: string[] = [];
    const edited = r.edits?.length ? await typesCalling(board, motion, style, changedFunctions(had?.code ?? '', next?.code ?? '')) : [];
    for (const type of types) {
      const got = await partCheck({ board, type, patch: next ?? null }).catch(e => ({ problems: [{ level: 'error' as const, message: (e as Error).message }], sheet: null }));
      const err = got.problems.find(p => p.level === 'error');
      if (err) broken.push(`${type}: ${err.message}`);
      else if (edited.includes(type) && got.sheet?.sheet && sheets.length < 2) sheets.push({ type, sheet: got.sheet.sheet });
    }
    if (broken.length) throw fail(422, `Not kept: with that turn of the look these parts no longer draw: ${broken.slice(0, 6).join('; ')}`);
    if (r.own?.length) owned = { names: r.own, drawnBy: await typesCalling(board, motion, style, r.own) };
  }
  if (!r.back) history.push(had ?? null);
  if (next) motion.lookPatch = next; else delete motion.lookPatch;
  motion.lookHistory = history.slice(-12);
  if (!motion.lookHistory.length) delete motion.lookHistory;
  await writeMotion(board, motion);
  const turn = motion.lookPatch ? { ...motion.lookPatch, ...(motion.lookPatch.code && { code: `${motion.lookPatch.code.length} characters (GET …/motion/look/helpers lists what it owns)` }) } : null;
  return { look: turn, earlier: motion.lookHistory?.length ?? 0, ...(owned && { owned }), ...(sheets.length && { specimens: sheets }) };
}

/**
 * What the look's code defines (its palette, LOOK and helpers) and which of them the board owns in its turn, or one
 * of them as code (the board's copy when it owns it), from `from` characters on when it is long.
 */
export async function lookHelpers(board: string, name?: string, from = 0) {
  const motion = await motionOf(board), base = await baseLookCode(board, motion);
  const decls = topLevel(base), owned = topLevel(motion.lookPatch?.code ?? '');
  if (!name) return { names: decls.map(d => d.name), owned: owned.map(d => d.name), chars: base.length };
  const d = owned.find(x => x.name === name) ?? decls.find(x => x.name === name);
  if (!d) throw fail(404, `The look defines no "${name}". It defines: ${decls.map(x => x.name).slice(0, 80).join(', ')}.`);
  const WINDOW = 12_000, part = d.text.slice(from, from + WINDOW), next = from + part.length;
  return { name, owned: owned.some(x => x.name === name), chars: d.text.length, code: part, ...(next < d.text.length && { next: `read on with from=${next}` }) };
}

// ---------------------------------------------------------------------------------------------------------------
// The look's knobs as the board draws them. A 3D look's settings (TUNE) and palette (P) pass through layers of code:
// the library look's, its design system's, the board's turn (its tune, then its code, which may set them again or
// replace the look's functions whole), then the knobs set by hand. What a knob is worth is the last layer's say; whether
// it does anything is whether code still standing reads it, and nothing after sets it back each frame.

/** Each character's brace depth (outside strings and comments), and the source with its comments blanked. */
function scanCode(src: string): { depth: Int32Array; bare: string } {
  const depth = new Int32Array(src.length + 1), out = src.split('');
  let d = 0, i = 0;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') { out[i] = ' '; depth[i++] = d; } continue; }
    if (c === '/' && n === '*') { const e = src.indexOf('*/', i + 2), stop = e < 0 ? src.length : e + 2; while (i < stop) { if (src[i] !== '\n') out[i] = ' '; depth[i++] = d; } continue; }
    if (c === '\'' || c === '"' || c === '`') {
      depth[i++] = d;
      while (i < src.length && src[i] !== c) { if (src[i] === '\\') depth[i++] = d; if (c === '`' && src[i] === '$' && src[i + 1] === '{') { let k = 1; depth[i++] = d; depth[i++] = d; while (i < src.length && k) { if (src[i] === '{') k++; else if (src[i] === '}') k--; depth[i++] = d; } continue; } depth[i++] = d; }
      depth[i++] = d; continue;
    }
    if (c === '{') d++;
    depth[i++] = d;
    if (c === '}') d--;
  }
  return { depth, bare: out.join('') };
}

/** Where the brace opened at `open` closes (outside strings and comments). */
function closeOf(scan: { depth: Int32Array }, open: number): number {
  const d = scan.depth[open];
  for (let i = open + 1; i < scan.depth.length; i++) if (scan.depth[i] < d) return i;
  return scan.depth.length - 1;
}

/** `key: value` pairs of an object literal's own level (numbers and quoted colours or names). */
function literal(body: string): Record<string, number | string> {
  const out: Record<string, number | string> = {}, scan = scanCode(body);
  for (const m of scan.bare.matchAll(/(\w+):\s*(?:'([^']*)'|"([^"]*)"|(-?\d*\.?\d+(?:e-?\d+)?))/g)) if (scan.depth[m.index!] === 0) out[m[1]] = m[2] ?? m[3] ?? Number(m[4]);
  return out;
}

/** What a layer of code sets a table to as it loads: its `const NAME = {…}`, each Object.assign(NAME, {…}) and each `NAME.k = <literal>` at the top level. */
function setsOf(src: string, name: 'TUNE' | 'P'): Record<string, number | string> {
  const scan = scanCode(src), out: Record<string, number | string> = {};
  const re = new RegExp(`(?:const ${name}\\s*=\\s*|Object\\.assign\\(\\s*${name}\\s*,\\s*)\\{|\\b${name}\\.(\\w+)\\s*=(?!=)\\s*(?:'([^']*)'|(-?\\d*\\.?\\d+))\\s*[;,\\n]`, 'g');
  for (const m of scan.bare.matchAll(re)) {
    if (scan.depth[m.index!] !== 0) continue;
    if (m[1]) { out[m[1]] = m[2] ?? Number(m[3]); continue; }
    const open = m.index! + m[0].length - 1;
    Object.assign(out, literal(src.slice(open + 1, closeOf(scan, open))));
  }
  return out;
}

/** The function names a layer declares at its top level. */
const declared = (src: string) => { const scan = scanCode(src); return [...scan.bare.matchAll(/\bfunction\s+([\w$]+)\s*\(/g)].filter(m => scan.depth[m.index!] === 0).map(m => m[1]); };

/** A layer with the named top-level functions taken out (a later layer declares them again: theirs are the ones that run). */
function without(src: string, names: Set<string>): string {
  if (!names.size) return src;
  const scan = scanCode(src), cuts: [number, number][] = [];
  for (const m of scan.bare.matchAll(/\bfunction\s+([\w$]+)\s*\(/g)) {
    if (scan.depth[m.index!] !== 0 || !names.has(m[1])) continue;
    const open = scan.bare.indexOf('{', m.index! + m[0].length);
    if (open >= 0) cuts.push([m.index!, closeOf(scan, open) + 1]);
  }
  let out = src;
  for (const [a, b] of cuts.reverse()) out = out.slice(0, a) + out.slice(b);
  return out;
}

export interface KnobsReading {
  /** each knob's value as the board draws it (the last layer that sets it, else the default its code reads it with) */
  values: Record<string, number | string>;
  /** the knobs that change the picture */
  live: string[];
  /** knobs with a value that change nothing: set again by code as it draws, nothing standing reads them, or what they set is set again later */
  hidden: { setByCode: string[]; unread: string[]; overridden: string[] };
  /** the library look's own values (what a Blender studio without a board file of its own was matched to) */
  base: Record<string, number | string>;
  palette: Record<string, string>;
}

/** Reads a 3D look's layers of code (the library's, its system's, the board's turn, the knobs by hand) for what each knob is and does. */
export function readKnobs(layers: { style: string; system: string; patch?: LookPatch | null; hand?: { tune?: Record<string, number | string>; palette?: Record<string, string> } | null }): KnobsReading {
  const code = [layers.style, layers.system, layers.patch?.code ?? ''];
  // a function a later layer declares again runs as that layer has it: the earlier one reads nothing
  const standing = code.map((c, i) => without(c, new Set(code.slice(i + 1).flatMap(declared))));
  const base = setsOf(layers.style, 'TUNE');
  const set: Record<string, number | string> = { ...base, ...setsOf(layers.system, 'TUNE'), ...layers.patch?.tune, ...setsOf(code[2], 'TUNE'), ...layers.hand?.tune };
  const palette = { ...setsOf(layers.style, 'P'), ...setsOf(layers.system, 'P'), ...layers.patch?.palette, ...setsOf(code[2], 'P'), ...layers.hand?.palette } as Record<string, string>;
  const read = new Set<string>(), defaults: Record<string, number> = {}, setByCode = new Set<string>(), lastRead = new Map<string, number>();
  const writes: { layer: number; at: number; suffix: string; stmt: string; once: boolean }[] = [];
  standing.forEach((src, layer) => {
    const scan = scanCode(src), bare = scan.bare;
    for (const m of bare.matchAll(/\bTUNE\.(\w+)(\s*=(?!=))?/g)) {
      if (m[2]) { if (scan.depth[m.index!] > 0) setByCode.add(m[1]); continue; }
      read.add(m[1]); lastRead.set(m[1], layer);
      const dflt = /^\s*(?:\?\?|\|\|)\s*(-?\d*\.?\d+)/.exec(bare.slice(m.index! + m[0].length, m.index! + m[0].length + 24));
      if (dflt && defaults[m[1]] === undefined) defaults[m[1]] = Number(dflt[1]);
    }
    // property writes three deep or more (key.shadow.radius = …): what sets a light's or a material's setting; those in
    // setup() run once, before any frame, so they set nothing back
    const once: [number, number][] = [];
    for (const m of bare.matchAll(/\bfunction\s+setup\s*\(/g)) { const open = bare.indexOf('{', m.index!); if (open >= 0 && scan.depth[m.index!] === 0) once.push([open, closeOf(scan, open)]); }
    for (const m of bare.matchAll(/([\w$]+(?:\.[\w$]+){2,})\s*=(?!=)([^;\n]*)/g)) {
      if (scan.depth[m.index!] === 0) continue;
      const parts = m[1].split('.');
      writes.push({ layer, at: m.index!, suffix: parts.slice(-2).join('.'), stmt: m[2], once: once.some(([a, b]) => m.index! > a && m.index! < b) });
    }
  });
  // a knob whose every write is set again, in its last reading layer or after, by code that reads no knob
  const overridden = new Set<string>();
  for (const k of read) {
    const mine = writes.filter(w => new RegExp(`\\bTUNE\\.${k}\\b`).test(w.stmt));
    if (!mine.length) continue;
    // (a write fed by another knob is not counted: which of two knobs' writes runs last, code alone does not say; in one
    // layer only a write further down counts: code that makes things comes before code that draws each frame)
    const others = (s: string) => writes.filter(w => w.suffix === s && !w.once && w.layer >= (lastRead.get(k) ?? 0) && !/\bTUNE\./.test(w.stmt));
    if (mine.every(w => others(w.suffix).some(o => o.layer > w.layer || (o.layer === w.layer && o.at > w.at)))) {
      // …unless the knob is also read somewhere that sets nothing three deep (a light made with it, a uniform fed from it)
      const direct = standing.some(src => { const sc = scanCode(src); return [...sc.bare.matchAll(new RegExp(`\\bTUNE\\.${k}\\b`, 'g'))].some(m => !/[\w$]+(?:\.[\w$]+){2,}\s*=(?!=)[^;\n]*$/.test(sc.bare.slice(sc.bare.lastIndexOf('\n', m.index!) + 1, m.index!))); });
      if (!direct) overridden.add(k);
    }
  }
  const values: Record<string, number | string> = { ...defaults, ...set };
  const live = Object.keys(values).filter(k => read.has(k) && !setByCode.has(k) && !overridden.has(k));
  const hidden = {
    setByCode: Object.keys(values).filter(k => setByCode.has(k)),
    unread: Object.keys(values).filter(k => !read.has(k) && !setByCode.has(k)),
    overridden: [...overridden].filter(k => !setByCode.has(k) && values[k] !== undefined),
  };
  return { values, live, hidden, base, palette };
}

/** The 3D look's knobs as the board draws them: each one's value, which change the picture, and the knobs set by hand. */
export async function lookKnobs(board: string) {
  const motion = await motionOf(board), ref = typeof motion.look === 'object' && motion.look.dim === '3d' ? motion.look : motion.look3d;
  if (!ref?.library) throw fail(400, 'This storyboard is not a 3D world.');
  const style = (await readLook3d(ref.library)).style, system = await systemOf(ref);
  const r = readKnobs({ style, system, patch: motion.lookPatch, hand: motion.lookKnobs });
  return { look: ref.library, ...r, hand: motion.lookKnobs ?? null, turned: motion.lookPatch ? motion.lookPatch.name ?? 'by hand' : null, earlier: motion.lookKnobsHistory?.length ?? 0 };
}

/**
 * Knobs set by hand, kept for the whole video ({tune?, palette?} merged over those kept before), the ones before them
 * put back ({back: true}), or all of them taken off ({clear: true}): the look then draws as its code says.
 */
export async function keepKnobs(board: string, r: { tune?: Record<string, number | string>; palette?: Record<string, string>; back?: boolean; clear?: boolean }) {
  const motion = await motionOf(board), had = motion.lookKnobs ?? null, history = [...motion.lookKnobsHistory ?? []];
  if (!world(motion)) throw fail(400, 'Knobs by hand are for a 3D world.');
  let next: MotionDoc['lookKnobs'] | null;
  if (r.back) { if (!history.length) throw fail(409, 'There are no earlier knobs to go back to.'); next = history.pop() ?? null; }
  else if (r.clear) { if (!had) throw fail(409, 'No knobs are set by hand.'); next = null; }
  else {
    const ok = (o: unknown) => o && typeof o === 'object' && Object.values(o).every(v => typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)));
    if (!ok(r.tune ?? {}) || !ok(r.palette ?? {}) || !Object.keys({ ...r.tune, ...r.palette }).length) throw fail(400, '{tune?: {knob: value}, palette?: {name: colour}} | {back: true} | {clear: true}.');
    const tune = { ...had?.tune, ...r.tune }, palette = { ...had?.palette, ...r.palette };
    next = { ...(Object.keys(tune).length && { tune }), ...(Object.keys(palette).length && { palette }), at: Date.now() };
  }
  if (!r.back) history.push(had);
  if (next) motion.lookKnobs = next; else delete motion.lookKnobs;
  motion.lookKnobsHistory = history.slice(-20);
  if (!motion.lookKnobsHistory.length) delete motion.lookKnobsHistory;
  await writeMotion(board, motion);
  return { hand: motion.lookKnobs ?? null, earlier: motion.lookKnobsHistory?.length ?? 0 };
}

/** A type's earlier code (for a take's own copy with key, else the board's): each version kept, the latest first. */
export async function typeHistory(board: string, type: string, key?: string) {
  const motion = await motionOf(board), c = codeOf(motion, type, key), prefix = `${c.file.replace(/[/@]/g, '_')}.`, dir = codePath(board, '_history');
  const names = (await readdir(dir).catch(() => [] as string[])).filter(f => f.startsWith(prefix) && /\.\d+\.js$/.test(f));
  const versions = await Promise.all(names.map(async f => ({ at: Number(f.slice(prefix.length, -3)), lines: (await readFile(path.join(dir, f), 'utf8')).split('\n').length, size: (await stat(path.join(dir, f))).size })));
  return { type, ...(key && { key }), file: c.file, local: c.local, versions: versions.filter(v => Number.isFinite(v.at)).sort((a, b) => b.at - a.at) };
}

/** A type's code put back as it was at `at` (one of its kept versions); the code it has now is kept in turn, so this undoes too. */
export async function restoreTypeCode(board: string, r: { type: string; key?: string; at: number }) {
  const motion = await motionOf(board), c = codeOf(motion, r.type, r.key);
  const file = path.join(codePath(board, '_history'), `${c.file.replace(/[/@]/g, '_')}.${r.at}.js`);
  if (!existsSync(file)) throw fail(404, `No version of "${r.type}" kept at ${r.at}.`);
  return editTypeCode(board, { type: r.type, key: r.key, code: await readFile(file, 'utf8') });
}

// ---------------------------------------------------------------------------------------------------------------
// The video's own look: its style as code the board keeps (Look2D "video"), not a library look's. It starts as a
// library look's style, as the look the parts draw on now (a library look with the board's turn folded in), or as
// code the chat wrote (the helpers of its stills); it grows as scenes are made, and the library is never touched.

export const OWN_LOOK = 'video';

/** The parts a 2D look must still draw: every board type with code, and every take's own. */
function typesToDraw(motion: MotionDoc): { type: string; key?: string }[] {
  const out: { type: string; key?: string }[] = Object.entries(motion.components).filter(([, d]) => d.code && !d.parts).map(([type]) => ({ type }));
  for (const [key, q] of Object.entries(motion.sequences)) for (const [type, d] of Object.entries(q.components ?? {})) if (d.code && q.dim !== '3d') out.push({ type, key });
  return out;
}

export async function ownLook(board: string, r: { code?: string; from?: { library: string; version?: string }; name?: string; notes?: string }) {
  const motion = await motionOf(board);
  if (is3d(motion)) throw fail(400, 'A 3D world keeps its library look and turns it with apply_look: the video\'s own look is for 2D.');
  const doc = await readStoryboard(board), was = doc.looks2d?.find(l => l.id === OWN_LOOK);
  let code = r.code;
  if (code === undefined && r.from) {
    const lib = await readLibraryLook(r.from.library).catch(() => null);
    if (!lib) throw fail(404, `No library look "${r.from.library}".`);
    const v = r.from.version ? versionOf(lib, r.from.version) : currentVersion(lib);
    code = v.sketch?.style;
    if (!code) throw fail(400, `${lib.name} ${v.id} has no style drawn to start from.`);
  }
  // the look as the parts draw on it now: a library look's style with the board's turn, or the board's own
  if (code === undefined) code = (await lookCodeOf(doc, motion).catch(() => { throw fail(400, 'The video has no look to start from yet: give code (its P, LOOK and helpers) or from: {library, version?}.'); })).style;
  if (!code.trim()) throw fail(400, 'The look\'s code is empty.');
  const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
  if (own.errors.length) throw fail(422, `Not kept: the look's code does not run: ${own.errors.slice(0, 3).join(' ')}`);
  const broken: string[] = [];
  for (const t of typesToDraw(motion)) {
    const got = await partCheck({ board, type: t.type, ...(t.key && { key: t.key }), style: code }).catch(e => ({ problems: [{ level: 'error' as const, message: (e as Error).message }] }));
    const err = got.problems.find(p => p.level === 'error');
    if (err) broken.push(`${t.type}${t.key ? ` of ${t.key}` : ''}: ${err.message}`);
  }
  if (broken.length) throw fail(422, `Not kept: on that look these parts no longer draw: ${broken.slice(0, 6).join('; ')}`);
  const from = typeof motion.look === 'object' && 'library' in motion.look ? { look: (motion.look as { library: string }).library, version: (motion.look as { version: string }).version } : was?.library;
  await updateStoryboard(board, d => {
    if (!d) throw fail(404, `No storyboard "${board}".`);
    const prev = d.looks2d?.find(l => l.id === OWN_LOOK);
    const next = {
      id: OWN_LOOK, name: r.name ?? prev?.name ?? 'The video\'s look', notes: r.notes ?? prev?.notes ?? '', refs: prev?.refs ?? [], scenes: prev?.scenes ?? {},
      at: Date.now(), engine: 'hand', model: 'hand',
      ...(from && { library: from }), style: code!,
      ...(prev && prev.style !== code && { earlierStyles: [{ style: prev.style, at: Date.now(), thing: 'look', change: 'changed by hand' }, ...(prev.earlierStyles ?? [])].slice(0, 12) }),
    };
    return { ...d, looks2d: [...(d.looks2d ?? []).filter(l => l.id !== OWN_LOOK), next] };
  });
  // the turn of a library look is in the code now: the board's own look carries it
  const now = await motionOf(board), folded = typeof now.look !== 'string' && !!now.lookPatch;
  now.look = OWN_LOOK;
  if (folded) delete now.lookPatch;
  await writeMotion(board, now);
  return { look: OWN_LOOK, chars: code.length, made: !was, ...(from && { startedFrom: `${from.look} ${from.version}` }), ...(folded && { foldedTurn: true }), ...(own.warnings.length && { warnings: own.warnings.slice(0, 6) }) };
}

/** A board type made by hand: its description and code, checked on its specimen sheet before it is kept. */
export async function newBoardType(board: string, r: { type: string; about: string; code: string; size?: [number, number]; params?: Record<string, ParamSpec>; channels?: Record<string, ChannelSpec> }) {
  const motion = await motionOf(board);
  if (!/^[a-z][\w-]*$/.test(r.type)) throw fail(400, 'A type name is lowercase letters, digits and dashes ("manila-folder").');
  if (motion.components[r.type] || r.type in KIT_DEFS) throw fail(409, `The video has a type "${r.type}" already: change its code instead.`);
  const rules = world(motion) ? code3dProblems(r.code) : codeProblems(r.code);
  if (rules.length) throw fail(422, `Not kept: ${rules.join(' ')}`);
  const def = { about: r.about, size: r.size ?? [200, 200] as [number, number], params: r.params ?? {}, channels: r.channels ?? { in: { kind: 'number', default: 1, about: 'how far it has come in' } as ChannelSpec } };
  if (world(motion)) { const shown = await specimen3d(board, motion, r.type, r.code, def); if (shown.errors.length) throw fail(422, `Not kept: it does not build: ${shown.errors.join('; ')}`); }
  const file = codeFile(r.type);
  await mkdir(path.dirname(codePath(board, file)), { recursive: true });
  await writeFile(codePath(board, file), r.code);
  motion.components[r.type] = { ...def, code: { file }, made: { by: 'hand', at: Date.now() } as never } as never;
  await writeMotion(board, motion);
  if (world(motion)) return { type: r.type, file };
  const got = await partCheck({ board, type: r.type }).catch(e => ({ problems: [{ level: 'error' as const, message: (e as Error).message }], sheet: null }));
  const err = got.problems.filter(p => p.level === 'error');
  if (err.length) {
    const back = await motionOf(board);
    delete back.components[r.type];
    await writeMotion(board, back);
    await rm(codePath(board, file), { force: true });
    throw fail(422, `Not kept: it does not draw: ${err.map(p => p.message).join('; ')}`);
  }
  return { type: r.type, file, specimen: got.sheet?.sheet ?? null, warnings: got.problems.map(p => p.message) };
}
