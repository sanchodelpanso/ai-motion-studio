// Pictures generated on this Mac for a video's props (paper, maps, blueprints, generic photos and objects, surfaces):
// Qwen-Image 2.1 Turbo through mflux (the same install tools/textures/textures.py uses), every seed of a request in one
// run so the model loads once, then each lifted from its plain ground by tools/imagegen/cutout.py (a colour key on the
// ground measured at the picture's border, macOS Vision's subject mask filling what the key would hole).
// Real people, logos and real products are never generated: they are found (tools/asset-job.ts).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const MFLUX = process.env.MFLUX_QWEN ?? path.join(os.homedir(), '.local', 'imagegen', '.venv', 'bin', 'mflux-generate-qwen-2.1');
const MODEL = process.env.IMAGEGEN_MODEL ?? 'Qwen/Qwen-Image-2.1-Turbo';
const PYTHON = process.env.VTRACER_PYTHON ?? path.join(os.homedir(), '.local', 'vtracer', '.venv', 'bin', 'python');
const CUTOUT = path.join(path.dirname(new URL(import.meta.url).pathname), 'imagegen', 'cutout.py');

function run(cmd: string, args: string[], signal: AbortSignal | undefined, env: NodeJS.ProcessEnv = process.env, ms = 1_800_000): Promise<{ code: number; out: string; err: string }> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err = (err + d).slice(-4000); });
    const kill = () => p.kill('SIGTERM');
    const timer = setTimeout(kill, ms);
    signal?.addEventListener('abort', kill, { once: true });
    p.on('error', e => { clearTimeout(timer); reject(e); });
    p.on('close', code => { clearTimeout(timer); signal?.removeEventListener('abort', kill); resolve({ code: code ?? -1, out, err }); });
  });
}

export function imagegenReady(): string | null {
  if (!existsSync(MFLUX)) return `The image model is not installed: ${MFLUX} is missing (uv venv ~/.local/imagegen/.venv && uv pip install --python ~/.local/imagegen/.venv/bin/python mflux, then the Qwen-Image 2.1 Turbo weights in the Hugging Face cache; or set MFLUX_QWEN).`;
  if (!existsSync(PYTHON)) return `The cut-out's Python is not installed: ${PYTHON} (uv venv --python 3.12 ~/.local/vtracer/.venv && uv pip install --python ~/.local/vtracer/.venv/bin/python numpy opencv-python-headless pillow; or set VTRACER_PYTHON).`;
  return null;
}

/** Sizes the model takes: multiples of 16, 256–1536 a side. */
export const genSize = (v: number) => Math.max(256, Math.min(1536, Math.round(v / 16) * 16));

/**
 * One picture per seed, w × h, written into `dir` (empty, its own); answers each seed's file, in the seeds' order.
 * 8 steps at 8 bits, offline.
 */
export async function generatePictures(o: { prompt: string; w: number; h: number; seeds: number[]; dir: string; signal?: AbortSignal; say?: (line: string) => void }): Promise<{ seed: number; file: string }[]> {
  const missing = imagegenReady();
  if (missing) throw new Error(missing);
  o.say?.(`Generating ${o.seeds.length} picture${o.seeds.length > 1 ? 's' : ''} of ${o.w} × ${o.h}`);
  const r = await run(MFLUX, ['--model', MODEL, '--quantize', '8', '--steps', '8', '--width', String(genSize(o.w)), '--height', String(genSize(o.h)),
    '--seed', ...o.seeds.map(String), '--prompt', o.prompt, '--output', path.join(o.dir, 'gen.png')], o.signal, { ...process.env, HF_HUB_OFFLINE: '1' });
  if (o.signal?.aborted) throw new Error('Stopped.');
  const files = (await readdir(o.dir)).filter(f => f.endsWith('.png'));
  const bySeed = (s: number) => files.find(f => f === `gen_seed_${s}.png`) ?? (o.seeds.length === 1 ? files.find(f => f === 'gen.png') : undefined);
  const made = o.seeds.flatMap(seed => { const f = bySeed(seed); return f ? [{ seed, file: path.join(o.dir, f) }] : []; });
  if (!made.length) throw new Error(`The image model made nothing: ${(r.err || r.out).trim().split('\n').slice(-2).join(' ') || `exit ${r.code}`}`);
  return made;
}

/**
 * A picture lifted from its plain ground into `out` (an RGBA PNG cropped to the thing); null when nothing stands off it.
 * mask "key" for a sheet (paper, map, blueprint): the ground's colour alone, since Vision's subject is the drawing on
 * the sheet, not the sheet; "auto" for an object (the key, Vision filling what it would hole).
 */
export async function cutOutPicture(file: string, out: string, mask: 'key' | 'auto', signal?: AbortSignal): Promise<{ how: string; coverage: number } | null> {
  const r = await run(PYTHON, [CUTOUT, JSON.stringify({ image: file, out, mask })], signal, process.env, 120_000);
  const line = r.out.trim().split('\n').pop() ?? '';
  try {
    const j = JSON.parse(line) as { ok: boolean; how: string; coverage: number };
    return j.ok && existsSync(out) ? { how: j.how, coverage: j.coverage } : null;
  } catch { throw new Error(`The cut-out failed: ${(r.err || line).trim().split('\n').slice(-1)[0] || `exit ${r.code}`}`); }
}
