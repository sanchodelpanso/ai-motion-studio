// Fieldhouse Homes, the look pilot's board (showcases/homes/PLAN.md, phase 1): one house on the drafting sheet, three
// views (the house; House Explode; Assembly Explode on the upper module's end wall), at the laptop design size
// (1440 × 810, filling the window). Rerun to lay it out again from this file and house.js (the board is this script's):
//   node --import tsx showcases/homes/pilot/make-board.ts
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MotionDoc } from '../../../src/mg/types.ts';
import type { StoryboardDoc } from '../../../src/storyboard/types.ts';
import { projectDir, writeMotion } from '../../../tools/motion/store.ts';
import { updateStoryboard } from '../../../tools/storyboard-store.ts';

const ID = 'fieldhouse-homes', TAKE = 'house@lesson', HERE = path.dirname(fileURLToPath(import.meta.url));
type Orbit = [number, number, number, number, number, number, number, number];
// each view: [target x, y, z, yaw, pitch, distance, lens, visible height (orthographic)]
const VIEWS: Record<string, { title: string; orbit: Orbit; why: string }> = {
  home: { title: 'The family house', orbit: [-700, 560, 520, 45, 30, 6000, 30, 3300], why: 'The house whole on its pad: three modules, set in a day.' },
  modules: { title: 'Three modules', orbit: [-330, 560, 250, 45, 30, 6000, 30, 3000], why: 'House Explode: the modules come apart, the roof lifts.' },
  wall: { title: 'Inside a wall', orbit: [800, 640, 0, 45, 30, 6000, 30, 1750], why: 'Assembly Explode: the end wall in its layers.' },
};
const ORDER = Object.keys(VIEWS), STEP = 1.2;

// ---- the storyboard: a lesson board of three scenes
const scene = (id: string, i: number) => ({
  id, title: VIEWS[id].title, short: VIEWS[id].title, start: i * STEP, end: (i + 1) * STEP, category: 'step', chapter: 'design',
  camera: { shot: 'Axonometric, the drafting sheet', angle: 'Front right, 30° down, orthographic', move: 'Slides and scales between views; never turns', transition: 'Travels on' },
  narration: [{ id: 'p1', pause: VIEWS[id].why }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
});
await updateStoryboard(ID, () => ({
  version: 1, id: ID, title: 'Fieldhouse Homes', kind: 'lesson', kicker: 'Interactive showcase · modular homes',
  lede: 'A fictional maker of modular homes: designed, built in a factory, trucked out, set by crane in a day (showcases/homes/PLAN.md). The look pilot.',
  duration: ORDER.length * STEP, legend: [], categories: { step: { label: 'Step', color: '#A5503A' } },
  chapters: [{ id: 'design', name: 'Design', title: 'Design' }],
  scenes: ORDER.map(scene),
}) as unknown as StoryboardDoc);

// ---- the motion project: the drafting look, the house part, one take
const dir = projectDir(ID);
await rm(path.join(dir, 'parts'), { recursive: true, force: true });
await rm(path.join(dir, 'takes'), { recursive: true, force: true });
await mkdir(path.join(dir, 'parts', 'house'), { recursive: true });
await cp(path.join(HERE, 'house.js'), path.join(dir, 'parts', 'house', 'house.js'));
const cam = (id: string, i: number) => {
  const to = VIEWS[id].orbit, from = VIEWS[ORDER[Math.max(0, i - 1)]].orbit;
  return { id: `cam-${id}`, target: 'camera', verb: 'keys', channel: 'orbit', keys: i ? [[0, from], [1, to, 'eio']] : [[0, to], [1, to]], start: { at: i * STEP }, length: STEP, by: 'hand' };
};
const motion = {
  version: 1, look: { library: 'drafting', version: 'v1', dim: '3d' },
  components: {
    house: {
      about: 'One family house of three modules on its pad in the contour lines, with its trees, figures and drafting marks. Anchors: cladding, insulation, utilities, frame, roof, living, kitchen, bedroom, porch, pad, dim-len, dim-h.',
      size: [2600, 1900], params: {},
      channels: {
        explode: { kind: 'progress', default: 0, about: 'House Explode: 0 whole, 1 the modules apart and the roof lifted' },
        layers: { kind: 'progress', default: 0, about: "Assembly Explode: 0 whole, 1 the upper module's end wall in its layers" },
        drive: { kind: 'progress', default: .4, about: 'Ambient: the truck along its route, one cycle 0 → 1 (arrives, stands, pulls away)' },
        hl: { kind: 'progress', default: 0, about: 'The piece a hovered label lights (1 cladding … 8 bedroom), 0 none' },
      },
      code: { file: 'parts/house/house.js' }, made: { by: 'hand', at: Date.now() },
    },
  },
  sequences: {
    [TAKE]: {
      scene: ORDER[0], length: ORDER.length * STEP, dim: '3d', span: ORDER,
      instances: [
        { id: 'camera', type: 'camera', about: 'One orthographic camera at the sheets\' angle (yaw 45, pitch 30): only where it looks and how much it shows change.', at: { x: 0, y: 0, z: 0 }, params: { orbit: VIEWS.home.orbit } },
        { id: 'house', type: 'house', about: 'The family house on its pad.', at: { x: 0, y: 0, z: 0 }, params: {} },
      ],
      clips: ORDER.map(cam),
    },
  },
  play: Object.fromEntries(ORDER.map(id => [id, TAKE])),
} as unknown as MotionDoc;
await writeMotion(ID, motion);

// ---- the lesson: three views, the Explode knobs, the labels
const knobs = {
  explode: { label: 'Explode', stops: ['Whole', 'Roofs off', 'Apart'], notes: ['The house whole', 'The roofs lifted off', 'The modules apart'], drives: ['house.explode'], start: 'Roofs off', style: 'timeline', ms: 1100, playMs: 1300 },
  layers: { label: 'Explode', stops: ['Whole', '', '', 'Apart'], notes: ['The wall whole', 'Coming apart', 'Coming apart', 'The wall in its layers'], drives: ['house.layers'], start: 'Whole', style: 'timeline', ms: 900, playMs: 500 },
};
const lesson = {
  take: TAKE, mode: 'explore', home: 'home', brand: 'Fieldhouse Homes', sound: 'off', chrome: 'atlas', skin: 'drafting', fill: true, viewport: [1440, 810],
  nav: [{ label: 'Design', go: 'home', match: 'home' }, { label: 'Build', go: 'wall', match: 'wall' }, { label: 'Move' }, { label: 'Set', go: 'modules', match: 'modules' }, { label: 'Live' }],
  actions: [{ label: 'Price a Home', id: 'price', tone: 'dark' }, { label: 'Guided Tour', id: 'tour', tone: 'outline' }],
  knobs, pins: {},
  moves: { haul: { drives: ['house.drive'], keys: [[0, 0], [31, 1]], loop: true } }, ambient: ['haul'],
  theme: { canvas: '#EFECE6', surface: '#F6F4EF', subtle: '#EFECE6', border: '#CFC8BC', ink: '#2F2B27', ink2: '#6B645A', teal: '#A5503A', 'teal-strong': '#A5503A', 'teal-soft': '#EFE2DC', blue: '#2F2B27', amber: '#A5503A', coral: '#A5503A', mint: '#8E9A80', 'mint-soft': '#E6E9E0' },
  steps: [
    {
      id: 'home', title: VIEWS.home.title, layout: 'lab', controls: ['explode'], set: { explode: 'Roofs off', layers: 'Whole' },
      callouts: [
        { on: 'house', anchor: 'bedroom-r', text: 'Bedroom module', at: [1240, 345], hl: ['house.hl', 8] },
        { on: 'house', anchor: 'living', text: 'Living module', at: [1150, 690], hl: ['house.hl', 6] },
        { on: 'house', anchor: 'kitchen', text: 'Kitchen & bath core', at: [1250, 470], hl: ['house.hl', 7] },
        { on: 'house', anchor: 'crane', text: 'Tower crane · sets a home in a day', at: [300, 200] },
        { on: 'house', anchor: 'truck', text: 'Module on a low-bed · wide load', at: [220, 690] },
        { on: 'house', anchor: 'dim-len', text: "40′-0″", at: [700, 745] },
        { on: 'house', anchor: 'dim-h', text: "+20′-0″", at: [1215, 560] },
      ],
    },
    {
      id: 'modules', title: VIEWS.modules.title, layout: 'lab', controls: ['explode'], set: { explode: 'Apart', layers: 'Whole' },
      callouts: [
        { on: 'house', anchor: 'roof-r', text: 'Roof cassette', at: [1180, 200], hl: ['house.hl', 5] },
        { on: 'house', anchor: 'bedroom-r', text: 'Bedroom module · 36′ × 14′', at: [1190, 335], hl: ['house.hl', 8] },
        { on: 'house', anchor: 'living', text: 'Living module · 40′ × 14′', at: [1130, 700], hl: ['house.hl', 6] },
        { on: 'house', anchor: 'kitchen', text: 'Kitchen & bath core · 40′ × 14′', at: [1200, 475], hl: ['house.hl', 7] },
      ],
    },
    {
      id: 'wall', title: VIEWS.wall.title, layout: 'lab', controls: ['layers'], set: { explode: 'Whole', layers: 'Apart' },
      callouts: [
        { on: 'house', anchor: 'frame', text: 'Frame', at: [1120, 230], hl: ['house.hl', 4] },
        { on: 'house', anchor: 'utilities', text: 'Utilities', at: [1120, 280], hl: ['house.hl', 3] },
        { on: 'house', anchor: 'insulation', text: 'Insulation', at: [1120, 330], hl: ['house.hl', 2] },
        { on: 'house', anchor: 'cladding', text: 'Cladding', at: [1120, 380], hl: ['house.hl', 1] },
      ],
    },
  ],
};
await writeFile(path.join(dir, 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`laid out ${ID}`);
