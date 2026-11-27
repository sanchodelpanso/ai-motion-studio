// Lays out the Varden Freight v2 board (showcases/logistics/PLAN-v2.md): the parts' data (each part's D block), the
// take (a scene per step: the camera's view at each, the case studies' legs with their shipment moving), and lesson.json
// (the steps, their dossiers, pins and callouts, the stories, the tour, the quote form). Every number is illustrative.
// Run after terrain.py and the Blender builds: node --import tsx showcases/logistics/v2/stage.ts
import { mkdir, readFile, readdir, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import * as G from '../geo.ts';

const ID = 'varden-freight', BOARD = path.join(process.cwd(), 'storyboards/motion', ID), ASSETS = path.join(process.cwd(), 'scenes/assets', ID);
const file = (...a: string[]) => path.join(BOARD, ...a);
const exists = async (f: string) => access(f).then(() => true, () => false);
const T = JSON.parse(await readFile(path.join(ASSETS, 'terrain/terrain.json'), 'utf8'));
const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;
type XZ = [number, number];
/** v2's projection (terrain.py's): km, x east, z south. */
const project = ([lat, lon]: [number, number]): XZ => [r1((lon - T.lon0) * Math.cos(T.lat0 * Math.PI / 180) * T.km), r1(-(lat - T.lat0) * T.km)];
const patchD = async (part: string, D: unknown) => {
  const f = file(`parts/${part}/${part}.js`), src = await readFile(f, 'utf8');
  await writeFile(f, src.replace(/\/\*D\*\/[\s\S]*?\/\*\/D\*\//, `/*D*/${JSON.stringify(D)}/*/D*/`));
};

// ================================================================ the parts' data

const HUBS = Object.fromEntries(Object.entries(G.HUBS).map(([id, h]) => [id, { at: project(h.at), name: h.name, open: h.open, port: !!h.port, ...(id === 'brooklyn' && { marker: false }) }]));
const ROUTES = G.ROUTES.filter(r => r.id !== 'ewr-bkn').map(r => ({ id: r.id, pts: r.pts.map(p => project(p)), open: r.open, cargo: r.cargo, trucks: r.trucks }));
const route = (id: string) => ROUTES.find(r => r.id === id)!.pts;
const at = (id: string) => HUBS[id].at as XZ;

// ---- the case studies: each a path along the carrier's routes, its stops where along it they are
const near = (pts: XZ[], p: XZ) => pts.reduce((b, q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(pts[b][0] - p[0], pts[b][1] - p[1]) ? i : b, 0);
const join = (...legs: XZ[][]) => legs.reduce<XZ[]>((a, l) => a.concat(a.length && Math.hypot(a[a.length - 1][0] - l[0][0], a[a.length - 1][1] - l[0][1]) < .5 ? l.slice(1) : l), []);
const BRIDGE = project([39.585, -76.085]);
const ricEwr = route('ric-ewr'), bal = near(ricEwr, at('baltimore'));
const STORY_PATHS: Record<string, XZ[]> = {
  coffee: join(route('sav-clt'), route('clt-ric'), ricEwr, [at('newark'), at('brooklyn')]),
  pharma: join(route('atl-clt'), route('clt-ric'), ricEwr, route('ewr-bos')),
  auto: join(route('orf-ric'), ricEwr.slice(0, bal + 1), [at('baltimore')], route('bal-hbg')),
};
const lenOf = (pts: XZ[]) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; };
/** Where along a path (0 → 1) the point of it nearest a place lies. */
const uAt = (pts: XZ[], p: XZ) => { const c = lenOf(pts); return r2(c[near(pts, p)] / c[c.length - 1] * 1000) / 1000; };

await patchD('network', {
  terrain: { extent: T.extent, height: T.height, hmax: T.hmax },
  hubs: HUBS, routes: ROUTES,
  stories: Object.values(STORY_PATHS),
});
// the Charlotte cross-dock: on its white plate above Charlotte (the land within 60 km rises to 6.0 km as drawn)
const clt = JSON.parse(await readFile(path.join(ASSETS, 'models/charlotte.json'), 'utf8'));
const CLT = { at: at('charlotte'), y: 6.3, scale: .1 };
await patchD('charlotte', { ...CLT, model: 'models/charlotte.glb', light: 'models/charlotte_light.jpg', info: { light: clt.light, vertex: clt.vertex } });
// the Savannah port: on its plate above Savannah (the land within 60 km rises to 3.5 km as drawn)
const sav = (await exists(path.join(ASSETS, 'models/savannah.json'))) ? JSON.parse(await readFile(path.join(ASSETS, 'models/savannah.json'), 'utf8')) : { light: { intensity: 6, scale: 2 }, vertex: { scale: 2 } };
const SAV = { at: at('savannah'), y: 3.8, scale: .1 };
await patchD('savannah', { ...SAV, model: 'models/savannah.glb', light: 'models/savannah_light.jpg', info: { light: sav.light, vertex: sav.vertex } });
// the fleet's studio: a turntable far off the map, reached by a dissolve; the rigs in metres
const FLEET = { at: [0, 0, 30000] as [number, number, number] };
const fleetInfo = (await exists(path.join(ASSETS, 'models/fleet.json'))) ? JSON.parse(await readFile(path.join(ASSETS, 'models/fleet.json'), 'utf8')) : {};
await patchD('fleet', { ...FLEET, model: 'models/fleet.glb', info: fleetInfo });
// the region round New York harbour (the Offices tier): toy-scale towers, the HQ, warehouses, cranes and ships
// pieces at toy scale (x and z, y: metres to km), placed where they stand round the harbour (illustrative, as the concept)
const TOWER: [number, number] = [.5, .3];
const REGION_ITEMS = [
  { piece: 'tower_a', at: project([40.76, -73.98]), s: TOWER, turn: .4 },
  { piece: 'tower_b', at: project([40.66, -73.72]), s: [.45, .25], turn: .4 },
  { piece: 'tower_c', at: project([40.93, -73.86]), s: [.42, .21], turn: .4 },
  { piece: 'hq', at: project([40.73, -74.2]), s: [.42, .42], turn: .4 },
  { piece: 'warehouse', at: project([40.6, -74.3]), s: [.28, .28], turn: .4 },
  { piece: 'warehouse', at: project([40.45, -74.48]), s: [.24, .24], turn: .2 },
  { piece: 'shed', at: project([40.88, -74.3]), s: [.26, .26], turn: .4 },
  { piece: 'shed', at: project([40.6, -74.66]), s: [.24, .24], turn: .1 },
  { piece: 'shed', at: project([40.32, -74.62]), s: [.22, .22], turn: .3 },
  { piece: 'crane', at: project([40.665, -74.12]), s: [.3, .3], turn: -1.2 },
  { piece: 'crane', at: project([40.635, -74.14]), s: [.3, .3], turn: -1.2 },
  { piece: 'ship', at: project([40.45, -73.8]), s: [.13, .13], turn: .9, sea: true },
  { piece: 'ship', at: project([40.25, -73.45]), s: [.13, .13], turn: .5, sea: true },
];
await patchD('region', { model: 'models/region.glb', items: REGION_ITEMS, hqTop: 100 * .42, anchors: { hq: [...project([40.73, -74.2]).slice(0, 1), 30, project([40.73, -74.2])[1]], boston: [at('boston')[0], 4, at('boston')[1]], baltimore: [at('baltimore')[0], 4, at('baltimore')[1]] } });

// ================================================================ the cameras

type View = { t: [number, number, number]; yaw: number; pitch: number; d: number; fov: number; shift?: number };
/** A camera's orbit, its target moved right by `shift` of the picture's width so the subject sits left of a drawer. */
const orbit = (v: View) => {
  const half = Math.tan(v.fov * Math.PI / 360), w = 2 * v.d * half * 1.6, s = (v.shift ?? 0) * w, y = v.yaw * Math.PI / 180;
  return [r2(v.t[0] + Math.cos(y) * s), r2(v.t[1]), r2(v.t[2] - Math.sin(y) * s), v.yaw, v.pitch, r1(v.d), v.fov, 0];
};
const DRAWER = .145;
const HOME: View = { t: [-150, 0, 20], yaw: 18, pitch: 55, d: 3420, fov: 20 };
const cy = CLT.y + .16;
const CLT_VIEW: View = { t: [CLT.at[0] - .6, cy, CLT.at[1] - .4], yaw: -42, pitch: 34, d: 82, fov: 27, shift: DRAWER };
const FLEET_VIEW: View = { t: [FLEET.at[0] + .6, 1.8, FLEET.at[2] + .4], yaw: -56, pitch: 27, d: 47, fov: 30, shift: DRAWER };
// the region from the south-south-west, New York in the middle, Baltimore near and Boston far (the concept's view)
// each office's view puts that office in the middle of the picture left of the drawer
const office = (p: XZ, dz = 0): View => ({ t: [p[0], 3, p[1] + dz], yaw: -20, pitch: 40, d: 1380, fov: 20, shift: DRAWER });
const OFFICES: Record<string, View> = { 'ofc-newark': office(at('newark'), -20), 'ofc-boston': office(at('boston'), 30), 'ofc-baltimore': office(at('baltimore'), -30) };
const storyView = (p: XZ): View => ({ t: [p[0], 4, p[1]], yaw: 14, pitch: 50, d: 1250, fov: 20, shift: DRAWER });

// ================================================================ the content

const Q = (id: string, rest: Record<string, unknown> = {}) => ({ id, ...rest });
const photo = (n: string) => `photos/${n}.jpg`;
const MONTHLY = [.71, .69, .8, .86, .93, 1.0, 1.06, .99, .95, 1.03, 1.2, 1.12];

// ---- the stories: their stops (step ids), times, photos, figures, a line each
type Stop = { id: string; hub: XZ; place: string; short?: string; time: string; title: string; photo: string; kpis: [string, string, string]; note: string; leg?: number };
const STORIES: { key: string; label: string; title: string; route: string; ref: string; stops: Stop[] }[] = [
  { key: 'coffee', label: 'Retail & Coffee', title: 'Coffee equipment for a Brooklyn roastery', route: 'Savannah → Brooklyn', ref: 'VF-48213', stops: [
    { id: 'cs-coffee-1', hub: at('savannah'), place: 'Port of Savannah', time: 'Mon 06:40', title: 'Off the ship, onto the chassis', photo: 'sav-crane', kpis: ['Start', '—', '$1.86'], note: 'A 40 ft container of espresso machines and green coffee leaves the vessel and clears the gate in 38 minutes.' },
    { id: 'cs-coffee-2', hub: at('charlotte'), place: 'Charlotte CLT-04', time: 'Mon 12:55', title: 'Cross-docked in 47 minutes', photo: 'clt-floor', kpis: ['6h 15m', '210 kg', '$1.84'], note: 'Unloaded, sorted with two other roasters\' freight, reloaded into a 53 ft van heading north.', leg: 4.6 },
    { id: 'cs-coffee-3', hub: at('richmond'), place: 'Richmond relay', time: 'Mon 19:30', title: 'A fresh driver takes over', photo: 'cs-relay', kpis: ['12h 50m', '390 kg', '$1.82'], note: 'Drivers swap at the relay yard, so the load keeps rolling and no one runs past their hours.', leg: 4.2 },
    { id: 'cs-coffee-4', hub: BRIDGE, place: 'I-95, Susquehanna', time: 'Tue 00:05', title: 'Through the night on I-95', photo: 'cs-bridge', kpis: ['17h 25m', '520 kg', '$1.81'], note: 'Night miles on the bridge north of Baltimore: no traffic, the IoT feed reporting every 90 seconds.', leg: 3.8 },
    { id: 'cs-coffee-5', hub: at('newark'), place: 'Newark EWR-01', time: 'Tue 05:30', title: 'Split for the last mile', photo: 'ewr-dc', kpis: ['22h 50m', '640 kg', '$1.80'], note: 'The pallets go onto a box truck sized for Brooklyn streets.', leg: 3.6 },
    { id: 'cs-coffee-6', hub: at('brooklyn'), place: 'Brooklyn roastery', time: 'Tue 11:32', title: 'Dock to door in 28h 52m', photo: 'cs-coffee', kpis: ['28h 52m', '700 kg', '$1.79'], note: '890 miles and six stops, every one on the map as it happened. The roastery signed at 11:32.', leg: 2.6 },
  ] },
  { key: 'pharma', label: 'Cold-Chain Pharma', title: 'Vaccines at 2–8 °C for a Boston hospital', route: 'Atlanta → Boston', ref: 'VF-50771', stops: [
    { id: 'cs-pharma-1', hub: at('atlanta'), place: 'Atlanta pharma DC', time: 'Wed 21:00', title: 'Packed at 4.0 °C', photo: 'cs-pharma', kpis: ['Start', '—', '$2.41'], note: 'Twelve insulated pallets, each with its own logger, loaded into a pre-cooled reefer.' },
    { id: 'cs-pharma-2', hub: at('charlotte'), place: 'Charlotte CLT-04', time: 'Thu 01:20', title: 'Checked, never opened', photo: 'cs-reefer-load', kpis: ['4h 20m', '160 kg', '$2.38'], note: 'The reefer stays sealed: its temperature is read from the trailer\'s telemetry, 4.1 °C.', leg: 4.4 },
    { id: 'cs-pharma-3', hub: at('richmond'), place: 'Richmond relay', time: 'Thu 07:45', title: 'Relay at the half-way mark', photo: 'cs-relay', kpis: ['10h 45m', '330 kg', '$2.36'], note: 'A cold-chain certified driver takes the second half.', leg: 4.0 },
    { id: 'cs-pharma-4', hub: at('newark'), place: 'Newark Control Tower', time: 'Thu 14:30', title: 'Watched live from Newark', photo: 'ofc-newark', kpis: ['17h 30m', '520 kg', '$2.35'], note: 'An alarm at 7.6 °C would page the tower; this load never went above 4.6 °C.', leg: 4.0 },
    { id: 'cs-pharma-5', hub: at('boston'), place: 'Boston hospital', time: 'Thu 19:55', title: 'Delivered at 4.3 °C', photo: 'cs-hospital', kpis: ['22h 55m', '690 kg', '$2.33'], note: '1,060 miles with the temperature in range the whole way: 99.8% of the fleet\'s chilled loads do the same.', leg: 4.2 },
  ] },
  { key: 'auto', label: 'Automotive Parts', title: 'Parts for an assembly line, just in time', route: 'Norfolk → Harrisburg', ref: 'VF-49304', stops: [
    { id: 'cs-auto-1', hub: at('norfolk'), place: 'Port of Norfolk', time: 'Mon 05:00', title: 'Crates off the ro-ro ship', photo: 'cs-roro', kpis: ['Start', '—', '$2.05'], note: 'Transmission parts from Europe, cleared by the Baltimore customs desk before the ship berthed.' },
    { id: 'cs-auto-2', hub: at('richmond'), place: 'Richmond', time: 'Mon 07:10', title: 'On I-64, then I-95', photo: 'fleet-container', kpis: ['2h 10m', '70 kg', '$2.02'], note: 'Two containers on chassis, routed round the morning rush on the live map.', leg: 3.4 },
    { id: 'cs-auto-3', hub: at('baltimore'), place: 'Baltimore cross-dock', time: 'Mon 11:40', title: 'Sequenced for the line', photo: 'cs-parts', kpis: ['6h 40m', '190 kg', '$1.98'], note: 'Parts re-packed in the order the plant will fit them, so the line never waits.', leg: 3.8 },
    { id: 'cs-auto-4', hub: at('harrisburg'), place: 'Harrisburg plant', time: 'Mon 14:25', title: 'At the line, 35 minutes early', photo: 'cs-plant', kpis: ['9h 25m', '260 kg', '$1.96'], note: '320 miles and four stops, a 2-hour delivery window met with time to spare.', leg: 3.4 },
  ] },
];

// ---- the steps, each with its scene's length, its camera, and what the page shows
type Step = Record<string, unknown> & { id: string; title: string; move: number };
const steps: Step[] = [];
const views: Record<string, View> = {};
const legs: { id: string; story: number; from: number; to: number; a: View; b: View }[] = [];

steps.push({ id: 'map', title: 'Varden Freight', move: 1.6, layout: 'lab', controls: ['month', 'cargo'], counters: true, pins: Object.keys(HUBS).filter(id => id !== 'brooklyn').map(id => `hub-${id}`) });
views.map = HOME;

steps.push({
  id: 'hub-clt', title: 'Charlotte Cross-Dock Hub', move: 1.2, layout: 'lab', pins: ['clt-sort', 'clt-docks', 'clt-gate'],
  context: { hub: 'Charlotte CLT-04', origin: 'Charlotte, NC' },
  dossier: {
    photo: photo('clt-floor'), pill: 'Charlotte Hub · CLT-04', status: 'Active', title: 'Charlotte Cross-Dock Hub', place: 'North Carolina, USA',
    kpis: [{ value: '420K', unit: 'sq ft', label: 'Facility size' }, { value: '64', unit: 'dock doors', label: 'Loading bays' }, { value: '47 min', label: 'Avg. turnaround', delta: '↓ 3m' }, { value: '99.1%', label: 'Order accuracy' }],
    badges: ['ISO 9001', 'C-TPAT', 'FSMA'],
    chart: { title: 'Throughput volume', peak: MONTHLY.map(v => r2(v * 1.08 + .05)), current: MONTHLY, knob: 'month' },
    buttons: [{ label: 'Spec Sheet', id: 'spec-clt', tone: 'outline' }, { label: 'Quote This Lane', id: 'quote-lane', tone: 'amber' }],
  },
});
views['hub-clt'] = CLT_VIEW;

steps.push({
  id: 'hub-sav', title: 'Savannah Port Drayage Hub', move: 1.2, layout: 'lab', pins: ['sav-cranes', 'sav-gate', 'sav-rail'],
  context: { hub: 'Savannah SAV-02', origin: 'Port of Savannah, GA' },
  dossier: {
    photo: photo('sav-yard'), pill: 'Savannah Port · SAV-02', status: 'High capacity', title: 'Savannah Port Drayage Hub', place: 'Georgia, USA',
    kpis: [{ value: '38 min', label: 'Avg. truck turn', delta: '↓ 6m' }, { value: '4,200', label: 'Boxes a week' }, { value: '24/7', label: 'Gate hours' }, { value: '99.0%', label: 'On-time pickups' }],
    badges: ['C-TPAT', 'TWIC', 'ISO 9001'],
    chart: { title: 'Boxes moved', peak: MONTHLY.map(v => r2(v * 1.1 + .04)), current: MONTHLY.map(v => r2(v * .97)), knob: 'month' },
    buttons: [{ label: 'Spec Sheet', id: 'spec-sav', tone: 'outline' }, { label: 'Quote This Lane', id: 'quote-lane', tone: 'amber' }],
  },
});
views['hub-sav'] = { t: [SAV.at[0] - .6, SAV.y + .16, SAV.at[1] - .4], yaw: -42, pitch: 34, d: 84, fov: 27, shift: DRAWER };

// ---- the fleet: one dossier a cargo chip (All shows the line-up)
const fleetDossier = (o: { photo: string; pill: string; title: string; place: string; kpis: [string, string][]; cta: [string, string]; display?: boolean; live?: { title: string; status: string; caption: string; values: number[] } }) => ({
  photo: photo(o.photo), pill: o.pill, status: 'Active', title: o.title, place: o.place, row: true,
  kpis: o.kpis.map(([value, label]) => ({ value, label })),
  ...(o.display && { display: { photo: photo('fleet-display'), screen: SCREEN, aspect: 1.2008, text: '-18.2°C', sub: 'SETPOINT' } }),
  ...(o.live && { live: o.live }),
  buttons: [{ label: o.cta[0], id: o.cta[1], tone: 'amber' }],
});
// where the reefer display's blank screen is in its photo (x, y, w, h as parts of it): measured by showcases/logistics/v2/screen.py
const SCREEN: [number, number, number, number] = (await exists(path.join(ASSETS, 'photos/fleet-display.json'))) ? JSON.parse(await readFile(path.join(ASSETS, 'photos/fleet-display.json'), 'utf8')).screen : [.3, .3, .4, .25];
const wave = (n: number, base: number, amp: number, seed: number) => Array.from({ length: n }, (_, i) => r2(base + amp * (Math.sin(i * .42 + seed) * .7 + Math.sin(i * 1.05 + seed * 2) * .22 + Math.sin(i * 2.6 + seed) * .08)));
steps.push({
  id: 'fleet', title: 'Fleet & Equipment', move: 1.2, layout: 'lab', controls: ['cargo'], arrive: 'dissolve',
  orbit: { pivot: [FLEET.at[0], 0, FLEET.at[2]], presets: [{ label: 'Front', deg: 0 }, { label: 'Side', deg: -40 }, { label: 'Rear', deg: -150 }], idle: 10 },
  context: { origin: 'Your dock' },
  dossier: { knob: 'cargo', each: [
    fleetDossier({ photo: 'fleet-yard', pill: 'Varden fleet', title: 'One fleet, three trailer classes', place: 'Based in Charlotte, Newark and Savannah', kpis: [['1,240', 'Tractors'], ['2.4 yrs', 'Avg. fleet age'], ['18%', 'Less CO₂ vs 2019']], cta: ['Book Capacity', 'book-capacity'], live: { title: 'Live fleet', status: '1,118 moving', caption: 'Tractors on the road, today', values: wave(24, 1100, 40, 1) } }),
    fleetDossier({ photo: 'fleet-container', pill: 'Container fleet', title: 'Port drayage & intermodal', place: 'Savannah, Charleston, Norfolk, Newark', kpis: [['380', 'Chassis'], ['42 min', 'Avg. gate turn'], ['99.1%', 'On time']], cta: ['Book Drayage Capacity', 'book-drayage'], live: { title: 'Gate turn', status: 'Under target', caption: 'Minutes at the port gate, this week', values: wave(24, 42, 6, 2) } }),
    fleetDossier({ photo: 'fleet-reefer', pill: 'Reefer fleet', title: 'Cold-chain reefers', place: 'Two zones, -30 °C to +30 °C', kpis: [['420', 'Reefer units'], ['99.8%', 'Temp compliance'], ['18%', 'Less CO₂ vs 2019']], cta: ['Book Cold-Chain Capacity', 'book-coldchain'], display: true, live: { title: 'Live temp', status: 'Stable', caption: 'Live temp telemetry', values: wave(28, -18.2, .35, 3) } }),
    fleetDossier({ photo: 'fleet-hauler', pill: 'Auto fleet', title: 'Car haulers', place: 'Port to dealer, six cars a load', kpis: [['96', 'Haulers'], ['6', 'Cars a load'], ['0.02%', 'Damage rate']], cta: ['Book Vehicle Capacity', 'book-vehicles'], live: { title: 'Loads today', status: 'On plan', caption: 'Vehicles delivered, by hour', values: wave(24, 60, 14, 4) } }),
  ] },
  // the callouts on each rig (the chip's: 0 all, 1 containers, 2 chilled, 3 vehicles)
  callouts: [
    { on: 'fleet', anchor: 'reefer-zone', text: '-18 °C dual-zone\ntelemetry', at: [210, 150], tone: 'amber', hl: ['fleet.hl', 1], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-gps', text: 'Real-time\nIoT GPS', at: [92, 236], tone: 'amber', hl: ['fleet.hl', 2], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-skirt', text: 'EPA SmartWay Aero', at: [560, 360], tone: 'amber', hl: ['fleet.hl', 3], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-axle', text: 'Avg. fleet age 2.4 yrs', at: [565, 400], tone: 'cyan', hl: ['fleet.hl', 4], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-unit', text: 'Reefer unit, -30 to +30 °C', at: [400, 460], tone: 'cyan', hl: ['fleet.hl', 5], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-cab', text: 'ELD & dash cam', at: [240, 520], tone: 'amber', hl: ['fleet.hl', 6], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'box-twist', text: 'Twist-lock chassis,\n20 to 45 ft', at: [600, 175], tone: 'amber', hl: ['fleet.hl', 1], knob: 'cargo', stops: [1] },
    { on: 'fleet', anchor: 'box-gps', text: 'Real-time\nIoT GPS', at: [92, 236], tone: 'amber', hl: ['fleet.hl', 2], knob: 'cargo', stops: [1] },
    { on: 'fleet', anchor: 'box-seal', text: 'E-seal on every door', at: [560, 360], tone: 'cyan', hl: ['fleet.hl', 3], knob: 'cargo', stops: [1] },
    { on: 'fleet', anchor: 'box-cab', text: 'TWIC-carded drivers', at: [240, 520], tone: 'amber', hl: ['fleet.hl', 6], knob: 'cargo', stops: [1] },
    { on: 'fleet', anchor: 'car-deck', text: 'Hydraulic upper deck', at: [215, 160], tone: 'amber', hl: ['fleet.hl', 1], knob: 'cargo', stops: [3] },
    { on: 'fleet', anchor: 'car-gps', text: 'Real-time\nIoT GPS', at: [92, 236], tone: 'amber', hl: ['fleet.hl', 2], knob: 'cargo', stops: [3] },
    { on: 'fleet', anchor: 'car-strap', text: 'Soft-strap tie-downs', at: [560, 360], tone: 'cyan', hl: ['fleet.hl', 3], knob: 'cargo', stops: [3] },
    { on: 'fleet', anchor: 'car-cab', text: 'ELD & dash cam', at: [240, 520], tone: 'amber', hl: ['fleet.hl', 6], knob: 'cargo', stops: [3] },
  ],
});
views.fleet = FLEET_VIEW;

// ---- the offices: one step each, the same region in view
const OFFICE_D: Record<string, unknown> = {
  'ofc-newark': { photo: photo('ofc-newark'), pill: 'Newark Control Tower', status: '24/7 live', title: 'Newark HQ & Control Tower', place: 'Newark, New Jersey, USA', row: true, kpis: [{ value: '< 4 min', label: 'Response SLA' }, { value: '24/7/365', label: 'Live dispatch' }, { value: '14', label: 'Dedicated leads' }], person: { photo: photo('exec-newark'), name: 'Elena Vance', role: 'VP, Northeast Operations', quote: 'Every East Coast lane is monitored live, from port gate to final dock.' }, buttons: [{ label: 'Book a Tower Tour', id: 'schedule-tour', tone: 'outline' }, { label: 'Contact NE Desk', id: 'contact-northeast', tone: 'amber' }] },
  'ofc-boston': { photo: photo('ofc-boston'), pill: 'Boston Regional Sales', status: 'Open', title: 'Boston Regional Sales', place: 'Boston, Massachusetts, USA', row: true, kpis: [{ value: '< 2 h', label: 'Quote turnaround' }, { value: '36', label: 'Key accounts' }, { value: '6', label: 'Lane managers' }], person: { photo: photo('exec-boston'), name: 'Daniel Okafor', role: 'Director, New England Sales', quote: 'Ask before lunch and the lane is quoted by the afternoon, with the live map attached.' }, buttons: [{ label: 'Lane Review', id: 'schedule-review', tone: 'outline' }, { label: 'Contact Boston', id: 'contact-boston', tone: 'amber' }] },
  'ofc-baltimore': { photo: photo('ofc-baltimore'), pill: 'Baltimore Customs Desk', status: 'Open', title: 'Baltimore Customs Desk', place: 'Baltimore, Maryland, USA', row: true, kpis: [{ value: '1,900', label: 'Entries a month' }, { value: '4h', label: 'Avg. clearance' }, { value: 'C-TPAT', label: 'Certified' }], person: { photo: photo('exec-baltimore'), name: 'Maya Castillo', role: 'Customs Compliance Manager', quote: 'Entries are filed before the vessel berths, so the boxes roll the day they land.' }, buttons: [{ label: 'Ask Customs', id: 'contact-customs-q', tone: 'outline' }, { label: 'Contact Customs', id: 'contact-customs', tone: 'amber' }] },
};
const OFFICE_CTX: Record<string, Record<string, string>> = { 'ofc-newark': { desk: 'Northeast', origin: 'Newark, NJ' }, 'ofc-boston': { desk: 'Northeast', origin: 'Boston, MA' }, 'ofc-baltimore': { desk: 'Customs', origin: 'Baltimore, MD' } };
for (const [id, d] of Object.entries(OFFICE_D)) {
  steps.push({ id, title: (d as { title: string }).title, move: 1.2, layout: 'lab', pins: ['office-newark', 'office-boston', 'office-baltimore'], context: OFFICE_CTX[id], dossier: d });
  views[id] = OFFICES[id];
}

// ---- the case studies: a scene a stop; the legs between them play (the shipment moves, the camera follows)
STORIES.forEach((s, si) => s.stops.forEach((st, k) => {
  steps.push({ id: st.id, title: `${s.label}: ${st.place}`, move: k === 0 ? 1.2 : st.leg!, layout: 'lab', track: s.key, ...(k > 0 && { travel: true }), pins: [`ship-${s.key}`], context: { story: s.label, lane: s.route } });
  views[st.id] = storyView(st.hub);
  if (k > 0) legs.push({ id: st.id, story: si + 1, from: uAt(STORY_PATHS[s.key], s.stops[k - 1].hub), to: uAt(STORY_PATHS[s.key], st.hub), a: storyView(s.stops[k - 1].hub), b: storyView(st.hub) });
  else legs.push({ id: st.id, story: si + 1, from: 0, to: 0, a: storyView(st.hub), b: storyView(st.hub) });
}));

// ================================================================ the take

const starts: Record<string, number> = {};
let t = 0;
for (const s of steps) { starts[s.id] = Math.round(t * 1000) / 1000; t += s.move; }
type Clip = Record<string, unknown>;
const clips: Clip[] = [];
const camClip = (id: string, keys: unknown[], len: number): Clip => ({ id: `cam-${id}`, target: 'camera', verb: 'keys', channel: 'orbit', keys, start: { at: starts[id] }, length: len, by: 'hand' });
// each scene's camera runs from the view the step before rests on to its own (a step rests where the next scene begins,
// so the two agree there); a case study's channels start a hair after its scene does, for the same reason
let prev = HOME;
for (const s of steps) {
  const leg = legs.find(l => l.id === s.id), own = leg ? leg.b : views[s.id];
  if (s.id === 'map') clips.push(camClip('map', [[0, orbit({ ...HOME, d: HOME.d * 1.25 })], [1, orbit(HOME), 'eio']], s.move));
  else clips.push(camClip(s.id, [[0, orbit(prev)], [1, orbit(own), 'eio']], s.move));
  prev = own;
  if (!leg) continue;
  const ch = (channel: string, keys: unknown[]) => clips.push({ id: `${channel}-${s.id}`, target: 'network', verb: 'keys', channel, keys, start: { at: Math.round((starts[s.id] + .001) * 1000) / 1000 }, length: s.move, by: 'hand' });
  ch('story', [[0, leg.story / 3], [1, leg.story / 3]]);
  ch('ship', leg.from === leg.to ? [[0, leg.from], [1, leg.to]] : [[0, leg.from], [.12, leg.from], [1, leg.to, 'eio']]);
}
// what shows where: the region's pieces in the Offices views only; the network's hub markers everywhere but there and
// in the case studies (their own labels say where things are); each held by clips that meet a hair after a step rests
const hold = (target: string, channel: string, value: number, from: number, to: number) => clips.push({ id: `${channel}-${target}-${Math.round(from * 1000)}`, target, verb: 'keys', channel, keys: [[0, value], [1, value]], start: { at: Math.round(from * 1000) / 1000 }, length: Math.round((to - from) * 1000) / 1000, by: 'hand' });
const ofc0 = starts['ofc-newark'], ofc1 = starts[STORIES[0].stops[0].id], end = Math.round(t * 1000) / 1000;
hold('region', 'show', 0, 0, ofc0 + .0005); hold('region', 'show', 1, ofc0 + .001, ofc1 + .0005); hold('region', 'show', 0, ofc1 + .001, end);
hold('network', 'marks', 1, 0, ofc0 + .0005); hold('network', 'marks', 0, ofc0 + .001, end);
// before the first case study no story is shown (a keyed channel holds its first value back to the take's start)
const firstStory = starts[STORIES[0].stops[0].id];
for (const channel of ['story', 'ship']) clips.push({ id: `${channel}-none`, target: 'network', verb: 'keys', channel, keys: [[0, 0], [1, 0]], start: { at: 0 }, length: firstStory, by: 'hand' });
const TAKE = 'map@lesson', takeDir = file('takes', TAKE);
const take: Record<string, unknown> = {
  $name: TAKE, scene: steps[0].id, length: Math.round(t * 1000) / 1000, dim: '3d', span: steps.map(s => s.id),
  instances: [
    { id: 'camera', type: 'camera', about: 'A perspective camera, north up: the coast, down to a building or a truck.', at: { x: 0, y: 0, z: 0 }, params: { orbit: orbit(HOME) } },
    { id: 'network', type: 'network', about: 'The East Coast map, its routes and trucks, a case study\'s shipment.', at: { x: 0, y: 0, z: 0 }, params: {} },
    { id: 'charlotte', type: 'charlotte', about: 'The Charlotte cross-dock, baked in Blender, on its plate over Charlotte.', at: { x: 0, y: 0, z: 0 }, params: {} },
    { id: 'savannah', type: 'savannah', about: 'The Savannah port hub, baked in Blender, on its plate over Savannah.', at: { x: 0, y: 0, z: 0 }, params: {} },
    { id: 'region', type: 'region', about: 'Toy-scale towers, the HQ, warehouses, cranes and ships round New York harbour.', at: { x: 0, y: 0, z: 0 }, params: {} },
    { id: 'fleet', type: 'fleet', about: 'The fleet\'s studio: a turntable with the rigs (reefer cutaway, container chassis, car hauler).', at: { x: 0, y: 0, z: 0 }, params: {} },
  ],
};
const sceneFiles = steps.map((s, i) => ({ scene: s.id, at: starts[s.id], file: `clips/${String(i + 1).padStart(2, '0')}-${s.id}.jsonl` }));
take.clips = { $scenes: sceneFiles };
await mkdir(path.join(takeDir, 'clips'), { recursive: true });
for (const f of await readdir(path.join(takeDir, 'clips'))) if (f.endsWith('.jsonl')) await rm(path.join(takeDir, 'clips', f));
await rm(path.join(takeDir, 'clips.jsonl'), { force: true });
const startOf = (c: Clip) => (c.start as { at: number }).at;
for (let i = 0; i < sceneFiles.length; i++) {
  const from = sceneFiles[i].at, to = sceneFiles[i + 1]?.at ?? Infinity, mine = clips.filter(c => startOf(c) >= from - 1e-6 && startOf(c) < to - 1e-6);
  await writeFile(path.join(takeDir, sceneFiles[i].file), mine.map(c => JSON.stringify(c)).join('\n') + (mine.length ? '\n' : ''));
}
await writeFile(path.join(takeDir, 'take.json'), '{\n' + Object.entries(take).map(([k, v]) => ` ${JSON.stringify(k)}: ` + (k === 'instances' ? '[\n  ' + (v as unknown[]).map(x => JSON.stringify(x)).join(',\n  ') + '\n ]' : JSON.stringify(v))).join(',\n') + '\n}\n');

// ---- the parts' own files
const part = async (name: string, about: string, channels: Record<string, unknown>) => {
  await mkdir(file('parts', name), { recursive: true });
  await writeFile(file('parts', name, 'part.json'), JSON.stringify({ $name: name, about, size: [2600, 2000], params: {}, channels, code: { file: `parts/${name}/${name}.js` }, made: { by: 'hand', at: Date.now() } }, null, 1) + '\n');
};
await part('network', "Varden Freight's East Coast map: NOAA's real relief and sea floor, the carrier's glowing routes with trucks on them, amber pins on the hubs, a case study's shipment. 1 unit = 1 km, north -z. Anchors: each hub, the shipment.", {
  clock: { kind: 'progress', default: 0, about: '0 → 1 a lap of the traffic and the routes\' light (an ambient move of the lesson\'s)' },
  month: { kind: 'progress', default: 1, about: '0 January → 1 December: the routes open that month lit' },
  cargo: { kind: 'progress', default: 0, about: '0 all cargo, then containers, chilled, vehicles: the routes carrying it lit' },
  story: { kind: 'progress', default: 0, about: 'The case study shown: 0 none, 1/3 coffee, 2/3 pharma, 1 automotive' },
  marks: { kind: 'progress', default: 1, about: 'The hubs\' markers shown (1) or not (0: the Offices views and the case studies)' },
  ship: { kind: 'progress', default: 0, about: 'How far along its path the case study\'s shipment is, 0 → 1' },
});
await part('charlotte', 'The Charlotte cross-dock (CLT-04), built and lit in Blender, at toy scale on a white plate over Charlotte. Anchors: docks, sort, gate, centre.', {});
await part('savannah', 'The Savannah port hub (SAV-02), built and lit in Blender, at toy scale on a white plate over Savannah. Anchors: cranes, gate, yard, rail.', {});
await part('region', 'Toy-scale buildings round New York harbour for the Offices tier: glass towers, the HQ, warehouses, port cranes, ships. Anchors: hq, boston, baltimore.', { show: { kind: 'progress', default: 1, about: 'Shown (1) in the Offices views, hidden (0) elsewhere' } });
await part('fleet', 'The fleet studio: a white precision-grid turntable far off the map with the rigs on it. Anchors: each rig\'s callout points.', {
  kind: { kind: 'progress', default: 0, about: 'The rig shown: 0 the line-up, 1/3 containers, 2/3 reefer, 1 car hauler (the cargo chips)' },
  hl: { kind: 'progress', default: 0, about: 'The part a hovered callout lights (1–6), 0 none' },
  clock: { kind: 'progress', default: 0, about: 'Ambient: the reefer\'s fans, the display\'s blink' },
});
await writeFile(file('project.json'), JSON.stringify({
  $format: 2, version: 1, look: { library: 'alabaster', version: 'v1', dim: '3d' },
  components: { $files: 'parts/*/part.json', order: ['network', 'charlotte', 'savannah', 'region', 'fleet'] },
  sequences: { $files: 'takes/*/take.json', order: [TAKE] },
  play: { map: TAKE },
}, null, 1) + '\n');

// ================================================================ lesson.json

const months = G.MONTHS.length, cargos = G.CARGO.length;
const table = (f: (m: number, c: number) => number | null) => Array.from({ length: months }, (_, m) => Array.from({ length: cargos }, (_, c) => f(m, c)));
const shipped = (m: number, c: number) => Math.round(G.SHIPPED[m] * G.SHARE(c, m) / 10) * 10;
const SIDE: Record<string, [number, number]> = { savannah: [-10, -14], richmond: [-10, -14], baltimore: [-10, -14], newark: [-10, -22], harrisburg: [-10, -14], boston: [-10, -14], norfolk: [-10, -14], charleston: [-10, -30] };
const BADGE: Record<string, { photo: string; title: string; line: string; status: string }> = {
  charlotte: { photo: photo('charlotte'), title: 'Charlotte Cross-Dock Hub', line: 'CLT-04 · Click to step inside ·', status: 'Live', open: true },
  newark: { photo: photo('newark'), title: 'Newark HQ & Control Tower', line: 'EWR-01 ·', status: 'Live' },
  savannah: { photo: photo('savannah'), title: 'Port of Savannah Terminal', line: 'SAV-02 · Step inside ·', status: 'High capacity' },
};
const GO: Record<string, string> = { charlotte: 'hub-clt', savannah: 'hub-sav', newark: 'ofc-newark' };
const pins: Record<string, unknown> = Object.fromEntries(Object.entries(HUBS).map(([id, h]) => [`hub-${id}`, { on: 'network', anchor: id, text: h.name, look: 'place', offset: SIDE[id] ?? [12, -14], ...(BADGE[id] && { badge: BADGE[id] }), ...(GO[id] && { go: GO[id], hit: [`hub-${id}`] }) }]));
for (const s of STORIES) pins[`ship-${s.key}`] = { on: 'network', anchor: 'ship', text: s.ref, look: 'amber', offset: [18, -26] };
Object.assign(pins, {
  'clt-sort': { on: 'charlotte', anchor: 'sort', text: 'Sortation floor', look: 'spot', spot: { photo: photo('clt-sort'), value: '47 min', label: 'avg. cross-dock turn', at: [70, 46], open: true } },
  'clt-docks': { on: 'charlotte', anchor: 'docks', text: 'Dock doors', look: 'spot', spot: { photo: photo('clt-dock'), value: '38 of 64', label: 'doors working now', at: [-210, 40] } },
  'sav-cranes': { on: 'savannah', anchor: 'cranes', text: 'Ship-to-shore cranes', look: 'spot', spot: { photo: photo('sav-crane'), value: '32', label: 'moves an hour per crane', at: [60, 40], open: true } },
  'sav-gate': { on: 'savannah', anchor: 'gate', text: 'Truck gate', look: 'spot', spot: { photo: photo('sav-gate'), value: '38 min', label: 'avg. truck turn', at: [40, -190] } },
  'sav-rail': { on: 'savannah', anchor: 'rail', text: 'Rail spur', look: 'spot', spot: { photo: photo('cs-roro'), value: '2 trains', label: 'a day inland', at: [-220, 30] } },
  'clt-gate': { on: 'charlotte', anchor: 'gate', text: 'Yard gate', look: 'spot', spot: { photo: photo('sav-gate'), value: '2 min', label: 'avg. gate check-in', at: [-200, -170] } },
  'office-newark': { on: 'region', anchor: 'hq', text: 'Newark HQ & Control Tower', look: 'office', go: 'ofc-newark', thumb: photo('ofc-newark') },
  'office-boston': { on: 'region', anchor: 'boston', text: 'Boston Regional Sales', look: 'office', go: 'ofc-boston', thumb: photo('ofc-boston') },
  'office-baltimore': { on: 'region', anchor: 'baltimore', text: 'Baltimore Customs Desk', look: 'office', go: 'ofc-baltimore', thumb: photo('ofc-baltimore') },
});
const tracks = Object.fromEntries(STORIES.map(s => [s.key, {
  title: s.title, ref: s.ref, label: s.label, route: s.route, cta: { label: 'Quote a Similar Lane', id: 'quote-lane' },
  stops: s.stops.map(st => ({ step: st.id, place: st.place, short: st.short ?? st.place.split(/[ ,]/)[0].replace('Port', st.place.split(' ').pop()!), time: st.time, title: st.title, photo: photo(st.photo), note: st.note, kpis: [{ value: st.kpis[0], label: 'Transit' }, { value: st.kpis[1], label: 'CO₂ saved' }, { value: st.kpis[2], label: 'Cost / mile' }] })),
}]));
await writeFile(file('lesson.json'), JSON.stringify({
  take: TAKE, mode: 'explore', home: 'map', brand: 'Varden Freight', sound: 'off', chrome: 'atlas',
  nav: [{ label: 'Network', go: 'map' }, { label: 'Fleet', go: 'fleet' }, { label: 'Offices', go: 'ofc-newark', match: 'ofc-' }, { label: 'Case Studies', go: 'cs-coffee-1', match: 'cs-' }],
  actions: [{ label: 'Request Quote', id: 'quote', tone: 'dark' }, { label: 'Guided Tour', id: 'tour', tone: 'outline' }],
  knobs: {
    month: { label: 'Month', stops: G.MONTHS, notes: G.MONTH_NAMES.map(n => `Through ${n}`), drives: ['network.month'], start: 'Dec', style: 'timeline', playMs: 650, ms: 260, chart: MONTHLY },
    cargo: { label: 'Cargo filter', stops: G.CARGO, notes: ['All cargo', 'Containers', 'Chilled', 'Vehicles'], drives: ['network.cargo', 'fleet.kind'], start: 'All', style: 'chips', ms: 700, at: 'counters' },
  },
  moves: { traffic: { drives: ['network.clock', 'fleet.clock'], keys: [[0, 0], [140, 1]], loop: true } },
  ambient: ['traffic'],
  counters: [
    { label: 'Shipments delivered', knobs: ['month', 'cargo'], values: table(shipped) },
    // chilled freight counts temperature compliance, not on-time (the spec's "swapping" KPI)
    { label: 'On time', labelBy: { knob: 'cargo', labels: ['On time', 'On time', 'Temp compliance', 'On time'] }, knobs: ['month', 'cargo'], unit: '%', decimals: 1, spark: true, values: table((m, c) => shipped(m, c) ? (c === 2 ? Math.round(Math.min(99.9, 99.4 + m * .04) * 10) / 10 : Math.round((G.ON_TIME[m] + [0, -.3, .4, -.6][c]) * 10) / 10) : null) },
    { label: 'Miles driven', knobs: ['month', 'cargo'], millions: true, decimals: 1, values: table((m, c) => Math.round(shipped(m, c) * G.MILES_PER_SHIPMENT)) },
  ],
  tracks,
  tour: [
    { step: 'map', hold: 9, title: 'The East Coast network' },
    { step: 'hub-clt', hold: 13, spot: 'clt-docks', title: 'Charlotte Cross-Dock' },
    { step: 'fleet', hold: 12, set: { cargo: 'Chilled' }, title: 'The chilled reefer' },
    { step: 'ofc-newark', hold: 13, title: 'Newark Control Tower' },
    { step: 'map', hold: 11, set: { cargo: 'All' }, quote: true, title: 'Your lane, quoted' },
  ],
  quote: {
    title: 'Request a quote', intro: 'Tell us about the freight: a lane plan and a price come back within a business day.',
    desks: [{ name: 'Cold-chain desk', match: ['Chilled', 'Pharma'] }, { name: 'Customs desk', match: ['Customs'] }, { name: 'Northeast desk', match: ['Newark', 'Boston', 'Brooklyn', 'Northeast'] }, { name: 'Mid-Atlantic desk', match: ['Baltimore', 'Richmond', 'Norfolk', 'Harrisburg', 'Automotive'] }, { name: 'Southeast desk', match: ['Charlotte', 'Savannah', 'Atlanta', 'Charleston', 'Retail', 'Coffee'] }, { name: 'sales desk', match: [] }],
    cargo: ['General freight', 'Containers', 'Chilled', 'Vehicles'],
  },
  pins,
  theme: { canvas: '#F4F6F9', surface: '#FFFFFF', subtle: '#F4F6F9', border: '#D9DEE5', ink: '#0B1220', ink2: '#4A5565', teal: '#0B1220', 'teal-strong': '#0B1220', 'teal-soft': '#E6EAF0', blue: '#0B1220', amber: '#F59E0B', coral: '#E0644F', mint: '#10B981', 'mint-soft': '#DDF3EA' },
  steps,
}, null, 1) + '\n');

// the board: its scenes follow lesson.json's steps (the lesson route rewrites them as the steps change)
const boardFile = path.join(process.cwd(), 'storyboards', `${ID}.json`);
const board = JSON.parse(await readFile(boardFile, 'utf8'));
const proto = board.scenes[0];
board.scenes = steps.map(s => ({ ...(board.scenes.find((x: { id: string }) => x.id === s.id) ?? proto), id: s.id, title: s.title, short: s.title, start: starts[s.id], end: Math.round((starts[s.id] + s.move) * 1000) / 1000 }));
board.duration = take.length;
await writeFile(boardFile, JSON.stringify(board, null, 2) + '\n');
console.log(`${steps.length} steps, take ${take.length} s, ${clips.length} clips; stories ${Object.entries(STORY_PATHS).map(([k, p]) => `${k} ${Math.round(lenOf(p).at(-1)!)} km`).join(', ')}`);
