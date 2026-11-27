// Lays out the East Coast network board (showcases/logistics/PLAN.md) from geo.ts: the network part's geography (its
// GEO block), the take's nodes and camera moves, and lesson.json (the explore mode's steps, knobs, counters, pins and
// journey). Run while building it: node --import tsx showcases/logistics/stage.ts. Once the board is tuned by hand,
// edit its files directly.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as G from './geo.ts';
import { HUB_PARTS, FOLLOW_STEPS, SHIP, followTake, placeXZ, hubView, type Clip } from './follow.ts';

const BOARD = path.join(process.cwd(), 'storyboards/motion/east-coast-network');
const file = (...a: string[]) => path.join(BOARD, ...a);
const r1 = (v: number) => Math.round(v * 10) / 10;

// ---- the geography, projected ----
const hubs = Object.fromEntries(Object.entries(G.HUBS).map(([id, h]) => [id, { ...h, xz: G.project(h.at) }]));
const GEO = {
  sea: G.line(G.SEA), islands: G.ISLANDS.map(G.line), roads: Object.fromEntries(Object.entries(G.ROADS).map(([k, v]) => [k, G.line(v)])),
  hubs: Object.fromEntries(Object.entries(hubs).map(([id, h]) => [id, { at: h.xz, open: h.open, port: !!h.port, inside: !!h.inside }])),
  routes: G.ROUTES.map(r => ({ id: r.id, pts: G.line(r.pts), open: r.open, cargo: r.cargo, trucks: r.trucks })),
  lanes: G.LANES.map(l => ({ port: l.port, pts: G.line(l.pts) })),
  follow: Object.values(G.FOLLOW).map(G.line),
  busy: G.BUSY,
  rivers: G.RIVERS.map(G.line), borders: G.BORDERS.map(G.line),
  lesser: lesserRoads(), shields: G.SHIELDS.map(([n, ll]) => [n, G.project(ll)]),
};

/** The lesser roads: each town joined to its nearest three within 130 km, never across water, each a little bent. */
function lesserRoads(): [number, number][][] {
  let a = 1126;
  const rnd = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const sea = G.line(G.SEA);
  const inSea = ([x, z]: [number, number]) => { let c = false; for (let i = 0, j = sea.length - 1; i < sea.length; j = i++) { const [xi, zi] = sea[i], [xj, zj] = sea[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const real = G.TOWNS.map(G.project), towns = [...real];
  // country towns between the real ones, on land, so the web is as close as a road atlas's
  for (let n = 0; towns.length < real.length + 420 && n < 6000; n++) { const p = G.project([29.6 + rnd() * 13.4, -85 + rnd() * 14.3]); if (!inSea(p) && !towns.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 230)) towns.push([Math.round(p[0]), Math.round(p[1])]); }
  const seen = new Set<string>(), out: [number, number][][] = [];
  towns.forEach((p, i) => {
    const near = towns.map((q, j) => [j, Math.hypot(q[0] - p[0], q[1] - p[1])] as [number, number]).filter(([j, d]) => j !== i && d < 700).sort((x, y) => x[1] - y[1]).slice(0, 3);
    for (const [j] of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const q = towns[j];
      if ([.2, .4, .5, .6, .8].some(k => inSea([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]))) continue;
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), b = (rnd() - .5) * .12 * L, m: [number, number] = [(p[0] + q[0]) / 2 - (q[1] - p[1]) / L * b, (p[1] + q[1]) / 2 + (q[0] - p[0]) / L * b];
      out.push([p, m, q].map(([x, z]) => [Math.round(x), Math.round(z)] as [number, number]));
    }
  });
  return out;
}

/** The land's decorations, made the same each run: mountains along the ridges, the cities' blocks, clumps of forest. */
function decorations() {
  let a = 20261126;
  const rnd = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const sea = G.line(G.SEA);
  const inSea = ([x, z]: [number, number]) => { let c = false; for (let i = 0, j = sea.length - 1; i < sea.length; j = i++) { const [xi, zi] = sea[i], [xj, zj] = sea[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const hubXZ = Object.values(G.HUBS).map(h => G.project(h.at)), cityXZ = G.CITIES.map(c => G.project(c.at));
  const near = (p: [number, number], pts: [number, number][], d: number) => pts.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < d);
  const mountains: [number, number, number, number, number][] = [];
  for (const ridge of G.RIDGES.map(G.line)) for (let i = 1; i < ridge.length; i++) {
    const [x0, z0] = ridge[i - 1], [x1, z1] = ridge[i], len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
    for (let d = 0; d < len; d += 230 + rnd() * 90) {
      const k = d / len, off = (rnd() - .5) * 220, p: [number, number] = [x0 + (x1 - x0) * k + nx * off, z0 + (z1 - z0) * k + nz * off];
      if (inSea(p) || near(p, hubXZ, 260)) continue;
      mountains.push([Math.round(p[0]), Math.round(p[1]), Math.round(120 + rnd() * 90), Math.round(150 + rnd() * 170), Math.round(rnd() * 90)]);
    }
  }
  const blocks: [number, number, number, number, number][] = [];
  G.CITIES.forEach((c, ci) => {
    const [cx, cz] = cityXZ[ci];
    for (let i = 0; i < c.n; i++) {
      const r = Math.sqrt(rnd()) * c.r, an = rnd() * Math.PI * 2, x = cx + Math.cos(an) * r, z = cz + Math.sin(an) * r, f = 1 - r / c.r;
      if (inSea([x, z])) continue;
      blocks.push([Math.round(x), Math.round(z), Math.round(34 + rnd() * 26), Math.round(34 + rnd() * 26), Math.round(30 + c.tall * Math.pow(f, 1.6) * (.6 + rnd() * .4))]);
    }
  });
  const trees: [number, number, number][] = [];
  for (let n = 0; n < 60; n++) {
    const c = G.project([31.6 + rnd() * 11, -84.6 + rnd() * 13.5]);
    if (inSea(c) || near(c, hubXZ, 300) || near(c, cityXZ, 260)) continue;
    const k = 6 + Math.floor(rnd() * 8);
    for (let i = 0; i < k; i++) {
      const p: [number, number] = [c[0] + (rnd() - .5) * 170, c[1] + (rnd() - .5) * 170];
      if (!inSea(p) && !near(p, hubXZ, 220)) trees.push([Math.round(p[0]), Math.round(p[1]), Math.round(28 + rnd() * 16)]);
    }
  }
  return { mountains, blocks, trees };
}
const net = await readFile(file('parts/network/network.js'), 'utf8');
const ship = await readFile(file('parts/shipment/shipment.js'), 'utf8');
await writeFile(file('parts/shipment/shipment.js'), ship.replace(/\/\*SHIP\*\/[\s\S]*?\/\*\/SHIP\*\//, `/*SHIP*/${JSON.stringify(SHIP)}/*/SHIP*/`));
await writeFile(file('parts/network/network.js'), net.replace(/\/\*GEO\*\/[\s\S]*?\/\*\/GEO\*\//, `/*GEO*/${JSON.stringify(GEO)}/*/GEO*/`));

// ---- the camera: orthographic at yaw 45, pitch 30; a view is its target and how many units it shows top to bottom ----
const YAW = 45, PITCH = 30, VIEW: [number, number] = [912, 492];
type View = { x: number; z: number; o: number };
const orbit = (v: View) => [r1(v.x), 1, r1(v.z), YAW, PITCH, 400, 30, r1(v.o)];
const scr = (x: number, z: number) => [.7071 * (x - z), .3536 * (x + z)];
const ground = (sx: number, sy: number) => { const a = sx / .7071, b = sy / .3536; return { x: (a + b) / 2, z: (b - a) / 2 }; };
/** The view that fits these places into a region of the picture (px), leaving the rest to the interface. */
function fit(pts: [number, number][], [L, T, R, Bm]: [number, number, number, number]): View {
  const s = pts.map(([x, z]) => scr(x, z)), xs = s.map(p => p[0]), ys = s.map(p => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), ppm = Math.min((R - L) / w, (Bm - T) / h);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2 - ((L + R) / 2 - VIEW[0] / 2) / ppm, cy = (Math.max(...ys) + Math.min(...ys)) / 2 - ((T + Bm) / 2 - VIEW[1] / 2) / ppm;
  return { ...ground(cx, cy), o: VIEW[1] / ppm };
}
const HOME = fit(Object.entries(hubs).filter(([id]) => id !== 'atlanta').map(([, h]) => h.xz), [250, 56, 890, 400]);
/** The journey's end: the whole map left of the journey's panel. */
const DONE = fit(Object.values(hubs).map(h => h.xz), [30, 40, 570, 460]);
/** Keys of a move from one view to another, as the player's flights go: zooming in, across first; out, up first. */
function move(a: View, b: View, n = 9): [number, number[], string?][] {
  const keys: [number, number[], string?][] = [], la = Math.log(a.o), lb = Math.log(b.o), sm = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), e = sm(f), w = lb < la ? sm(f / .6) : sm((f - .4) / .6);
    keys.push([Math.round(f * 1000) / 1000, orbit({ x: a.x + (b.x - a.x) * w, z: a.z + (b.z - a.z) * w, o: Math.exp(la + (lb - la) * e) }), ...(i ? ['linear'] : [])] as [number, number[], string?]);
  }
  return keys;
}

// ---- the steps: the map, the hubs one can look inside, the journey ----
type StepOut = Record<string, unknown> & { id: string; move: number };
const hubSteps = Object.keys(HUB_PARTS).filter(id => G.HUBS[id]?.inside);
const CARD: Record<string, { title: string; rows: [string, string][]; body?: string }> = {
  savannah: { title: 'Port of Savannah', rows: [['Containers a week', '1,850'], ['Ship to road', '3 h 10 min'], ['Lanes', 'Charlotte · Atlanta']], body: 'Containers come off the ship and onto our chassis at the quay, straight out through the gate to I-95.' },
  charleston: { title: 'Port of Charleston', rows: [['Containers a week', '960'], ['Lanes', 'Charlotte'], ['Since', 'January']] },
  atlanta: { title: 'Atlanta', rows: [['Shipments a week', '1,120'], ['Lanes', 'Savannah · Charlotte'], ['Since', 'January']] },
  charlotte: { title: 'Charlotte cross-dock', rows: [['Doors', '28'], ['Average dwell', '47 min'], ['Trailers a day', '310']], body: 'Freight comes in on one side and goes out on the other, sorted by where it is going next. Nothing is stored.' },
  norfolk: { title: 'Port of Virginia, Norfolk', rows: [['Containers a week', '720'], ['Lanes', 'Richmond'], ['Since', 'March']] },
  richmond: { title: 'Richmond relay', rows: [['Driver changes a day', '64'], ['On I-95 since', 'May'], ['Hours rested', '10 per driver']] },
  baltimore: { title: 'Port of Baltimore', rows: [['Vehicles a week', '2,400'], ['Lanes', 'Harrisburg'], ['Since', 'July']] },
  harrisburg: { title: 'Harrisburg', rows: [['Shipments a week', '540'], ['Lanes', 'Baltimore · Newark'], ['Since', 'July']] },
  newark: { title: 'Newark distribution centre', rows: [['Vans out a day', '180'], ['Sort time', '1 h 05 min'], ['Since', 'May']], body: 'Trailers from the south are sorted onto vans for New York, every van loaded in the order of its stops.' },
  brooklyn: { title: 'Brooklyn delivery', rows: [['Stops a day', '420'], ['Delivered first try', '97.8%'], ['Since', 'May']], body: 'The last mile: vans out of Newark at dawn, through the Verrazzano, to shops and cafés by midday.' },
  boston: { title: 'Boston', rows: [['Shipments a week', '830'], ['Lanes', 'Newark'], ['Since', 'September']] },
};
// where each map label sits from its tower (px): away from its neighbours
const LABEL: Record<string, [number, number]> = { newark: [-14, -30], brooklyn: [16, 10], baltimore: [-14, -20], harrisburg: [-14, -22], richmond: [-14, -22], norfolk: [16, -6], charleston: [14, 18], savannah: [-14, -6], atlanta: [-14, -20], charlotte: [16, -22], boston: [16, -18] };
const pins: Record<string, unknown> = {};
for (const [id, h] of Object.entries(hubs)) {
  const c = CARD[id];
  pins[`hub-${id}`] = { on: 'network', anchor: id, text: h.name, look: 'place', offset: LABEL[id] ?? [16, -10], ...(c && { card: { title: c.title, rows: c.rows, ...(c.body && { body: c.body }), ...(hubSteps.includes(id) && { button: { label: 'Look inside', go: id } }) } }) };
}
if (FOLLOW_STEPS.length) pins['follow'] = { on: 'shipment', anchor: 'marker', text: 'Follow VF-48213', look: 'amber', offset: [26, -46], card: { title: 'Shipment VF-48213', body: 'Coffee equipment in a 40 ft container, from the Port of Savannah to a café in Brooklyn.', button: { label: 'Follow VF-48213', go: FOLLOW_STEPS[0].id, tone: 'amber' } } };
for (const [id, hp] of Object.entries(HUB_PARTS)) for (const [pid, p] of Object.entries(hp.pins ?? {})) pins[`${id}-${pid}`] = { on: id, ...p };
G.SHIELDS.forEach(([n], i) => { pins[`shield-${i}`] = { on: 'network', anchor: `shield-${i}`, text: n, look: 'shield' }; });

const steps: StepOut[] = [
  { id: 'map', title: 'Varden Freight · East Coast network', move: 1.8, layout: 'lab', controls: ['month', 'cargo'], counters: true, pins: [...G.SHIELDS.map((_, i) => `shield-${i}`), ...Object.keys(hubs).map(id => `hub-${id}`), ...(FOLLOW_STEPS.length ? ['follow'] : [])] },
  ...hubSteps.map(id => ({ id, title: CARD[id].title, move: 1.6, layout: 'lab', card: { title: CARD[id].title, ...(CARD[id].body && { body: CARD[id].body }) }, facts: CARD[id].rows, pins: Object.keys(HUB_PARTS[id].pins ?? {}).map(p => `${id}-${p}`) })),
  ...FOLLOW_STEPS,
];

// ---- the take: the nodes, and the camera's move into each step ----
const take = JSON.parse(await readFile(file('takes/network@lesson/take.json'), 'utf8'));
take.instances = [
  { id: 'camera', type: 'camera', about: 'One orthographic camera at the same isometric angle throughout (yaw 45, pitch 30): only where it looks and how much it shows change.', at: { x: 0, y: 0, z: 0 }, params: { orbit: orbit(HOME) } },
  { id: 'network', type: 'network', about: 'The coast, the interstates, the carrier\'s routes, hub towers, trucks and ships.', at: { x: 0, y: 0, z: 0 }, params: {} },
  ...Object.entries(HUB_PARTS).map(([id, hp]) => ({ id, type: hp.type, about: hp.about, at: { x: r1(placeXZ(id)[0] + hp.origin[0]), y: 1, z: r1(placeXZ(id)[1] + hp.origin[1]), ...(hp.turn && { rot: hp.turn }) }, params: {} })),
  { id: 'shipment', type: 'shipment', about: 'The followed shipment VF-48213: its vehicles on their ways, its marker on the map.', at: { x: 0, y: 1, z: 0 }, params: {} },
];
const clips: Clip[] = [];
let t = 0;
const starts: Record<string, number> = {};
for (const s of steps) { starts[s.id] = Math.round(t * 1000) / 1000; t += s.move; }
const camClip = (id: string, keys: [number, number[], string?][], len: number): Clip => ({ id: `cam-${id}`, target: 'camera', verb: 'keys', channel: 'orbit', keys, start: { at: starts[id] }, length: len, by: 'hand' });
// each scene's camera starts where the step before it rests (a step rests where the next scene begins, so the two must
// agree there), and ends on its own view
clips.push(camClip('map', move({ ...HOME, o: HOME.o * 1.35 }, HOME), 1.8));
let before = HOME;
for (const id of hubSteps) { clips.push(camClip(id, move(before, hubView(id)), 1.6)); before = hubView(id); }
clips.push(...followTake({ starts, hubs: Object.fromEntries(Object.entries(hubs).map(([id, h]) => [id, h.xz])), home: HOME, done: DONE, before, orbit, hubView, move, camClip }));
take.length = Math.round(t * 1000) / 1000;
// the clips as the studio keeps a take of many scenes: a file a scene, each clip in the scene its start falls in (times
// stay the take's own); the folder cleared of what an earlier run left
const sceneFiles = steps.map((st, i) => ({ scene: st.id, at: starts[st.id], file: `clips/${String(i + 1).padStart(2, '0')}-${st.id}.jsonl` }));
take.scene = steps[0].id; take.span = steps.map(st => st.id); take.clips = { $scenes: sceneFiles };
const clipDir = file('takes/network@lesson/clips');
await mkdir(clipDir, { recursive: true });
for (const f of await readdir(clipDir)) if (f.endsWith('.jsonl')) await rm(path.join(clipDir, f));
await rm(file('takes/network@lesson/clips.jsonl'), { force: true });
const startOf = (cl: Clip) => ((cl.start as { at?: number })?.at ?? 0);
for (let i = 0; i < sceneFiles.length; i++) {
  const from = sceneFiles[i].at, to = sceneFiles[i + 1]?.at ?? Infinity, mine = clips.filter(cl => startOf(cl) >= from - 1e-6 && startOf(cl) < to - 1e-6);
  await writeFile(path.join(BOARD, 'takes/network@lesson', sceneFiles[i].file), mine.map(cl => JSON.stringify(cl)).join('\n') + (mine.length ? '\n' : ''));
}
await writeFile(file('takes/network@lesson/take.json'), '{\n' + Object.entries(take).map(([k, v]) => ` ${JSON.stringify(k)}: ` + (k === 'instances' ? '[\n  ' + (v as unknown[]).map(x => JSON.stringify(x)).join(',\n  ') + '\n ]' : JSON.stringify(v))).join(',\n') + '\n}\n');

// ---- the lesson: an explore piece ----
const months = G.MONTHS.length, cargos = G.CARGO.length;
const table = (f: (m: number, c: number) => number | null) => Array.from({ length: months }, (_, m) => Array.from({ length: cargos }, (_, c) => f(m, c)));
const shipped = (m: number, c: number) => Math.round(G.SHIPPED[m] * G.SHARE(c, m) / 10) * 10;
const lesson = {
  take: 'network@lesson', mode: 'explore', home: 'map', brand: 'Varden Freight', sound: 'off',
  knobs: {
    month: { label: 'Month', stops: G.MONTHS, notes: G.MONTH_NAMES.map(n => `Through ${n}`), drives: ['network.month'], start: 'Dec', style: 'timeline', playMs: 650, ms: 260 },
    cargo: { label: 'Cargo filter', stops: G.CARGO, notes: ['All cargo', 'Containers', 'Chilled', 'Vehicles'], drives: ['network.cargo'], start: 'All', style: 'chips', ms: 200, at: 'counters' },
  },
  // the map's traffic, and the stops' own life while one rests on them (the container swaying from the crane,
  // forklifts at work, cars on I-95 and the bridge, people walking): one clock, 140 s round
  moves: { traffic: { drives: ['network.clock', 'savannah.clock', 'charlotte.clock', 'richmond.clock', 'bridge.clock', 'newark.clock', 'brooklyn.clock'], keys: [[0, 0], [140, 1]], loop: true } },
  ambient: ['traffic'],
  counters: [
    { label: 'Shipments delivered', knobs: ['month', 'cargo'], values: table(shipped) },
    { label: 'On time', knobs: ['month', 'cargo'], unit: '%', decimals: 1, values: table((m, c) => shipped(m, c) ? Math.round((G.ON_TIME[m] + [0, -.3, .4, -.6][c]) * 10) / 10 : null) },
    { label: 'Miles driven', knobs: ['month', 'cargo'], millions: true, decimals: 1, values: table((m, c) => Math.round(shipped(m, c) * G.MILES_PER_SHIPMENT)) },
  ],
  tracks: { follow: { title: 'Savannah to Brooklyn', ref: 'Shipment VF-48213', stops: FOLLOW_STEPS.map(s => ({ step: s.id, place: s.place, time: s.time, note: s.note })) } },
  pins,
  theme: { canvas: '#EEF0F8', surface: '#FFFFFF', subtle: '#F4F5FB', border: '#C9CFEA', ink: '#14286B', ink2: '#4A5A93', teal: '#1446C8', 'teal-strong': '#0C3CCC', 'teal-soft': '#DCE3F7', blue: '#1446C8', amber: '#E8A840', coral: '#D9604F', mint: '#2E8F6E', 'mint-soft': '#DDF0E8' },
  steps: steps.map(({ place: _p, time: _t, note: _n, ...s }) => s),
};
await writeFile(file('lesson.json'), JSON.stringify(lesson, null, 1) + '\n');
console.log(`home view ${JSON.stringify(orbit(HOME))}; ${steps.length} steps, take ${take.length} s; ${clips.length} clips`);
