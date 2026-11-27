// The hubs one can look inside, and the followed shipment's journey (showcases/logistics/PLAN.md, phases 4 and 5): each
// hub's part (where it stands from its place on the map, its resting view, its hotspots), the shipment's ways (each
// vehicle's track through the districts and across the map), the journey's steps (each a stop, with its place, time and
// line for the tracking panel) and the take's clips that play each leg. Used by stage.ts.
import * as G from './geo.ts';

export type Clip = Record<string, unknown> & { id: string };
type View = { x: number; z: number; o: number };
type XZ = [number, number];
/** A way's point: x, z, and its height where it leaves the ground (a bridge's deck). */
type P = [number, number] | [number, number, number];
type Stretch = { pts: P[]; rev?: boolean };

/**
 * A district one can look inside, or the journey stops in: its part type, what it is, where its origin stands from the
 * hub's place on the map (x, z units; Newark and Brooklyn stand apart so their districts do not meet), or its own place
 * (`at`, lat/lon) for a stop that is no hub, turned (`turn`, rad) to lie along the road it shows; its resting view in its
 * own coordinates (x, z, and the m it shows top to bottom), or what it fits right of the hub's card (`fit`, points x, y,
 * z), its hotspots (pins on its part).
 */
export const HUB_PARTS: Record<string, { type: string; about: string; origin: XZ; view: [number, number, number]; fit?: [number, number, number][]; at?: [number, number]; turn?: number; pins?: Record<string, Record<string, unknown>> }> = {
  savannah: {
    type: 'port', about: 'The Port of Savannah: the river, a ship at the quay, two gantry cranes, the yard, the gate.', origin: [0, 0], view: [-30, 14, 92],
    fit: [[-45, 8, -40], [-45, 8, 10], [20, 46, -1.5], [20, 46, -30], [72, 31, -1.5], [72, 31, -30], [44, 6, 30], [-10, 0, 60]],
    pins: {
      cranes: { anchor: 'crane', text: 'Ship-to-shore cranes', tip: 'Each crane moves about 30 containers an hour, ship to chassis. Ours wait in the lane under them.', offset: [24, -30], hit: ['crane1', 'crane2'] },
      ship: { anchor: 'ship', text: 'From Shanghai, 31 days', tip: 'A 14,000-container ship calls every Monday. Our boxes are flagged before it berths.', offset: [20, 10], hit: ['ship'] },
      yard: { anchor: 'yard', text: 'The yard', tip: 'Containers wait here an average of 2.1 days. Ours go straight to the road.', offset: [16, 34], hit: ['yard'] },
      gate: { anchor: 'gate', text: 'Gate to I-95', tip: 'Twelve lanes, open 24 hours. A truck is through in four minutes.', offset: [-140, -10], hit: ['gate'] },
    },
  },
  charlotte: {
    type: 'crossdock', about: 'The Charlotte cross-dock and its district.', origin: [-6, -6], view: [6, 6, 70],
    pins: {
      inbound: { anchor: 'inbound', text: 'Inbound doors', tip: 'Eight doors take trailers in from the ports. Each pallet is scanned as it comes off and given its outbound door.', offset: [-130, -40], hit: ['docks'] },
      outbound: { anchor: 'doorEnd', text: 'Outbound to Richmond', tip: 'The four doors at this end load the linehaul north. A trailer leaves for Richmond every 20 minutes.', offset: [24, -46] },
      yard: { anchor: 'yard', text: 'Container yard', tip: 'Empty containers wait here for the run back to Savannah, stacked up to four high.', offset: [-150, 10], hit: ['yard'] },
      gate: { anchor: 'gate', text: 'Gatehouse', tip: 'Every truck is checked in by a camera reading its plate. The barrier lifts in under a minute.', offset: [20, 20], hit: ['gatehouse'] },
    },
  },
  richmond: { type: 'relay', about: 'The Richmond relay on I-95: the bays where drivers change.', origin: [0, 0], view: [8, -10, 70] },
  // I-95 over the Susquehanna at Havre de Grace, turned 36° to run along the map's I-95 there (north toward its -z)
  bridge: { type: 'bridge', about: 'I-95 over the Susquehanna: a steel truss bridge over the river, traffic both ways.', origin: [0, 0], view: [0, 0, 60], at: [39.585, -76.085], turn: -0.628 },
  newark: {
    type: 'dc', about: 'The Newark distribution centre, Port Newark behind it.', origin: [-150, 60], view: [18, 0, 76],
    fit: [[-36, 10, -16], [36, 10, -16], [-36, 0, 23], [56, 0, 34], [-20, 20, -60], [10, 20, -60]],
    pins: {
      vans: { anchor: 'shed', text: 'Vans for New York', tip: 'Every van is loaded in the order of its stops, last stop first, by 5:30 each morning.', offset: [20, -36], hit: ['vans', 'shed'] },
      court: { anchor: 'court', text: 'Trailers from the south', tip: 'Linehaul trailers from Richmond arrive through the night; the court holds twelve.', offset: [24, -40] },
      port: { anchor: 'port', text: 'Port Newark', tip: 'Next door: containers for New Jersey come off the ships here and skip the trip south.', offset: [20, -20], hit: ['port'] },
    },
  },
  brooklyn: {
    type: 'street', about: 'A Brooklyn street: brownstones, the corner café, the van at the curb.', origin: [0, -150], view: [26, -6, 62],
    fit: [[-24, 17, -18], [54, 16, -34], [56, 0, -12], [-24, 0, 22], [56, 0, 22]],
    pins: {
      cafe: { anchor: 'cafe', text: 'Corner café', tip: 'Gets coffee equipment and beans from one supplier, delivered before the lunch rush.', offset: [20, -40], hit: ['cafe'] },
      street: { anchor: 'street', text: 'One stop of 31', tip: 'This van makes 31 stops a day in Brooklyn; the route is planned overnight round the street-cleaning hours.', offset: [16, 30] },
    },
  },
};

// each vehicle's track through a district, in the district's own coordinates: the rear's track, the nose some 17 m on
// along it (so a vehicle is straight in its lane before its nose reaches a gate or a door); rev: backing, which starts
// by backing along the way it came so the nose does not swing round
const WAYS: Record<string, Record<string, Stretch[]>> = {
  // from under crane 2 (the chassis in the lane between its legs, its nose toward the gate), round to the gate's middle
  // lane and out on the road beyond it
  savannah: { out: [{ pts: [[22, -7.7], [22, 40], [18, 50], [6, 58], [-10, 63], [-16, 68], [-16, 104], [-19, 112], [-19, 140]] }] },
  charlotte: {
    // along the road below the lot past door 12, then backed up into it
    in: [{ pts: [[140, 51], [-4, 51]] }, { rev: true, pts: [[-4, 51], [4, 51], [9, 47], [11.3, 40], [11.5, 30], [11.5, 22.6]] }],
    // out of door 31 at the end, round onto road C and north
    out: [{ pts: [[36.55, 1.5], [52, 1.5], [62, -1], [68, -7], [70.5, -18], [70.5, -130]] }],
  },
  richmond: {
    in: [{ pts: [[-52.75, 140], [-52.75, 74], [-48, 62], [-42, 50], [-36, 40], [-20, 20], [10, 8], [24, 2], [27, -4], [27, -12.5]] }],
    out: [{ pts: [[27, -12.5], [27, -40], [24, -50], [10, -54], [-30, -54], [-42, -60], [-50, -72], [-52.75, -86], [-52.75, -140]] }],
  },
  // in the fast lane north: up the ramp onto the deck (y 6) to the middle of the bridge; on, down the far ramp
  bridge: {
    in: [{ pts: [[4, 160, 0], [4, 96.5, 0], [4, 62.5, 6], [4, 10, 6]] }],
    out: [{ pts: [[4, 10, 6], [4, -62.5, 6], [4, -96.5, 0], [4, -160, 0]] }],
  },
  newark: {
    // down the road on the right, along the lot's far edge past door 07, then backed into it
    in: [{ pts: [[78, 140], [78, 46], [70, 38], [-12, 38]] }, { rev: true, pts: [[-12, 38], [-4, 38], [1, 35], [4, 29], [5, 22], [5, 16.8]] }],
    // the van from beside it, past the waiting vans, out onto the road along the lot
    out: [{ pts: [[26, 24], [54, 24], [64, 27], [70, 33], [73, 42], [78, 50], [90, 55], [140, 55]] }],
  },
  brooklyn: { in: [{ pts: [[-126, 6], [32, 6], [38, 7.6], [44, 7.8]] }] },
};

/**
 * The journey's stops, in order: each a step of the explore piece, its place, time and status line for the tracking
 * panel (its heading "place — time", as on the concept sheets). The times run on: Savannah 06:40 Monday to the café
 * 11:32 Tuesday is the 28 h 52 min of the end.
 */
export const FOLLOW_STEPS: (Record<string, unknown> & { id: string; move: number; place: string; time: string; note?: string })[] = [
  { id: 'f-port', title: 'Following VF-48213', move: 2.4, layout: 'lab', track: 'follow', place: 'Port of Savannah', time: 'Mon 06:40', note: 'Crane 2 is lifting it onto our chassis' },
  { id: 'f-cross', title: 'Following VF-48213', move: 9.4, travel: true, layout: 'lab', track: 'follow', place: 'Charlotte cross-dock', time: 'Mon 14:10', note: 'Cross-docked door 12 to 31 in 47 min' },
  { id: 'f-road', title: 'Following VF-48213', move: 9.4, travel: true, layout: 'lab', track: 'follow', place: 'Richmond relay, I-95', time: 'Mon 20:25', note: 'Driver change: a rested driver takes it north' },
  { id: 'f-bridge', title: 'Following VF-48213', move: 7.2, travel: true, layout: 'lab', track: 'follow', place: 'I-95 near Baltimore', time: 'Tue 00:05', note: 'Headed north toward New York' },
  { id: 'f-dc', title: 'Following VF-48213', move: 10.2, travel: true, layout: 'lab', track: 'follow', place: 'Newark DC', time: 'Tue 05:30', note: 'Sorted onto the last-mile van at door 07' },
  { id: 'f-door', title: 'Following VF-48213', move: 8.6, travel: true, layout: 'lab', track: 'follow', place: 'Brooklyn café', time: 'Tue 11:32', note: 'Delivered, signed for at the counter' },
  { id: 'f-done', title: 'Following VF-48213', move: 3.4, travel: true, layout: 'lab', track: 'follow', card: { title: 'Route complete — delivered!' }, facts: [['', '28 h 52 min'], ['stops', '5'], ['miles', '890']], cta: { label: 'Get a map like this for your network', id: 'contact' }, secondary: { label: 'Back to the map', go: 'map' }, end: true, pins: ['hub-savannah', 'hub-charlotte', 'hub-richmond', 'hub-newark', 'hub-brooklyn'], place: 'Delivered', time: '28 h 52 min' },
];

// ---- the ways in the world ----
/** Where a district's place is on the map: its hub's, or its own for a stop that is no hub. */
export const placeXZ = (id: string): XZ => G.project(HUB_PARTS[id]?.at ?? G.HUBS[id].at);
const hubXZ = placeXZ;
/** A point of a district's own in the world: turned with the district, from its origin (its height kept). */
const world = (id: string, p: P): P => {
  const h = hubXZ(id), o = HUB_PARTS[id].origin, t = HUB_PARTS[id].turn ?? 0, c = Math.cos(t), s = Math.sin(t);
  const x = p[0] * c + p[1] * s, z = -p[0] * s + p[1] * c, r2 = (v: number) => Math.round(v * 100) / 100;
  return [r2(h[0] + o[0] + x), r2(h[1] + o[1] + z), ...(p.length > 2 ? [p[2]] : [])] as P;
};
const local = (id: string, ss: Stretch[]): Stretch[] => ss.map(s => ({ ...s, pts: s.pts.map(p => world(id, p)) }));
/**
 * Across the map from one district's way out to the next's way in, along the carrier's route: its points between the
 * two places, those well clear of both.
 */
function across(route: string, from: Stretch[], to: Stretch[], a: string, b: string): Stretch {
  const r = G.line(G.ROUTES.find(x => x.id === route)!.pts), A = hubXZ(a), B = hubXZ(b), far_ = (p: XZ, h: XZ) => Math.hypot(p[0] - h[0], p[1] - h[1]) > 200;
  const nearest = (h: XZ) => r.reduce((bi, p, i) => Math.hypot(p[0] - h[0], p[1] - h[1]) < Math.hypot(r[bi][0] - h[0], r[bi][1] - h[1]) ? i : bi, 0);
  const ia = nearest(A), ib = nearest(B), between = ia <= ib ? r.slice(ia, ib + 1) : r.slice(ib, ia + 1).reverse();
  return { pts: [from[from.length - 1].pts.at(-1)!, ...between.filter(p => far_(p, A) && far_(p, B)), to[0].pts[0]] };
}
const v1Out = local('savannah', WAYS.savannah.out), v1In = local('charlotte', WAYS.charlotte.in);
const v2Out = local('charlotte', WAYS.charlotte.out), v2RelIn = local('richmond', WAYS.richmond.in), v2RelOut = local('richmond', WAYS.richmond.out);
const v2BrIn = local('bridge', WAYS.bridge.in), v2BrOut = local('bridge', WAYS.bridge.out), v2In = local('newark', WAYS.newark.in);
const v3Out = local('newark', WAYS.newark.out), v3In = local('brooklyn', WAYS.brooklyn.in);
/**
 * Each vehicle's way, as stretches. The trailer's: 0 out of Charlotte, 1 across, 2 into the relay, 3 out of it, 4
 * across, 5 onto the bridge, 6 off it, 7 across, 8 into Newark, 9 backed into door 07.
 */
const ways: Stretch[][] = [
  [...v1Out, across('sav-clt', v1Out, v1In, 'savannah', 'charlotte'), ...v1In],
  [...v2Out, across('clt-ric', v2Out, v2RelIn, 'charlotte', 'richmond'), ...v2RelIn, ...v2RelOut, across('ric-ewr', v2RelOut, v2BrIn, 'richmond', 'bridge'), ...v2BrIn, ...v2BrOut, across('ric-ewr', v2BrOut, v2In, 'bridge', 'newark'), ...v2In],
  [...v3Out, across('ewr-bkn', v3Out, v3In, 'newark', 'brooklyn'), ...v3In],
];
const lengthOf = (ss: Stretch[]) => { let L = 0, last: XZ | null = null; for (const s of ss) for (const p of s.pts) { if (last) L += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; } return L; };
/** The fraction along a way where its first `n` stretches end. */
const mark = (w: Stretch[], n: number) => lengthOf(w.slice(0, n)) / lengthOf(w);
export const SHIP = { ways };

// a way's point and heading at a fraction (as the shipment part has them)
function pose(ss: Stretch[], f: number): { x: number; z: number; hx: number; hz: number } {
  const pts: P[] = [], rev: boolean[] = [];
  for (const s of ss) for (const p of s.pts) { const q = pts.at(-1); if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6) continue; if (q) rev.push(!!s.rev); pts.push(p); }
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = Math.max(0, Math.min(1, f)) * d.at(-1)!;
  let i = 1; while (i < d.length - 1 && d[i] < L) i++;
  const a = pts[i - 1], b = pts[i], k = (L - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const sgn = rev[i - 1] ? -1 : 1;
  return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, hx: sgn * (b[0] - a[0]) / len, hz: sgn * (b[1] - a[1]) / len };
}

/**
 * The view that fits these points of a district (its own x, y, z, in m) into the picture left of the journey's panel:
 * the camera's angle is fixed (yaw 45, pitch 30), so only its target on the ground and the height it shows change.
 */
function frame(id: string, pts: [number, number, number][], [L, T, R, B]: [number, number, number, number] = [36, 30, 640, 462]): View {
  const VIEW = [912, 492], s = pts.map(([x, y, z]) => { const [wx, wz] = world(id, [x, z]); return [.7071 * (wx - wz), .3536 * (wx + wz) - .866 * y]; });
  const xs = s.map(p => p[0]), ys = s.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const ppm = Math.min((R - L) / w, (B - T) / h), o = Math.max(40, VIEW[1] / ppm), k = VIEW[1] / o;
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2 - ((L + R) / 2 - VIEW[0] / 2) / k, cy = (Math.max(...ys) + Math.min(...ys)) / 2 - ((T + B) / 2 - VIEW[1] / 2) / k;
  // the target stands at y 1 (the districts' ground): its screen height is .3536 (x + z) - .866
  const a = cx / .7071, b = (cy + .866) / .3536;
  return { x: Math.round((a + b) / 2 * 10) / 10, z: Math.round((b - a) / 2 * 10) / 10, o: Math.round(o * 10) / 10 };
}

/** A hub's view when one looks inside it: what it fits right of its card, or its own resting target and size. */
export function hubView(id: string): View {
  const hp = HUB_PARTS[id];
  if (hp.fit) return frame(id, hp.fit, [340, 44, 860, 470]);
  const [x, z] = placeXZ(id);
  return { x: x + hp.origin[0] + hp.view[0], z: z + hp.origin[1] + hp.view[1], o: hp.view[2] };
}

/** The take's clips for the journey's legs: the vehicles, the places' actions, the camera following, the route drawn. */
export function followTake(c: { starts: Record<string, number>; hubs: Record<string, XZ>; home: View; done: View; before: View; orbit(v: View): number[]; hubView(id: string): View; move(a: View, b: View, n?: number): [number, number[], string?][]; camClip(id: string, keys: [number, number[], string?][], len: number): Clip }): Clip[] {
  const clips: Clip[] = [], len = (id: string) => FOLLOW_STEPS.find(s => s.id === id)!.move;
  // the views each stop rests on: what it shows fitted into the picture left of the journey's panel (bottom right)
  const REST: Record<string, View> = {
    // crane 2, the container hanging from it over our chassis, the ship under its boom
    'f-port': frame('savannah', [[22, 0, -8], [22, 4, 11], [20, 46, -1.5], [72, 31, -1.5], [2, 31, -1.5], [44, 16, -20], [20, 46, -30], [-30, 8, 10]], [36, 44, 640, 456]),
    // the cross-dock with its roof up like a lid: door 12 with our container, door 31 with the trailer north
    'f-cross': frame('charlotte', [[-9, 0, 23], [11.5, 0, 40], [1.5, 0, 38.5], [-9, 34, -4], [37, 34, -4], [-9, 26, 22], [37, 26, 22], [54, 0, 1.5], [36, 0, -5]], [40, 40, 620, 452]),
    // the bay with our trailer, the diner and its sign, the drivers' way between
    'f-road': frame('richmond', [[22, 0, -31], [27, 4, -12], [63, 8, 17], [37, 0, 18], [50, 8, 2]]),
    // the bridge over the river, our container on its deck mid-span
    'f-bridge': frame('bridge', [[-16, 0, -26], [16, 16, -26], [-16, 16, 26], [16, 0, 26], [4, 10, 10]]),
    // the numbered doors, our container backed into door 07, the van beside it, the vans waiting
    'f-dc': frame('newark', [[-15, 10, 16], [30, 10, 16], [5, 4, 35], [33, 3, 25], [54, 3, 33]]),
    // the van at the curb, the courier's way to the café's door, the café and its neighbours
    'f-door': frame('brooklyn', [[44, 0, 9.5], [51, 0, 9.5], [51, 3, 6.5], [54, 16, -34], [54, 16, -18], [55, 0, -12], [38, 16, -18], [30, 17, -18], [30, 0, -12]], [60, 40, 600, 420]),
    'f-done': c.done,
  };
  /** Keys of a numeric channel over a step's scene: [s, value] pairs (seconds into it), linear between. */
  const ch = (step: string, target: string, channel: string, keys: [number, number][]) => clips.push({ id: `${target}-${channel}-${step}`, target, verb: 'keys', channel, keys: keys.map(([s, v], i) => [Math.round(s / len(step) * 10000) / 10000, Math.round(v * 100000) / 100000, ...(i ? ['linear'] : [])]), start: { at: c.starts[step] }, length: len(step), by: 'hand' });
  const lin = (keys: [number, number][], t: number) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return v0 + (v1 - v0) * (t - t0) / Math.max(1e-6, t1 - t0); } return keys.at(-1)![1]; };
  const sm = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
  /**
   * The camera over a leg, sampled: at rest on `from` until the vehicle sets off, following it (its middle, a little
   * ahead) out of the district while it rises, high over the map, coming down into the next district, at rest on `to`
   * once it has arrived. phases: [t0 leaves, t1 on the map, t2 off the map, t3 arrived] (seconds), the cruise height.
   */
  const follow = (step: string, from: View, to: View, way: number, keys: [number, number][], [t0, t1, t2, t3]: [number, number, number, number], cruise: number) => {
    const L = len(step), out: [number, number[], string?][] = [], near = 260;
    for (let t = 0; t <= L + 1e-6; t += .2) {
      const s = Math.min(t, L), p = pose(ways[way], lin(keys, s)), vx = p.x + p.hx * 9, vz = p.z + p.hz * 9;
      let v: View;
      if (s <= t0) v = from;
      else if (s < t1) { const k = (s - t0) / (t1 - t0); v = { x: from.x + (vx - from.x) * sm(k / .5), z: from.z + (vz - from.z) * sm(k / .5), o: Math.exp(Math.log(from.o) + (Math.log(near) - Math.log(from.o)) * sm(k)) }; }
      else if (s < t2) { const k = (s - t1) / (t2 - t1), hump = Math.sin(Math.PI * k); v = { x: vx, z: vz, o: Math.exp(Math.log(near) + (Math.log(cruise) - Math.log(near)) * Math.pow(hump, .7)) }; }
      else if (s < t3) { const k = (s - t2) / (t3 - t2); v = { x: vx + (to.x - vx) * sm((k - .4) / .6), z: vz + (to.z - vz) * sm((k - .4) / .6), o: Math.exp(Math.log(near) + (Math.log(to.o) - Math.log(near)) * sm(k)) }; }
      else v = to;
      out.push([Math.round(s / L * 10000) / 10000, c.orbit(v), ...(out.length ? ['linear'] : [])] as [number, number[], string?]);
      if (s >= L) break;
    }
    clips.push(c.camClip(step, out, L));
  };
  // f-port: flown to from the map (its scene a move from the view of the step before it on the take); crane 2 has the
  // container off the ship and hangs it over our chassis (the stop rests there, the container swaying a little)
  clips.push(c.camClip('f-port', c.move(c.before, REST['f-port']), len('f-port')));
  ch('f-port', 'savannah', 'lift', [[0, 0], [2.4, .9]]);

  // f-cross: the crane sets it down; the chassis drives out of the port, up the map, into Charlotte and backs into door
  // 12; the roof lifts; the pallets cross to door 31
  {
    const w = ways[0], a = mark(w, 1), b = mark(w, 2), r = mark(w, 3), k: [number, number][] = [[1.0, 0], [2.6, a], [5.2, b], [6.0, r], [6.9, 1]];
    ch('f-cross', 'savannah', 'lift', [[0, .9], [.8, 1]]);
    ch('f-cross', 'shipment', 'loaded', [[0, 0], [.79, 0], [.8, 1]]);
    ch('f-cross', 'shipment', 'p1', k);
    ch('f-cross', 'charlotte', 'roof', [[6.9, 0], [7.7, 1]]);
    ch('f-cross', 'charlotte', 'cross', [[7.7, 0], [8.8, 1]]);
    follow('f-cross', REST['f-port'], REST['f-cross'], 0, k, [1.0, 2.6, 5.2, 6.9], 1500);
  }
  // f-road: the roof comes down; the trailer at door 31 sets off with the shipment, north to the Richmond relay; the drivers swap
  {
    const w = ways[1], a = mark(w, 1), b = mark(w, 2), e = mark(w, 3), k: [number, number][] = [[.8, 0], [2.2, a], [5.0, b], [6.6, e]];
    ch('f-road', 'charlotte', 'roof', [[0, 1], [.8, 0]]);
    ch('f-road', 'shipment', 'cargo2', [[0, 0], [.79, 0], [.8, 1]]);
    ch('f-road', 'shipment', 'p2', k);
    ch('f-road', 'richmond', 'swap', [[6.6, 0], [9.4, .5]]);
    follow('f-road', REST['f-cross'], REST['f-road'], 1, k, [.8, 2.2, 5.0, 6.6], 2200);
  }
  // f-bridge: out of the relay, north on I-95, up onto the Susquehanna bridge, to the middle of it
  {
    const w = ways[1], e = mark(w, 3), f = mark(w, 4), g = mark(w, 5), r = mark(w, 6), k: [number, number][] = [[0, e], [1.4, f], [4.4, g], [5.8, r]];
    ch('f-bridge', 'richmond', 'swap', [[0, .5], [1.6, 1]]);
    ch('f-bridge', 'shipment', 'p2', k);
    follow('f-bridge', REST['f-road'], REST['f-bridge'], 1, k, [.1, 1.4, 4.4, 5.8], 1700);
  }
  // f-dc: off the bridge, north to Newark, past door 07 and backed into it; the forklift carries the boxes to the van
  {
    const w = ways[1], e = mark(w, 6), f = mark(w, 7), g = mark(w, 8), r = mark(w, 9), k: [number, number][] = [[0, e], [1.4, f], [4.2, g], [5.2, r], [6.2, 1]];
    ch('f-dc', 'shipment', 'p2', k);
    ch('f-dc', 'newark', 'load', [[6.2, 0], [9.2, 1]]);
    ch('f-dc', 'shipment', 'cargo3', [[0, 0], [9.19, 0], [9.2, 1]]);
    follow('f-dc', REST['f-bridge'], REST['f-dc'], 1, k, [.1, 1.4, 4.2, 6.2], 1300);
  }
  // f-door: the van out of Newark, across to Brooklyn, to the café's curb; the courier wheels the boxes in
  {
    const w = ways[2], a = mark(w, 1), b = mark(w, 2), k: [number, number][] = [[0, 0], [1.4, a], [3.4, b], [5.2, 1]];
    ch('f-door', 'shipment', 'p3', k);
    ch('f-door', 'brooklyn', 'deliver', [[5.2, 0], [8.4, 1]]);
    follow('f-door', REST['f-dc'], REST['f-door'], 2, k, [.1, 1.4, 3.4, 5.2], 700);
  }
  // f-done: up to the whole map, the way it came drawn in amber
  ch('f-done', 'network', 'route', [[0, 0], [3.0, 1]]);
  clips.push(c.camClip('f-done', c.move(REST['f-door'], REST['f-done']), len('f-done')));
  return clips;
}
