// The 3D look's example scene (docs/motion-graph-plan.md, MG-19), as a 2D look has its showcase: farmland seen as a circuit board, staged
// by hand with the look's example components to prove the look and the renderer (a video's scenes are written by the agents), written to
// library/looks3d/circuit-fields/examples/scene.json for npm run mg3d:frames.
//   npm run mg3d:demo
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Clip, ComponentDef, Instance, Sequence } from '../src/mg/types.ts';
import { ROOT } from '../tools/paths.ts';

const ch = (about: string) => ({ kind: 'progress' as const, default: 0, about });
const defs: Record<string, ComponentDef> = {
  plot: { type: 'plot', about: 'A ploughed field: soil with furrows in parallel rows, running one way', size: [60, 40], params: { w: { kind: 'number', default: 60 }, d: { kind: 'number', default: 40 }, turn: { kind: 'number', default: 0, about: 'the rows\' direction, degrees' }, pitch: { kind: 'number', default: 2.4 }, light: { kind: 'choice', default: false } }, channels: { in: ch('0: not there; 1: risen'), plow: ch('0: bare; 1: every row ploughed') } },
  trace: { type: 'trace', about: 'A trace: a dark green lane between pads', size: [40, 3], params: { points: { kind: 'list' }, width: { kind: 'number', default: 2.6 }, pads: { kind: 'choice', default: true } }, channels: { in: ch('0: not drawn; 1: drawn from its first pad to its last') } },
  corridor: { type: 'corridor', about: 'A lane lined both sides with blocks of trees', size: [80, 12], params: { points: { kind: 'list' }, width: { kind: 'number', default: 7 }, seed: { kind: 'number', default: 1 }, gaps: { kind: 'number', default: .15 } }, channels: { grow: ch('0: bare lane; 1: every tree grown, along it') } },
  farmstead: { type: 'farmstead', about: 'The chip on its yard, ringed by silos', size: [80, 70], params: { size: { kind: 'number', default: 34 }, silos: { kind: 'number', default: 10 }, seed: { kind: 'number', default: 7 } }, channels: { in: ch('0: bare yard; 1: the chip risen'), silos: ch('0: none; 1: every silo risen, one by one') } },
  watertower: { type: 'watertower', about: 'A water tower on four legs', size: [8, 8], params: { h: { kind: 'number', default: 9 } }, channels: { in: ch('0: not there; 1: risen') } },
  barns: { type: 'barns', about: 'A cluster of long barns', size: [30, 30], params: { count: { kind: 'number', default: 3 }, seed: { kind: 'number', default: 3 } }, channels: { in: ch('0: not there; 1: risen') } },
  hay: { type: 'hay', about: 'Round hay bales scattered on a plot', size: [50, 30], params: { count: { kind: 'number', default: 6 }, w: { kind: 'number', default: 50 }, d: { kind: 'number', default: 30 }, seed: { kind: 'number', default: 5 } }, channels: { in: ch('0: not there; 1: risen') } },
};

const nodes: Instance[] = [{ id: 'camera', type: 'camera', about: 'An aerial camera looking down on the farm from the south-west, easing in.', at: { x: 0, y: 0 }, params: { view3d: [-170, 230, 300, 10, 0, -20, 30] } }];
const clips: Clip[] = [];
const node = (id: string, type: string, about: string, x: number, z: number, params: Record<string, unknown>, rot = 0) => nodes.push({ id, type, about, at: { x, y: 0, z, rot }, params: params as Instance['params'] });
const clip = (target: string, channel: string, at: number, length: number, ease: Clip['ease'] = 'eio') => clips.push({ id: `${target}-${channel}`, target, verb: 'drive', channel, start: { at }, length, ease, by: 'model' });

// the farmstead at the middle
node('farm', 'farmstead', 'The farmstead as the board\'s processor: a dark chip with pins on a pale yard, ten pale silos round it.', 0, 0, { size: 34, silos: 10 });
clip('farm', 'in', 4.6, .8); clip('farm', 'silos', 5.2, 2);

// plots on a grid of blocks round it, gaps between them for the lanes, rows in blocks of directions
let n = 0;
const turns = [0, 90, 45, 135, 0, 90, 30, 120];
for (let gx = -4; gx <= 4; gx++) for (let gz = -3; gz <= 3; gz++) {
  const cx = gx * 74 + (gz % 2) * 18, cz = gz * 58;
  if (Math.abs(cx) < 70 && Math.abs(cz) < 55) continue;
  const id = `plot${++n}`, w = 66 - ((gx * 7 + gz * 3) % 3 + 3) % 3 * 6, d = 50 - ((gx + gz * 5) % 2 + 2) % 2 * 6;
  node(id, 'plot', 'A ploughed field, its furrows in fine parallel rows like the copper of a board.', cx, cz, { w, d, turn: turns[((gx * 3 + gz * 5) % 8 + 8) % 8], light: (gx + gz) % 3 === 0 });
  const k = Math.hypot(cx, cz) / 400;
  clip(id, 'in', .2 + k * 1.6, .6); clip(id, 'plow', 1 + k * 2.4, 1.8);
}
// traces from the farm out across the lanes, ending on pads
const traces: [number, number][][] = [
  [[40, 30], [70, 30], [70, 87], [120, 87]], [[40, -20], [110, -20], [146, -56], [210, -56]], [[-40, 25], [-70, 25], [-70, 87], [-160, 87]],
  [[-40, -25], [-110, -25], [-146, -60], [-230, -60]], [[10, 40], [10, 116], [-30, 156]], [[-10, -40], [-10, -116], [40, -160]],
  [[150, 29], [260, 29]], [[-180, -29], [-290, -29]], [[220, 120], [260, 160]], [[-250, 140], [-200, 175]],
];
traces.forEach((pts, i) => { node(`trace${i + 1}`, 'trace', 'A trace: a dark green lane from the farm out between the fields, a pad at each end.', 0, 0, { points: pts }); clip(`trace${i + 1}`, 'in', 3 + i * .18, 1.4); });
// tree corridors: the board's resistors
const corridors: [number, number][][] = [[[52, -8], [160, -8], [230, -78], [330, -78]], [[-37, 0], [-37, 140], [-110, 200]], [[-300, 116], [-40, 116]], [[110, 145], [110, 260]]];
corridors.forEach((pts, i) => { node(`trees${i + 1}`, 'corridor', 'A lane lined with blocks of dark trees, like a row of resistors.', 0, 0, { points: pts, seed: i + 11 }); clip(`trees${i + 1}`, 'grow', 6 + i * .4, 2.4, 'eout'); });
// the parts: water towers, barns, hay
for (const [i, [x, z]] of ([[-60, 60], [150, -130], [260, 70]] as [number, number][]).entries()) { node(`tower${i + 1}`, 'watertower', 'A lavender water tower on four thin legs.', x, z, { h: 9 + i }); clip(`tower${i + 1}`, 'in', 7.2 + i * .25, .7, 'eout'); }
for (const [i, [x, z, r]] of ([[-250, 50, 0], [-120, 175, .4], [200, -170, 0]] as [number, number, number][]).entries()) { node(`barns${i + 1}`, 'barns', 'Long barns with slate roofs, a farm\'s outbuildings.', x, z, { count: 2 + i % 2, seed: i + 3 }, r); clip(`barns${i + 1}`, 'in', 7.6 + i * .2, .8, 'eout'); }
for (const [i, [x, z]] of ([[100, 60], [-180, -120], [180, 120], [-90, -160]] as [number, number][]).entries()) { node(`hay${i + 1}`, 'hay', 'Round orange hay bales left on a field.', x, z, { count: 5 + i, seed: i + 5 }); clip(`hay${i + 1}`, 'in', 8.2 + i * .15, .6, 'eout'); }

// the camera eases in over the whole stretch
clips.push({ id: 'cam-in', target: 'camera', verb: 'keys', channel: 'view3d', start: { at: 0 }, length: 10, by: 'model', keys: [[0, [-260, 330, 420, 0, 0, -10, 30]], [1, [-170, 230, 300, 10, 0, -20, 30], 'eio']] });

const seq: Sequence = { scene: 'circuit-fields', length: 10, dim: '3d', instances: nodes, clips };
await writeFile(path.join(ROOT, 'library/looks3d/circuit-fields/examples/scene.json'), `${JSON.stringify({ seq, defs }, null, 1)}\n`);
console.log(`${nodes.length} nodes, ${clips.length} clips.`);
