// The WebGPU test: a take's world at one moment drawn by three's WebGPU renderer, plain and with screen-space
// global illumination (SSGI: bounce light and AO) and TRAA, into renders/world/<name>-gpu-<run>.png.
//   node --import tsx scripts/world/gpu-still.ts [board] [take] --at 120 [--name ch1-120] [--runs '[{"gi":false},{"gi":true}]']
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { RENDERS_DIR } from '../../tools/paths.ts';
import { bakeInput, bakePage } from './probe3d.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const t = Number(flag('--at') ?? 120), name = flag('--name') ?? `still-${t}`;
const runs = JSON.parse(flag('--runs') ?? '[{"tag":"plain","gi":false},{"tag":"gi","gi":true}]') as { tag?: string }[];
const [board = 'every-programming-language-explained-v2', key = 'four-codes@shot'] = args;
const input = await bakeInput(board, key), { page, browser, errors } = await bakePage();
try {
  const out = await page.evaluate(([i, at, r]) => window.__world!.gpu(JSON.parse(i), at, r as never), [JSON.stringify(input), t, runs] as const) as { tag?: string; png?: string; ms?: number; error?: string }[];
  const dir = path.join(RENDERS_DIR, 'world'); await mkdir(dir, { recursive: true });
  for (const [k, o] of out.entries()) {
    const tag = o.tag ?? String(k);
    if (o.error || !o.png) { console.log(`${tag}: ${o.error?.split('\n').slice(0, 4).join(' | ')}`); continue; }
    const f = path.join(dir, `${name}-gpu-${tag}.png`);
    await writeFile(f, Buffer.from(o.png.split(',')[1], 'base64'));
    console.log(`${tag}: ${(o.ms! / 1000).toFixed(1)} s → ${f}`);
  }
  if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
} finally { await browser.close(); }
process.exit(0);
