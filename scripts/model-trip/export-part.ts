// The Blender round trip, step 1: one node of a take as the type built it (its rest pose at a moment), as a GLB with its
// parts' names and pivots, into blender/models/<name>/<name>.draft.glb, for blender_model.py to polish.
//   node --import tsx scripts/model-trip/export-part.ts <board> <take> <node> --name <model> [--at 0]
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../../tools/paths.ts';
import { bakeInput, bakePage } from '../world/probe3d.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const t = Number(flag('--at') ?? 0), [board, key, node] = args, name = flag('--name') ?? node;
if (!board || !key || !node) { console.log('export-part.ts <board> <take> <node> --name <model> [--at t]'); process.exit(1); }
const input = await bakeInput(board, key);
// the node drawn as its code builds it (not from a model it may already load)
input.seq = { ...input.seq, instances: input.seq.instances.map(n => (n.id === node && n.params?.model ? { ...n, params: { ...n.params, model: '' } } : n)) };
const { page, browser, errors } = await bakePage();
try {
  const out = await page.evaluate(([i, at, id]) => window.__world!.part(JSON.parse(i), at, id), [JSON.stringify(input), t, node] as const) as { glb: string; names: string[] };
  const dir = path.join(ROOT, 'blender', 'models', name);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${name}.draft.glb`), Buffer.from(out.glb, 'base64'));
  console.log(`${name}: ${out.names.length} named parts (${out.names.slice(0, 14).join(', ')}${out.names.length > 14 ? ', …' : ''}) → ${path.relative(ROOT, dir)}/${name}.draft.glb`);
  if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
} finally { await browser.close(); }
process.exit(0);
