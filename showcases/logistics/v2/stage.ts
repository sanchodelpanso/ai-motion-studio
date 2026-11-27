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

// the year's freight by month against its mean: a dip in the winter storms, a summer plateau, the Q4 retail peak
const SEASON_RAW = [.8, .74, .86, .9, .95, .99, .97, 1.0, 1.03, 1.13, 1.26, 1.17];
const SEASON = SEASON_RAW.map(v => r2(v * 12 / SEASON_RAW.reduce((a, b) => a + b, 0)));
await patchD('network', {
  terrain: { extent: T.extent, height: T.height, hmax: T.hmax },
  hubs: HUBS, routes: ROUTES,
  stories: Object.values(STORY_PATHS),
  season: SEASON,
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
// the middle of the reefer rig as it stands on the turntable (x, z, metres from the turntable's centre): what it turns round
const FLEET_MID: [number, number] = [1.1, -.4];
const fleetInfo = (await exists(path.join(ASSETS, 'models/fleet.json'))) ? JSON.parse(await readFile(path.join(ASSETS, 'models/fleet.json'), 'utf8')) : {};
await patchD('fleet', { ...FLEET, model: 'models/fleet.glb', info: fleetInfo });
// the region round New York harbour (the Offices tier): toy-scale towers, the HQ, warehouses, cranes and ships
// pieces at toy scale (x and z, y: metres to km), placed where they stand round the harbour (illustrative, as the concept)
const TOWER: [number, number] = [.5, .3];
const REGION_ITEMS = [
  { piece: 'tower_a', at: project([40.87, -73.93]), s: TOWER, turn: .4 },
  { piece: 'tower_b', at: project([40.82, -73.7]), s: [.45, .25], turn: .4 },
  { piece: 'tower_c', at: project([41.0, -73.82]), s: [.42, .21], turn: .4 },
  { piece: 'hq', at: project([40.95, -74.35]), s: [.42, .42], turn: .4 },
  { piece: 'warehouse', at: project([40.6, -74.3]), s: [.28, .28], turn: .4 },
  { piece: 'warehouse', at: project([40.45, -74.48]), s: [.24, .24], turn: .2 },
  { piece: 'shed', at: project([40.88, -74.3]), s: [.26, .26], turn: .4 },
  { piece: 'shed', at: project([40.6, -74.66]), s: [.24, .24], turn: .1 },
  { piece: 'shed', at: project([40.32, -74.62]), s: [.22, .22], turn: .3 },
  { piece: 'crane', at: project([40.665, -74.12]), s: [.3, .3], turn: -1.2 },
  { piece: 'crane', at: project([40.635, -74.14]), s: [.3, .3], turn: -1.2 },
  { piece: 'ship', at: project([40.45, -73.8]), s: [.13, .13], turn: .9, sea: true },
  { piece: 'ship', at: project([40.25, -73.45]), s: [.13, .13], turn: .5, sea: true },
  // the regional offices: a small glass building each, just inland of the harbour
  { piece: 'tower_c', at: project([42.37, -71.1]), s: [.3, .13], turn: .3 },
  { piece: 'warehouse', at: project([42.33, -71.16]), s: [.2, .2], turn: .3 },
  { piece: 'tower_c', at: project([39.3, -76.66]), s: [.3, .12], turn: .2 },
  { piece: 'warehouse', at: project([39.25, -76.58]), s: [.2, .2], turn: .5 },
];
const HQ = project([40.95, -74.35]), BOS_OFC = project([42.37, -71.1]), BAL_OFC = project([39.3, -76.66]);
await patchD('region', { model: 'models/region.glb', items: REGION_ITEMS, hqTop: 100 * .42, anchors: { hq: [HQ[0], 30, HQ[1]], boston: [BOS_OFC[0], 4, BOS_OFC[1]], baltimore: [BAL_OFC[0], 4, BAL_OFC[1]] }, tops: { boston: 100 * .13 * .9, baltimore: 100 * .12 * .9 } });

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
// the cross-dock larger in the picture than before (the concept's scale): nearer, a little steeper
const CLT_VIEW: View = { t: [CLT.at[0] - .9, cy, CLT.at[1] + .3], yaw: -42, pitch: 36, d: 66, fov: 27, shift: DRAWER };
const SAV_VIEW: View = { t: [SAV.at[0] - .6, SAV.y + .16, SAV.at[1] - .4], yaw: -42, pitch: 36, d: 74, fov: 27, shift: DRAWER };
const FLEET_VIEW: View = { t: [FLEET.at[0] + .6, 1.8, FLEET.at[2] + .4], yaw: -56, pitch: 27, d: 47, fov: 30, shift: DRAWER };
// a hub on the map: close enough that its lanes and neighbours read, its name in the middle left of the drawer
// (its aim a little inland: the land and its lanes fill the picture, not the open sea)
const hubView = (p: XZ): View => ({ t: [p[0] - 110, 4, p[1] + 20], yaw: 18, pitch: 52, d: 1500, fov: 20, shift: DRAWER });
// the region from the south-south-west, New York in the middle, Baltimore near and Boston far (the concept's view)
// each office's view puts that office in the middle of the picture left of the drawer
// all three offices in every Offices view (the concept's: Baltimore near, Newark in the middle, Boston far), the
// chosen one drawn a little toward the middle
const OFC_MID: XZ = [(at('baltimore')[0] + at('boston')[0]) / 2 + 30, (at('baltimore')[1] + at('boston')[1]) / 2 - 70];
const office = (p: XZ): View => ({ t: [OFC_MID[0] + (p[0] - OFC_MID[0]) * .22, 3, OFC_MID[1] + (p[1] - OFC_MID[1]) * .22], yaw: -20, pitch: 42, d: 1720, fov: 20, shift: DRAWER });
const OFFICES: Record<string, View> = { 'ofc-newark': office(at('newark')), 'ofc-boston': office(at('boston')), 'ofc-baltimore': office(at('baltimore')) };
// a story's stop on the map: nearer than the whole coast, the stop's name and the way on readable
const storyView = (p: XZ): View => ({ t: [p[0], 4, p[1]], yaw: 14, pitch: 50, d: 980, fov: 20, shift: DRAWER });
// a story's stop at a hub with a model: the diorama itself; near Newark: the harbour with the HQ
const NEWARK_STORY: View = { t: [at('newark')[0] + 10, 3, at('newark')[1] - 10], yaw: -20, pitch: 44, d: 1050, fov: 20, shift: DRAWER };
const stopView = (p: XZ): View => p === at('charlotte') ? CLT_VIEW : p === at('savannah') ? SAV_VIEW : p === at('newark') || p === at('brooklyn') ? NEWARK_STORY : storyView(p);

// ================================================================ the content

const Q = (id: string, rest: Record<string, unknown> = {}) => ({ id, ...rest });
const photo = (n: string) => `photos/${n}.jpg`;
const MONTHLY = SEASON;

// ---- the stories: their stops (step ids), times, photos, figures, a line each
type Stop = { id: string; hub: XZ; place: string; short?: string; time: string; title: string; photo: string; kpis: [string, string, string]; labels?: [string, string, string]; note: string; leg?: number };
const STORIES: { key: string; label: string; title: string; route: string; ref: string; stops: Stop[] }[] = [
  { key: 'coffee', label: 'Retail & Coffee', title: 'Coffee equipment for a Brooklyn roastery', route: 'Savannah → Brooklyn', ref: 'VF-48213', stops: [
    { id: 'cs-coffee-1', hub: at('savannah'), place: 'Port of Savannah', time: 'Mon 06:40', title: 'Off the ship, onto the chassis', photo: 'sav-crane', kpis: ['38 min', '40 ft', '$1.86'], labels: ['Gate clear', 'Container', 'Cost / mile'], note: 'A 40 ft container of espresso machines and green coffee leaves the vessel and clears the gate in 38 minutes.' },
    { id: 'cs-coffee-2', hub: at('charlotte'), place: 'Charlotte CLT-04', time: 'Mon 12:55', title: 'Cross-docked in 47 minutes', photo: 'clt-floor', kpis: ['6h 15m', '210 kg', '$1.84'], note: 'Unloaded, sorted with two other roasters\' freight, reloaded into a 53 ft van heading north.', leg: 4.6 },
    { id: 'cs-coffee-3', hub: at('richmond'), place: 'Richmond relay', time: 'Mon 19:30', title: 'A fresh driver takes over', photo: 'cs-relay', kpis: ['12h 50m', '390 kg', '$1.82'], note: 'Drivers swap at the relay yard, so the load keeps rolling and no one runs past their hours.', leg: 4.2 },
    { id: 'cs-coffee-4', hub: BRIDGE, place: 'I-95, Susquehanna', time: 'Tue 00:05', title: 'Through the night on I-95', photo: 'cs-bridge', kpis: ['17h 25m', '520 kg', '$1.81'], note: 'Night miles on the bridge north of Baltimore: no traffic, the IoT feed reporting every 90 seconds.', leg: 3.8 },
    { id: 'cs-coffee-5', hub: at('newark'), place: 'Newark EWR-01', time: 'Tue 05:30', title: 'Split for the last mile', photo: 'ewr-dc', kpis: ['22h 50m', '640 kg', '$1.80'], note: 'The pallets go onto a box truck sized for Brooklyn streets.', leg: 3.6 },
    { id: 'cs-coffee-6', hub: at('brooklyn'), place: 'Brooklyn roastery', time: 'Tue 11:32', title: 'Dock to door in 28h 52m', photo: 'cs-coffee', kpis: ['28h 52m', '700 kg', '$1.79'], note: '890 miles and six stops, every one on the map as it happened. The roastery signed at 11:32.', leg: 2.6 },
  ] },
  { key: 'pharma', label: 'Cold-Chain Pharma', title: 'Vaccines at 2–8 °C for a Boston hospital', route: 'Atlanta → Boston', ref: 'VF-50771', stops: [
    { id: 'cs-pharma-1', hub: at('atlanta'), place: 'Atlanta pharma DC', time: 'Wed 21:00', title: 'Packed at 4.0 °C', photo: 'cs-pharma', kpis: ['4.0 °C', '12', '$2.41'], labels: ['Packed at', 'Pallets', 'Cost / mile'], note: 'Twelve insulated pallets, each with its own logger, loaded into a pre-cooled reefer.' },
    { id: 'cs-pharma-2', hub: at('charlotte'), place: 'Charlotte CLT-04', time: 'Thu 01:20', title: 'Checked, never opened', photo: 'cs-reefer-load', kpis: ['4h 20m', '160 kg', '$2.38'], note: 'The reefer stays sealed: its temperature is read from the trailer\'s telemetry, 4.1 °C.', leg: 4.4 },
    { id: 'cs-pharma-3', hub: at('richmond'), place: 'Richmond relay', time: 'Thu 07:45', title: 'Relay at the half-way mark', photo: 'cs-relay', kpis: ['10h 45m', '330 kg', '$2.36'], note: 'A cold-chain certified driver takes the second half.', leg: 4.0 },
    { id: 'cs-pharma-4', hub: at('newark'), place: 'Newark Control Tower', time: 'Thu 14:30', title: 'Watched live from Newark', photo: 'ofc-newark', kpis: ['17h 30m', '520 kg', '$2.35'], note: 'An alarm at 7.6 °C would page the tower; this load never went above 4.6 °C.', leg: 4.0 },
    { id: 'cs-pharma-5', hub: at('boston'), place: 'Boston hospital', time: 'Thu 19:55', title: 'Delivered at 4.3 °C', photo: 'cs-hospital', kpis: ['22h 55m', '690 kg', '$2.33'], note: '1,060 miles with the temperature in range the whole way: 99.8% of the fleet\'s chilled loads do the same.', leg: 4.2 },
  ] },
  { key: 'auto', label: 'Automotive Parts', title: 'Parts for an assembly line, just in time', route: 'Norfolk → Harrisburg', ref: 'VF-49304', stops: [
    { id: 'cs-auto-1', hub: at('norfolk'), place: 'Port of Norfolk', time: 'Mon 05:00', title: 'Parts off the ship at Norfolk', photo: 'cs-roro', kpis: ['2', '0 h', '$2.05'], labels: ['Containers', 'Port dwell', 'Cost / mile'], note: 'Transmission parts from Europe, cleared by our customs team before the ship berthed.' },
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

steps.push({ id: 'map', title: 'Varden Freight', move: 1.6, layout: 'lab', controls: ['month', 'cargo'], counters: true, look: { pan: 900, zoom: [.38, 1.15] }, pins: Object.keys(HUBS).filter(id => id !== 'brooklyn').map(id => `hub-${id}`) });
views.map = HOME;

steps.push({
  id: 'hub-clt', title: 'Charlotte Cross-Dock Hub', move: 1.2, layout: 'lab', pins: ['clt-sort', 'clt-docks', 'clt-gate'],
  orbit: { pivot: [CLT.at[0], CLT.y, CLT.at[1]], zoom: [.6, 1.6] }, needs: 'models/charlotte',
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
  orbit: { pivot: [SAV.at[0], SAV.y, SAV.at[1]], zoom: [.6, 1.6] }, needs: 'models/savannah',
  context: { hub: 'Savannah SAV-02', origin: 'Port of Savannah, GA' },
  dossier: {
    photo: photo('sav-yard'), pill: 'Savannah Port · SAV-02', status: 'High capacity', title: 'Savannah Port Drayage Hub', place: 'Georgia, USA',
    kpis: [{ value: '38 min', label: 'Avg. truck turn', delta: '↓ 6m' }, { value: '4,200', label: 'Boxes a week' }, { value: '24/7', label: 'Gate hours' }, { value: '99.0%', label: 'On-time pickups' }],
    badges: ['C-TPAT', 'TWIC', 'ISO 9001'],
    chart: { title: 'Boxes moved', peak: MONTHLY.map(v => r2(v * 1.1 + .04)), current: MONTHLY.map(v => r2(v * .97)), knob: 'month' },
    buttons: [{ label: 'Spec Sheet', id: 'spec-sav', tone: 'outline' }, { label: 'Quote This Lane', id: 'quote-lane', tone: 'amber' }],
  },
});
views['hub-sav'] = SAV_VIEW;

// ---- every other hub: its place on the map, close, with its own dossier (a photo, its figures, a way to its story)
type HubInfo = { id: string; code: string; title: string; place: string; status: string; kpis: [string, string, string?, string?][]; badges: string[]; link?: [string, string] };
const HUB_INFO: HubInfo[] = [
  { id: 'atlanta', code: 'ATL-03', title: 'Atlanta Distribution Hub', place: 'Georgia, USA', status: 'Live', kpis: [['310K', 'Facility size', 'sq ft'], ['48', 'Loading bays', 'dock doors'], ['52 min', 'Avg. turnaround', '', '↓ 4m'], ['99.3%', 'Order accuracy']], badges: ['ISO 9001', 'FSMA', 'GDP'], link: ['Pharma Story', 'go:cs-pharma-1'] },
  { id: 'charleston', code: 'CHS-01', title: 'Charleston Port Hub', place: 'South Carolina, USA', status: 'High capacity', kpis: [['41 min', 'Avg. truck turn', '', '↓ 5m'], ['2,600', 'Boxes a week'], ['24/7', 'Gate hours'], ['98.8%', 'On-time pickups']], badges: ['C-TPAT', 'TWIC', 'ISO 9001'] },
  { id: 'norfolk', code: 'ORF-02', title: 'Norfolk Port & Ro-Ro Hub', place: 'Virginia, USA', status: 'Live', kpis: [['36 min', 'Avg. truck turn', '', '↓ 3m'], ['3,100', 'Boxes a week'], ['1,400', 'Vehicles a week'], ['99.2%', 'On-time pickups']], badges: ['C-TPAT', 'TWIC', 'ISO 9001'], link: ['Auto Story', 'go:cs-auto-1'] },
  { id: 'richmond', code: 'RIC-05', title: 'Richmond Relay Yard', place: 'Virginia, USA', status: 'Live', kpis: [['19 min', 'Avg. driver swap', '', '↓ 2m'], ['340', 'Relays a week'], ['24/7', 'Yard hours'], ['100%', 'Hours compliance']], badges: ['SmartWay', 'ELD', 'ISO 9001'], link: ['Coffee Story', 'go:cs-coffee-3'] },
  { id: 'baltimore', code: 'BAL-02', title: 'Baltimore Cross-Dock', place: 'Maryland, USA', status: 'Live', kpis: [['210K', 'Facility size', 'sq ft'], ['44 min', 'Avg. turnaround', '', '↓ 6m'], ['1,900', 'Entries a month'], ['99.0%', 'Order accuracy']], badges: ['C-TPAT', 'ISO 9001', 'IATF'], link: ['Customs Desk', 'go:ofc-baltimore'] },
  { id: 'harrisburg', code: 'HBG-01', title: 'Harrisburg Distribution Hub', place: 'Pennsylvania, USA', status: 'Live', kpis: [['380K', 'Facility size', 'sq ft'], ['52', 'Loading bays', 'dock doors'], ['49 min', 'Avg. turnaround', '', '↓ 3m'], ['99.4%', 'Order accuracy']], badges: ['ISO 9001', 'IATF', 'FSMA'], link: ['Auto Story', 'go:cs-auto-4'] },
  { id: 'boston', code: 'BOS-01', title: 'Boston Harbor Hub', place: 'Massachusetts, USA', status: 'Live', kpis: [['1,800', 'Drops a week'], ['33 min', 'Avg. turnaround', '', '↓ 2m'], ['5:30', 'First wave out', 'a.m.'], ['99.5%', 'On-time delivery']], badges: ['GDP', 'ISO 9001', 'SmartWay'], link: ['Boston Office', 'go:ofc-boston'] },
];
const hubStep = (h: HubInfo, i: number) => ({
  id: `hub-${h.id.slice(0, 3)}`, title: h.title, move: 1.2, layout: 'lab', look: { pan: 160, zoom: [.5, 1.4] }, set: { cargo: 'All' },
  pins: Object.keys(HUBS).filter(id => id !== 'brooklyn').map(id => `hub-${id}`),
  context: { hub: `${h.title.split(' ')[0]} ${h.code}`, origin: `${h.title.split(' ')[0]}, ${h.place.split(',')[0]}` },
  dossier: {
    photo: photo(`hub-${h.id}`), pill: `${h.title.split(' ')[0]} · ${h.code}`, status: h.status, title: h.title, place: h.place,
    kpis: h.kpis.map(([value, label, unit, delta]) => ({ value, label, ...(unit && { unit }), ...(delta && { delta }) })),
    badges: h.badges,
    chart: { title: 'Throughput volume', peak: MONTHLY.map(v => r2(v * (1.06 + i * .01) + .05)), current: MONTHLY.map(v => r2(v * (.96 + (i % 3) * .02))), knob: 'month' },
    buttons: [...(h.link ? [{ label: h.link[0], id: h.link[1], tone: 'outline' }] : []), { label: 'Quote This Lane', id: 'quote-lane', tone: 'amber' }],
  },
});
HUB_INFO.forEach((hb, i) => { const st = hubStep(hb, i); steps.push(st); views[st.id] = hubView(at(hb.id)); });

// ---- the fleet: one dossier a cargo chip (All shows the line-up)
const fleetDossier = (o: { photo: string; pill: string; title: string; place: string; kpis: [string, string][]; cta: [string, string]; display?: boolean; live?: { title: string; status: string; caption: string; values: number[] } }) => ({
  photo: photo(o.photo), pill: o.pill, status: 'Active', title: o.title, place: o.place, row: true,
  kpis: o.kpis.map(([value, label]) => ({ value, label })),
  ...(o.display && { display: { photo: photo('fleet-display'), screen: SCREEN, aspect: 1.2008, text: '−18.2 °C', sub: 'SETPOINT' } }),
  ...(o.live && { live: o.live }),
  buttons: [{ label: o.cta[0], id: o.cta[1], tone: 'amber' }],
});
// where the reefer display's blank screen is in its photo (x, y, w, h as parts of it): measured by showcases/logistics/v2/screen.py
const SCREEN: [number, number, number, number] = (await exists(path.join(ASSETS, 'photos/fleet-display.json'))) ? JSON.parse(await readFile(path.join(ASSETS, 'photos/fleet-display.json'), 'utf8')).screen : [.3, .3, .4, .25];
const wave = (n: number, base: number, amp: number, seed: number) => Array.from({ length: n }, (_, i) => r2(base + amp * (Math.sin(i * .42 + seed) * .7 + Math.sin(i * 1.05 + seed * 2) * .22 + Math.sin(i * 2.6 + seed) * .08)));
steps.push({
  id: 'fleet', title: 'Fleet & Equipment', move: 1.2, layout: 'lab', controls: ['cargo'], arrive: 'dissolve',
  orbit: { pivot: [FLEET.at[0] + FLEET_MID[0], 1.6, FLEET.at[2] + FLEET_MID[1]], presets: [{ label: 'Front', deg: 0 }, { label: 'Side', deg: 90 }, { label: 'Rear', deg: -150 }], idle: 10, dolly: .45, zoom: [.7, 1.4] },
  needs: 'models/fleet',
  context: { origin: 'Your dock' },
  dossier: { knob: 'cargo', each: [
    fleetDossier({ photo: 'fleet-yard', pill: 'Varden fleet', title: 'One fleet, three trailer classes', place: 'Based in Charlotte, Newark and Savannah', kpis: [['1,240', 'Tractors'], ['2.4 yrs', 'Fleet age'], ['18%', 'Less CO₂']], cta: ['Book Capacity', 'book-capacity'], live: { title: 'Live fleet', status: '1,118 moving', caption: 'Tractors on the road, today', values: wave(24, 1100, 40, 1) } }),
    fleetDossier({ photo: 'fleet-container', pill: 'Container fleet', title: 'Port drayage & intermodal', place: 'Savannah, Charleston, Norfolk, Newark', kpis: [['380', 'Chassis'], ['42 min', 'Gate turn'], ['99.1%', 'On time']], cta: ['Book Drayage Capacity', 'book-drayage'], live: { title: 'Gate turn', status: 'Under target', caption: 'Minutes at the port gate, this week', values: wave(24, 42, 6, 2) } }),
    fleetDossier({ photo: 'fleet-reefer', pill: 'Reefer fleet', title: 'Cold-chain reefers', place: 'Two zones, −30 °C to +30 °C', kpis: [['420', 'Reefer units'], ['99.8%', 'In range'], ['18%', 'Less CO₂']], cta: ['Book Cold-Chain Capacity', 'book-coldchain'], display: true, live: { title: 'Live temp', status: 'Stable', caption: 'Live temp telemetry', values: wave(28, -18.2, .35, 3) } }),
    fleetDossier({ photo: 'fleet-hauler', pill: 'Auto fleet', title: 'Car haulers', place: 'Port to dealer, six cars a load', kpis: [['96', 'Haulers'], ['6', 'Cars a load'], ['0.02%', 'Damage rate']], cta: ['Book Vehicle Capacity', 'book-vehicles'], live: { title: 'Loads today', status: 'On plan', caption: 'Vehicles delivered, by hour', values: wave(24, 60, 14, 4) } }),
  ] },
  // the callouts on each rig (the chip's: 0 all, 1 containers, 2 chilled, 3 vehicles)
  callouts: [
    { on: 'fleet', anchor: 'reefer-zone', text: 'Dual-zone\ntemperature control', at: [210, 150], tone: 'amber', hl: ['fleet.hl', 1], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-gps', text: 'Real-time\nIoT GPS', at: [92, 236], tone: 'amber', hl: ['fleet.hl', 2], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-skirt', text: 'EPA SmartWay Aero', at: [560, 360], tone: 'amber', hl: ['fleet.hl', 3], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-axle', text: 'Air-ride suspension', at: [565, 400], tone: 'cyan', hl: ['fleet.hl', 4], knob: 'cargo', stops: [2] },
    { on: 'fleet', anchor: 'reefer-unit', text: 'Reefer unit, −30 to +30 °C', at: [400, 460], tone: 'cyan', hl: ['fleet.hl', 5], knob: 'cargo', stops: [2] },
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
  'ofc-newark': { photo: photo('ofc-newark'), pill: 'Newark Control Tower', status: '24/7 live', title: 'Newark HQ & Control Tower', place: 'Newark, New Jersey, USA', row: true, kpis: [{ value: '< 4 min', label: 'Response SLA' }, { value: '24/7/365', label: 'Live dispatch' }, { value: '14', label: 'Dedicated leads' }], person: { photo: photo('exec-newark'), name: 'Elena Vance', role: 'VP, Northeast Operations', quote: 'Every East Coast lane is monitored live, from port gate to final dock.' }, buttons: [{ label: 'Tour the Tower', id: 'schedule-tour', tone: 'outline' }, { label: 'Contact Northeast', id: 'contact-northeast', tone: 'amber' }] },
  'ofc-boston': { photo: photo('ofc-boston'), pill: 'Boston Regional Sales', status: 'Open', title: 'Boston Regional Sales', place: 'Boston, Massachusetts, USA', row: true, kpis: [{ value: '< 2 h', label: 'Quote turnaround' }, { value: '36', label: 'Key accounts' }, { value: '6', label: 'Lane managers' }], person: { photo: photo('exec-boston'), name: 'Daniel Okafor', role: 'Director, New England Sales', quote: 'Ask before lunch and the lane is quoted by the afternoon, with the live map attached.' }, buttons: [{ label: 'Lane Review', id: 'schedule-review', tone: 'outline' }, { label: 'Contact Boston', id: 'contact-boston', tone: 'amber' }] },
  'ofc-baltimore': { photo: photo('ofc-baltimore'), pill: 'Baltimore Customs Desk', status: 'Open', title: 'Baltimore Customs Desk', place: 'Baltimore, Maryland, USA', row: true, kpis: [{ value: '1,900', label: 'Entries a month' }, { value: '4h', label: 'Avg. clearance' }, { value: '98%', label: 'Released same day' }], person: { photo: photo('exec-baltimore'), name: 'Maya Castillo', role: 'Customs Compliance Manager', quote: 'Entries are filed before the vessel berths, so the boxes roll the day they land.' }, buttons: [{ label: 'Baltimore Hub', id: 'go:hub-bal', tone: 'outline' }, { label: 'Contact Customs', id: 'contact-customs', tone: 'amber' }] },
};
const OFFICE_CTX: Record<string, Record<string, string>> = { 'ofc-newark': { desk: 'Northeast', origin: 'Newark, NJ' }, 'ofc-boston': { desk: 'Northeast', origin: 'Boston, MA' }, 'ofc-baltimore': { desk: 'Customs', origin: 'Baltimore, MD' } };
for (const [id, d] of Object.entries(OFFICE_D)) {
  steps.push({ id, title: (d as { title: string }).title, move: 1.2, layout: 'lab', pins: ['office-newark', 'office-boston', 'office-baltimore'], context: OFFICE_CTX[id], dossier: d, look: { pan: 160, zoom: [.6, 1.25] }, set: { cargo: 'All' }, needs: 'models/region',
    switcher: { label: 'Offices', items: [{ label: 'Newark HQ', go: 'ofc-newark' }, { label: 'Boston', go: 'ofc-boston' }, { label: 'Baltimore', go: 'ofc-baltimore' }] } });
  views[id] = OFFICES[id];
}

// ---- the case studies: a scene a stop; the legs between them play (the shipment moves, the camera follows)
STORIES.forEach((s, si) => s.stops.forEach((st, k) => {
  const [o, d] = s.route.split(' → '), places = s.stops.map(x => Object.keys(HUBS).find(id => HUBS[id].at === x.hub)).filter((x): x is string => !!x);
  const model = st.hub === at('charlotte') ? 'models/charlotte' : st.hub === at('savannah') ? 'models/savannah' : undefined;
  steps.push({ id: st.id, title: `${s.label}: ${st.place}`, move: k === 0 ? 1.2 : st.leg!, layout: 'lab', track: s.key, ...(k > 0 && { travel: true }), ...(model && { needs: model }), pins: [`ship-${s.key}`, ...places.map(id => `place-${id}`)], context: { story: s.label, lane: s.route, origin: o, destination: d } });
  views[st.id] = stopView(st.hub);
  if (k > 0) legs.push({ id: st.id, story: si + 1, from: uAt(STORY_PATHS[s.key], s.stops[k - 1].hub), to: uAt(STORY_PATHS[s.key], st.hub), a: stopView(s.stops[k - 1].hub), b: stopView(st.hub) });
  else legs.push({ id: st.id, story: si + 1, from: 0, to: 0, a: stopView(st.hub), b: stopView(st.hub) });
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
  else if (Math.max(prev.d, own.d) / Math.min(prev.d, own.d) > 3 || Math.hypot(own.t[0] - prev.t[0], own.t[2] - prev.t[2]) > .6 * Math.min(prev.d, own.d)) {
    // a dive between a diorama and the map, or a leg between two places further apart than either view shows: up over
    // the map half-way (high enough to see both ends), then down
    const L = (a: number, b: number, k: number) => a + (b - a) * k, apart = Math.hypot(own.t[0] - prev.t[0], own.t[2] - prev.t[2]);
    const mid: View = { t: [L(prev.t[0], own.t[0], .5), L(prev.t[1], own.t[1], .5), L(prev.t[2], own.t[2], .5)], yaw: L(prev.yaw, own.yaw, .5), pitch: Math.max(prev.pitch, own.pitch, 46), d: Math.max(Math.sqrt(prev.d * own.d) * 1.25, apart * 1.5), fov: L(prev.fov, own.fov, .5), shift: DRAWER };
    clips.push(camClip(s.id, [[0, orbit(prev)], [.5, orbit(mid), 'eio'], [1, orbit(own), 'eio']], s.move));
  } else clips.push(camClip(s.id, [[0, orbit(prev)], [1, orbit(own), 'eio']], s.move));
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
const harbour = new Set(['cs-coffee-5', 'cs-coffee-6', 'cs-pharma-4']);
// runs of steps with the region shown, each held across its steps' scenes
{
  const on = (i: number) => steps[i].id.startsWith('ofc-') || harbour.has(steps[i].id);
  let from = 0, val = on(0) ? 1 : 0;
  for (let i = 1; i <= steps.length; i++) {
    const v = i < steps.length ? (on(i) ? 1 : 0) : -1;
    if (v === val) continue;
    const to = i < steps.length ? starts[steps[i].id] : end;
    hold('region', 'show', val, from === 0 ? 0 : from + .001, to + .0005);
    from = to; val = v;
  }
}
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
// a month's own numbers (not the year's running sum): the year's 184,300 shipments spread by the season
const SHARE = [1, .54, .19, .11];
const shipped = (m: number, c: number) => Math.round(184300 * SEASON[m] / 12 * SHARE[c] / 10) * 10;
// on time by month: the winter storms cost a point, the Q4 peak holds (the proof the spec asks for)
const ON_TIME = [94.8, 94.6, 95.7, 96.1, 96.3, 96.2, 95.9, 96.0, 96.4, 96.5, 96.3, 95.8];
const SIDE: Record<string, [number, number]> = { savannah: [-10, -14], richmond: [-10, -14], baltimore: [-12, -14], newark: [-10, -22], harrisburg: [-10, -14], boston: [-10, -14], norfolk: [-18, -4], charleston: [-10, -30] };
const BADGE: Record<string, { photo: string; title: string; line: string; status: string; open?: boolean }> = {
  charlotte: { photo: photo('charlotte'), title: 'Charlotte Cross-Dock Hub', line: 'CLT-04 · Click to step inside', status: 'Live', open: true },
  newark: { photo: photo('newark'), title: 'Newark HQ & Control Tower', line: 'EWR-01 · Newark HQ', status: 'Live' },
  savannah: { photo: photo('savannah'), title: 'Port of Savannah Terminal', line: 'SAV-02 · Step inside', status: 'High capacity' },
  ...Object.fromEntries(HUB_INFO.map(h => [h.id, { photo: photo(`hub-${h.id}`), title: h.title, line: h.code, status: h.status }])),
};
const GO: Record<string, string> = { charlotte: 'hub-clt', savannah: 'hub-sav', newark: 'ofc-newark', ...Object.fromEntries(HUB_INFO.map(h => [h.id, `hub-${h.id.slice(0, 3)}`])) };
const pins: Record<string, unknown> = Object.fromEntries(Object.entries(HUBS).map(([id, h]) => [`hub-${id}`, { on: 'network', anchor: id, text: h.name, look: 'place', offset: SIDE[id] ?? [12, -14], ...(BADGE[id] && { badge: BADGE[id] }), ...(GO[id] && { go: GO[id], hit: [`hub-${id}`] }) }]));
for (const s of STORIES) pins[`ship-${s.key}`] = { on: 'network', anchor: 'ship', text: s.ref, look: 'amber', offset: [20, -42] };
// the stories' places: names only (a story's stop is not a door to the hub)
for (const [id, h] of Object.entries(HUBS)) pins[`place-${id}`] = { on: 'network', anchor: id, text: h.name, look: 'place', offset: id === 'brooklyn' ? [14, 14] : id === 'newark' ? [-14, -4] : SIDE[id] ?? [12, -14] };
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
  title: s.title, ref: s.ref, label: s.label, route: s.route, cta: { label: 'Quote This Lane', id: 'quote-lane' },
  stops: s.stops.map(st => ({ step: st.id, place: st.place, short: st.short ?? st.place.split(/[ ,]/)[0].replace('Port', st.place.split(' ').pop()!), time: st.time, title: st.title, photo: photo(st.photo), note: st.note, kpis: st.kpis.map((value, i) => ({ value, label: (st.labels ?? ['Transit', 'CO₂ saved', 'Cost / mile'])[i] })) })),
}]));
await writeFile(file('lesson.json'), JSON.stringify({
  take: TAKE, mode: 'explore', home: 'map', brand: 'Varden Freight', sound: 'off', chrome: 'atlas', fill: true,
  nav: [{ label: 'Network', go: 'map' }, { label: 'Fleet', go: 'fleet' }, { label: 'Offices', go: 'ofc-newark', match: 'ofc-' }, { label: 'Case Studies', go: 'cs-coffee-1', match: 'cs-' }],
  actions: [{ label: 'Request Quote', id: 'quote', tone: 'dark' }, { label: 'Guided Tour', id: 'tour', tone: 'outline' }],
  knobs: {
    month: { label: 'Month', stops: G.MONTHS, notes: G.MONTH_NAMES.map(n => `In ${n}`), drives: ['network.month'], start: 'Nov', style: 'timeline', playMs: 900, ms: 320, chart: MONTHLY, chartNotes: [{ at: 1, text: 'Winter storms' }, { at: 10, text: 'Q4 retail peak' }] },
    cargo: { label: 'Cargo filter', stops: G.CARGO, notes: ['All cargo', 'Containers', 'Chilled', 'Vehicles'], drives: ['network.cargo', 'fleet.kind'], start: 'All', style: 'chips', ms: 700, at: 'counters' },
  },
  moves: { traffic: { drives: ['network.clock', 'fleet.clock'], keys: [[0, 0], [140, 1]], loop: true } },
  ambient: ['traffic'],
  counters: [
    { label: 'Shipments', labelBy: { knob: 'month', labels: G.MONTH_NAMES.map(n => `Shipments in ${n.slice(0, 3)}`) }, knobs: ['month', 'cargo'], values: table(shipped) },
    // chilled freight counts temperature compliance, not on-time (the spec's "swapping" KPI)
    { label: 'On time', labelBy: { knob: 'cargo', labels: ['On time', 'On time', 'Temp in range', 'On time'] }, knobs: ['month', 'cargo'], unit: '%', decimals: 1, spark: true, values: table((m, c) => c === 2 ? Math.round(Math.min(99.9, 99.5 + [0, -.1, .1, .2, .2, .1, -.1, 0, .2, .3, .2, .1][m]) * 10) / 10 : Math.round((ON_TIME[m] + [0, -.3, .4, -.6][c]) * 10) / 10) },
    { label: 'Miles driven', knobs: ['month', 'cargo'], millions: true, decimals: 2, values: table((m, c) => Math.round(shipped(m, c) * G.MILES_PER_SHIPMENT)) },
  ],
  tracks,
  tour: [
    { step: 'map', hold: 8, set: { cargo: 'All', month: 'Nov' }, title: 'The East Coast network', text: 'Ten hubs from Savannah to Boston, every lane live. The brighter a lane, the more freight on it this month.' },
    { step: 'hub-clt', hold: 10, spot: 'clt-docks', title: 'Charlotte Cross-Dock', text: 'Our busiest hub: 64 doors, freight in and out again in 47 minutes on average.' },
    { step: 'fleet', hold: 9, set: { cargo: 'Chilled' }, title: 'The chilled reefer', text: 'Two temperature zones, read live on every trailer: 99.8% of chilled loads stay in range.' },
    { step: 'ofc-newark', hold: 9, title: 'Newark Control Tower', text: 'Every lane watched 24/7 from Newark; any alarm answered in under four minutes.' },
    { step: 'cs-coffee-1', hold: 6, title: 'A real shipment', text: 'Espresso machines for a Brooklyn roastery, off the ship at Savannah on a Monday morning.' },
    { step: 'cs-coffee-2', hold: 8, title: 'Through Charlotte', text: 'Cross-docked in 47 minutes and on north: 28 hours from quay to the roastery\'s door.' },
    { step: 'map', hold: 9, set: { cargo: 'All' }, quote: true, title: 'Your lane, quoted', text: 'Tell us where your freight goes: a lane plan and a price within a business day.' },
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
