// Sizes a code-built 3D take (the WebGPU test): at each moment, how many objects, meshes, instances,
// triangles and canvas textures its world has, and what changes from one frame to the next, node by node.
//   node --import tsx scripts/world/probe3d.ts [board] [take] [--at 2,20,40,...]
import { existsSync } from 'node:fs';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { Frames3DInput } from '../../src/mg/render3d-page.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import type { ComponentDef } from '../../src/mg/types.ts';
import { solveTiming } from '../../src/mg/time.ts';
import { readyAssets } from '../../src/storyboard/assets.ts';
import { frameOf } from '../../src/storyboard/types.ts';
import { codesFor, overlayOf, readMotion, scene3dLook, takeVoice } from '../../tools/motion/store.ts';
import { RENDERS_DIR } from '../../tools/paths.ts';
import { readStoryboard } from '../../tools/storyboard-store.ts';
import { ensureStudio } from '../../tools/studio-server.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const [board = 'every-programming-language-explained-v2', key = 'four-codes@shot'] = args;
const times = (flag('--at') ?? '1,8,20,35,50,62,80,100,118').split(',').map(Number);

export async function bakeInput(board: string, key: string): Promise<Frames3DInput> {
  const doc = await readStoryboard(board), motion = (await readMotion(board))!, seq = motion.sequences[key];
  const defs: Record<string, ComponentDef> = Object.fromEntries(Object.entries({ ...motion.components, ...seq.components }).map(([t, d]) => [t, { ...d, type: t } as ComponentDef]));
  const { duration, wordAt } = takeVoice(doc, seq), solved = solveTiming(seq, { duration, wordAt });
  const look = await scene3dLook(doc, motion, seq);
  const codes = (await codesFor(board, motion, key)).filter(k => !(k.type in KIT_DEFS));
  return { style: look.style, labels: look.labels, codes, seq, defs, times: [], width: 480, height: Math.round(480 * frameOf(doc)[1] / frameOf(doc)[0]), frame: frameOf(doc), assets: readyAssets(doc), laid: [...solved.laid], solved: [...solved.solved], ...(look.overlay && { overlay: look.overlay }) };
}

export async function bakePage() {
  const url = await ensureStudio(), { chromium } = await import('playwright');
  const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || (existsSync(MAC) ? MAC : undefined) });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } }), errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${url}/scripts/world/world.html`);
  await page.waitForFunction(() => window.__world?.ready === true, null, { timeout: 60_000 }).catch(() => { throw new Error(`The bake page did not start. ${errors.join('; ')}`); });
  return { page, browser, errors };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const input = await bakeInput(board, key), { page, browser, errors } = await bakePage();
  try {
    const started = Date.now();
    const out = await page.evaluate(([i, t]) => window.__world!.probe(JSON.parse(i), t), [JSON.stringify(input), times] as const);
    await mkdir(path.join(RENDERS_DIR, 'world'), { recursive: true });
    await writeFile(path.join(RENDERS_DIR, 'world', 'probe3d.json'), JSON.stringify(out, null, 1));
    for (const s of out as { t: number; objects: number; meshes: number; visibleMeshes: number; instanced: number; instances: number; triangles: number; textures: number; canvasTextures: number; changes: Record<string, number> }[]) {
      const ch = Object.entries(s.changes).sort((a, b) => b[1] - a[1]);
      console.log(`${String(s.t).padStart(5)} s  objects ${s.objects}  meshes ${s.meshes} (${s.visibleMeshes} shown)  instanced ${s.instanced} × ${s.instances}  tris ${(s.triangles / 1e6).toFixed(2)} M  textures ${s.textures} (${s.canvasTextures} canvas)`);
      console.log(`         changing next frame: ${ch.length ? ch.slice(0, 10).map(([n, c]) => `${n} ${c}`).join(', ') : 'nothing'}${ch.length > 10 ? ` … +${ch.length - 10}` : ''}`);
    }
    console.log(`probed in ${((Date.now() - started) / 1000).toFixed(1)} s${errors.length ? `; page errors: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  } finally { await browser.close(); }
  process.exit(0);
}
