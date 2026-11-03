// A 3D take drawn again with what a scene can add to it, to check the engine (MG-19): an isometric camera turning round
// the world, a title, labels pinned to nodes of the world, a tag and an arrow pointing at them. Nothing is saved to the
// board; frames go to renders/mg3d-check/<board>/.
//   npm run mg3d:check -- <board> <key> [--at 1,6,11.9]
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { KIT_DEFS } from '../src/mg/kit.ts';
import type { Frame3D, Frames3DInput } from '../src/mg/render3d-page.ts';
import type { Clip, Instance, Sequence } from '../src/mg/types.ts';
import { validate } from '../src/mg/validate.ts';
import { closeMgPage, readyMgPage } from '../tools/motion/page.ts';
import { codesFor, componentsOf, lookCodeOf, readMotion } from '../tools/motion/store.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';
import { RENDERS_DIR } from '../tools/paths.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const times = (flag('--at') ?? '1,4,7,9,11.9').split(',').map(Number);
const [board = 'circuit-fields-lab', key = 'circuit-fields@v1', pinTo = 'chip', pointAt = 'tower-a'] = args;
const doc = await readStoryboard(board), motion = (await readMotion(board))!, base = motion.sequences[key];
const { defs } = await componentsOf(board, motion), codes = await codesFor(board, motion, key), look = await lookCodeOf(doc, motion, motion.sequences[key]?.dim);

// an isometric camera on the diagonal, turning a quarter round the world as it comes closer
const at = (yaw: number, d: number): number[] => [Math.cos(yaw) * d * Math.SQRT2, d, Math.sin(yaw) * d * Math.SQRT2, 0, 0, 0, 30];
const instances: Instance[] = base.instances.map(n => n.type === 'camera' ? { ...n, params: { view3d: [...at(Math.PI / 4, 160), 300] } } : n);
const clips: Clip[] = base.clips.filter(c => c.target !== 'camera');
clips.push({ id: 'cam-turn', target: 'camera', verb: 'keys', channel: 'view3d', start: { at: 0 }, length: base.length, by: 'model', keys: [[0, [...at(Math.PI / 4, 160), 300]], [1, [...at(Math.PI * 3 / 4, 160), 200], 'eio']] });
instances.push(
  { id: 'title', type: 'text', about: 'The scene\'s title, top left.', at: { x: 410, y: 90 }, params: { text: 'The farm is a circuit', size: 54, align: 'left' } },
  { id: 'chip-label', type: 'text', about: 'A label riding above the farmstead.', at: { x: 0, y: -36 }, params: { text: 'the processor', role: 'label', size: 40, pin: `${pinTo}.top` } },
  { id: 'tower-tag', type: 'tag', about: 'A tag naming a water tower.', at: { x: 1300, y: 160 }, params: { text: 'a capacitor', to: `${pointAt}.top` } },
  { id: 'link', type: 'flow', about: 'An arrow from the farmstead to the tower.', at: { x: 0, y: 0 }, params: { from: pinTo, to: pointAt, bend: .2 } },
  { id: 'ring', type: 'focus', about: 'Brackets round the farmstead.', at: { x: 0, y: 0 }, params: { to: pinTo } },
);
for (const [id, t] of [['title', .4], ['chip-label', 6], ['tower-tag', 8], ['link', 8.6], ['ring', 6.2]] as const) clips.push({ id: `${id}-in`, target: id, verb: 'enter', start: { at: t }, length: .6, ease: 'eout', by: 'model' });
const seq: Sequence = { ...base, instances, clips };
const problems = validate(seq, defs).filter(p => p.level === 'error');
if (problems.length) { console.log(problems.map(p => `${p.where}: ${p.message}`).join('\n')); process.exit(1); }

const input: Frames3DInput = { style: look.style, labels: look.labels, codes: codes.filter(k => !(k.type in KIT_DEFS)), seq, defs, times, width: 1600, height: 900 };
try {
  const page = await readyMgPage();
  const frames = await page.evaluate(i => window.__mg3d!.frames(JSON.parse(i)), JSON.stringify(input)) as Frame3D[];
  const out = path.join(RENDERS_DIR, 'mg3d-check', board);
  await mkdir(out, { recursive: true });
  for (const f of frames) {
    if (f.error) { console.log(`${f.t} s: ${f.error}`); continue; }
    await writeFile(path.join(out, `${f.t.toFixed(2).padStart(5, '0')}.jpg`), Buffer.from(f.jpeg.split(',')[1], 'base64'));
    console.log(`${f.t.toFixed(2)} s drawn in ${f.ms.toFixed(1)} ms`);
  }
  console.log(`Frames: ${out}`);
} finally { await closeMgPage(); }
process.exit(0);
