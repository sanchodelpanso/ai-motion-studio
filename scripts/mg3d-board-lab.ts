// The Exploded Board look's lab (docs/motion-graph-plan.md, MG-19): a dive from a motherboard down to one transistor in four
// scenes, each a level in its own units (the board in mm, the die in 0.1 mm, the cells in µm, the transistor in nm), joined
// by zoom transitions, staged by hand with the look's example components to prove the look, the orbit camera (turning,
// tilting to overhead, diving in), labels pinned to things and the zoom (a video's scenes are written by the agents).
// Writes storyboards/board-dive-lab.json, its motion graph (each scene's take "lab", playing in the video) with the
// examples as its components, and the look's example scene (the board) for npm run mg3d:frames.
//   npm run mg3d:board-lab
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Clip, ComponentDef, Instance, MotionDoc, Sequence } from '../src/mg/types.ts';
import { validate } from '../src/mg/validate.ts';
import { KIT_DEFS } from '../src/mg/kit.ts';
import { ROOT } from '../tools/paths.ts';

const BOARD = 'board-dive-lab', LOOK = path.join(ROOT, 'library/looks3d/exploded-board');
const prog = (about: string) => ({ kind: 'progress' as const, default: 0, about });
const num = (d: number, about = '') => ({ kind: 'number' as const, default: d, about });
type Def = Omit<ComponentDef, 'type'>;
const defs: Record<string, Def> = {
  motherboard: { about: 'The motherboard (1 unit = 1 mm): a notched slate-teal plate etched with planes, traces and vias, orange slots along its front, orange contacts on one side, mounting points at its corners. Its top is at y = 3.', size: [300, 220], params: { w: num(300), d: num(220), seed: num(1) }, channels: { in: prog('0: not there; 1: settled into place from above') } },
  'bga-chip': { about: 'A chip: a dark package with a faint grid on an olive substrate, a gold corner mark, solder balls under it.', size: [40, 40], params: { size: num(40, 'its width, units'), h: num(4), lid: num(.72, 'the package\'s share of the substrate'), grid: num(18), balls: num(14) }, channels: { in: prog('0: not there; 1: dropped into place'), lift: prog('0: seated; 1: lifted off the board, its lid off its substrate (exploded)') } },
  'smd-field': { about: 'A field of small parts over w × d: rows of black resistors, cream capacitors, small dark chips and orange pads.', size: [120, 80], params: { w: num(120), d: num(80), density: num(1), seed: num(3) }, channels: { in: prog('0: none; 1: all up, in a wave spreading from the middle') } },
  capacitors: { about: 'A cluster of electrolytic capacitors: cream cans with lavender or blue tops in loose rows.', size: [50, 30], params: { count: num(12), w: num(50), d: num(30), blue: num(.25, 'the share with blue tops'), seed: num(5) }, channels: { in: prog('0: none; 1: all risen, one by one') } },
  heatsink: { about: 'A heatsink: a dark base with thin silver fins along x.', size: [60, 50], params: { w: num(60), d: num(50), h: num(28), fins: num(14) }, channels: { in: prog('0: none; 1: every fin risen, one after another'), lift: prog('0: seated; 1: lifted apart above what it cools') } },
  memory: { about: 'Memory sticks standing on their edges along x, side by side: thin dark boards with black chips and orange contacts.', size: [130, 20], params: { count: num(2), len: num(130), h: num(30), gap: num(9) }, channels: { in: prog('0: none; 1: every stick dropped into its slot, one after another') } },
  hdd: { about: 'A hard disk lying flat: a dark case, a white platter with its spindle, a grey arm over it.', size: [112, 95], params: { r: num(45) }, channels: { in: prog('0: not there; 1: dropped into place'), spin: num(0, 'turns of the platter'), seek: prog('0: the arm parked; 1: at the centre') } },
  die: { about: 'The die (1 unit = 0.1 mm): a slab of silicon laid out in raised blocks: cores in a grid over the top two thirds (core 1 centred at x -32, z -36), a band of cache along the bottom third, a ring of orange pads round the edge. Its top is at y = 5.', size: [140, 120], params: { w: num(140), d: num(120), cores: num(4), seed: num(9) }, channels: { in: prog('0: not there; 1: settled into place'), blocks: prog('0: bare silicon; 1: every block raised, one by one') } },
  cells: { about: 'A block of standard cells (1 unit = 1 µm): rows of cells of different widths on silicon, cream power rails between rows, and above them two layers of metal (orange lines across, cream lines along) with grey vias.', size: [200, 160], params: { w: num(200), d: num(160), rows: num(12), seed: num(4) }, channels: { in: prog('0: bare silicon; 1: every cell risen, in a wave from the left'), metal: prog('0: the metal close over the cells; 1: its layers lifted apart above them') } },
  'metal-stack': { about: 'The metal stack over a patch of silicon: layers of metal lines, each across the one below, orange and cream in turn, wider higher up, joined by grey vias.', size: [160, 160], params: { w: num(160), d: num(160), layers: num(6), seed: num(6) }, channels: { in: prog('0: bare silicon; 1: built up layer by layer'), explode: prog('0: layers close; 1: lifted apart') } },
  transistor: { about: 'One FinFET transistor (1 unit = 1 nm): silicon under a grey oxide, light fins standing out of it, orange gates straddling the fins, lavender source and drain blocks on the fins, cream contacts on them. About 200 long and 130 deep, 105 tall.', size: [200, 130], params: { fins: num(3), gates: num(2) }, channels: { in: prog('0: bare silicon; 1: built up, layer by layer'), explode: prog('0: assembled; 1: its layers lifted apart'), on: prog('0: off; 1: current flowing along the fins from source to drain') } },
};

// a scene's graph
function scene(id: string, length: number, transition?: Sequence['transition']) {
  const nodes: Instance[] = [], clips: Clip[] = [];
  const node = (n: Omit<Instance, 'at'> & { at?: Instance['at'] }) => { nodes.push({ at: { x: 0, y: 0 }, ...n } as Instance); return n.id; };
  const clip = (target: string, channel: string, at: number, length: number, o: Partial<Clip> = {}) => clips.push({ id: `${target}-${channel}-${clips.length}`, target, verb: channel === 'in' && !o.to && o.from === undefined ? 'enter' : 'drive', ...(channel === 'in' && !o.to && o.from === undefined ? {} : { channel }), start: { at }, length, ease: 'eio', by: 'model', ...o } as Clip);
  const camera = (about: string, keys: [number, number[], Clip['ease']?][]) => {
    nodes.unshift({ id: 'camera', type: 'camera', about, at: { x: 0, y: 0 }, params: { orbit: keys[0][1] } });
    clips.push({ id: 'camera-move', target: 'camera', verb: 'keys', channel: 'orbit', start: { at: 0 }, length, by: 'model', keys: keys.map(([f, v, e]) => (e ? [f, v, e] : [f, v])) as Clip['keys'] });
  };
  const done = (): Sequence => ({ scene: id, length, dim: '3d', instances: nodes, clips, ...(transition && { transition }) });
  return { node, clip, camera, done };
}
const ISO = 35.26;

// 1. The board: assembled, the camera turning round it, then tilting to overhead and diving onto the CPU
const s1 = scene('board', 11);
{
  const { node, clip, camera } = s1;
  camera('An isometric camera turning slowly round the board, then tilting to straight overhead and closing in on the CPU.', [
    [0, [0, 0, 0, 30, ISO, 600, 30, 330]], [.45, [0, 0, 0, 120, ISO, 600, 30, 300], 'eio'], [.72, [-40, 3, -30, 135, 90, 600, 30, 200], 'eio'], [1, [-40, 3, -30, 135, 90, 600, 30, 58], 'eio']]);
  node({ id: 'board', type: 'motherboard', about: 'The motherboard filling the middle of the world.', at: { x: 0, y: 0, z: 0 }, params: { w: 300, d: 220, seed: 2 } }); clip('board', 'in', .1, 1.1);
  node({ id: 'cpu', type: 'bga-chip', about: 'The CPU: the largest chip, left of centre towards the back.', at: { x: -40, y: 3, z: -30 }, params: { size: 44, h: 4.5, grid: 22 } }); clip('cpu', 'in', 1.2, .8); clip('cpu', 'lift', 3.4, 1.1); clip('cpu', 'lift', 6, .9, { from: 1, to: 0 });
  node({ id: 'vrm', type: 'heatsink', about: 'A long heatsink over the power stages, behind the CPU.', at: { x: -40, y: 3, z: -82 }, params: { w: 96, d: 18, h: 16, fins: 18 } }); clip('vrm', 'in', 1.6, 1.2);
  node({ id: 'ram', type: 'memory', about: 'Two memory sticks right of the CPU, running front to back.', at: { x: 50, y: 3, z: -20, rot: Math.PI / 2 }, params: { count: 2, len: 120, h: 28, gap: 10 } }); clip('ram', 'in', 2, 1);
  node({ id: 'caps', type: 'capacitors', about: 'A cluster of capacitors at the front left.', at: { x: -105, y: 3, z: 45 }, params: { count: 14, w: 56, d: 40 } }); clip('caps', 'in', 2.2, 1.2);
  node({ id: 'parts', type: 'smd-field', about: 'A field of small parts across the front right.', at: { x: 40, y: 3, z: 62 }, params: { w: 130, d: 60, density: 1.2 } }); clip('parts', 'in', 2.4, 1.4);
  node({ id: 'parts2', type: 'smd-field', about: 'Small parts round the CPU\'s left.', at: { x: -115, y: 3, z: -35 }, params: { w: 50, d: 70, seed: 8 } }); clip('parts2', 'in', 2.6, 1.2);
  node({ id: 'chipset', type: 'bga-chip', about: 'The chipset, a smaller chip at the front.', at: { x: 92, y: 3, z: 40 }, params: { size: 26, h: 3, grid: 12 } }); clip('chipset', 'in', 2.8, .7);
  node({ id: 'title', type: 'text', about: 'The scene\'s title, top left.', at: { x: 410, y: 96 }, params: { text: 'The motherboard', size: 50, align: 'left' } }); clip('title', 'in', .5, .6); clip('title', 'in', 6.4, .5, { verb: 'exit' });
  node({ id: 'cpu-tag', type: 'tag', about: 'A tag naming the CPU, riding above it.', at: { x: 120, y: -150 }, params: { text: 'the CPU', to: 'cpu.top', pin: 'cpu.top' } }); clip('cpu-tag', 'in', 3.6, .5); clip('cpu-tag', 'in', 6.6, .4, { verb: 'exit' });
  node({ id: 'cpu-focus', type: 'focus', about: 'Brackets round the CPU as the camera closes in.', params: { to: 'cpu', pad: 14 } }); clip('cpu-focus', 'in', 8.4, .5); clip('cpu-focus', 'in', 10.3, .5, { verb: 'exit' });
}
// 2. The die: seen from overhead as the zoom lands, its blocks rising, tilting back to isometric, closing on a core
const s2 = scene('die', 9, { kind: 'zoom', length: 1, scale: 5 });
{
  const { node, clip, camera } = s2;
  camera('Overhead as the dive lands, then tilting back to isometric while turning, and closing in on the first core.', [
    [0, [0, 5, 0, 135, 90, 500, 30, 150]], [.45, [0, 5, 0, 200, ISO, 500, 30, 170], 'eio'], [.65, [0, 5, 0, 210, ISO, 500, 30, 170], 'eio'], [1, [-32, 6, -36, 225, 50, 500, 30, 42], 'eio']]);
  node({ id: 'die', type: 'die', about: 'The CPU\'s die, filling the frame.', at: { x: 0, y: 0, z: 0 }, params: { w: 140, d: 120, cores: 4 } });
  clip('die', 'in', 0, .01); clip('die', 'blocks', .6, 2.2);
  node({ id: 'title', type: 'text', about: 'The scene\'s title, top left.', at: { x: 410, y: 96 }, params: { text: 'Inside the CPU: the die', size: 50, align: 'left' } }); clip('title', 'in', 1.2, .6); clip('title', 'in', 6.2, .5, { verb: 'exit' });
  node({ id: 'die-label', type: 'text', about: 'A label above the die.', at: { x: 0, y: -40 }, params: { text: '12 mm of silicon', role: 'label', size: 36, pin: 'die.top' } }); clip('die-label', 'in', 3, .5); clip('die-label', 'in', 5.8, .4, { verb: 'exit' });
}
// 3. The cells: a block of logic rising in a wave, its metal lifting apart above it
const s3 = scene('cells', 8, { kind: 'zoom', length: 1, scale: 5 });
{
  const { node, clip, camera } = s3;
  camera('Isometric, turning slowly round the block of cells and closing in on its middle.', [
    [0, [0, 0, 0, 225, 50, 500, 30, 230]], [.6, [0, 28, 0, 260, ISO, 500, 30, 240], 'eio'], [1, [0, 6, 0, 290, 40, 500, 30, 70], 'eio']]);
  node({ id: 'cells', type: 'cells', about: 'A block of standard cells with its metal above.', at: { x: 0, y: 0, z: 0 }, params: { w: 200, d: 160 } });
  clip('cells', 'in', 0, 1.6); clip('cells', 'metal', 2.6, 1.4); clip('cells', 'metal', 5.6, 1, { from: 1, to: 0 });
  node({ id: 'title', type: 'text', about: 'The scene\'s title, top left.', at: { x: 410, y: 96 }, params: { text: 'Cells, wired in metal', size: 50, align: 'left' } }); clip('title', 'in', .8, .6); clip('title', 'in', 6.2, .5, { verb: 'exit' });
}
// 4. One transistor: built up, pulled apart, put back, switched on
const s4 = scene('transistor', 10, { kind: 'zoom', length: 1, scale: 5 });
{
  const { node, clip, camera } = s4;
  camera('Isometric on one transistor, turning a quarter round it as it is built, pulled apart and switched on.', [
    [0, [0, 40, 0, 290, 40, 600, 30, 300]], [.45, [0, 75, 0, 335, ISO, 600, 30, 330], 'eio'], [1, [0, 50, 0, 380, ISO, 600, 30, 270], 'eio']]);
  node({ id: 'fet', type: 'transistor', about: 'One FinFET transistor in the middle of the frame.', at: { x: 0, y: 0, z: 0 }, params: { fins: 3, gates: 2 } });
  clip('fet', 'in', 0, 2.6); clip('fet', 'explode', 3.4, 1.2); clip('fet', 'explode', 6, 1, { from: 1, to: 0 }); clip('fet', 'on', 7.4, 1.4, { ease: 'linear' });
  node({ id: 'title', type: 'text', about: 'The scene\'s title, top left.', at: { x: 410, y: 96 }, params: { text: 'One transistor', size: 50, align: 'left' } }); clip('title', 'in', .8, .6);
  node({ id: 'gate-tag', type: 'tag', about: 'A tag naming the gate, riding above the transistor.', at: { x: 300, y: -120 }, params: { text: 'the gates', to: 'fet', pin: 'fet' } }); clip('gate-tag', 'in', 4.2, .5); clip('gate-tag', 'in', 6, .4, { verb: 'exit' });
  node({ id: 'on-label', type: 'text', about: 'A label that appears as current flows.', at: { x: 0, y: -60 }, params: { text: 'on: current flows', role: 'label', size: 36, pin: 'fet.top' } }); clip('on-label', 'in', 7.6, .5);
}

const seqs = [s1, s2, s3, s4].map(s => s.done());
const all = { ...KIT_DEFS, ...Object.fromEntries(Object.entries(defs).map(([t, d]) => [t, { type: t, ...d }])) };
for (const q of seqs) {
  const bad = validate(q, all).filter(p => p.level === 'error');
  if (bad.length) throw new Error(`${q.scene}: ${bad.map(p => `${p.where}: ${p.message}`).join('; ')}`);
}

// the storyboard: four scenes, no voice
let t = 0;
const titles: Record<string, [string, string]> = { board: ['The motherboard', 'The board assembles; the camera turns round it, tilts overhead and closes on the CPU'], die: ['Inside the CPU: the die', 'The dive lands on the die; its blocks rise; the camera tilts back and closes on a core'], cells: ['Cells, wired in metal', 'A block of cells rises; its metal lifts apart above it and settles back'], transistor: ['One transistor', 'A FinFET is built, pulled apart, put back and switched on'] };
const scenes = seqs.map(q => {
  const [title, what] = titles[q.scene], start = t; t += q.length;
  return {
    id: q.scene, title, short: title, start, end: t, category: 'lab', chapter: 'lab',
    camera: { shot: 'Isometric', angle: 'Isometric, tilting to overhead', move: 'Turns, tilts and dives in', transition: start ? 'Zoom into the scene before' : 'Cut' },
    narration: [{ id: 'p1', pause: 'Silence: the lab has no voice.' }], visuals: [`0.0s ${what}`], beats: [[0, what]], onScreen: [], composition: what,
    purpose: 'A lab of the Exploded Board look', assumes: [], establishes: [], keep: [], motion: [], link: '', thumb: .8,
  };
});
const doc = {
  version: 1, id: BOARD, title: '3D Lab: Board Dive', kicker: 'A 3D motion graph test', lede: 'From a motherboard down to one transistor, in the Exploded Board look.',
  source: 'A lab storyboard for the motion graph\'s 3D pipeline (MG-19).', duration: t,
  legend: [{ color: '#f0963a', label: 'Orange: the board\'s one accent' }], categories: { lab: { label: 'Lab', color: '#f0963a' } },
  chapters: [{ id: 'lab', name: 'Lab', title: 'Board dive' }], scenes,
  brief: { topic: 'What is inside a computer, down to one transistor', audience: { name: 'Curious viewers', knows: ['That computers have chips'], newTo: ['What is inside them'] }, minutes: t / 60, language: 'English', objective: 'Dive from the board to a transistor', facts: [], hook: { mode: 'none' } },
};
await writeFile(path.join(ROOT, 'storyboards', `${BOARD}.json`), `${JSON.stringify(doc, null, 1)}\n`);

// its motion graph: the look's examples as its components, each scene's take playing in the video
const codeDir = path.join(ROOT, 'storyboards/motion', BOARD);
await mkdir(codeDir, { recursive: true });
for (const f of (await readdir(path.join(LOOK, 'examples'))).filter(f => f.endsWith('.js'))) await copyFile(path.join(LOOK, 'examples', f), path.join(codeDir, f));
const motion: MotionDoc = {
  version: 1, look: { library: 'exploded-board', version: 'v1', dim: '3d' },
  components: Object.fromEntries(Object.entries(defs).map(([type, d]) => [type, { ...d, code: { file: `${type}.js` }, made: { by: 'hand', at: Date.now() } }])),
  sequences: Object.fromEntries(seqs.map(q => [`${q.scene}@lab`, q])),
  play: Object.fromEntries(seqs.map(q => [q.scene, `${q.scene}@lab`])),
};
await writeFile(path.join(ROOT, 'storyboards/motion', `${BOARD}.json`), `${JSON.stringify(motion, null, 1)}\n`);
// the look's example scene, for npm run mg3d:frames
await writeFile(path.join(LOOK, 'examples/scene.json'), `${JSON.stringify({ seq: seqs[0], defs: Object.fromEntries(Object.entries(defs).map(([t, d]) => [t, { type: t, ...d }])) }, null, 1)}\n`);
console.log(`${BOARD}: ${seqs.map(q => `${q.scene} ${q.instances.length} nodes, ${q.clips.length} clips`).join(' · ')}; ${t} s.`);
