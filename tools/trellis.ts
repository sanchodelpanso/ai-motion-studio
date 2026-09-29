// Runs TRELLIS.2 on Apple Silicon through trellis2mlx (github.com/lyonsno/trellis2mlx): one picture in,
// one textured GLB out, saved to the mesh library. `npm run trellis:setup` installs it next to this project.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { MeshFile, TrellisJob, TrellisProblem, TrellisQuality, TrellisStage, TrellisStatus, TrellisResult } from '../src/generator/trellis.ts';
import { imageType, saveMesh } from './mesh-store.ts';
import { ROOT } from './scene-store.ts';

export const trellisDir = () => path.resolve(process.env.TRELLIS2_MLX_DIR || path.join(ROOT, '..', 'trellis2mlx'));
export const trellisPython = () => process.env.TRELLIS2_MLX_PYTHON || path.join(trellisDir(), '.venv', 'bin', 'python');

export const PRESETS: Record<TrellisQuality, string[]> = {
  draft: ['--no-cascade', '--steps', '6', '--target-faces', '50000', '--texture-size', '512'],
  standard: ['--steps', '8', '--target-faces', '100000', '--texture-size', '1024'],
  high: ['--steps', '12', '--target-faces', '200000', '--texture-size', '2048'],
};

// Stage banners generate.py prints ("=== Stage 2a: LR Shape Latent ==="), in order. Without the cascade
// the high-resolution pass (2b, 2c) is skipped.
const CASCADE = ['1', '2a', '2b', '2c', '3', 'mesh', '4', '5', '6'];
const SINGLE = ['1', '2a', '3', 'mesh', '4', '5', '6'];
const BANNER = /^=== (?:Stage (\w+): )?(.+?) ===$/;
const PROGRESS_BAR = /\d+%\|/;

// trellis2mlx reads its weights from this exact cache, whatever HF_HOME says.
const HUB = path.join(os.homedir(), '.cache', 'huggingface', 'hub');
const DINO = 'facebook/dinov3-vitl16-pretrain-lvd1689m';
const WEIGHTS: { repo: string; files: string[] }[] = [
  { repo: 'microsoft/TRELLIS.2-4B', files: ['ss_flow_img_dit_1_3B_64_bf16', 'slat_flow_img2shape_dit_1_3B_512_bf16', 'slat_flow_img2shape_dit_1_3B_1024_bf16', 'slat_flow_imgshape2tex_dit_1_3B_512_bf16', 'shape_dec_next_dc_f16c32_fp16', 'tex_dec_next_dc_f16c32_fp16'] },
  { repo: 'microsoft/TRELLIS-image-large', files: ['ss_dec_conv3d_16l8_fp16'] },
];
const snapshots = (repo: string) => {
  const dir = path.join(HUB, `models--${repo.replace('/', '--')}`, 'snapshots');
  try { return readdirSync(dir).filter(s => !s.startsWith('.')).map(s => path.join(dir, s)); } catch { return []; }
};
// An interrupted or refused download can leave an empty file behind, which Hugging Face then treats as cached.
const hasWeights = (file: string) => { try { return statSync(file).size > 0; } catch { return false; } };

export function trellisProblems(): TrellisProblem[] {
  const dir = trellisDir();
  const setup = 'npm run trellis:setup';
  if (process.platform !== 'darwin' || process.arch !== 'arm64') return [{ message: 'TRELLIS.2 on MLX needs a Mac with Apple Silicon.' }];
  if (!existsSync(path.join(dir, 'generate.py'))) return [{ message: `trellis2mlx is not installed at ${dir}. Set TRELLIS2_MLX_DIR if it is somewhere else.`, fix: setup }];
  const problems: TrellisProblem[] = [];
  if (!existsSync(trellisPython())) problems.push({ message: `Its Python environment is missing (${trellisPython()}).`, fix: setup });
  const missing = WEIGHTS.flatMap(w => w.files.filter(f => !snapshots(w.repo).some(s => hasWeights(path.join(s, 'ckpts', `${f}.safetensors`)))));
  if (missing.length) problems.push({ message: `${missing.length} TRELLIS.2 weight file(s) are missing (about 23 GB in total).`, fix: setup });
  const dino = snapshots(DINO).some(s => { try { return readdirSync(s).some(f => f.endsWith('.safetensors') && hasWeights(path.join(s, f))); } catch { return false; } });
  if (!dino) {
    problems.push({
      message: 'The DINOv3 image encoder is missing. Meta gates it: sign in to Hugging Face, request access on its page, then download it.',
      fix: `${path.join(dir, '.venv/bin/hf')} auth login && ${path.join(dir, '.venv/bin/hf')} download ${DINO} --force-download`,
      link: `https://huggingface.co/${DINO}`,
    });
  }
  return problems;
}

export interface TrellisRun {
  image: Uint8Array;
  label: string;
  quality: TrellisQuality;
  seed?: number;
  signal?: AbortSignal;
  /** Library folder; scenes/models/ by default. */
  dir?: string;
  onStage?(stage: TrellisStage): void;
  onLine?(line: string): void;
}

/** Build one mesh. Resolves with the library entry once the GLB is saved. */
export async function runTrellis(run: TrellisRun): Promise<MeshFile> {
  const type = imageType(run.image);
  if (!type) throw new Error('Use a PNG, JPEG or WebP picture.');
  const cwd = trellisDir();
  if (!existsSync(path.join(cwd, 'generate.py'))) throw new Error(`trellis2mlx was not found at ${cwd}. Run npm run trellis:setup, or set TRELLIS2_MLX_DIR.`);
  const work = await mkdtemp(path.join(os.tmpdir(), 'cs-motion-trellis-'));
  try {
    const input = path.join(work, `input.${type.split('/')[1]}`), output = path.join(work, 'mesh.glb');
    await writeFile(input, run.image);
    const preset = PRESETS[run.quality];
    const order = preset.includes('--no-cascade') ? SINGLE : CASCADE;
    const args = ['generate.py', '--image', input, '--output', output, '--seed', String(Math.trunc(run.seed ?? 42)), ...preset];
    const started = performance.now();
    const tail: string[] = [];

    await new Promise<void>((resolve, reject) => {
      const child = spawn(trellisPython(), args, { cwd, env: { ...process.env, PYTHONPATH: cwd, PYTHONUNBUFFERED: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
      let settled = false, buffer = '';
      const finish = (fn: () => void) => { if (!settled) { settled = true; process.off('exit', kill); run.signal?.removeEventListener('abort', onAbort); fn(); } };
      // The model holds several GB of memory; never leave it running behind a stopped server.
      const kill = () => { child.kill('SIGTERM'); setTimeout(() => child.kill('SIGKILL'), 5000).unref(); };
      const onAbort = () => { kill(); finish(() => reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }))); };
      if (run.signal?.aborted) return onAbort();
      run.signal?.addEventListener('abort', onAbort, { once: true });
      process.once('exit', kill);

      const handle = (raw: string) => {
        const line = raw.trim();
        if (!line) return;
        if (!PROGRESS_BAR.test(line)) { tail.push(line); if (tail.length > 40) tail.shift(); }
        const banner = BANNER.exec(line);
        if (banner) {
          const id = banner[1] ?? (/^mesh/i.test(banner[2]) ? 'mesh' : banner[2]);
          const index = order.indexOf(id);
          run.onStage?.({ id, label: banner[2], index: index >= 0 ? index + 1 : 0, total: order.length });
        } else run.onLine?.(line);
      };
      const onData = (chunk: string) => {
        buffer += chunk;
        const lines = buffer.split(/[\r\n]/);
        buffer = lines.pop() ?? '';
        lines.forEach(handle);
      };
      child.stdout.setEncoding('utf8').on('data', onData);
      child.stderr.setEncoding('utf8').on('data', onData);
      child.on('error', err => finish(() => reject((err as NodeJS.ErrnoException).code === 'ENOENT'
        ? new Error(`Python was not found at ${trellisPython()}. Run npm run trellis:setup.`) : err)));
      child.on('close', code => {
        handle(buffer);
        finish(() => code === 0 ? resolve() : reject(new Error(`TRELLIS.2 stopped (exit ${code}): ${explain(tail)}`)));
      });
    });

    const glb = await readFile(output).catch(() => { throw new Error(`TRELLIS.2 finished without writing a mesh: ${explain(tail)}`); });
    return await saveMesh({
      glb: new Uint8Array(glb.buffer, glb.byteOffset, glb.byteLength), label: run.label, source: 'trellis', image: { data: run.image, type },
      seconds: (performance.now() - started) / 1000, quality: run.quality, dir: run.dir,
    });
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

function explain(tail: string[]) {
  const text = tail.join('\n');
  if (/Image feature extraction failed|dinov3/i.test(text)) return 'the DINOv3 image encoder is missing or failed to load. Check the setup notes on the Generate page.';
  if (/No such file or directory: .*huggingface/i.test(text)) return 'TRELLIS.2 weights are missing. Run npm run trellis:setup.';
  return tail.slice(-3).join(' · ').slice(0, 600) || 'no output';
}

// ---- one background job at a time, so a build survives page reloads ----

let job: (TrellisJob & { controller: AbortController }) | null = null;
let last: TrellisResult | null = null;
const publicJob = ({ controller: _, ...rest }: TrellisJob & { controller: AbortController }): TrellisJob => ({ ...rest });

export function startTrellisJob(run: Omit<TrellisRun, 'signal' | 'onStage' | 'onLine'>): TrellisJob {
  if (job) throw Object.assign(new Error(`A mesh ("${job.label}") is already being built. Wait for it or cancel it.`), { status: 409 });
  const current = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, label: run.label, quality: run.quality, started: Date.now(), stage: null, line: '', controller: new AbortController() } as TrellisJob & { controller: AbortController };
  job = current;
  runTrellis({ ...run, signal: current.controller.signal, onStage: s => { current.stage = s; current.line = ''; }, onLine: l => { current.line = l.slice(0, 160); } })
    .then(mesh => { last = { id: current.id, finished: Date.now(), mesh }; },
      e => { last = { id: current.id, finished: Date.now(), error: current.controller.signal.aborted ? 'Cancelled.' : (e as Error).message }; })
    .finally(() => { if (job === current) job = null; });
  return publicJob(current);
}

export function cancelTrellisJob() {
  if (!job) return false;
  job.controller.abort();
  return true;
}

export function trellisStatus(): TrellisStatus {
  const problems = trellisProblems();
  return { ready: !problems.length, dir: trellisDir(), problems, job: job && publicJob(job), last };
}
