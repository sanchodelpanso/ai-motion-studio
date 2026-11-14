// A photo asset sliced into 2 or 3 flat planes (tools/motion/photo_planes.py: Apple's Core ML depth model and macOS
// Vision's lifted subjects, or the creator's picks), kept beside its file as file.planes for pic() to slide apart as
// the photo moves across the frame: parallax inside a print. Slicing again replaces the planes; 0 planes removes them.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { assetFolder } from '../src/storyboard/assets.ts';
import type { AssetPlane, StoryboardDoc } from '../src/storyboard/types.ts';
import { boardAssetsDir, removeFiles } from './asset-job.ts';
import { fail } from './http.ts';
import { DATA_ROOT, RENDERS_DIR, ROOT } from './paths.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';

const run = promisify(execFile);
/** The same Python as tracing's (tools/motion/vectors.ts), with numpy, OpenCV and coremltools. */
const PYTHON = process.env.VTRACER_PYTHON ?? path.join(os.homedir(), '.local', 'vtracer', '.venv', 'bin', 'python');

export interface PlanePick { on: [number, number][]; off?: [number, number][]; plane?: 'front' | 'middle' }
export interface SliceRequest { asset: string; planes?: number; picks?: PlanePick[] }

const point = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'number' && x >= 0 && x <= 1);

/** The request checked: planes 0 (remove), 2 or 3; picks as points in fractions of the photo. */
export function readSlice(body: Record<string, unknown>): SliceRequest {
  if (typeof body.asset !== 'string') throw fail(400, 'Say which asset.');
  const planes = body.planes === undefined ? 3 : body.planes;
  if (planes !== 0 && planes !== 2 && planes !== 3) throw fail(400, 'planes is 2 or 3 (0 removes them).');
  const picks = body.picks;
  if (picks !== undefined && !(Array.isArray(picks) && picks.length <= 8 && picks.every(p => p && Array.isArray(p.on) && p.on.length >= 1 && p.on.every(point)
    && (p.off === undefined || (Array.isArray(p.off) && p.off.every(point))) && (p.plane === undefined || p.plane === 'front' || p.plane === 'middle')))) {
    throw fail(400, 'picks: [{on: [[x, y]], off?: [[x, y]], plane?: "front" | "middle"}], points as fractions of the photo, at most 8.');
  }
  return { asset: body.asset, planes, ...(picks !== undefined && { picks: picks as PlanePick[] }) };
}

/**
 * Slice the asset's photo into planes and keep them on its file (the old planes' files deleted). Returns the board,
 * the planes (file, depth, the share of the photo each holds), how they were found, and a sheet to look at them by.
 */
export async function sliceAssetPlanes(board: string, r: SliceRequest): Promise<{ doc: StoryboardDoc; planes: (AssetPlane & { share: number })[]; how?: string; subjects?: number; sheet?: string }> {
  const a = (await readStoryboard(board)).assets?.find(x => x.id === r.asset);
  if (!a) throw fail(404, `No asset "${r.asset}" on this storyboard.`);
  const file = a.file;
  if (!file) throw fail(409, `"${r.asset}" has no picture yet.`);
  if (file.mime === 'image/svg+xml' || file.clip) throw fail(400, 'Only a photo (PNG, JPEG or WebP, not a clip) can be sliced into planes.');
  const old = (file.planes ?? []).map(p => p.src);
  const keep = async (planes: AssetPlane[] | undefined) => (await updateStoryboard(board, d => {
    const now = d?.assets?.find(x => x.id === r.asset);
    if (!now?.file || now.file.src !== file.src) throw fail(409, `"${r.asset}" changed its picture meanwhile: slice it again.`);
    const { planes: _, ...rest } = now.file;
    return { ...d!, assets: d!.assets!.map(x => x === now ? { ...now, file: { ...rest, ...(planes && { planes }) } } : x) };
  })).doc;
  if (r.planes === 0) {
    const doc = await keep(undefined);
    await removeFiles(board, old);
    return { doc, planes: [] };
  }
  if (!existsSync(PYTHON)) throw fail(503, 'The slicer\'s Python is not installed: uv venv --python 3.12 ~/.local/vtracer/.venv && uv pip install --python ~/.local/vtracer/.venv/bin/python numpy opencv-python pillow coremltools (or set VTRACER_PYTHON).');
  const dir = boardAssetsDir(board), stem = `${r.asset}-${Date.now().toString(36)}`;
  const sheet = path.join(RENDERS_DIR, 'planes', board, `${r.asset}.jpg`);
  await mkdir(dir, { recursive: true });
  await mkdir(path.dirname(sheet), { recursive: true });
  const { stdout } = await run(PYTHON, [path.join(ROOT, 'tools', 'motion', 'photo_planes.py'), JSON.stringify({ image: path.resolve(DATA_ROOT, file.src), out: dir, stem, planes: r.planes, picks: r.picks, sheet })],
    { maxBuffer: 1 << 20, timeout: 180_000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } })
    .catch((e: { stdout?: string; message: string }) => {
      let said: string | null = null;
      try { said = e.stdout ? JSON.parse(e.stdout).error : null; } catch { /* not its answer */ }
      throw fail(422, said ?? `Slicing failed: ${e.message.split('\n')[0]}`);
    });
  const got = JSON.parse(stdout) as { planes: { file: string; depth: number; share: number }[]; how: string; subjects: number };
  const planes = got.planes.map(p => ({ src: `${assetFolder(board)}/${p.file}`, depth: p.depth }));
  let doc: StoryboardDoc;
  try { doc = await keep(planes); } catch (e) { await removeFiles(board, planes.map(p => p.src)); throw e; }
  await removeFiles(board, old.filter(s => !planes.some(p => p.src === s)));
  return { doc, planes: planes.map((p, i) => ({ ...p, share: got.planes[i].share })), how: got.how, subjects: got.subjects, sheet: path.relative(DATA_ROOT, sheet) };
}
