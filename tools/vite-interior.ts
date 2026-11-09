// Interior pictures to a photoreal room and reel (library/skills/interior-reel, tools/interior/): each step of the
// pipeline runs here as a job (in the status bar, stoppable), on files in the board's work folder,
// <data>/interior/boards/<board>/ (inventory.json, layout.json, looks.json, run configs, inputs/, gen/, renders/).
//
// GET    /api/interior/status                         Blender, the TRELLIS engine (installed? this Mac's memory), Xcode, the material cache
// GET    /api/interior/skill?file=<name>              the interior-reel skill (SKILL.md, or one of its example files): read it first
// POST   /api/interior/engine/install {"token"?}      installs TRELLIS.2 for Apple Silicon (~20 GB, several minutes; needs 24 GB of memory
//        and a Hugging Face token whose account accepted the DINOv3 licence)
// GET    /api/interior/<board>                        the work folder: its files with sizes (renders counted), and its jobs
// GET    /api/interior/<board>/file?name=<path>       one JSON or text file of it (inventory.json, layout.json, looks.json, gen/<object>/report.json…)
// PUT    /api/interior/<board>/file?name=<name>.json  writes one JSON file of it ({"content": {...}}): inventory, layout, looks, a run config
// POST   /api/interior/<board>/run {"step", "args"}   runs a step as a job; steps and args:
//        fetch {"specs": ["ph:<id>", "acg:<id>", "hdri:<id>"], "res"?: "2k"} CC0 materials and HDRIs into the shared cache
//        prep {} cutouts of the inventory's generated objects (inputs/<object>.png and -mask.png)
//        generate {"objects"?: [...]} TRELLIS.2 seeds for them (gen/<object>/seed<n>.glb, checks in report.json)
//        gate {} the checks again (open edges after a weld, shape against the inventory size); picks each best seed
//        camera {"config"?: "camera.json"} the hero picture's camera from two walls' lines, and floor positions of picks (camera.out.json)
//        chevron {"plank_w"?, "col_w"?} a chevron oak parquet laid from a real oak scan (material chevron_oak)
//        preview {"model": "gen/<object>/seed<n>.glb"} four sides of a model, textured and clay (renders/preview-<object>-<n>/)
//        fit-yaw {"object", "model", "mask", "x", "y"} the model's turn that best matches its picture (prints yaw0)
//        still {"config"?: "run-still.json"} the room as one Cycles still (its config's "out")
//        engine {"config"?: "run-still.json", "bake"?: {"samples", "size"}} the room as GLB models for the app's 3D engine, its light
//        baked in Cycles (light map, room probe, sky; several minutes), into scenes/assets/<board>/interior/
//        take {"scene"} the exported room as the motion graph take <scene>@interior, on the choreography, played by the scene:
//        previewed in the app's engine (photoreal look), retimed on its timeline
//        reel {"config"?: "run-reel.json", "scene"} Blender's final of the reel: its motion read from the take <scene>@interior
//        (where the timeline has it), its frames made a Blender take on that scene
// POST   /api/interior/<board>/jobs/<id>/cancel       stops a job
// GET    /api/interior/<board>/media?name=<path>      an image or video of the work folder (renders, cutouts)
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Plugin } from 'vite';
import { takeKey, shotName, type BlenderTake } from '../src/storyboard/types.ts';
import { during } from './activity.ts';
import { blenderBin } from './blender.ts';
import { takeFolder } from './blender-shot-store.ts';
import { recordTake } from './blender-shot-render.ts';
import { readBody, reply, sameOrigin } from './http.ts';
import { engineFolder, engineUrl, reelMotion, writeInteriorTake } from './interior-take.ts';
import { DATA_ROOT, ROOT } from './paths.ts';
import { serveFile } from './serve-file.ts';
import { readStoryboard } from './storyboard-store.ts';

const KIT = path.join(ROOT, 'tools', 'interior');
const SKILL = path.join(ROOT, 'library', 'skills', 'interior-reel');
const HOME = path.join(DATA_ROOT, 'interior');
const ENGINE = path.join(HOME, 'engines', 'trellis-mac');
const XCODE = '/Applications/Xcode.app/Contents/Developer';
const BOARD = /^[a-z0-9][a-z0-9_-]{0,79}$/;
/** The chat reads through a 14k window: files past this are cut, with a note. */
const READ_MAX = 13_000;

const work = (board: string) => path.join(HOME, 'boards', board);
const enginePython = () => path.join(ENGINE, '.venv', 'bin', 'python');
/** Plain Python for the stdlib-only scripts: the engine's when installed, else the app's own or the system's. */
const plainPython = () => existsSync(enginePython()) ? enginePython() : process.env.CS_MOTION_PYTHON || 'python3';
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

/** A path inside the work folder, or a 400: no climbing out of it. */
function inside(board: string, name: string) {
  const base = work(board), full = path.resolve(base, name);
  if (!full.startsWith(base + path.sep)) throw fail(400, `"${name}" is not inside the board's interior folder.`);
  return full;
}

interface Job { id: string; board: string; step: string; title: string; started: number; phase?: string; log: string[]; ended?: number; error?: string; child?: ChildProcess }
const jobs = new Map<string, Job>();

/** One process as a job: its lines are its phase and log, and it counts in the board's activity until it ends. */
function runProcess(job: Job, cmd: string, args: string[], cwd: string, say: (line: string) => void) {
  return new Promise<void>((resolve, reject) => {
    const env = { ...process.env, CS_MOTION_DATA: DATA_ROOT, PYTHONUNBUFFERED: '1', ...(existsSync(XCODE) && { DEVELOPER_DIR: XCODE }) };
    const child = spawn(cmd, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    job.child = child;
    const take = (chunk: string) => {
      for (const raw of chunk.split(/[\r\n]/)) {
        const line = raw.trim();
        if (!line || /%\||it\/s\]|s\/it\]|Warning|warnings\.warn/.test(line)) continue;
        job.log = [...job.log, line].slice(-40);
        if (/^(BATCH|INSTALL|ROOM|ASSET|ANIM|LOOKDEV|FIT|PREVIEW|Fra:|Saved|chevron|\w+: )/.test(line)) { job.phase = line.slice(0, 160); say(line); }
      }
    };
    child.stdout.setEncoding('utf8').on('data', take);
    child.stderr.setEncoding('utf8').on('data', take);
    child.on('error', e => reject(e));
    child.on('close', code => code === 0 ? resolve() : reject(new Error(job.log.slice(-6).join('\n') || `exited with ${code}`)));
  });
}

const blender = (script: string, rest: string[]): readonly [string, string[]] => [blenderBin(), ['-b', '--factory-startup', '--python', path.join(KIT, script), '--', ...rest]];

/** The command of each step, from its args; the reel adds its take afterwards. */
function commandOf(board: string, step: string, a: Record<string, unknown>): readonly [string, string[]] {
  const w = work(board), str = (k: string) => { const v = a[k]; if (typeof v !== 'string' || !v) throw fail(400, `"${k}" is needed.`); return v; };
  const engine = () => { if (!existsSync(enginePython())) throw fail(409, 'The TRELLIS engine is not installed: POST /api/interior/engine/install first.'); return enginePython(); };
  switch (step) {
    case 'fetch': {
      const specs = Array.isArray(a.specs) ? a.specs.filter((s): s is string => typeof s === 'string' && /^(ph|acg|hdri):[\w-]+$/.test(s)) : [];
      if (!specs.length) throw fail(400, 'specs: ["ph:<id>", "acg:<id>", "hdri:<id>"]');
      return [plainPython(), [path.join(KIT, 'fetch.py'), ...specs, '--res', typeof a.res === 'string' ? a.res : '2k']];
    }
    case 'prep': return [engine(), ['-I', path.join(KIT, 'trellis', 'prep.py'), path.join(w, 'inventory.json')]];
    case 'generate': return [engine(), [path.join(KIT, 'trellis', 'batch.py'), path.join(w, 'inventory.json'),
      ...(Array.isArray(a.objects) ? a.objects.filter((o): o is string => typeof o === 'string' && /^[\w-]+$/.test(o)) : [])]];
    case 'gate': return [engine(), ['-I', path.join(KIT, 'trellis', 'regate.py'), path.join(w, 'inventory.json')]];
    case 'camera': return [plainPython(), [path.join(KIT, 'floorpick.py'), inside(board, typeof a.config === 'string' ? a.config : 'camera.json')]];
    case 'chevron': return [engine(), ['-I', path.join(KIT, 'chevron.py'), ...(typeof a.plank_w === 'number' ? ['--plank-w', String(a.plank_w)] : []),
      ...(typeof a.col_w === 'number' ? ['--col-w', String(a.col_w)] : [])]];
    case 'preview': {
      const model = inside(board, str('model')), stem = path.basename(model, '.glb');
      return blender('preview.py', [model, inside(board, `renders/preview-${path.basename(path.dirname(model))}-${stem}`)]);
    }
    case 'fit-yaw': return blender(path.join('trellis', 'fit_yaw.py'), [str('object'), str('model'), inside(board, str('mask')), String(a.x ?? 0), String(a.y ?? 0)]);
    case 'still': return blender('room.py', [inside(board, typeof a.config === 'string' ? a.config : 'run-still.json')]);
    case 'engine': return blender('room.py', [inside(board, 'run-engine.json')]);
    case 'reel': return blender('room.py', [inside(board, 'run-reel.final.json')]);
    default: throw fail(400, `No step "${step}".`);
  }
}

/** The reel's frames as a take on the scene: moved into the take's folder, its preview encoded, recorded and picked. */
async function reelTake(board: string, a: Record<string, unknown>, say: (line: string) => void) {
  const config = JSON.parse(await readFile(inside(board, 'run-reel.final.json'), 'utf8')) as { out: string; anim?: { fps?: number; w?: number; h?: number; scale?: number } };
  const doc = await readStoryboard(board).catch(() => null);
  const index = doc?.scenes.findIndex(s => s.id === a.scene) ?? -1;
  if (!doc || index < 0) throw new Error(`The storyboard "${board}" has no scene "${String(a.scene)}" to take the reel.`);
  const frames = inside(board, config.out), files = (await readdir(frames)).filter(f => /^\d{4}\.png$/.test(f)).sort();
  if (!files.length) throw new Error('The reel rendered no frames.');
  const fps = config.anim?.fps ?? 30, sc = config.anim?.scale ?? 1;
  const take: BlenderTake = { id: Date.now().toString(36), quality: 'final', at: Date.now(), fps, frames: files.length,
    width: Math.round((config.anim?.w ?? 1080) * sc), height: Math.round((config.anim?.h ?? 1920) * sc), ext: 'png', engine: 'CYCLES',
    seconds: files.length / fps, source: Date.now() };
  const dir = takeFolder(shotName(doc, index), take);
  await mkdir(dir, { recursive: true });
  for (const f of files) await rename(path.join(frames, f), path.join(dir, f));
  say('encoding the preview');
  await new Promise<void>((resolve, reject) => {
    const ff = spawn(process.env.FFMPEG_PATH || 'ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, '%04d.png'),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', path.join(dir, 'preview.mp4')]);
    ff.on('error', reject);
    ff.on('close', code => code === 0 ? resolve() : reject(new Error('ffmpeg could not encode the reel.')));
  });
  await recordTake(board, doc.scenes[index].id, take, true);
  say(`the reel is take ${takeKey(take)} of ${doc.scenes[index].id}`);
}

/** A run config of the work folder, written from another with changes (the engine's export, the reel's motion). */
async function writeRun(board: string, name: string, base: string, change: (run: Record<string, unknown>) => Record<string, unknown>) {
  const run = JSON.parse(await readFile(inside(board, base), 'utf8').catch(() => { throw fail(404, `The board's interior folder has no "${base}" to start from.`); })) as Record<string, unknown>;
  await writeFile(inside(board, name), `${JSON.stringify(change(run), null, 1)}\n`);
}

/** What a step needs written before its process starts. */
async function prepare(board: string, step: string, a: Record<string, unknown>) {
  const base = typeof a.config === 'string' ? a.config : step === 'reel' ? 'run-reel.json' : 'run-still.json';
  if (step === 'engine') {
    await mkdir(engineFolder(board), { recursive: true });
    await writeRun(board, 'run-engine.json', base, run => ({ ...run, device: 'GPU', render: false,
      gltf: { dir: engineFolder(board), url: engineUrl(board), bake: { size: 2048, samples: 256, blur: 4, ...(a.bake && typeof a.bake === 'object' ? a.bake : {}) } } }));
  }
  if (step === 'reel') {
    const motion = await reelMotion(board, String(a.scene));
    await writeRun(board, 'run-reel.final.json', base, run => (motion ? { ...run, anim: { ...(run.anim as object ?? {}), ...motion } } : run));
  }
}

function startJob(board: string, step: string, args: Record<string, unknown>) {
  if ((step === 'reel' || step === 'take') && typeof args.scene !== 'string') throw fail(400, '"scene" is needed: the scene the room plays in.');
  const [cmd, argv] = step === 'install'
    ? [plainPython(), [path.join(KIT, 'trellis', 'install.py'), ...(typeof args.token === 'string' && /^hf_\w+$/.test(args.token) ? ['--token', args.token] : [])]] as const
    : step === 'take' ? ['', []] as const : commandOf(board, step, args);
  const running = [...jobs.values()].find(j => !j.ended && (j.board === board || ['generate', 'install', 'reel', 'still', 'engine'].includes(j.step) && ['generate', 'install', 'reel', 'still', 'engine'].includes(step)));
  if (running) throw fail(409, `"${running.title}" is running. Wait for it or cancel it.`);
  const job: Job = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, board, step, title: `Interior: ${step}`, started: Date.now(), log: [] };
  jobs.set(job.id, job);
  const cwd = step === 'install' ? KIT : work(board);
  void mkdir(cwd, { recursive: true }).then(() => during(board === '_' ? '' : board, job.title, async say => {
    if (step === 'take') {
      const made = await writeInteriorTake(board, String(args.scene));
      job.phase = `take ${made.key}: ${made.nodes} nodes, ${made.clips} clips; the scene plays it`;
      say(job.phase);
      return;
    }
    await prepare(board, step, args);
    await runProcess(job, cmd, [...argv], cwd, say);
    if (step === 'reel') await reelTake(board, args, say);
  })).then(() => { job.ended = Date.now(); job.phase = job.phase ?? 'done'; }, e => { job.ended = Date.now(); job.error = (e as Error).message.slice(-800); })
    .finally(() => { job.child = undefined; });
  return job;
}

const view = ({ child: _child, ...j }: Job) => j;

/** The work folder's files with sizes; folders of numbered frames shown as a count. */
async function listing(dir: string, rel = '', depth = 0): Promise<{ name: string; bytes?: number; frames?: number }[]> {
  const out: { name: string; bytes?: number; frames?: number }[] = [];
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const name = path.join(rel, e.name);
    if (e.isDirectory()) {
      const inner = await readdir(path.join(dir, e.name)).catch(() => [] as string[]);
      const frames = inner.filter(f => /^\d{4}\.(png|jpg)$/.test(f)).length;
      if (frames > 8) out.push({ name: `${name}/`, frames });
      else if (depth < 3) out.push(...await listing(path.join(dir, e.name), name, depth + 1));
    } else out.push({ name, bytes: (await stat(path.join(dir, e.name))).size });
  }
  return out;
}

async function status() {
  const mats = path.join(HOME, 'materials');
  return {
    blender: existsSync(blenderBin()) ? blenderBin() : null,
    engine: { installed: existsSync(enginePython()), folder: ENGINE },
    memory_gb: Math.round(os.totalmem() / 2 ** 30), apple_silicon: process.platform === 'darwin' && process.arch === 'arm64',
    xcode: existsSync(XCODE), hf_token: existsSync(path.join(os.homedir(), '.cache', 'huggingface', 'token')),
    materials: (await readdir(mats).catch(() => [] as string[])).filter(f => existsSync(path.join(mats, f, 'material.json'))),
    jobs: [...jobs.values()].filter(j => !j.ended).map(view),
  };
}

export function interiorApi(): Plugin {
  return {
    name: 'cs-motion-interior',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const full = req.url ?? '', url = full.split('?')[0], q = new URL(full, 'http://localhost').searchParams;
        if (!url.startsWith('/api/interior/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/interior/status' && req.method === 'GET') return reply(res, 200, await status());
          if (url === '/api/interior/skill' && req.method === 'GET') {
            const file = q.get('file') ?? 'SKILL.md';
            if (!/^[\w.-]+$/.test(file)) throw fail(400, 'file: a file name of the skill.');
            const text = await readFile(path.join(SKILL, file), 'utf8').catch(() => { throw fail(404, `The skill has no "${file}".`); });
            return reply(res, 200, { file, text: text.length > READ_MAX ? `${text.slice(0, READ_MAX)}\n…(cut at ${READ_MAX} characters)` : text });
          }
          if (url === '/api/interior/engine/install' && req.method === 'POST') {
            const body = JSON.parse((await readBody(req)) || '{}') as { token?: string };
            return reply(res, 202, view(startJob('_', 'install', body)));
          }
          const m = /^\/api\/interior\/([^/]+)(\/[^?]*)?$/.exec(url);
          if (!m || !BOARD.test(m[1])) throw fail(404, 'No such interior route.');
          const board = m[1], rest = m[2] ?? '';
          if (rest === '' && req.method === 'GET') {
            return reply(res, 200, { folder: work(board), files: await listing(work(board)), jobs: [...jobs.values()].filter(j => j.board === board).map(view).slice(-6) });
          }
          if (rest === '/file' && req.method === 'GET') {
            const text = await readFile(inside(board, q.get('name') ?? ''), 'utf8').catch(() => { throw fail(404, `No "${q.get('name')}" in the board's interior folder.`); });
            return reply(res, 200, { name: q.get('name'), text: text.length > READ_MAX ? `${text.slice(0, READ_MAX)}\n…(cut at ${READ_MAX} characters)` : text });
          }
          if (rest === '/file' && req.method === 'PUT') {
            const name = q.get('name') ?? '';
            if (!/^[\w-]+\.json$/.test(name)) throw fail(400, 'name: a top-level .json file (inventory.json, layout.json, looks.json, run-<x>.json).');
            const body = JSON.parse((await readBody(req)) || '{}') as { content?: unknown };
            if (!body.content || typeof body.content !== 'object') throw fail(400, '{"content": {...}}: the whole file as JSON.');
            await mkdir(work(board), { recursive: true });
            await writeFile(inside(board, name), `${JSON.stringify(body.content, null, 1)}\n`);
            return reply(res, 200, { name, written: true });
          }
          if (rest === '/run' && req.method === 'POST') {
            const body = JSON.parse((await readBody(req)) || '{}') as { step?: string; args?: Record<string, unknown> };
            return reply(res, 202, view(startJob(board, String(body.step ?? ''), body.args ?? {})));
          }
          const cancel = /^\/jobs\/([^/]+)\/cancel$/.exec(rest);
          if (cancel && req.method === 'POST') {
            const job = jobs.get(cancel[1]);
            if (!job || job.board !== board) throw fail(404, 'No such job.');
            job.child?.kill('SIGTERM');
            return reply(res, 200, { cancelled: !job.ended });
          }
          if (rest === '/media' && (req.method === 'GET' || req.method === 'HEAD')) {
            const file = inside(board, q.get('name') ?? '');
            if (!/\.(png|jpe?g|mp4|webp)$/i.test(file) || !existsSync(file) || !statSync(file).isFile()) throw fail(404, 'No such image or video.');
            const types: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4' };
            return serveFile(req, res, file, types[path.extname(file).slice(1).toLowerCase()]);
          }
          throw fail(404, 'No such interior route.');
        } catch (e) {
          const err = e as Error & { status?: number };
          return reply(res, err.status ?? 500, { error: err.message });
        }
      });
    },
  };
}
