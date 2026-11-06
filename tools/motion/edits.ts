// Edits to a motion graph past its data, made by hand (the chat's edit_motion, the routes under …/motion/): a type's code
// read and changed in place (edits or whole), a board type copied into one take to change it there alone, a one-off
// type of a take with free code, a take's canvas overlay, a take's own turn of the 3D look and the board's. Every code
// change keeps the code it replaced under the code folder's _history/, and is checked before it is kept: the contract's
// rules, and for a 3D type its specimen drawn in the look (a type that does not build is not kept).
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { code3dProblems, codeProblems } from '../../src/mg/component-prompt.ts';
import type { Specimen3DInput } from '../../src/mg/render3d-page.ts';
import { validate } from '../../src/mg/validate.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import type { ChannelSpec, ComponentDef, Instance, LookPatch, MotionDoc, ParamSpec, Value } from '../../src/mg/types.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readLook3d, is3d } from './looks3d.ts';
import { codeFile, codePath, componentsOf, lookCodeOf, readMotion, writeMotion } from './store.ts';
import { mgPageAlive, readyMgPage } from './page.ts';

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
  if (!board?.code) throw fail(404, key && own ? `"${type}" of ${key} has no code yet.` : `No type "${type}" with code${key ? ` in ${key} or the board` : ' on the board'}. Types: ${Object.keys(motion.components).join(', ')}.`);
  return { file: board.code.file, local: false, def: board };
}

export async function readTypeCode(board: string, type: string, key?: string) {
  const motion = await motionOf(board), c = codeOf(motion, type, key);
  return { type, ...(key && { key }), file: c.file, local: c.local, made: c.def.made?.by ?? null, about: c.def.about, code: await readFile(codePath(board, c.file), 'utf8') };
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
  const motion = await motionOf(board), c = codeOf(motion, r.type, r.key), file = codePath(board, c.file), old = await readFile(file, 'utf8');
  const code = r.code ?? applyEdits(old, r.edits ?? []);
  if (code === old) throw fail(400, 'Nothing changed.');
  const rules = world(motion) ? code3dProblems(code) : codeProblems(code);
  if (rules.length) throw fail(422, `Not kept: ${rules.join(' ')}`);
  const shown = world(motion) ? await specimen3d(board, motion, r.type, code, c.def) : null;
  if (shown?.errors.length) throw fail(422, `Not kept: it does not build: ${shown.errors.join('; ')}`);
  await keepHistory(board, c.file, old);
  await writeFile(file, code);
  const now = await motionOf(board), made = { by: 'hand', at: Date.now() } as never;
  if (c.local) { const q = seqOf(now, r.key!); q.components = { ...q.components, [r.type]: { ...q.components![r.type], made } }; }
  else now.components[r.type] = { ...now.components[r.type], made };
  await writeMotion(board, now);
  return { type: r.type, ...(r.key && { key: r.key }), file: c.file, local: c.local, ...(shown && { specimen: shown.sheet, impure: shown.impure, readsTime: shown.readsTime }) };
}

/** A board type copied into one take, code and all, so it can change there alone (the take's copy shadows the board's). */
export async function forkType(board: string, key: string, type: string) {
  const motion = await motionOf(board), seq = seqOf(motion, key), def = motion.components[type];
  if (!def?.code) throw fail(404, `No board type "${type}" with code to copy.`);
  if (seq.components?.[type]) throw fail(409, `${key} has its own "${type}" already: edit it (edit_motion code with key).`);
  const file = codeFile(type, key), { code: _code, made: _made, ...rest } = def;
  void _code; void _made;
  await mkdir(path.dirname(codePath(board, file)), { recursive: true });
  await writeFile(codePath(board, file), await readFile(codePath(board, def.code.file), 'utf8'));
  seq.components = { ...seq.components, [type]: { ...rest, code: { file }, made: { by: 'hand', at: Date.now() } as never } };
  await writeMotion(board, motion);
  return { key, type, file };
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
  const file = seq.overlay?.file ?? `${key}/overlay.js`, at = codePath(board, file), old = existsSync(at) ? await readFile(at, 'utf8') : '';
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

/** The board's turn of its 3D look: a still's (from), one given (look), or none (clear); the turn it had is kept to go back to. */
export async function applyLook(board: string, r: { from?: string; look?: LookPatch; name?: string; clear?: boolean; back?: boolean }) {
  const motion = await motionOf(board);
  if (!world(motion)) throw fail(400, 'This storyboard is not a 3D world.');
  const had = motion.lookPatch, history = [...motion.lookHistory ?? []];
  let next: MotionDoc['lookPatch'] | undefined;
  if (r.back) { if (!history.length) throw fail(409, 'There is no earlier turn of the look to go back to.'); next = history.pop() ?? undefined; }
  else if (r.clear) next = undefined;
  else if (r.from) {
    const st = motion.stills?.[r.from];
    if (!st) throw fail(404, `No 3D still "${r.from}".`);
    if (!st.look) throw fail(400, `The still "${r.from}" tried no turn of the look: it shows the look as it is.`);
    next = { ...st.look, name: r.name ?? st.title, from: r.from, at: Date.now() };
  } else if (patchOk(r.look)) next = { ...r.look, ...(r.name && { name: r.name }), at: Date.now() };
  else throw fail(400, '{from: <a 3D still\'s asset>} | {look: {palette?, tune?, code?}, name?} | {clear: true} | {back: true}.');
  if (!r.back) history.push(had ?? null);
  if (next) motion.lookPatch = next; else delete motion.lookPatch;
  motion.lookHistory = history.slice(-12);
  if (!motion.lookHistory.length) delete motion.lookHistory;
  await writeMotion(board, motion);
  return { look: motion.lookPatch ?? null, earlier: motion.lookHistory?.length ?? 0 };
}

/** The 3D look's knobs: its palette (P) and its tunable settings (TUNE) as its code has them, and the board's turn now. */
export async function lookKnobs(board: string) {
  const motion = await motionOf(board), lib = typeof motion.look === 'object' && motion.look.dim === '3d' ? motion.look.library : motion.look3d?.library;
  if (!lib) throw fail(400, 'This storyboard is not a 3D world.');
  const style = (await readLook3d(lib)).style, block = (name: string) => new RegExp(`const ${name} = \\{[\\s\\S]*?\\n\\};`).exec(style)?.[0] ?? null;
  return { look: lib, palette: block('P'), tune: block('TUNE'), patch: motion.lookPatch ?? null, earlier: motion.lookHistory?.length ?? 0 };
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
