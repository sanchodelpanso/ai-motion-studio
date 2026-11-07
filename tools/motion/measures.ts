// Things measured in the creator's picture for a part to be drawn from by hand (tools/motion/measure.py): the thing's
// regions of colour, each outlined as points in the part's own units, for the writer to draw whole shapes through, named
// and moved as it likes (where a vector's shapes are only what tracing found). Kept beside the board's motion graph
// (<code>/measures/<name>/); a part drawn from one is held up to its regions whenever its code changes: how much of each
// region it covers in that region's colour, and a picture of where it differs.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { MeasureDef, MotionDoc } from '../../src/mg/types.ts';
import { ROOT, SCENES_DIR } from '../paths.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { codePath, readMotion, updateMotion } from './store.ts';

const run = promisify(execFile);
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
/** The same Python as tracing's (tools/motion/vectors.ts), with numpy and OpenCV beside vtracer. */
const PYTHON = process.env.VTRACER_PYTHON ?? path.join(os.homedir(), '.local', 'vtracer', '.venv', 'bin', 'python');
const NAME = /^[a-z][a-z0-9-]{0,39}$/;
const py = (req: object) => run(PYTHON, [path.join(ROOT, 'tools', 'motion', 'measure.py'), JSON.stringify(req)], { maxBuffer: 1 << 22, timeout: 120_000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } })
  .then(r => JSON.parse(r.stdout), (e: { stdout?: string; message: string }) => { const said = e.stdout ? JSON.parse(e.stdout).error : null; throw fail(422, said ?? `Measuring failed: ${e.message.split('\n')[0]}`); });

export interface Region { n: number; hex: string; share: number; box: [number, number, number, number]; points: [number, number][]; holes: number }
export interface MeasureFile { units: { scale: number; centre: [number, number]; crop: [number, number]; box: [number, number] }; size: [number, number]; regions: Region[] }
export interface MeasureCheck { name: string; silhouette: number; colour: number; worst: { n: number; hex: string; share: number; match: number }[]; image: string }

const png = async (file: string) => `data:image/png;base64,${(await readFile(file)).toString('base64')}`;

/** A measure's regions as lines for a prompt: number, colour, share of the thing, then its outline's points (whole units). */
export function regionLines(m: MeasureFile): string {
  return m.regions.map(r => `${r.n} ${r.hex} ${r.share}%${r.holes ? ` (${r.holes} hole${r.holes > 1 ? 's' : ''})` : ''}: ${r.points.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(' ')}`).join('\n');
}

/**
 * A thing in a picture (image: a file; area: [x0, y0, x1, y1] as fractions of it) measured and kept as the board's
 * measure `name`, for the part `type` (its box is the thing's box fitted into the type's size).
 */
export async function measureThing(board: string, r: { name: string; type?: string; image: string; from: string; area?: [number, number, number, number]; box?: [number, number]; colours?: number; detail?: string; mask?: 'all'; points?: { on: [number, number][]; off?: [number, number][] } }) {
  if (!NAME.test(r.name)) throw fail(400, 'A measure\'s name is lowercase letters, digits and dashes ("granibot", "maya-sit").');
  if (r.area && !(r.area.every(v => v >= 0 && v <= 1) && r.area[2] > r.area[0] && r.area[3] > r.area[1])) throw fail(400, 'area: [x0, y0, x1, y1] as fractions of the picture, x1 > x0, y1 > y0.');
  if (!existsSync(PYTHON)) throw fail(503, 'The measuring Python is not installed: uv venv --python 3.12 ~/.local/vtracer/.venv && uv pip install --python ~/.local/vtracer/.venv/bin/python vtracer pillow numpy opencv-python-headless.');
  const motion = await readMotion(board);
  if (!motion) throw fail(404, 'This storyboard has no motion graph.');
  const def = r.type ? motion.components[r.type] : undefined;
  if (r.type && !def) throw fail(404, `The board has no component type "${r.type}".`);
  const box = r.box ?? def?.size ?? [400, 400], dir = `measures/${r.name}`, out = codePath(board, dir);
  await mkdir(out, { recursive: true });
  const got = await py({ mode: 'measure', image: r.image, area: r.area, out, box, colours: r.colours, detail: r.detail, mask: r.mask, points: r.points }) as { regions: number; size: [number, number] };
  const m: MeasureDef = { dir, from: r.from, ...(r.area && { area: r.area }), ...(r.type && { type: r.type }), box, size: got.size, regions: got.regions, at: Date.now() };
  await updateMotion(board, () => undefined, cur => { if (cur) cur.measures = { ...cur.measures, [r.name]: m }; return cur; });
  const data = JSON.parse(await readFile(path.join(out, 'measure.json'), 'utf8')) as MeasureFile;
  return { name: r.name, type: r.type, size: got.size, box, regions: regionLines(data), map: await png(path.join(out, 'map.png')) };
}

/** The measure a type is drawn from: the one that names it, else the one of its name. */
export function measureFor(motion: MotionDoc, type: string): [string, MeasureDef] | null {
  const all = Object.entries(motion.measures ?? {});
  return all.find(([, m]) => m.type === type) ?? all.find(([n]) => n === type) ?? null;
}

/** A measure's regions and its map, for a part's brief. */
export async function readMeasure(board: string, m: MeasureDef): Promise<{ data: MeasureFile; map: string } | null> {
  const dir = codePath(board, m.dir);
  const data = await readFile(path.join(dir, 'measure.json'), 'utf8').then(t => JSON.parse(t) as MeasureFile, () => null);
  return data && { data, map: await png(path.join(dir, 'map.png')) };
}

/** A part drawn at rest onto the measure's area (a PNG data URL the crop's size) held up to its regions. */
export async function checkMeasure(board: string, name: string, m: MeasureDef, part: string): Promise<MeasureCheck> {
  const dir = codePath(board, m.dir), file = path.join(os.tmpdir(), `measure-part-${process.pid}-${Date.now()}.png`), sheet = file.replace(/\.png$/, '-sheet.png');
  await writeFile(file, Buffer.from(part.replace(/^data:image\/\w+;base64,/, ''), 'base64'));
  try {
    const got = await py({ mode: 'check', out: dir, part: file, sheet }) as { silhouette: number; colour: number; regions: MeasureCheck['worst']; worst: number[] };
    const worst = got.worst.map(n => got.regions.find(q => q.n === n)!).filter(Boolean);
    return { name, silhouette: got.silhouette, colour: got.colour, worst, image: await png(sheet) };
  } finally { await Promise.all([file, sheet].map(f => rm(f, { force: true }))); }
}

/** What a check says, in a line or two for a writer. */
export function checkLines(c: MeasureCheck): string {
  return `Held up to the measured regions of ${c.name}: silhouettes overlap ${c.silhouette}%, and ${c.colour}% of the thing is drawn in the right colour in the right place.${c.worst.length ? ` Regions most off (number, colour, share of the thing, how much of it your drawing covers in its colour): ${c.worst.map(w => `${w.n} ${w.hex} ${w.share}% → ${w.match}%`).join('; ')}.` : ''} In the picture: the area, your part at rest on its ground, then where they differ (red: a region your drawing misses or colours wrongly; blue: drawn off the thing), under the part's units.`;
}

/** The board's measures, for the chat: each one's type, size and region count. */
export async function listMeasures(board: string) {
  const motion = await readMotion(board);
  return Object.entries(motion?.measures ?? {}).map(([name, m]) => ({ name, type: m.type, size: m.size, regions: m.regions, from: m.from }));
}

/** A measure taken away, its folder with it. */
export async function removeMeasure(board: string, name: string) {
  const motion = await readMotion(board), m = motion?.measures?.[name];
  if (!m) throw fail(404, `No measure "${name}".`);
  await rm(codePath(board, m.dir), { recursive: true, force: true });
  await updateMotion(board, () => undefined, cur => { if (cur?.measures) { delete cur.measures[name]; if (!Object.keys(cur.measures).length) delete cur.measures; } return cur; });
  return { removed: name };
}

/**
 * A request to measure (POST …/motion/measure): the picture as base64 or one of the board's plan pictures (from 1), the
 * area of it as fractions, the part it is for, how many colours, how fine.
 */
export async function measureRequest(board: string, b: { name?: unknown; type?: unknown; picture?: { b64?: unknown; mime?: unknown; plan?: unknown }; area?: unknown; colours?: unknown; detail?: unknown; mask?: unknown; points?: { on?: unknown; off?: unknown } }) {
  const usage = '{name, type?, picture: {b64, mime?} | {plan: n}, area?: [x0, y0, x1, y1] as fractions, colours? (4–24, 14), detail?: fine | medium | smooth, mask?: "all", points?: {on: [[x, y], …], off?: […]} as fractions of the area (cut out with SAM instead of the subject mask)}.';
  if (typeof b.name !== 'string') throw fail(400, usage);
  const area = Array.isArray(b.area) && b.area.length === 4 && b.area.every(v => typeof v === 'number') ? b.area as [number, number, number, number] : undefined;
  const pts = (v: unknown) => Array.isArray(v) && v.every(q => Array.isArray(q) && q.length === 2 && q.every(n => typeof n === 'number' && n >= 0 && n <= 1)) ? v as [number, number][] : null;
  const on = pts(b.points?.on), off = pts(b.points?.off ?? []);
  if (b.points && (!on?.length || !off)) throw fail(400, `points: {on: [[x, y], …] at least one, off?: [[x, y], …]}, each as fractions of the area. ${usage}`);
  const opts = {
    name: b.name, ...(typeof b.type === 'string' && { type: b.type }), ...(area && { area }),
    ...(typeof b.colours === 'number' && { colours: Math.max(4, Math.min(24, Math.round(b.colours))) }),
    ...(b.detail === 'fine' || b.detail === 'smooth' ? { detail: b.detail } : {}), ...(b.mask === 'all' && { mask: 'all' as const }), ...(on && { points: { on, off: off ?? [] } }),
  };
  if (typeof b.picture?.plan === 'number') {
    const ref = (await readStoryboard(board)).planRefs?.[b.picture.plan - 1];
    if (!ref) throw fail(400, `The storyboard has no plan picture ${b.picture.plan}.`);
    return measureThing(board, { ...opts, image: path.join(SCENES_DIR, ref.src), from: `plan picture ${b.picture.plan}` });
  }
  if (typeof b.picture?.b64 !== 'string') throw fail(400, usage);
  const temp = path.join(os.tmpdir(), `measure-${process.pid}-${Date.now()}.${b.picture.mime === 'image/png' ? 'png' : 'jpg'}`);
  await writeFile(temp, Buffer.from(b.picture.b64, 'base64'));
  try { return await measureThing(board, { ...opts, image: temp, from: 'a picture given' }); }
  finally { await rm(temp, { force: true }); }
}
