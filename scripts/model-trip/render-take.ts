// The Blender round trip, step 3: a take rendered in Blender, animated. The take is recorded frame by frame as the
// players draw it (the camera; each node's root, opacity and named parts), Blender builds the same world (a model
// polished in Blender from its .blend, a part drawn by code from its glTF) in the Cream Studio, keys every frame and
// renders it in Cycles; --webgl draws the same frames in the app's renderer too and lays the two side by side.
//   node --import tsx scripts/model-trip/render-take.ts <board> <take> --from 0 --to 4 [--fps 30] [--samples 48] [--width 1920] [--webgl]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { RENDERS_DIR, ROOT } from '../../tools/paths.ts';
import { bakeInput, bakePage } from '../world/probe3d.ts';

const args = process.argv.slice(2);
const flag = (name: string, d?: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : d; };
const bool = (name: string) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const from = Number(flag('--from', '0')), to = Number(flag('--to', '4')), fps = Number(flag('--fps', '30'));
const samples = flag('--samples', '48')!, width = Number(flag('--width', '1920')), webgl = bool('--webgl'), skipBlender = bool('--no-blender');
const [board, key] = args;
if (!board || !key) { console.log('render-take.ts <board> <take> --from s --to s [--fps 30] [--samples 48] [--width 1920] [--webgl] [--no-blender]'); process.exit(1); }
const dir = path.join(RENDERS_DIR, 'model-trip', board, key.replace(/[@/]/g, '_'));
const times = Array.from({ length: Math.round((to - from) * fps) }, (_, i) => +(from + i / fps).toFixed(4));
const BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender';
const run = (cmd: string, a: string[]) => { const r = spawnSync(cmd, a, { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${path.basename(cmd)} failed: ${(r.stderr || r.stdout).slice(-2000)}`); return r.stdout; };

await mkdir(path.join(dir, 'nodes'), { recursive: true });
const t0 = Date.now(), input = await bakeInput(board, key), { page, browser, errors } = await bakePage();
let rec: { camera: unknown[]; nodes: Record<string, { type: string; model?: string; root?: string; glb?: string; blend?: string; frames: unknown[] }>; times: number[] };
try {
  rec = await page.evaluate(([i, ts]) => window.__world!.record(JSON.parse(i), ts), [JSON.stringify(input), times] as const) as typeof rec;
} finally { await browser.close(); }
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
for (const [id, n] of Object.entries(rec.nodes)) {
  if (n.glb) { await writeFile(path.join(dir, 'nodes', `${id}.glb`), Buffer.from(n.glb, 'base64')); delete n.glb; }
  if (n.model) {
    const side = path.join(ROOT, n.model.replace(/^\//, '').replace(/\.glb$/, '.json'));
    n.blend = existsSync(side) ? JSON.parse(readFileSync(side, 'utf8')).blend : undefined;
    if (!n.blend) console.log(`${id}: ${n.model} has no .blend beside it; Blender imports the GLB`);
  }
}
await writeFile(path.join(dir, 'record.json'), JSON.stringify({ ...rec, fps, board, key }));
console.log(`recorded ${times.length} frames of ${key} (${Object.keys(rec.nodes).length} nodes) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

if (!skipBlender) {
  await rm(path.join(dir, 'cycles'), { recursive: true, force: true });
  const t1 = Date.now();
  const out = run(BLENDER, ['-b', '--factory-startup', '--python', path.join(ROOT, 'scripts/model-trip/blender_take.py'), '--', dir, '--samples', samples, '--width', String(width)]);
  console.log(out.split('\n').filter(l => l.startsWith('[model-trip]')).join('\n'));
  run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'cycles', '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', path.join(dir, 'cycles.mp4')]);
  console.log(`Cycles: ${times.length} frames in ${((Date.now() - t1) / 1000).toFixed(0)} s → ${path.relative(ROOT, dir)}/cycles.mp4`);
}
if (webgl) {
  const api = process.env.API ?? 'http://127.0.0.1:5845';
  await rm(path.join(dir, 'webgl'), { recursive: true, force: true }); await mkdir(path.join(dir, 'webgl'));
  // (the frames route draws at most 12 a request; each frame is numbered by its own time, so none is misplaced)
  const index = new Map(times.map((t, i) => [t.toFixed(3), i + 1]));
  for (let i = 0; i < times.length; i += 12) {
    const r = await fetch(`${api}/api/storyboards/${board}/motion/${encodeURIComponent(key)}/frames`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ times: times.slice(i, i + 12), width: 1600 }) });
    const body = await r.json() as { frames: { t: number; jpeg?: string; error?: string }[] };
    for (const f of body.frames) { const n = index.get(f.t.toFixed(3)); if (f.jpeg && n) await writeFile(path.join(dir, 'webgl', `${String(n).padStart(4, '0')}.jpg`), Buffer.from(f.jpeg.replace(/^data:image\/\w+;base64,/, ''), 'base64')); }
  }
  const got = (await import('node:fs')).readdirSync(path.join(dir, 'webgl')).length;
  if (got !== times.length) throw new Error(`WebGL drew ${got} of ${times.length} frames.`);
  run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'webgl', '%04d.jpg'), '-vf', `scale=${width}:-2`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', path.join(dir, 'webgl.mp4')]);
  if (existsSync(path.join(dir, 'cycles.mp4'))) run('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, 'webgl.mp4'), '-i', path.join(dir, 'cycles.mp4'), '-filter_complex', `[0]scale=${width}:-2[a];[1]scale=${width}:-2[b];[a][b]vstack`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(dir, 'webgl-vs-cycles.mp4')]);
  console.log(`WebGL: → ${path.relative(ROOT, dir)}/webgl.mp4${existsSync(path.join(dir, 'cycles.mp4')) ? ' and webgl-vs-cycles.mp4 (WebGL above, Cycles below)' : ''}`);
}
process.exit(0);
