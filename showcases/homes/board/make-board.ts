// Fieldhouse Homes, the whole board (showcases/homes/PLAN.md): one drafting sheet with a drawing for each stage of a
// home (01 Design, 02 Build, 03 Move, 04 Set, 05 Live), laid out as the creator's concept sheets lay them out; the
// opening view is the whole sheet, each stage a flight into its drawing, two close-ups (a wall pulled apart, a joint).
// The stages are told on the drawing: numbered stations open them, a title block holds the sheet index, knobs are
// handles drawn as dimension lines (no play bar). Each part's file is LAYOUT + kit.js + the part's own code.
// SUPERSEDED (2026-11-29): the board's parts are edited on the board since the review passes, and the interactive
// blueprint (lesson-v2.ts) wrote its lesson.json and take. Do not rerun this: it would lay the board out again from the
// old tables (the route map, the wind, the old homes). The shared kit goes into the parts with sync-kit.ts.
//   node --import tsx showcases/homes/board/make-board.ts
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MotionDoc } from '../../../src/mg/types.ts';
import type { StoryboardDoc } from '../../../src/storyboard/types.ts';
import { projectDir, writeMotion } from '../../../tools/motion/store.ts';
import { updateStoryboard } from '../../../tools/storyboard-store.ts';

const ID = 'fieldhouse-homes', TAKE = 'sheet@lesson', HERE = path.dirname(fileURLToPath(import.meta.url));

// ---- the sheet: where each drawing's panel lies (cm across, cm down), how big a panel is, and the panels on the paper
const SHEET: Record<string, [number, number]> = { design: [-7000, -2500], build: [0, -2500], move: [7000, -2500], set: [-7000, 2650], live: [0, 2650], block: [7000, 2650] };
const PANEL: [number, number] = [6600, 4800];
const onSheet = (sx: number, sy: number): [number, number] => [Math.round((sx + 2 * sy) / Math.SQRT2), Math.round((2 * sy - sx) / Math.SQRT2)];
const LAYOUT = { sheet: SHEET, panel: PANEL, panels: Object.fromEntries(Object.entries(SHEET).map(([k, [sx, sy]]) => [k, onSheet(sx, sy)])) };

// ---- the views: [target x, y, z, yaw, pitch, distance, lens, visible height]
type Orbit = [number, number, number, number, number, number, number, number];
const view = (stage: string, dsx: number, dsy: number, y: number, ortho: number): Orbit => { const [x, z] = onSheet(SHEET[stage][0] + dsx, SHEET[stage][1] + dsy); return [x, y, z, 45, 30, 6000, 30, ortho]; };
const VIEWS: Record<string, { title: string; orbit: Orbit }> = {
  overview: { title: 'The whole sheet', orbit: (() => { const [x, z] = onSheet(60, 160); return [x, 0, z, 45, 30, 6000, 30, 12900] as Orbit; })() },
  design: { title: '01 Design', orbit: view('design', 250, 80, 260, 3800) },
  build: { title: '02 Build', orbit: view('build', 150, 260, 260, 4100) },
  'build-wall': { title: '02 Build · a wall', orbit: (() => { const [px, pz] = LAYOUT.panels.build, x = px + 2350 + 110 + 70, z = pz - 350 - 70; return [x, 150, z, 45, 30, 6000, 30, 760] as Orbit; })() },
  move: { title: '03 Move', orbit: view('move', 150, 80, 0, 5100) },
  set: { title: '04 Set', orbit: view('set', -480, -120, 320, 4500) },
  'set-joint': { title: '04 Set · a joint', orbit: (() => { const [px, pz] = LAYOUT.panels.set, x = px + 1750 + 95, z = pz - 700 - 95; return [x, 150, z, 45, 30, 6000, 30, 620] as Orbit; })() },
  live: { title: '05 Live', orbit: view('live', -177, 12, 260, 4800) },
};
const ORDER = Object.keys(VIEWS), STEP = 1.5;

// ---- the parts: what each draws and the channels it takes
const PARTS: Record<string, { about: string; channels: Record<string, [number, string]> }> = {
  sheet: { about: 'The sheet: the rules round each drawing, registration ticks, the process line from drawing to drawing, the headings\' anchors.', channels: { clock: [0, 'Ambient: keeps the page drawing'] } },
  studio: { about: '01 Design: the five module types in a row, the client\'s home built from the knobs beside them, its explode, the road limits.', channels: { preset: [2 / 3, 'The home (cabin, studio, family, hillside)'], clad: [0, 'The cladding (signature mix, birch, sage, charcoal)'], roof: [0, 'The roof (flat, gable)'], road: [0, 'The road limits shown'], explode: [.5, 'The home whole, roofs off, apart'], hl: [0, 'A hovered label\'s piece'], clock: [0, 'Ambient time'] } },
  factory: { about: '02 Build: the factory line with its five stations, the gantry, the two-track chart, a module whose end wall comes apart.', channels: { week: [0, 'The week, the order to the keys'], layers: [0, 'The close-up wall: whole → apart'], hl: [0, 'A hovered label\'s piece'], clock: [0, 'Ambient time'] } },
  map: { about: '03 Move: the region as a paper map, the factory, four sites, the legal route and the shortcut with its low bridge, the convoy.', channels: { site: [0, 'The site chosen'], route: [0, 'Legal route or the shortest'], hl: [0, 'A hovered label\'s piece'], clock: [0, 'Ambient time'] } },
  site: { about: '04 Set: crane day on the site: the client\'s home set module by module, the truck, the crane, the sun by the hour, the wind.', channels: { preset: [2 / 3, 'The home'], clad: [0, 'The cladding'], roof: [0, 'The roof'], hour: [.611, 'The hour, 07:00 → 16:00'], auto: [0, 'The day playing itself (≥ 1)'], wind: [0, 'Wind, 0 → 40 mph'], gap: [0, 'The joint opened'], hl: [0, 'A hovered label\'s piece'] } },
  village: { about: '05 Live: the neighbourhood of finished homes, the client\'s among them, by day or evening.', channels: { preset: [2 / 3, 'The home'], clad: [0, 'The cladding'], roof: [0, 'The roof'], dusk: [0, 'Day → evening'], hl: [0, 'A hovered label\'s piece'], clock: [0, 'Ambient time'] } },
};
const STUB = `function build(p) { const g = new THREE.Group(); g.userData.anchors = {}; return g; }\n`;

// ---- the storyboard: a lesson board, a scene a view
const scene = (id: string, i: number) => ({
  id, title: VIEWS[id].title, short: VIEWS[id].title, start: i * STEP, end: (i + 1) * STEP, category: 'step', chapter: 'sheet',
  camera: { shot: 'Axonometric, the drafting sheet', angle: 'Front right, 30° down, orthographic', move: 'Flies across the sheet between drawings; never turns', transition: 'Travels on' },
  narration: [{ id: 'p1', pause: VIEWS[id].title }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
});
await updateStoryboard(ID, () => ({
  version: 1, id: ID, title: 'Fieldhouse Homes', kind: 'lesson', kicker: 'Interactive showcase · modular homes',
  lede: 'A fictional maker of modular homes, explored on one drafting sheet: designed, built in a factory, trucked out, set by crane in a day, lived in (showcases/homes/PLAN.md).',
  duration: ORDER.length * STEP, legend: [], categories: { step: { label: 'Step', color: '#9B4A33' } },
  chapters: [{ id: 'sheet', name: 'Sheet', title: 'How a home is made' }],
  scenes: ORDER.map(scene),
}) as unknown as StoryboardDoc);

// ---- the motion project: the drafting look, the parts (LAYOUT + kit + their own code), one take
const dir = projectDir(ID);
await rm(path.join(dir, 'parts'), { recursive: true, force: true });
await rm(path.join(dir, 'takes'), { recursive: true, force: true });
const kit = await readFile(path.join(HERE, 'kit.js'), 'utf8'), made: Record<string, boolean> = {};
for (const id of Object.keys(PARTS)) {
  await mkdir(path.join(dir, 'parts', id), { recursive: true });
  const own = path.join(HERE, `${id}.js`); made[id] = existsSync(own);
  const code = made[id] ? await readFile(own, 'utf8') : STUB;
  await writeFile(path.join(dir, 'parts', id, `${id}.js`), `// generated by showcases/homes/board/make-board.ts from kit.js and ${id}.js: change those, not this\nconst LAYOUT = ${JSON.stringify(LAYOUT)};\n${id === 'sheet' || made[id] ? kit : ''}\n${code}`);
}
const cam = (id: string, i: number) => {
  const to = VIEWS[id].orbit, from = VIEWS[ORDER[Math.max(0, i - 1)]].orbit;
  return { id: `cam-${id}`, target: 'camera', verb: 'keys', channel: 'orbit', keys: i ? [[0, from], [1, to, 'eio']] : [[0, to], [1, to]], start: { at: i * STEP }, length: STEP, by: 'hand' };
};
const motion = {
  version: 1, look: { library: 'drafting', version: 'v1', dim: '3d' },
  components: Object.fromEntries(Object.entries(PARTS).map(([id, pt]) => [id, {
    about: pt.about, size: PANEL, params: {},
    channels: Object.fromEntries(Object.entries(pt.channels).map(([c, [d, about]]) => [c, { kind: 'progress', default: d, about }])),
    code: { file: `parts/${id}/${id}.js` }, made: { by: 'hand', at: Date.now() },
  }])),
  sequences: {
    [TAKE]: {
      scene: ORDER[0], length: ORDER.length * STEP, dim: '3d', span: ORDER,
      instances: [
        { id: 'camera', type: 'camera', about: 'One orthographic camera at the sheets\' angle (yaw 45, pitch 30): it flies across the sheet, never turns.', at: { x: 0, y: 0, z: 0 }, params: { orbit: VIEWS.overview.orbit } },
        ...Object.keys(PARTS).map(id => ({ id, type: id, about: PARTS[id].about, at: { x: 0, y: 0, z: 0 }, params: {} })),
      ],
      clips: ORDER.map(cam),
    },
  },
  play: Object.fromEntries(ORDER.map(id => [id, TAKE])),
} as unknown as MotionDoc;
await writeMotion(ID, motion);

// ---- the lesson
const drives = (ch: string) => Object.keys(PARTS).filter(id => ch in PARTS[id].channels).map(id => `${id}.${ch}`);
const hours = Array.from({ length: 37 }, (_, i) => { const m = 7 * 60 + i * 15; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; });
const weeks = Array.from({ length: 31 }, (_, i) => `Week ${i}`);
const knobs = {
  preset: { label: 'Home', stops: ['Cabin', 'Studio', 'Family', 'Hillside'], notes: ['The Cabin: two modules', 'The Studio: two modules, one up', 'The Family: three modules, one up', 'The Hillside: four modules, two up'], drives: drives('preset'), start: 'Family', style: 'chips', at: 'counters', ms: 60 },
  clad: { label: 'Cladding', stops: ['Signature', 'Birch', 'Sage', 'Charcoal'], notes: ['The signature mix: birch, sage, charcoal', 'Birch ply', 'Sage board and batten', 'Charcoal standing seam'], drives: drives('clad'), start: 'Signature', style: 'chips', at: 'counters', ms: 60 },
  roof: { label: 'Roof', stops: ['Flat', 'Gable'], drives: drives('roof'), start: 'Flat', style: 'chips', at: 'counters', ms: 60 },
  road: { label: 'Road limits', stops: ['Hide', 'Show'], drives: drives('road'), start: 'Hide', style: 'chips', at: 'counters', ms: 500 },
  explode: { label: 'Explode', stops: ['Whole', 'Roofs off', 'Apart'], notes: ['The home whole', 'Its roofs lifted off', 'Its modules apart'], drives: drives('explode'), start: 'Roofs off', ms: 900 },
  week: { label: 'Week', stops: weeks, notes: weeks, drives: drives('week'), start: 'Week 4', ms: 420 },
  layers: { label: 'Layers', stops: ['Whole', '', '', 'Apart'], notes: ['The wall whole', 'Coming apart', 'Coming apart', 'The wall in its layers'], drives: drives('layers'), start: 'Apart', ms: 900 },
  site: { label: 'Site', stops: ['Poconos', 'Catskills', 'Shenandoah', 'Chesapeake'], notes: ['Lake Harmony, PA', 'Phoenicia, NY', 'Luray, VA', 'St. Michaels, MD'], drives: drives('site'), start: 'Catskills', style: 'chips', ms: 600 },
  route: { label: 'Route', stops: ['Legal', 'Shortest'], notes: ['The legal route for a wide load', 'The shortest way, which a wide load may not take'], drives: drives('route'), start: 'Legal', style: 'chips', ms: 600 },
  hour: { label: 'Crane day', stops: hours, notes: hours, drives: drives('hour'), start: '12:30', ms: 380 },
  wind: { label: 'Wind', stops: ['0', '5', '10', '15', '20', '25', '30', '35', '40'], notes: ['Calm', '5 mph', '10 mph', '15 mph', '20 mph', '25 mph: the crane\'s limit', '30 mph: lifts on hold', '35 mph: lifts on hold', '40 mph: lifts on hold'], drives: drives('wind'), start: '0', ms: 350 },
  gap: { label: 'The joint', stops: ['Closed', 'Open'], notes: ['The upper module on its plates', 'Lifted off its plates'], drives: drives('gap'), start: 'Closed', ms: 900 },
  dusk: { label: 'Light', stops: ['Day', 'Evening'], drives: drives('dusk'), start: 'Day', style: 'chips', ms: 1400 },
};
const reset = { hour: '12:30', wind: '0', dusk: 'Day', gap: 'Closed' };
// the stations: on the whole sheet each drawing's heading opens it; on a drawing, the next stage along the process line
const STAGES: [string, string, string, string][] = [['design', '01', 'Design', 'Choose your home, its cladding, its roof'], ['build', '02', 'Build', 'Built indoors on our line in ten weeks'], ['move', '03', 'Move', 'A wide load on roads cleared for it'], ['set', '04', 'Set', 'Craned into place in one day'], ['live', '05', 'Live', 'Your home among its neighbours']];
const pins: Record<string, unknown> = {};
STAGES.forEach(([id, n, name, tip], i) => {
  pins[`st-${id}`] = { on: 'sheet', anchor: `head-${id}`, text: `${n} ${name}`, tip, look: 'station', go: id };
  if (i > 0) pins[`next-${id}`] = { on: 'sheet', anchor: `exit-${STAGES[i - 1][0]}`, text: `${n} ${name}`, look: 'station', go: id, edge: 'right' };
});
pins['open-wall'] = { on: 'factory', anchor: 'wall-pin', text: 'A Wall section', look: 'station', go: 'build-wall' };
pins['open-joint'] = { on: 'site', anchor: 'joint-pin', text: 'A Module joint', look: 'station', go: 'set-joint' };
const card = (title: string, lead: string, body: string) => ({ title, body: `**${lead}** ${body}` });
const sw = (label: string, a: [string, string], b: [string, string]) => ({ label, items: [{ label: a[0], go: a[1] }, { label: b[0], go: b[1] }] });
const steps = [
  { id: 'overview', layout: 'lab', set: { ...reset }, pins: STAGES.map(([id]) => `st-${id}`) },
  { id: 'design', layout: 'lab', controls: ['preset', 'clad', 'roof', 'road'], counters: true, set: { ...reset }, pins: ['next-build'],
    card: card('01 · Design', 'Choose your home.', 'Four homes from the same five modules. Pick one, its cladding and its roof, then pull it apart on the drawing.'),
    handles: [{ knob: 'explode', on: 'studio', from: 'ex-a', to: 'ex-b', label: 'Explode', side: 1 }],
    callouts: [{ on: 'studio', anchor: 'road', text: '14′-0″ wide · 13′-6″ under bridges', at: [1060, 300], knob: 'road', stops: [1] }] },
  { id: 'build', layout: 'lab', set: { ...reset }, pins: ['next-move', 'open-wall'],
    card: card('02 · Build', 'Built indoors, in ten weeks.', 'Five stations, a module a day off the line, while the site crew pours the pads. Drag the week along the chart.'),
    handles: [{ knob: 'week', on: 'factory', from: 'wk-a', to: 'wk-b', label: 'Week', now: 'wk-now', every: 5 }],
    callouts: [] },
  { id: 'build-wall', layout: 'lab', set: { ...reset, layers: 'Apart' }, switcher: sw('Build', ['The line', 'build'], ['A wall', 'build-wall']),
    card: card('02 · Build — a wall', 'Four layers, made in a day.', 'Each wall leaves its station finished: frame, services, insulation, cladding. Pull it apart.'),
    handles: [{ knob: 'layers', on: 'factory', from: 'ly-a', to: 'ly-b', label: 'Pull apart' }],
    callouts: [{ on: 'factory', anchor: 'frame', text: 'Frame', at: [1080, 250], hl: ['factory.hl', 14] }, { on: 'factory', anchor: 'utilities', text: 'Services', at: [1080, 300], hl: ['factory.hl', 13] }, { on: 'factory', anchor: 'insulation', text: 'Insulation', at: [1080, 350], hl: ['factory.hl', 12] }, { on: 'factory', anchor: 'cladding', text: 'Cladding', at: [1080, 400], hl: ['factory.hl', 11] }] },
  { id: 'move', layout: 'lab', controls: ['site', 'route'], set: { ...reset }, pins: ['next-set'],
    card: card('03 · Move', 'A wide load, planned.', 'Each module rides a low-bed with escorts, by daylight, on roads cleared for its height. Pick a site, then try the shortcut.') },
  { id: 'set', layout: 'lab', set: { wind: '0', dusk: 'Day', gap: 'Closed', hour: '07:45' }, idle: 'day', pins: ['next-live', 'open-joint'],
    card: card('04 · Set', 'Set in one day.', 'Drag the day: each module arrives, the crane sets it, the next truck comes. Then push the wind past the crane\'s limit.'),
    handles: [{ knob: 'hour', on: 'site', from: 'day-a', to: 'day-b', label: 'Crane day', now: 'day-now', every: 4 }, { knob: 'wind', on: 'site', from: 'wind-a', to: 'wind-b', label: 'Wind, mph', every: 2, side: -1 }],
    callouts: [{ on: 'site', anchor: 'crane', text: 'Tower crane · 60 ft jib', at: [1060, 150], hl: ['site.hl', 1] }] },
  { id: 'set-joint', layout: 'lab', set: { ...reset, hour: '16:00', gap: 'Open' }, switcher: sw('Set', ['Crane day', 'set'], ['A joint', 'set-joint']),
    card: card('04 · Set — a joint', 'Bolted, sealed, connected.', 'Where one module sits on another: steel plates and bolts, a gasket against the weather, the services coupled through.'),
    handles: [{ knob: 'gap', on: 'site', from: 'gap-a', to: 'gap-b', label: 'Lift', side: -1 }],
    callouts: [{ on: 'site', anchor: 'j-services', text: 'Services coupled through', at: [1010, 300] }, { on: 'site', anchor: 'j-plate', text: 'Steel plate · 4 bolts', at: [1010, 360] }, { on: 'site', anchor: 'j-gasket', text: 'Gasket against the weather', at: [1010, 420] }] },
  { id: 'live', layout: 'lab', controls: ['dusk'], set: { hour: '12:30', wind: '0', gap: 'Closed' }, pins: [],
    card: card('05 · Live', 'Your home, among neighbours.', 'Homes from the same five modules, each set in a day. Switch to the evening, then price yours.'),
    callouts: [{ on: 'village', anchor: 'yours', text: 'Your home', at: [722, 262], hl: ['village.hl', 1] }] },
];
const lesson = {
  take: TAKE, mode: 'explore', home: 'overview', brand: 'Fieldhouse Homes', sound: 'off', chrome: 'atlas', skin: 'drafting', fill: true, viewport: [1440, 810],
  drafting: { tagline: 'How a home is made', home: '↖ The whole sheet', loading: 'Drawing the sheet…' },
  nav: [{ label: '00 Sheet', go: 'overview', match: 'overview' }, ...STAGES.map(([id, n, name]) => ({ label: `${n} ${name}`, go: id, match: id }))],
  actions: [{ label: 'Price a home', id: 'quote-home', tone: 'dark' }, { label: 'Guided tour', id: 'tour', tone: 'outline' }],
  knobs, pins,
  moves: {
    day: { drives: ['site.auto'], keys: [[0, 1], [64, 2]], loop: true },
    clock: { drives: drives('clock'), keys: [[0, 0], [600, 1]], loop: true },
  },
  ambient: ['clock'],
  counters: [
    { label: 'Floor area', knobs: ['preset'], values: [1085, 1030, 1572, 2170], unit: 'sq ft' },
    { label: 'Modules', knobs: ['preset'], values: [2, 2, 3, 4] },
    { label: 'Weeks to keys', knobs: ['preset'], values: [9, 9, 10, 12] },
    { label: 'Price from', knobs: ['preset', 'clad', 'roof'], prefix: '$', unit: 'k', tight: true, values: [[[228, 241], [222, 235], [231, 245], [236, 250]], [[221, 234], [216, 228], [224, 237], [229, 243]], [[330, 350], [322, 341], [336, 356], [342, 363]], [[445, 471], [434, 460], [452, 479], [461, 488]]] },
  ],
  theme: { canvas: '#F4F1E8', surface: '#F9F7F1', subtle: '#F4F1E8', border: '#CFC8BC', ink: '#2F2B27', ink2: '#6B645A', teal: '#9B4A33', 'teal-strong': '#9B4A33', 'teal-soft': '#EFE2DC', blue: '#2F2B27', amber: '#9B4A33', coral: '#9B4A33', mint: '#8E9A80', 'mint-soft': '#E6E9E0' },
  tour: [
    { step: 'overview', hold: 6, title: 'The whole sheet', text: 'One home\'s journey, drawing by drawing.' },
    { step: 'design', hold: 7, set: { preset: 'Family', explode: 'Apart' }, title: 'Design', text: 'Five module types make every home. This is the Family, pulled apart.' },
    { step: 'build', hold: 7, set: { week: 'Week 6' }, title: 'Build', text: 'Week six: the modules are on the line while the pads are poured on site.' },
    { step: 'build-wall', hold: 6, set: { layers: 'Apart' }, title: 'A wall', text: 'Frame, services, insulation, cladding: finished at the station.' },
    { step: 'move', hold: 7, set: { site: 'Catskills', route: 'Shortest' }, title: 'Move', text: 'The shortcut has a bridge too low for the load; the legal route goes round.' },
    { step: 'set', hold: 11, title: 'Set', text: 'From the first module at eight to sealed by four.' },
    { step: 'live', hold: 7, set: { dusk: 'Evening' }, title: 'Live', text: 'Evening in the neighbourhood.' },
    { step: 'live', hold: 4, quote: true, title: 'Price yours', text: 'Your configuration goes with the request.' },
  ],
  quote: {
    title: 'Price a home', intro: 'Your home as you configured it, priced for your plot.',
    desks: [{ name: 'Northeast team', match: ['Catskills', 'Poconos', 'NY', 'PA', 'NJ'] }, { name: 'Mid-Atlantic team', match: ['Shenandoah', 'Chesapeake', 'VA', 'MD'] }],
    cargo: ['Cabin', 'Studio', 'Family', 'Hillside'], volumes: ['Within 6 months', 'This year', 'Next year', 'Just looking'],
    labels: { company: '', email: 'Email', origin: 'Your plot (town, state)', destination: '', cargo: 'Home', volume: 'Move in', send: 'Send to the', reply: 'A home advisor replies within one business day, with your home and route attached.', originAsk: 'Where is your plot?', cargoKey: 'home' },
    knobs: { home: 'preset', cladding: 'clad', roof: 'roof', site: 'site' },
  },
  steps,
};
await writeFile(path.join(dir, 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`laid out ${ID}: ${Object.entries(made).map(([k, v]) => `${k}${v ? '' : ' (stub)'}`).join(', ')}`);
