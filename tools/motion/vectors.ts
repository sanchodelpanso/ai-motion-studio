// Things traced from a picture into vector shapes (tools/motion/vector_trace.py: vtracer, the subject lifted from its
// ground by macOS's mask), kept beside the board's motion graph (<code>/vectors/<name>.json) for its parts to draw with
// the kit's vec(): a character or a prop in the picture's own shapes and colours, posed by naming its parts (a box and a
// joint each, in percent of it), so no model draws it from numbers and no path data goes through a prompt.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { VectorDef, VectorPart } from '../../src/mg/types.ts';
import { ROOT, SCENES_DIR } from '../paths.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { mgPageAlive, readyMgPage } from './page.ts';
import { codePath, readMotion, updateMotion, type VectorFile } from './store.ts';

const run = promisify(execFile);
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
/** vtracer's Python: VTRACER_PYTHON, or its venv of its own (uv venv --python 3.12 ~/.local/vtracer/.venv; uv pip install vtracer pillow). */
const PYTHON = process.env.VTRACER_PYTHON ?? path.join(os.homedir(), '.local', 'vtracer', '.venv', 'bin', 'python');
const NAME = /^[a-z][a-z0-9-]{0,39}$/, PART = /^[A-Za-z][A-Za-z0-9]{0,29}$/;

/** A traced thing drawn on a sheet: as traced, then each part tinted with its joint, under a grid of tenths labelled in percent. */
async function sheetOf(name: string, data: VectorFile, parts: Record<string, VectorPart> = {}): Promise<string> {
  const page = await readyMgPage();
  try { return await page.evaluate(i => window.__mg!.vectorSheet(JSON.parse(i)), JSON.stringify({ name, data, parts })); }
  catch (e) { if (!await mgPageAlive(page)) throw new Error(`The render page stopped while drawing ${name}.`); throw e; }
}

/**
 * A thing traced from a picture (image: a file; area: [x0, y0, x1, y1] as fractions of it) and kept as the board's vector
 * `name`. Tracing a name again keeps its parts (their boxes and joints are in percent of it) and lays its new shapes on them.
 */
export async function traceVector(board: string, r: { name: string; image: string; from: string; area?: [number, number, number, number]; detail?: 'fine' | 'medium' | 'smooth' }) {
  if (!NAME.test(r.name)) throw fail(400, 'A vector\'s name is lowercase letters, digits and dashes ("maya", "granibot-sit").');
  if (r.area && !(r.area.every(v => v >= 0 && v <= 1) && r.area[2] > r.area[0] && r.area[3] > r.area[1])) throw fail(400, 'area: [x0, y0, x1, y1] as fractions of the picture, x1 > x0, y1 > y0.');
  if (!existsSync(PYTHON)) throw fail(503, `vtracer is not installed: uv venv --python 3.12 ~/.local/vtracer/.venv && uv pip install --python ~/.local/vtracer/.venv/bin/python vtracer pillow (or set VTRACER_PYTHON).`);
  const motion = await readMotion(board);
  if (!motion) throw fail(404, 'This storyboard has no motion graph.');
  const file = `vectors/${r.name}.json`, out = codePath(board, file);
  await mkdir(path.dirname(out), { recursive: true });
  const { stdout } = await run(PYTHON, [path.join(ROOT, 'tools', 'motion', 'vector_trace.py'), JSON.stringify({ image: r.image, area: r.area, out, detail: r.detail ?? 'medium' })], { maxBuffer: 1 << 20, timeout: 120_000 })
    .catch((e: { stdout?: string; message: string }) => { const said = e.stdout ? JSON.parse(e.stdout).error : null; throw fail(422, said ?? `Tracing failed: ${e.message.split('\n')[0]}`); });
  const got = JSON.parse(stdout) as { size: [number, number]; paths: number; cut: string };
  const had = motion.vectors?.[r.name]?.parts;
  if (had) await assign(out, had);
  const def: VectorDef = { file, from: r.from, ...(r.area && { area: r.area }), size: got.size, paths: got.paths, ...(had && { parts: had }), at: Date.now() };
  await updateMotion(board, () => undefined, m => { if (m) m.vectors = { ...m.vectors, [r.name]: def }; return m; });
  const data = JSON.parse(await readFile(out, 'utf8')) as VectorFile;
  return { name: r.name, size: got.size, paths: got.paths, cut: got.cut, ...(had && { parts: Object.keys(had) }), sheet: await sheetOf(r.name, data, had) };
}

/** Each shape given the smallest part whose box holds its middle (none: the thing itself, which the parts hang from). */
async function assign(file: string, parts: Record<string, VectorPart>) {
  const data = JSON.parse(await readFile(file, 'utf8')) as VectorFile, [w, h] = data.size;
  const boxes = Object.entries(parts).map(([n, p]) => ({ n, b: [p.box[0] * w, p.box[1] * h, p.box[2] * w, p.box[3] * h] })).sort((a, b) => (a.b[2] - a.b[0]) * (a.b[3] - a.b[1]) - (b.b[2] - b.b[0]) * (b.b[3] - b.b[1]));
  const counts: Record<string, number> = {};
  for (const p of data.paths) {
    const cx = (p.box[0] + p.box[2]) / 2, cy = (p.box[1] + p.box[3]) / 2, hit = boxes.find(x => cx >= x.b[0] && cx <= x.b[2] && cy >= x.b[1] && cy <= x.b[3]);
    if (hit) { p.part = hit.n; counts[hit.n] = (counts[hit.n] ?? 0) + 1; } else delete p.part;
  }
  await writeFile(file, JSON.stringify(data));
  return { data, counts, left: data.paths.filter(p => !p.part).length };
}

/**
 * The vector's parts, each a box and a joint in percent of it (and the part it hangs from): its shapes are laid on them,
 * the smallest box holding a shape's middle taking it, and vec() turns each part about its joint.
 */
export async function setVectorParts(board: string, name: string, given: Record<string, { box: [number, number, number, number]; joint: [number, number]; parent?: string }>) {
  const motion = await readMotion(board), def = motion?.vectors?.[name];
  if (!def) throw fail(404, `No vector "${name}". Vectors: ${Object.keys(motion?.vectors ?? {}).join(', ') || 'none'}.`);
  const parts: Record<string, VectorPart> = {};
  for (const [n, p] of Object.entries(given)) {
    if (!PART.test(n)) throw fail(400, `"${n}": a part's name is letters and digits ("head", "armR").`);
    const ok = (v: number[], k: number) => v.length === k && v.every(x => typeof x === 'number' && x >= -.25 && x <= 1.25);
    if (!ok(p.box, 4) || !(p.box[2] > p.box[0] && p.box[3] > p.box[1]) || !ok(p.joint, 2)) throw fail(400, `"${n}": box [x0, y0, x1, y1] and joint [x, y], as fractions of the vector.`);
    if (p.parent && !(p.parent in given)) throw fail(400, `"${n}" hangs from "${p.parent}", which is not one of its parts.`);
    parts[n] = { box: p.box, joint: p.joint, ...(p.parent && { parent: p.parent }) };
  }
  for (const n of Object.keys(parts)) { const seen = new Set([n]); for (let q = parts[n].parent; q; q = parts[q].parent) { if (seen.has(q)) throw fail(400, `"${n}" hangs from itself through ${[...seen].join(' → ')}.`); seen.add(q); } }
  const { data, counts, left } = await assign(codePath(board, def.file), parts);
  await updateMotion(board, () => undefined, m => { if (m?.vectors?.[name]) m.vectors[name] = { ...m.vectors[name], parts, at: Date.now() }; return m; });
  return { name, shapes: counts, onTheThing: left, sheet: await sheetOf(name, data, parts) };
}

/** The board's vectors, for the chat and the part writers: each one's size, shape count and parts. */
export async function listVectors(board: string) {
  const motion = await readMotion(board);
  return Object.entries(motion?.vectors ?? {}).map(([name, v]) => ({ name, size: v.size, paths: v.paths, from: v.from, parts: Object.keys(v.parts ?? {}) }));
}

/** A vector taken away, its file with it. */
export async function removeVector(board: string, name: string) {
  const motion = await readMotion(board), def = motion?.vectors?.[name];
  if (!def) throw fail(404, `No vector "${name}".`);
  await rm(codePath(board, def.file), { force: true });
  await updateMotion(board, () => undefined, m => { if (m?.vectors) { delete m.vectors[name]; if (!Object.keys(m.vectors).length) delete m.vectors; } return m; });
  return { removed: name };
}

/**
 * A request to trace (POST …/motion/vector): the picture as base64 or one of the board's plan pictures (from 1), the area
 * of it as fractions, how fine.
 */
export async function traceRequest(board: string, b: { name?: unknown; picture?: { b64?: unknown; mime?: unknown; plan?: unknown }; area?: unknown; detail?: unknown }) {
  const usage = '{name, picture: {b64, mime?} | {plan: n}, area?: [x0, y0, x1, y1] as fractions, detail?: fine | medium | smooth}.';
  if (typeof b.name !== 'string') throw fail(400, usage);
  const area = Array.isArray(b.area) && b.area.length === 4 && b.area.every(v => typeof v === 'number') ? b.area as [number, number, number, number] : undefined;
  const detail = b.detail === 'fine' || b.detail === 'smooth' ? b.detail : 'medium';
  if (typeof b.picture?.plan === 'number') {
    const ref = (await readStoryboard(board)).planRefs?.[b.picture.plan - 1];
    if (!ref) throw fail(400, `The storyboard has no plan picture ${b.picture.plan}.`);
    return traceVector(board, { name: b.name, image: path.join(SCENES_DIR, ref.src), from: `plan picture ${b.picture.plan}`, ...(area && { area }), detail });
  }
  if (typeof b.picture?.b64 !== 'string') throw fail(400, usage);
  const temp = path.join(os.tmpdir(), `vector-${process.pid}-${Date.now()}.${b.picture.mime === 'image/png' ? 'png' : 'jpg'}`);
  await writeFile(temp, Buffer.from(b.picture.b64, 'base64'));
  try { return await traceVector(board, { name: b.name, image: temp, from: 'a picture given', ...(area && { area }), detail }); }
  finally { await rm(temp, { force: true }); }
}
