// A 3D look's example scene drawn (docs/motion-graph-plan.md, MG-19): its components' code in the look, its graph
// evaluated and drawn by Three.js in headless Chrome at the moments asked, saved to renders/mg3d/<look>/ with how long
// each frame took to draw.
//   npm run mg3d:frames -- [look] [--at 2,5,10] [--width 1600] [--vertical]
// --vertical draws a 9:16 frame (900 × 1600 frame px), --width then its longer side.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Frame3D, Frames3DInput } from '../src/mg/render3d-page.ts';
import { closeMgPage, readyMgPage } from '../tools/motion/page.ts';
import { RENDERS_DIR, ROOT } from '../tools/paths.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const vertical = args.includes('--vertical'); if (vertical) args.splice(args.indexOf('--vertical'), 1);
const times = (flag('--at') ?? '10').split(',').map(Number), width = Number(flag('--width') ?? 1600), look = args[0] ?? 'circuit-fields';
const frame: [number, number] = vertical ? [900, 1600] : [1600, 900], size = vertical ? { width: Math.round(width * 9 / 16 / 2) * 2, height: width } : { width, height: Math.round(width * 9 / 16) };
const dir = path.join(ROOT, 'library/looks3d', look), ex = path.join(dir, 'examples');
const { seq, defs } = JSON.parse(await readFile(path.join(ex, 'scene.json'), 'utf8'));
const codes = await Promise.all((await readdir(ex)).filter(f => f.endsWith('.js')).map(async f => ({ type: f.slice(0, -3), code: await readFile(path.join(ex, f), 'utf8') })));
const labels = await readFile(path.join(dir, 'labels.js'), 'utf8').catch(() => undefined);
const input: Frames3DInput = { style: await readFile(path.join(dir, 'look.js'), 'utf8'), labels, codes, seq, defs, times, ...size, frame };
try {
  const page = await readyMgPage();
  const frames = await page.evaluate(i => window.__mg3d!.frames(JSON.parse(i)), JSON.stringify(input)) as Frame3D[];
  const out = path.join(RENDERS_DIR, 'mg3d', look);
  await mkdir(out, { recursive: true });
  for (const f of frames) {
    if (f.error) { console.log(`${f.t} s: ${f.error}`); continue; }
    await writeFile(path.join(out, `${f.t.toFixed(2).padStart(5, '0')}.jpg`), Buffer.from(f.jpeg.split(',')[1], 'base64'));
    console.log(`${f.t.toFixed(2)} s drawn in ${f.ms.toFixed(1)} ms`);
  }
  console.log(`Frames: ${out}`);
} finally { await closeMgPage(); }
process.exit(0);
