// A take's world at one moment for Blender: the world page builds it as the players do and hands back its meshes and
// materials (glTF), its instances (world matrices, three.js axes, column-major), and what glTF can't say (extras.json:
// bump maps, additive glows, instance colours, the camera, the lights), into renders/world/<name>/. blender_world.py
// renders it in Cycles.
//   node --import tsx scripts/world/export-world.ts [board] [take] --at 120 [--name ch1-120]
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { RENDERS_DIR } from '../../tools/paths.ts';
import { bakeInput, bakePage } from './probe3d.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const t = Number(flag('--at') ?? 120), name = flag('--name') ?? `world-${t}`;
const [board = 'every-programming-language-explained-v2', key = 'four-codes@shot'] = args;
const input = await bakeInput(board, key), { page, browser, errors } = await bakePage();
try {
  const started = Date.now();
  const out = await page.evaluate(([i, at]) => window.__world!.world(JSON.parse(i), at), [JSON.stringify(input), t] as const) as {
    extras: { materials: unknown[]; textures: unknown[]; instanced: { count: number }[] }; pngs: string[]; glb: string; matrices: string; colors: string;
  };
  const dir = path.join(RENDERS_DIR, 'world', name);
  await rm(dir, { recursive: true, force: true }); await mkdir(path.join(dir, 'tex'), { recursive: true });
  await writeFile(path.join(dir, 'world.glb'), Buffer.from(out.glb, 'base64'));
  await writeFile(path.join(dir, 'matrices.f32'), Buffer.from(out.matrices, 'base64'));
  await writeFile(path.join(dir, 'colors.f32'), Buffer.from(out.colors, 'base64'));
  await Promise.all(out.pngs.map((p, i) => writeFile(path.join(dir, 'tex', `t${i}.png`), Buffer.from(p.split(',')[1], 'base64'))));
  await writeFile(path.join(dir, 'extras.json'), JSON.stringify({ board, key, frame: input.frame, ...out.extras }));
  const e = out.extras, n = e.instanced.reduce((a, x) => a + x.count, 0);
  console.log(`${name}: ${e.materials.length} materials, ${e.textures.length} sidecar textures, ${e.instanced.length} instanced meshes (${n} instances); GLB ${(out.glb.length * .75 / 1e6).toFixed(1)} MB; ${((Date.now() - started) / 1000).toFixed(1)} s → ${dir}`);
  if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
} finally { await browser.close(); }
process.exit(0);
