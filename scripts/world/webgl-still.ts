// The WebGPU test's reference: a take drawn as the players draw it today (WebGL, with its look's own post pass), at
// moments, `--width` px on the long side, into renders/world/<name>-webgl.png.
//   node --import tsx scripts/world/webgl-still.ts [board] [take] --at 14.9 [--name room-14.9] [--width 3840] [--tune '{"ao":0}']
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import type { ComponentDef } from '../../src/mg/types.ts';
import { drawSequenceFrames } from '../../tools/motion/frames.ts';
import { closeMgPage } from '../../tools/motion/page.ts';
import { readMotion } from '../../tools/motion/store.ts';
import { RENDERS_DIR } from '../../tools/paths.ts';
import { readStoryboard } from '../../tools/storyboard-store.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const t = Number(flag('--at') ?? 14.9), width = Number(flag('--width') ?? 3840), name = flag('--name') ?? `still-${t}`;
// a look patch's knobs over the take's (e.g. '{"ao":0}'), to compare a knob on and off
const tune = flag('--tune');
const [board = 'oak-living-reel', key = 'room@interior'] = args;
const doc = await readStoryboard(board), motion = (await readMotion(board))!, seq = motion.sequences[key];
const defs: Record<string, ComponentDef> = { ...KIT_DEFS, ...Object.fromEntries(Object.entries({ ...motion.components, ...seq.components }).map(([k, d]) => [k, { ...d, type: k } as ComponentDef])) };
const out = path.join(RENDERS_DIR, 'world');
await mkdir(out, { recursive: true });
try {
  const [f] = await drawSequenceFrames(doc, motion, seq, defs, [t], { width, ...(tune && { look: { tune: JSON.parse(tune) } as never }) });
  if (f.error) throw new Error(f.error);
  await writeFile(path.join(out, `${name}-webgl.jpg`), Buffer.from(f.jpeg.split(',')[1], 'base64'));
  console.log(`→ ${path.join(out, `${name}-webgl.jpg`)}`);
} finally { await closeMgPage(); }
process.exit(0);
