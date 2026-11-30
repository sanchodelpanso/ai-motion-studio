// Fieldhouse Homes, the interactive blueprint (the creator's spec of 2026-11-29): one shared state that every drawing
// follows (home, roof, cladding, site access, X-ray, the crane day's hour, day or evening); Design's modules clickable;
// Build's five stations, each with its inspector, and an X-ray; Move a site access simulator; Set a crane day with
// milestones and three "how it connects" hotspots (no wind); Live with its evening, its hotspots and its neighbours'
// configurations to load; an estimate over the Price a Home form; sound; a blueprint stamp; an eight-stop tour.
// Writes the board's lesson.json and the take's camera clips (one a step); the parts' code is edited on the board
// (showcases/homes/board/sync-kit.ts splices the shared kit into them). Then GET …/lesson/check.
//   node --import tsx showcases/homes/board/lesson-v2.ts
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(HERE, '../../../storyboards/motion/fieldhouse-homes');
const TAKE = path.join(DIR, 'takes/sheet@lesson');
const old = JSON.parse(await readFile(path.join(DIR, 'lesson.json'), 'utf8'));
const STEP = 1.5;

// ---- the sheet's geometry (make-board.ts's): a panel's middle, the views
const SHEET: Record<string, [number, number]> = { design: [-7000, -2500], build: [0, -2500], move: [7000, -2500], set: [-7000, 2650], live: [0, 2650], block: [7000, 2650] };
const onSheet = (sx: number, sy: number): [number, number] => [Math.round((sx + 2 * sy) / Math.SQRT2), Math.round((2 * sy - sx) / Math.SQRT2)];
type Orbit = [number, number, number, number, number, number, number, number];
const at = (stage: string, dsx: number, dsy: number, y: number, ortho: number): Orbit => { const [x, z] = onSheet(SHEET[stage][0] + dsx, SHEET[stage][1] + dsy); return [x, y, z, 45, 30, 6000, 30, ortho]; };
// a station's bay on the line (parts/factory: LINE z0 1350, step 660), shifted so it sits left of the inspector
const bay = (i: number): Orbit => { const [px, pz] = onSheet(...SHEET.build), [rx, rz] = onSheet(380, 0); return [px + rx, 160, pz + 1350 - 660 * i + rz, 45, 30, 6000, 30, 1500]; };
const VIEWS: Record<string, { title: string; orbit: Orbit }> = {
  // the opening: the client's home close, right of the frame's middle, the title on the paper at its left
  hero: { title: 'A home, from drawing to doorstep', orbit: at('live', -1000, -120, 0, 2700) },
  overview: { title: 'The whole sheet', orbit: [269, 0, 184, 45, 30, 6000, 30, 12900] },
  design: { title: '01 Design', orbit: [-8195, 260, 1351, 45, 30, 6000, 30, 3800] },
  build: { title: '02 Build', orbit: [-3062, 260, -3274, 45, 30, 6000, 30, 4100] },
  'build-1': { title: '02 Build · 01 Floor', orbit: bay(0) },
  'build-2': { title: '02 Build · 02 Walls', orbit: bay(1) },
  'build-3': { title: '02 Build · 03 Services', orbit: bay(2) },
  'build-4': { title: '02 Build · 04 Cladding', orbit: bay(3) },
  'build-5': { title: '02 Build · 05 Wrapped', orbit: bay(4) },
  'build-wall': { title: '02 Build · a wall', orbit: [-946, 150, -3956, 45, 30, 6000, 30, 800] },
  move: { title: '03 Move', orbit: at('move', 460, 40, 0, 4400) },
  set: { title: '04 Set', orbit: [-1711, 320, 8867, 45, 30, 6000, 30, 4500] },
  'set-joint': { title: '04 Set · a joint', orbit: [643, 150, 7902, 45, 30, 6000, 30, 620] },
  live: { title: '05 Live', orbit: [3639, 260, 3890, 45, 30, 6000, 30, 4800] },
};
const ORDER = Object.keys(VIEWS);

// ---- the take: a camera clip a step, each from the step before's view
for (const f of await readdir(path.join(TAKE, 'clips'))) await rm(path.join(TAKE, 'clips', f));
const scenes = [];
for (const [i, id] of ORDER.entries()) {
  const to = VIEWS[id].orbit, from = VIEWS[ORDER[Math.max(0, i - 1)]].orbit, file = `clips/${String(i + 1).padStart(2, '0')}-${id}.jsonl`;
  const clip = { id: `cam-${id}`, target: 'camera', verb: 'keys', channel: 'orbit', keys: i ? [[0, from], [1, to, 'eio']] : [[0, to], [1, to]], start: { at: i * STEP }, length: STEP, by: 'hand' };
  await writeFile(path.join(TAKE, file), `${JSON.stringify(clip)}\n`);
  scenes.push({ scene: id, at: i * STEP, file });
}
const take = JSON.parse(await readFile(path.join(TAKE, 'take.json'), 'utf8'));
take.span = ORDER; take.length = ORDER.length * STEP; take.clips = { $scenes: scenes };
const ABOUT: Record<string, string> = {
  access: "03 Move: the site access simulator: how a Fieldhouse reaches four kinds of land (an open lot, a wooded lane, a steep site, a low bridge), the escort, the low-bed and the client's wrapped module looping on the clock.",
};
take.instances = take.instances.map((it: { id: string; type: string; about: string }) => it.id === 'map' ? { ...it, id: 'access', type: 'access', about: ABOUT.access } : it);
await writeFile(path.join(TAKE, 'take.json'), `${JSON.stringify(take, null, 1)}\n`);
const proj = JSON.parse(await readFile(path.join(DIR, 'project.json'), 'utf8'));
proj.components.order = proj.components.order.map((c: string) => c === 'map' ? 'access' : c);
proj.play = Object.fromEntries(ORDER.map(id => [id, 'sheet@lesson']));
await writeFile(path.join(DIR, 'project.json'), `${JSON.stringify(proj, null, 1)}\n`);

// ---- the knobs: the shared state
const HOMES = ['Cabin', 'Standard', 'Family', 'Compound'], CLADS = ['Signature mix', 'Birch', 'Sage', 'Charcoal'], ROOFS = ['Flat', 'Gable'];
const SITES = ['Open lot', 'Wooded / narrow', 'Steep / sloped', 'Low bridge'];
const hours = Array.from({ length: 33 }, (_, i) => { const m = 8 * 60 + i * 15; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; });
const all = (ch: string, parts: string[]) => parts.map(p => `${p}.${ch}`);
const knobs = {
  preset: { label: 'Home', stops: HOMES, notes: ['The Cabin: 2 modules', 'The Standard: 3 modules', 'The Family: 4 modules', 'The Compound: 5 modules'], drives: all('preset', ['studio', 'factory', 'access', 'site', 'village']), start: 'Family', style: 'chips', at: 'counters', ms: 60 },
  clad: { label: 'Cladding', stops: CLADS, notes: ['The signature mix: timber and charcoal, a sage accent', 'Birch ply', 'Sage board and batten', 'Charcoal standing seam'], drives: all('clad', ['studio', 'factory', 'access', 'site', 'village']), start: 'Signature mix', style: 'chips', at: 'counters', ms: 60 },
  roof: { label: 'Roof', stops: ROOFS, drives: all('roof', ['studio', 'factory', 'access', 'site', 'village']), start: 'Flat', style: 'chips', at: 'counters', ms: 60 },
  road: old.knobs.road,
  explode: old.knobs.explode,
  xray: { label: 'X-ray', stops: ['Finished', 'Framing', 'MEP & insulation'], notes: ['As it leaves each station', 'Peeled to its timber frame', 'Its frame with the services and insulation in it'], drives: ['factory.xray', 'factory.layers'], start: 'Finished', style: 'chips', ms: 520 },
  bay: { label: 'Station', stops: ['Line', '01', '02', '03', '04', '05'], drives: ['factory.bay'], start: 'Line', ms: 1, sound: 'none' },
  site: { label: 'Test your site access', stops: SITES, notes: ['Direct highway to pad', 'Tight country lanes', 'Off-road staging transfer', 'Standard DOT envelope'], drives: ['access.site', 'site.access'], start: 'Open lot', style: 'chips', ms: 300 },
  hour: { label: 'Crane day', stops: hours, notes: hours, drives: ['site.hour'], start: '08:00', ms: 380, sound: 'tick' },
  gap: old.knobs.gap,
  dusk: old.knobs.dusk,
  bp: { label: 'Blueprint', stops: ['Off', 'On'], drives: ['sheet.bp'], start: 'Off', ms: 450, sound: 'toggle' },
};

// ---- the figures: floor area, modules, weeks, price (k) by home × cladding × roof
// the base price by home (k), and roof and cladding by cladding × roof ($): the estimate's rows and Design's figure alike
const BASE = [189, 248, 336, 402], RC = [[4800, 16300], [0, 11500], [3200, 14700], [7900, 19400]];
const counters = [
  { label: 'Floor area', knobs: ['preset'], values: [796, 1061, 1539, 1857], unit: 'sq ft' },
  { label: 'Modules', knobs: ['preset'], values: [2, 3, 4, 5] },
  { label: 'Weeks to keys', knobs: ['preset'], values: [8, 9, 10, 11] },
  { label: 'Price from', knobs: ['preset', 'clad', 'roof'], prefix: '$', unit: 'k', tight: true, values: BASE.map(b => RC.map(row => row.map(v => Math.round(b + v / 1000)))) },
];

// ---- pins: stations (navigation), hotspots (cards)
const STAGES: [string, string, string, string][] = [['design', '01', 'Design', 'Choose your home, its cladding, its roof'], ['build', '02', 'Build', 'Built indoors in five stations'], ['move', '03', 'Move', 'Test how it reaches your land'], ['set', '04', 'Set', 'Craned into place in one day'], ['live', '05', 'Live', 'Your home among its neighbors']];
const pins: Record<string, unknown> = {};
STAGES.forEach(([id, n, name, tip], i) => {
  pins[`st-${id}`] = { on: 'sheet', anchor: `head-${id}`, text: `${n} ${name}`, tip, look: 'station', go: id };
  if (i > 0) pins[`next-${id}`] = { on: 'sheet', anchor: `exit-${STAGES[i - 1][0]}`, text: `${n} ${name}`, look: 'station', go: id, edge: 'right' };
});
const STATIONS = ['Floor', 'Walls', 'Services', 'Cladding', 'Wrapped'];
STATIONS.forEach((n, i) => { pins[`bay-${i + 1}`] = { on: 'factory', anchor: `st-${i + 1}`, text: `0${i + 1} ${n}`, look: 'station', go: `build-${i + 1}` }; });
pins['open-wall'] = { on: 'factory', anchor: 'wall-pin', text: 'A Wall section', look: 'station', go: 'build-wall' };
pins['open-joint'] = { on: 'site', anchor: 'joint-pin', text: 'A Module joint', look: 'station', go: 'set-joint' };
const info = (on: string, anchor: string, text: string, inf: Record<string, unknown>, hl?: [string, number], quiet?: boolean) => ({ on, anchor, text, look: 'info', info: { ...inf, ...(on === 'site' && { side: 'left' }), ...(on === 'studio' && { side: 'up' }) }, ...(hl && { hl }), ...((quiet || on === 'access') && { quiet: true }) });
// Design: the modules
const W = '13′-6″';
pins['m-living'] = info('studio', 'm-living', 'Living', { kicker: 'Module · Living', title: 'Open Living Module', body: 'Floor-to-ceiling triple glazing along the long wall, an oak floor over radiant loops, the dining zone under a pre-wired pendant. Ships with every outlet and light already in.', rows: [['Size', `${W} × 39′-4″`], ['Floor area', '531 sq ft'], ['Ships', '100% finished']] }, ['studio.hl', 1], true);
pins['m-kitchen'] = info('studio', 'm-kitchen', 'Kitchen', { kicker: 'Module · Kitchen', title: 'Kitchen Module', body: 'Full-height cabinetry, an induction hob, an oak island with seating; its water and waste stubbed through the marriage wall to the bath core next door.', rows: [['Size', `${W} × 19′-8″`], ['Floor area', '265 sq ft'], ['Ships', '100% finished']] }, ['studio.hl', 2], true);
pins['m-bath'] = info('studio', 'm-bath', 'Bath core', { kicker: 'Module · Bath core', title: 'Wet-Wall Utility Hub', body: 'Pre-plumbed radiant floor manifold, 200A panel, heat-pump water heater, and tiled wet room. Ships 100% finished.', rows: [['Size', `${W} × 19′-8″`], ['Hookup', 'Single point']], stamp: 'Pressure tested' }, ['studio.hl', 3], true);
pins['m-bedroom'] = info('studio', 'm-bedroom', 'Bedroom', { kicker: 'Module · Bedroom', title: 'Bedroom Module', body: 'Acoustic-insulated walls, a built-in wardrobe wall, operable triple-pane windows. Upstairs, it seats on steel locating pins over the modules below.', rows: [['Size', `{{preset|${W} × 19′-8″;${W} × 19′-8″;${W} × 35′-5″;${W} × 39′-4″}}`], ['Floor area', '{{preset|265 sq ft;265 sq ft;478 sq ft;531 sq ft}}']] }, ['studio.hl', 4], true);
pins['m-bedroom2'] = info('studio', 'm-bedroom2', 'Bedroom 2', { kicker: 'Module · Bedroom', title: 'Second Bedroom', body: 'A short module over the bath core: a guest room or a study, its wardrobe wall built in, its window over the garden.', rows: [['Size', `${W} × 19′-8″`], ['Floor area', '265 sq ft']] }, ['studio.hl', 5], true);
// Move: the vehicles
pins['mv-truck'] = info('access', 'truck', 'Truck & escort', { kicker: 'Live load', title: 'Flatbed with one pilot car', body: '{{roof|A flat roof rides at the module’s own height.;The gable rides hinged flat on its module and is raised on site.}}', rows: [['W', W], ['H', '{{roof|12′-7″;13′-1″}}'], ['L', '44′-0″ deck'], ['Escorts', '1 pilot car'], ['Loads', '{{preset|2;3;4;5}} trucks']] });
pins['mv-load'] = info('access', 'load', 'Wrapped module', { kicker: 'The load', title: 'Climate-sealed for the road', body: 'Climate-sealed in 7-mil marine shrink wrap — rated for 65 mph highway rain and snow.', stamp: 'DOT road certified' });
// Set: how it connects
const ART = {
  pier: '<svg viewBox="0 0 268 118" fill="none" stroke="#2f2b27" stroke-width="1.2"><path d="M8 70h252" stroke="#8f897e"/><path d="M8 74l6-6M20 74l6-6M32 74l6-6M44 74l6-6M224 74l6-6M236 74l6-6M248 74l6-6" stroke="#8f897e" stroke-width=".8"/><rect x="60" y="18" width="148" height="18" fill="#e6d4b6"/><path d="M60 36h148" /><rect x="112" y="36" width="44" height="8" fill="#5d5a56"/><path d="M118 44v-8M150 44v-8"/><circle cx="122" cy="40" r="1.6" fill="#2f2b27"/><circle cx="146" cy="40" r="1.6" fill="#2f2b27"/><rect x="128" y="44" width="12" height="70" fill="#c9c4ba"/><path d="M118 88c10-6 22-6 32 0M118 100c10-6 22-6 32 0" stroke="#9b4a33" stroke-width="2"/><path d="M134 44v-28" stroke="#9b4a33" stroke-dasharray="2 3"/><text x="262" y="30" text-anchor="end" font-size="9" font-family="Inter, sans-serif" fill="#9b4a33" stroke="none" letter-spacing="1.2">FLOOR RIM</text><text x="164" y="46" font-size="9" font-family="Inter, sans-serif" fill="#9b4a33" stroke="none" letter-spacing="1.2">STEEL SADDLE</text><text x="164" y="96" font-size="9" font-family="Inter, sans-serif" fill="#9b4a33" stroke="none" letter-spacing="1.2">HELIX PLATES</text></svg>',
  seam: '<svg viewBox="0 0 268 118" fill="none" stroke="#2f2b27" stroke-width="1.1"><defs><pattern id="fhw" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v6" stroke="#b99670" stroke-width="1"/></pattern></defs><g><rect x="22" y="12" width="94" height="88" fill="url(#fhw)"><animate attributeName="x" values="22;31;31;22" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/></rect><rect x="22" y="12" width="94" height="88" stroke-width="1.6"><animate attributeName="x" values="22;31;31;22" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/></rect></g><g><rect x="152" y="12" width="94" height="88" fill="url(#fhw)"><animate attributeName="x" values="152;143;143;152" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/></rect><rect x="152" y="12" width="94" height="88" stroke-width="1.6"><animate attributeName="x" values="152;143;143;152" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/></rect></g><g stroke="#9b4a33" stroke-width="1.6" fill="#f6efe2"><ellipse cx="134" cy="38" rx="11" ry="9"><animate attributeName="rx" values="11;6;6;11" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/><animate attributeName="ry" values="9;12;12;9" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/></ellipse><ellipse cx="134" cy="74" rx="11" ry="9"><animate attributeName="rx" values="11;6;6;11" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/><animate attributeName="ry" values="9;12;12;9" keyTimes="0;.45;.8;1" dur="2s" repeatCount="indefinite"/></ellipse></g><g stroke="#9b4a33" stroke-width="1" fill="none"><ellipse cx="134" cy="38" rx="4" ry="3.5"/><ellipse cx="134" cy="74" rx="4" ry="3.5"/></g><path d="M134 4v6M134 102v6" stroke="#9b4a33" stroke-dasharray="2 3"/><text x="134" y="116" font-size="10" font-family="Inter, sans-serif" fill="#9b4a33" stroke="none" letter-spacing="1.2" text-anchor="middle">DOUBLE-BULB GASKET · BOLTS @ 24″</text></svg>',
  umb: '<svg viewBox="0 0 268 118" fill="none" stroke="#2f2b27" stroke-width="1.2"><path d="M8 40h252" stroke="#8f897e"/><rect x="40" y="10" width="190" height="30" fill="#e6d4b6"/><text x="50" y="29" font-size="9" font-family="Inter, sans-serif" fill="#6b645a" stroke="none" letter-spacing="1.2">BATH CORE FLOOR</text><rect x="118" y="44" width="40" height="22" fill="#f2c27a"/><g stroke-width="2.2" stroke-dasharray="6 5"><path d="M126 66v40h-90" stroke="#3f3c39"><animate attributeName="stroke-dashoffset" values="0;-22" dur="1.2s" repeatCount="indefinite"/></path><path d="M138 66v44h0" stroke="#b5734a"><animate attributeName="stroke-dashoffset" values="0;-22" dur="1.2s" repeatCount="indefinite"/></path><path d="M150 66v40h90" stroke="#8f897e"><animate attributeName="stroke-dashoffset" values="0;-22" dur="1.2s" repeatCount="indefinite"/></path></g><text x="40" y="100" font-size="8.5" font-family="Inter, sans-serif" fill="#3f3c39" stroke="none" letter-spacing="1">POWER</text><text x="162" y="100" font-size="8.5" font-family="Inter, sans-serif" fill="#6b645a" stroke="none" letter-spacing="1">WASTE</text><text x="142" y="116" font-size="8.5" font-family="Inter, sans-serif" fill="#b5734a" stroke="none" letter-spacing="1">WATER</text><text x="164" y="58" font-size="8.5" font-family="Inter, sans-serif" fill="#9b4a33" stroke="none" letter-spacing="1.1">MANIFOLD</text></svg>',
};
pins['pin-pier'] = info('site', 'pin-pier', 'Pier', { kicker: 'How it connects · 1', title: 'Helical Pile / Pier Foundation', art: ART.pier, body: 'Minimal excavation. Modules lock onto steel saddles—zero concrete basement curing delays.' }, ['site.hl', 1], true);
pins['pin-seam'] = info('site', 'pin-seam', 'Seam', { kicker: 'How it connects · 2', title: 'Marriage Wall Seam', art: ART.seam, body: 'Engineered structural seam. Bolted every 24″ on center with continuous thermal and acoustic break.' }, ['site.hl', 2], true);
pins['pin-umb'] = info('site', 'pin-umb', 'Umbilical', { kicker: 'How it connects · 3', title: 'Utility Umbilical', art: ART.umb, body: 'One trench, one hookup. Power, water, and waste connect at a single pre-tested manifold.' }, ['site.hl', 3], true);
// Live: your home and the neighbours
pins['y-roof'] = info('village', 'y-roof', 'Solar roof', { kicker: 'Your home', title: 'Solar-Ready Roof', body: 'Pre-wired conduit for 8.4 kW array. Estimated net-zero annual energy offset.' }, ['village.hl', 1]);
pins['y-glass'] = info('village', 'y-glass', 'Glazing', { kicker: 'Your home', title: 'Triple-Pane Low-E', body: 'Passive solar gain in winter, automated exterior shading ready for summer.' }, ['village.hl', 2]);
pins['y-deck'] = info('village', 'y-deck', 'Deck', { kicker: 'Your home', title: 'Modular Cedar Deck', body: 'Ships flat-packed on the final truck and bolts directly to the floor chassis.' }, ['village.hl', 3]);
// the neighbours as parts/village's HOUSES have them: [home, cladding, roof]; their names and set times
const NEIGHBOURS: [string, number, number, number, string?][] = [
  ['The Okafor House', 2, 1, 0, '7 hrs'], ['The Miller Residence', 1, 2, 1, '6.5 hrs'], ['The Lindqvist House', 3, 0, 0, '8 hrs'],
  ['Hartley Cabin', 0, 2, 1, '4 hrs'], ['The Reyes Cabin', 0, 3, 1, '4.5 hrs'], ['The Brennan House', 1, 0, 0, '6 hrs'],
];
NEIGHBOURS.forEach(([name, h, c, r], i) => {
  const mods = [2, 3, 4, 5][h];
  pins[`nb-${i + 1}`] = info('village', `n-${i + 1}`, '', { kicker: 'Completed home', title: name, body: `${mods} Modules, ${ROOFS[r]} Roof, ${['Signature Mix', 'Birch', 'Sage', 'Charcoal'][c]} Cladding · Set in one day`, rows: [['Home', `The ${HOMES[h]}`], ['Crane picks', `${mods} × 18 min`], ['Floor area', `${[796, 1061, 1539, 1857][h].toLocaleString('en-US')} sq ft`]], actions: [{ label: 'Load this config', set: { preset: HOMES[h], clad: CLADS[c], roof: ROOFS[r] } }] }, ['village.hl', 11 + i]);
});

// ---- the steps
const card = (title: string, lead: string, body: string) => ({ title, body: `**${lead}** ${body}` });
const reset = { hour: '08:00', dusk: 'Day', gap: 'Closed', bay: 'Line' };
const BUILD_SW = { label: 'Build', items: [{ label: 'The line', go: 'build' }, ...STATIONS.map((n, i) => ({ label: `0${i + 1} ${n}`, go: `build-${i + 1}` })), { label: 'A wall', go: 'build-wall' }] };
const INSPECT = [
  { title: 'Engineered Structural Chassis', body: 'Precision-milled LVL timber frame with R-42 closed-cell underbelly insulation and pre-routed radiant loops. Built on laser-leveled steel jigs.', stamp: 'Laser tolerance ±1/16″', saved: { ours: '2 days', theirs: '3 wks', k: 2 / 21 } },
  { title: 'Airtight Panelized Envelope', body: 'CNC-cut wall cassettes craned onto the chassis indoors. Triple-pane glazing installed before the home ever sees rain.', stamp: '0.6 ACH50 · Passive spec', saved: { ours: '3 days', theirs: '5 wks', k: 3 / 35 } },
  { title: 'Plug-and-Play Mechanicals', body: 'Electrical, plumbing, and ERV fresh-air ductwork run in open bays, pressure-tested, and documented before walls close.', stamp: '100% pressure tested', saved: { ours: '4 days', theirs: '6 wks', k: 4 / 42 } },
  { title: 'Ventilated Rainscreen ({{clad}})', body: 'Factory-finished siding mounted over a ¾″ drainage cavity. Zero on-site scaffolding or weather delays.', stamp: 'Moisture-sealed', saved: { ours: '3 days', theirs: '4 wks', k: 3 / 28 } },
  { title: 'Transit-Ready Weather Shield', body: 'Each module is heat-shrunk in UV-stabilized marine wrap and bolted to a custom steel transport cradle.', stamp: 'DOT road certified', rows: [['Prep', '1 day'], ['Your home', '{{preset|2;3;4;5}} loads, in set order']] },
];
const stations = STATIONS.map((n, i) => ({
  id: `build-${i + 1}`, layout: 'lab', controls: ['xray'], set: { ...reset, bay: `0${i + 1}` }, switcher: BUILD_SW,
  inspector: { kicker: `Station 0${i + 1} · ${n}`, ...INSPECT[i], ...(i > 0 && { prev: { label: `← 0${i} ${STATIONS[i - 1]}`, go: `build-${i}` } }), next: i < 4 ? { label: `0${i + 2} ${STATIONS[i + 1]} →`, go: `build-${i + 2}` } : { label: '03 Move →', go: 'move' } },
}));
const MOVE_INSPECT = [
  { kicker: 'Site access · Open lot', title: 'Direct Highway to Pad', body: 'Standard flatbed backs straight to the crane pad. Zero transfer staging required.', rows: [['Loads', '{{preset|2;3;4;5}} trucks · 1 pilot car each'], ['Est. delivery', 'Included in base']] },
  { kicker: 'Site access · Wooded / narrow', title: 'Tight Country Lanes', body: 'Modules ship at 13′-6″ max width to clear 14′-0″ tree canopies and tight driveway turns without clearing mature trees.', rows: [['Loads', '{{preset|2;3;4;5}} trucks · 1 pilot car each'], ['Est. delivery', '+$3,400 a load']] },
  { kicker: 'Site access · Steep / sloped', title: 'Off-Road Staging Transfer', body: 'Flatbeds stage at the nearest paved pullout; a tracked, self-propelled transporter walks each module up grades up to 12%.', rows: [['Loads', '{{preset|2;3;4;5}} transfers'], ['Est. delivery', '+$6,800 a load']] },
  { kicker: 'Site access · Low bridge', title: 'Standard DOT Envelope', body: 'Splitting the home into {{preset|2;3;4;5}} independent modules keeps every load under standard highway bridge heights—no utility line lifts required.', rows: [['Load height', '{{roof|12′-7″;13′-1″}}'], ['Est. delivery', '+$1,500 a load']] },
];
const MARKS = [
  { stop: '08:00', label: 'Rigged', title: 'Crane Rigged & Pad Verified', text: '120-ton mobile crane positioned on temporary steel mats. Laser-checked foundation piers ready for first pick. {{site|Open lot: each flatbed runs straight to the pad.;Wooded lane: flatbeds reach the pad under a 14′-0″ canopy.;Steep site: modules arrive on the tracked transporter at the transfer apron.;Low bridge: standard DOT loads, no detours.}}' },
  { stop: '09:30', label: 'Core set', title: 'Core Modules Set', text: 'Living and Bath Core modules flown in sequence (18 minutes per pick). Guided onto steel locating pins.' },
  { stop: '11:45', label: 'Bolt-up', title: 'Structural Bolt-Up', text: 'Crew torques inter-module steel tie plates and compresses structural acoustic gaskets.' },
  { stop: '13:30', label: 'Sealed', title: 'Roof & Weather Seal', text: '{{roof|Flat roof seams locked, EPDM seam membranes heat-welded;Gable raised on its hinges, ridge cap locked and sealed}}. Home is 100% weather-tight.' },
  { stop: '15:30', label: 'Hookup', title: 'Utility Manifold Hookup', text: 'Single-point water, power, and sewer umbilical connected beneath the Bath Core. Ready for final finish.' },
];
const R = (stops: number[]) => ({ knob: 'xray', stops });
const steps = [
  { id: 'hero', layout: 'lab', set: { ...reset, hour: '12:30' }, flight: 1.5,
    opening: { kicker: 'Fieldhouse Homes', title: 'A home,\nfrom drawing\nto doorstep.', body: 'Designed with you, built in our factory,\nset by crane in a day.', primary: { label: 'Explore how it’s made', go: 'overview' }, secondary: { label: 'Take Guided Tour', id: 'tour' } } },
  { id: 'overview', layout: 'lab', set: { ...reset }, pins: STAGES.map(([id]) => `st-${id}`) },
  { id: 'design', layout: 'lab', controls: ['preset', 'clad', 'roof', 'road'], counters: true, set: { ...reset }, pins: ['next-build', 'm-living', 'm-kitchen', 'm-bath', 'm-bedroom', 'm-bedroom2'],
    card: card('01 · Design', 'Start with your footprint.', 'Click any module to inspect its specs, or switch roof pitch and cladding to update the entire sheet.'),
    handles: [{ knob: 'explode', on: 'studio', from: 'ex-a', to: 'ex-b', label: 'Explode', side: 1, titleEnd: true }],
    callouts: [{ on: 'studio', anchor: 'road', text: '14′-0″ wide · 13′-6″ under bridges', at: [1100, 285], knob: 'road', stops: [1] }] },
  { id: 'build', layout: 'lab', controls: ['xray'], set: { ...reset }, pins: ['next-move', 'bay-1', 'bay-2', 'bay-3', 'bay-4', 'bay-5', 'open-wall'],
    card: card('02 · Build', 'Built indoors in five laser-leveled stations.', 'Click any bay—or toggle X-ray mode—to see inside the walls.') },
  ...stations,
  { id: 'build-wall', layout: 'lab', controls: ['xray'], set: { ...reset, xray: 'MEP & insulation' }, switcher: BUILD_SW,
    card: card('02 · Build — a wall section', 'Every layer, made in a day.', 'Each wall leaves its station finished. Switch the X-ray to MEP & insulation to read each layer’s R-value.'),
    callouts: [
      { on: 'factory', anchor: 'cladding', text: 'Wall assembly · 4 layers · R-29', at: [1000, 230], ...R([0]) },
      { on: 'factory', anchor: 'frame', text: 'Frame', at: [1000, 167], hl: ['factory.hl', 14], ...R([1]) }, { on: 'factory', anchor: 'utilities', text: 'Services', at: [1000, 203], hl: ['factory.hl', 13], ...R([1]) }, { on: 'factory', anchor: 'insulation', text: 'Insulation', at: [1000, 260], hl: ['factory.hl', 12], ...R([1]) }, { on: 'factory', anchor: 'cladding', text: 'Cladding', at: [1000, 292], hl: ['factory.hl', 11], ...R([1]) },
      { on: 'factory', anchor: 'frame', text: '2×6 LVL studs @ 24″ o.c.', at: [1000, 167], hl: ['factory.hl', 14], ...R([2]) }, { on: 'factory', anchor: 'utilities', text: 'Service cavity · R-6 board', at: [1000, 203], hl: ['factory.hl', 13], ...R([2]) }, { on: 'factory', anchor: 'insulation', text: 'Mineral wool batts · R-23', at: [1000, 260], hl: ['factory.hl', 12], ...R([2]) }, { on: 'factory', anchor: 'cladding', text: 'Rainscreen · ¾″ cavity · wall R-29', at: [1000, 292], hl: ['factory.hl', 11], ...R([2]) },
    ] },
  { id: 'move', layout: 'lab', controls: ['site'], set: { ...reset }, pins: ['next-set', 'mv-truck', 'mv-load'],
    card: card('03 · Move', 'Engineered for real country roads.', 'Test four site conditions to see how modules clear narrow lanes, slopes, and bridges.'),
    inspector: { knob: 'site', each: MOVE_INSPECT } },
  { id: 'set', layout: 'lab', set: { dusk: 'Day', gap: 'Closed', hour: '08:00', bay: 'Line' }, idle: 'day', pins: ['next-live', 'open-joint', 'pin-pier', 'pin-seam', 'pin-umb'],
    card: card('04 · Set', 'Set in one day.', 'Scrub the day from 08:00 to 16:00, or jump to a milestone. Then open a pin to see how it connects.'),
    handles: [{ knob: 'hour', on: 'site', from: 'day-a', to: 'day-b', label: 'Crane day', now: 'day-now', every: 4, marks: MARKS }],
    callouts: [{ on: 'site', anchor: 'crane', text: '120-ton mobile crane · steel mats', at: [1060, 150] }] },
  { id: 'set-joint', layout: 'lab', set: { hour: '16:00', dusk: 'Day', gap: 'Open', bay: 'Line' }, switcher: { label: 'Set', items: [{ label: 'Crane day', go: 'set' }, { label: 'A joint', go: 'set-joint' }] },
    card: card('04 · Set — a joint', 'Bolted, sealed, connected.', 'Where one module sits on another: steel plates and bolts, a gasket against the weather, the services coupled through.'),
    handles: [{ knob: 'gap', on: 'site', from: 'gap-a', to: 'gap-b', label: 'Lift', side: -1, titleEnd: true }],
    callouts: old.steps.find((s: { id: string }) => s.id === 'set-joint').callouts },
  { id: 'live', layout: 'lab', controls: ['dusk'], set: { hour: '12:30', gap: 'Closed', bay: 'Line' }, pins: ['y-roof', 'y-glass', 'y-deck', 'nb-1', 'nb-2', 'nb-3', 'nb-4', 'nb-5', 'nb-6'],
    card: card('05 · Live', 'Your home, among neighbors.', 'Switch to Evening to see the home glow, or click neighboring Fieldhouses to explore real configurations.'),
    callouts: [{ on: 'village', anchor: 'yours', text: 'Your home', at: [722, 262], hl: ['village.hl', 2] }] },
];

const lesson = {
  ...old,
  flight: [.6, .8],
  drafting: { ...old.drafting, stamp: { text: 'CAD · Scale 1:50', knob: 'bp' }, sound: true, night: 'dusk' },
  nav: [{ label: '00 Sheet', go: 'overview', match: 'overview' }, ...STAGES.map(([id, n, name]) => ({ label: `${n} ${name}`, go: id, match: id }))],
  knobs, pins, counters, steps: steps.map(s => ({ ...s, move: STEP })),
  moves: {
    day: { drives: ['site.auto'], keys: [[0, 1], [64, 2]], loop: true },
    morning: { drives: ['site.auto'], keys: [[0, 1], [9, 1.5]], hold: true },
    afternoon: { drives: ['site.auto'], keys: [[0, 1.5], [8, 2]], hold: true },
    clock: { drives: ['sheet.clock', 'studio.clock', 'factory.clock', 'access.clock', 'village.clock'], keys: [[0, 0], [600, 1]], loop: true },
  },
  tour: [
    { step: 'overview', hold: 6, title: 'Overview', text: 'Five steps from blank lot to lit windows. Follow the tour, or click any blueprint detail to inspect how it’s built.' },
    { step: 'design', hold: 8, set: { preset: 'Family', explode: 'Roofs off' }, spot: 'm-bath', title: 'Design', text: 'Start with your footprint. Click any module to inspect its specs, or switch roof pitch and cladding to update the entire sheet.' },
    { step: 'build', hold: 8, set: { xray: 'Framing' }, title: 'Build', text: 'Built indoors in five laser-leveled stations. Click any bay—or toggle X-ray mode—to see inside the walls.' },
    { step: 'move', hold: 9, set: { xray: 'Finished', site: 'Wooded / narrow' }, title: 'Move', text: 'Engineered for real country roads. Test four site conditions to see how modules clear narrow lanes, slopes, and bridges.' },
    { step: 'set', hold: 10, set: { hour: '08:00' }, play: 'morning', title: 'Set · morning', text: '08:00 to 12:00: Modules fly off the flatbed onto steel piers—18 minutes per pick, zero concrete curing delays.' },
    { step: 'set', hold: 9, play: 'afternoon', title: 'Set · sealed', text: 'By 16:00, the roof is locked, seams are gasket-sealed, and utilities connect at a single plug-and-play manifold.' },
    { step: 'live', hold: 8, set: { dusk: 'Evening' }, title: 'Live', text: 'Switch to Evening to see the home glow, or click neighboring Fieldhouses to explore real configurations.' },
    { step: 'live', hold: 5, quote: true, title: 'Price', text: 'Your selections are already calculated. Open the estimate drawer to lock in your spec and request a site feasibility check.' },
  ],
  quote: {
    title: 'Price a home', intro: 'Your selections are already priced. Lock in your spec and request a site feasibility check.',
    desks: [{ name: 'site feasibility team', match: [''] }],
    cargo: HOMES, volumes: ['Within 6 months', 'This year', 'Next year', 'Just looking'],
    labels: { company: '', email: 'Email', origin: 'Your plot (town, state)', destination: '', cargo: 'Home', volume: 'Move in', send: 'Request a check from the', reply: 'A home advisor replies within one business day with your site feasibility check, your spec and estimate attached.', originAsk: 'Where is your plot?', cargoKey: 'home' },
    knobs: { home: 'preset', cladding: 'clad', roof: 'roof', site: 'site' },
    estimate: {
      title: 'Your configuration',
      rows: [
        { label: 'Layout', text: 'The {{preset}} · {{preset|796;1,061;1,539;1,857}} sq ft', cost: { knobs: ['preset'], values: BASE.map(b => b * 1000) } },
        { label: 'Roof & cladding', text: '{{roof}} roof · {{clad}}', plus: true, cost: { knobs: ['clad', 'roof'], values: RC } },
        { label: 'Site delivery', text: '{{site}}', est: true, cost: { knobs: ['site', 'preset'], values: [[0, 0, 0, 0], [6800, 10200, 13600, 17000], [13600, 20400, 27200, 34000], [3000, 4500, 6000, 7500]] } },
        { label: 'One-day crane set', text: 'Crane, crew and rigging' },
      ],
      total: { label: 'Estimated turnkey total', spread: [1, 1.09], note: 'Excludes local site prep & utility trenching' },
    },
  },
};
await writeFile(path.join(DIR, 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`laid out: ${ORDER.length} steps, ${Object.keys(pins).length} pins, ${Object.keys(knobs).length} knobs`);
