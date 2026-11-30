// The aperture lesson's third arc laid out on its board (showcases/photography/v3/README.md): nine steps and a hidden
// sandbox on one take, whose camera visits each step's view and whose optics (fx: photo, focus, dusk) follow it, and
// lesson.json. The picture is the camera chrome's own place on the 1440 × 810 card: 988 × 570.
// Run again after changing a view or a step here; the parts and the look are edited on the board, not here.
//   node --import tsx showcases/photography/v3/stage.ts
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import type { LessonFile } from '../../../src/lesson/build.ts';
import type { MotionDoc, Sequence } from '../../../src/mg/types.ts';
import { projectDir, readMotion, writeMotion } from '../../../tools/motion/store.ts';

const ID = 'demystifying-aperture', TAKE = 'scale@lesson', FW = 988, FH = 570;
type V3 = [number, number, number];
/** An orbit (the camera's channel) from where it stands and what it looks at, and its lens (vertical degrees). */
function orbit(eye: V3, target: V3, lens: number): number[] {
  const d = [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]], dist = Math.hypot(...d);
  const r = (n: number, k = 10) => Math.round(n * k) / k;
  return [r(target[0]), r(target[1]), r(target[2]), r(Math.atan2(d[0], d[2]) * 180 / Math.PI, 100), r(Math.asin(d[1] / dist) * 180 / Math.PI, 100), r(dist), lens];
}
const dist = (a: V3, b: V3) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
/** Where the camera must look from `eye` for `subject` to land at `at` on the picture: found by turning it a little at a time. */
function aim(eye: V3, subject: V3, at: [number, number], lens: number): V3 {
  const cam = new THREE.PerspectiveCamera(lens, FW / FH, 1, 20000), target = new THREE.Vector3(...subject), p = new THREE.Vector3();
  const right = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < 80; i++) {
    cam.position.set(...eye); cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld();
    p.set(...subject).project(cam);
    const ex = at[0] - (p.x + 1) / 2 * FW, ey = at[1] - (1 - p.y) / 2 * FH;
    if (Math.hypot(ex, ey) < .5) break;
    const d = target.distanceTo(cam.position), ppu = FH / 2 / (d * Math.tan(lens * Math.PI / 360));
    right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
    target.addScaledVector(right, -ex / ppu * .8).addScaledVector(up, ey / ppu * .8);
  }
  return [target.x, target.y, target.z];
}
/** How far in front of a camera at `eye` looking at `target` a point is, along its view (what the look's focus is measured in). */
function depth(eye: V3, target: V3, p: V3): number {
  const f = new THREE.Vector3(target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]).normalize();
  return Math.round(f.dot(new THREE.Vector3(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])));
}
function eyeOf(o: number[]): { eye: V3; target: V3; lens: number } {
  const [tx, ty, tz, yaw, pitch, d, lens] = o, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  return { target: [tx, ty, tz], eye: [tx + Math.sin(y) * Math.cos(p) * d, ty + Math.sin(p) * d, tz + Math.cos(y) * Math.cos(p) * d], lens };
}
/** A camera move as keys of its orbit: eye and target carried on an arc that rises over the town, eased, its yaw never the long way round. */
function arcKeys(from: number[], to: number[], lag: [number, number] = [.22, .8]): unknown[] {
  const a = eyeOf(from), b = eyeOf(to), N = 8, keys: unknown[] = [[0, from]];
  const dir = (v: { eye: V3; target: V3 }) => { const d = [v.target[0] - v.eye[0], v.target[1] - v.eye[1], v.target[2] - v.eye[2]], l = Math.hypot(...d); return d.map(x => x / l); };
  const da = dir(a), db = dir(b), turn = Math.acos(Math.max(-1, Math.min(1, da[0] * db[0] + da[1] * db[1] + da[2] * db[2]))) * 180 / Math.PI;
  const lift = Math.min(450, Math.max(dist(a.eye, b.eye) * .35, turn / 180 * 420));
  let lastYaw = from[3];
  for (let k = 1; k <= N; k++) {
    const u = k / N, e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
    const L = (p: V3, q: V3, f: number): V3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
    const eye = L(a.eye, b.eye, e); eye[1] += lift * Math.sin(Math.PI * e);
    const f = Math.min(1, Math.max(0, (e - lag[0]) / (lag[1] - lag[0]))), aimAt = L(a.target, b.target, f * f * (3 - 2 * f));
    const o = k === N ? [...to] : orbit(eye, aimAt, Math.round((a.lens + (b.lens - a.lens) * e) * 10) / 10);
    let yaw = o[3];
    while (yaw - lastYaw > 180) yaw -= 360;
    while (yaw - lastYaw < -180) yaw += 360;
    lastYaw = o[3] = Math.round(yaw * 100) / 100;
    keys.push([Math.round(u * 1000) / 1000, o, 'linear']);
  }
  return keys;
}
const LENS: V3 = [0, 36.6, 0];
/** A move between the lens and a photo of the town, through the lens (behind it, through the iris, out past its glass), or the same backwards. */
function throughKeys(from: number[], to: number[], o: { inward: boolean; side: boolean }): unknown[] {
  const a = eyeOf(from), b = eyeOf(to), ahead: V3 = [0, 37, 700];
  const pass: { eye: V3; target: V3 }[] = [
    { eye: [0, 40, -240], target: LENS }, { eye: [0, 36.8, -70], target: ahead }, { eye: [0, 36.6, 0], target: ahead }, { eye: [0, 37.4, 60], target: ahead },
  ];
  const face = o.inward ? a : b, s = Math.sign(face.eye[0]) || 1, side = { eye: [s * 290, 62, 30] as V3, target: LENS };
  let way = [...(o.side ? [side] : []), ...pass];
  if (!o.inward) way = way.reverse();
  const eyes = [a.eye, ...way.map(w => w.eye), b.eye].map(p => new THREE.Vector3(...p)), aims = [a.target, ...way.map(w => w.target), b.target].map(p => new THREE.Vector3(...p));
  const eyeCurve = new THREE.CatmullRomCurve3(eyes, false, 'centripetal'), aimCurve = new THREE.CatmullRomCurve3(aims, false, 'centripetal');
  const N = 16, keys: unknown[] = [[0, from]];
  let lastYaw = from[3];
  for (let k = 1; k <= N; k++) {
    const u = k / N, e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
    const ey = eyeCurve.getPoint(e), at = aimCurve.getPoint(e);
    const orb = k === N ? [...to] : orbit([ey.x, ey.y, ey.z], [at.x, at.y, at.z], Math.round((a.lens + (b.lens - a.lens) * e) * 10) / 10);
    let yaw = orb[3];
    while (yaw - lastYaw > 180) yaw -= 360;
    while (yaw - lastYaw < -180) yaw += 360;
    lastYaw = orb[3] = Math.round(yaw * 100) / 100;
    keys.push([Math.round(u * 1000) / 1000, orb, 'linear']);
  }
  return keys;
}

// what the camera looks at: the lens, or the town through it. The town stands TOWN mm farther than its own origin.
const TOWN = 220;
const CAR: V3 = [-12, 26, 305 + TOWN], TRAIN: V3 = [-363, 38, 810 + TOWN];
interface View { orbit: number[]; photo: 0 | 1; focus?: number; dusk?: 0 | 1 }
const photo = (eye: V3, subject: V3, at: [number, number], lens: number, o: { dusk?: 0 | 1; focusOn?: V3 } = {}): View => {
  const t = aim(eye, subject, at, lens);
  return { orbit: orbit(eye, t, lens), photo: 1, focus: depth(eye, t, o.focusOn ?? subject), dusk: o.dusk ?? 0 };
};
const lensView = (eye: V3, at: V3, where: [number, number], lens: number): View => ({ orbit: orbit(eye, aim(eye, at, where, lens), lens), photo: 0 });
const VIEWS: Record<string, View> = {
  start: { orbit: orbit([-1100, 900, -800], [-60, 60, 900 + TOWN], 34), photo: 0 },
  // the lens three-quarters on, its front to the picture's left: what the cutaway opens towards
  lensCut: lensView([172, 104, 128], [0, 35, -8], [494, 262], 26),
  // nearer its face: the iris, the measure across it, the ring to turn; the viewfinder card at the top left
  lensFace: lensView([112, 86, 184], [0, 36.6, 6], [505, 300], 27),
  photoCar: photo([0, 40, 210], CAR, [480, 388], 27),
  photoTrain: photo([-40, 78, 600], TRAIN, [545, 345], 38),
  photoLight: photo([-150, 60, 760], TRAIN, [500, 300], 33),
  photoMission: photo([-118, 47, 716], TRAIN, [575, 318], 36),
  photoMatch: photo([40, 50, 260], CAR, [500, 398], 32),
  // (far enough back that the cabins stand at about 1.6 times the train's distance: sharp with it from f/5.6, not before)
  photoDusk: photo([20, 30, 698], TRAIN, [560, 372], 23, { dusk: 1 }),
};

const STOPS = ['f/1.4', 'f/2', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11', 'f/16', 'f/22'];
type StepIn = LessonFile['steps'][number] & { view: string };
const vf = (reticles?: { anchor: string; label: string; want: 'sharp' | 'soft' | 'blurred'; up?: boolean }[], grid = false) => ({ knob: 'aperture', ...(grid && { grid }), ...(reticles && { reticles: reticles.map(r => ({ on: 'town', ...r })) }) });
const STEPS: StepIn[] = [
  {
    id: 'inside', title: 'Inside the lens', move: 1.8, view: 'lensCut', layout: 'split',
    card: { title: 'Aperture is a hole you control', body: 'Inside every lens sits a ring of thin blades, the **diaphragm**. The hole they leave is the **aperture**. Open it and more light reaches the sensor; close it and less does.' },
    prompt: 'Drag across the lens to open and close the blades.',
    hint: 'Press on the lens and drag left or right.',
    also: 'Open a numbered label: the barrel cuts open to show the light\'s path to the sensor.',
    scrub: { knob: 'aperture', on: 'lens', note: true }, enter: ['breathe-once'],
    pins: ['frontGlass', 'blades', 'ring', 'sensor'], switches: [{ knob: 'cutaway', label: 'CUTAWAY' }],
    goal: { kind: 'visited', knob: 'aperture', count: 4 },
    passed: 'That hole is the aperture: nine blades sliding over each other.',
  },
  {
    id: 'scale', title: 'The inverted scale', move: 1, view: 'lensFace', layout: 'split', set: { aperture: 'f/2' }, hold: { caliper: 'On' },
    card: { title: 'The golden rule of f‑numbers', body: 'Aperture is measured in **f-numbers**, and the scale runs backwards. Divide the lens\'s **focal length** (the 50 mm on its front) by the f-number and you get the width of the hole: 50 ÷ 2 = **25 mm**, 50 ÷ 22 = **2.3 mm**. **Small number, large opening.**' },
    prompt: 'Turn the ring on the lens across 3 stops and watch the caliper.',
    hint: 'Press on the lens and drag round it, or scroll over it. The scale below follows the ring.',
    controls: ['aperture'], ring: { knob: 'aperture', on: 'lens', axis: 'axis', rim: 'ring' }, caliper: { knob: 'caliper', on: 'lens', anchor: 'caliper' },
    pip: { step: 'shallow', label: 'VIEWFINDER' }, enter: ['beam'],
    goal: { kind: 'visited', knob: 'aperture', count: 3 },
    passed: 'Got it: a smaller f-number is a wider opening.',
  },
  {
    id: 'shallow', title: 'Shallow focus', move: 2.2, view: 'photoCar', layout: 'split', set: { aperture: 'f/8' },
    card: { title: 'A razor-thin slice', body: 'Wide open, the lens keeps only a **thin slice** of the scene sharp. The car stays crisp while the cabins and string lights behind it melt into glowing orbs: photographers call this soft blur **bokeh**.' },
    also: 'Click the cabins, then the car: the sharp slice moves with the focus. SHARP SLICE draws it on the ground.',
    prompt: 'Open the lens to f/2 or f/1.4 and watch the lights behind the car.',
    controls: ['aperture'], viewfinder: vf(), af: { on: 'town', anchor: 'car' }, tapFocus: true, switches: [{ knob: 'plane', label: 'SHARP SLICE' }],
    goal: { kind: 'range', knob: 'aperture', from: 'f/1.4', to: 'f/2', hold: .5 },
    passed: 'That\'s shallow focus: the background melts away.',
    retry: { above: 'Other way: smaller f-numbers open the lens. Go down to f/2 or f/1.4.' },
  },
  {
    id: 'deep', title: 'Deep focus', move: 1.8, view: 'photoTrain', layout: 'split', set: { aperture: 'f/2' },
    card: { title: 'Sharp from front to back', body: 'Closed down to a small opening, the sharp slice stretches from the track at your feet to the far peaks. Once you are there, drag the divider to compare with **f/2**.' },
    prompt: 'Close down to f/16 or f/22 and watch the snowy peaks.',
    controls: ['aperture'], viewfinder: vf([{ anchor: 'train', label: 'Train', want: 'sharp' }, { anchor: 'peak1', label: 'Peaks', want: 'sharp' }]), af: { on: 'town', anchor: 'train' }, tapFocus: true,
    compare: { knob: 'aperture', with: 'f/2', after: true, x: .2 },
    goal: { kind: 'range', knob: 'aperture', from: 'f/16', to: 'f/22', hold: .5 },
    passed: 'Deep focus: sharp from the track to the peaks.',
    retry: { below: 'Not yet: the peaks are still soft. Close down further, to f/16.' },
  },
  {
    id: 'light', title: 'The light trade-off', move: 1.4, view: 'photoLight', layout: 'split', set: { aperture: 'f/5.6' }, hold: { mode: 'M' }, modes: true,
    card: { title: 'Every stop doubles the light', body: 'In **M** (manual) the shutter stays at 1/250 s, so each stop you open **doubles** the light and each stop you close **halves** it: 1 **EV** a stop.' },
    prompt: 'In M, go to both ends of the scale and watch the meter.',
    also: 'Click the M badge over the picture: in A (aperture priority) the camera changes the shutter to hold the brightness.',
    controls: ['aperture'], meter: { knob: 'aperture', zero: 'f/5.6' }, viewfinder: vf(), af: { on: 'town', anchor: 'train' }, switches: [{ knob: 'zebra', label: 'ZEBRA' }],
    goal: { kind: 'visited', knob: 'aperture', stops: ['f/1.4', 'f/22'] },
    passed: 'Eight stops from end to end: 256 times the light.',
  },
  {
    id: 'isolate', title: 'Mission 1: isolation', move: 1.2, view: 'photoMission', layout: 'split', set: { aperture: 'f/8' },
    card: { title: 'Make the train the star', body: 'The cabins and lights behind the train compete for attention. Choose an aperture that melts them away while the train stays crisp, then press **Capture**.' },
    prompt: 'Blur the background, keep the train sharp, then capture.',
    controls: ['aperture'], viewfinder: vf([{ anchor: 'train', label: 'Train', want: 'sharp' }, { anchor: 'houseTeal', label: 'Background', want: 'blurred', up: true }]), af: { on: 'town', anchor: 'train' }, tapFocus: true, film: true,
    goal: { kind: 'range', knob: 'aperture', from: 'f/1.4', to: 'f/2', capture: true },
    passed: 'A keeper: opening up melted the clutter and made the train the star.',
    retry: { above: 'The cabins are still too clear. A smaller f-number opens the lens and blurs them more.' },
    print: { ok: 'Train isolated, background melted', no: 'Background still competing' },
  },
  {
    id: 'landscape', title: 'Mission 2: landscape', move: .5, view: 'photoMission', layout: 'split', set: { aperture: 'f/4' },
    card: { title: 'Now keep it all', body: 'Same scene, new brief: a landscape photographer wants the train **and** the far peaks sharp. Choose the aperture that stretches the focus from front to back, then press **Capture**.' },
    prompt: 'Keep the focus on the train. Use the aperture alone to make the peaks sharp too, then capture.',
    controls: ['aperture'], viewfinder: vf([{ anchor: 'train', label: 'Train', want: 'sharp' }, { anchor: 'peak1', label: 'Peaks', want: 'sharp' }], true), af: { on: 'town', anchor: 'train' }, tapFocus: true, film: true,
    goal: { kind: 'range', knob: 'aperture', from: 'f/16', to: 'f/22', capture: true },
    passed: 'A keeper: the small opening pulled the far peaks into focus. It needed 1/15 s, though: too slow for a moving train. That is the next lesson.',
    retry: { below: 'Look at the peaks: they\'re still soft. Raise the f-number to shrink the opening.' },
    print: { ok: 'Sharp from train to peaks', no: 'Peaks still soft' },
  },
  {
    id: 'match', title: 'Mastery: match the blur', move: 1.8, view: 'photoMatch', layout: 'split', set: { aperture: 'f/22' },
    target: { stop: 'f/4', label: 'TARGET REFERENCE', caption: 'Match this background blur. Its settings are hidden.', ghost: 'ghost' },
    prompt: 'Dial the aperture until your viewfinder matches the target, then capture.',
    controls: ['aperture'], viewfinder: vf([{ anchor: 'car', label: 'Car', want: 'sharp' }]), af: { on: 'town', anchor: 'car' }, tapFocus: true, film: true, switches: [{ knob: 'ghost', label: 'TARGET SPLIT' }],
    goal: { kind: 'range', knob: 'aperture', from: 'f/2.8', to: 'f/5.6', capture: true },
    passed: 'Matched: you read the blur to within a stop of the reference\'s f/4.',
    retry: { below: 'Too blurry: your lights are bigger orbs than the reference\'s. Close down a little.', above: 'Too sharp: the reference\'s background is softer than yours. Open up.' },
  },
  {
    id: 'tradeoff', title: 'Mastery: the trade-off', move: 1.8, view: 'photoDusk', layout: 'split', sub: true, set: { aperture: 'f/2.8' }, hold: { mode: 'M' },
    card: { title: 'Balance focus and light', body: 'Dusk, **M** mode, shutter fixed at **1/250 s**. Too wide and the picture is too bright and the cabins blur; too narrow and it goes dark.' },
    prompt: 'Turn both checks green, then capture.',
    controls: ['aperture'], meter: { knob: 'aperture', zero: 'f/5.6' }, switches: [{ knob: 'zebra', label: 'ZEBRA' }],
    viewfinder: vf([{ anchor: 'train', label: 'Train', want: 'sharp' }, { anchor: 'houseTeal', label: 'Cabins', want: 'sharp', up: true }]), af: { on: 'town', anchor: 'train' },
    checks: [
      { label: 'Depth', reticles: ['Train', 'Cabins'], ok: 'train and cabins sharp', no: 'cabins not sharp yet' },
      { label: 'Light', ev: [-1, 1], ok: 'safe exposure ({ev})', over: 'too bright ({ev})', under: 'too dark ({ev})', no: 'off balance ({ev})' },
    ],
    goal: { kind: 'range', knob: 'aperture', from: 'f/5.6', to: 'f/8', capture: true },
    passed: 'A keeper: depth and light both hold in the middle stops.',
    retry: { below: 'Close down toward the middle stops.', above: 'Open up toward the middle stops.' },
    print: { ok: 'Sharp and well exposed', no: 'Not balanced yet' },
  },
  {
    id: 'portfolio', title: 'Your portfolio', move: .4, view: 'photoDusk', layout: 'split', celebrate: true, end: true,
    card: { title: 'You mastered aperture', body: '' },
    checklist: [
      '**Size:** a low f-number is a wide opening, a high one a narrow one.',
      '**Focus:** wide open blurs the background; closed down keeps it all sharp.',
      '**Light:** each stop wider doubles the light; each narrower halves it.',
      '**Balance:** the middle stops, f/5.6 to f/8, give depth and enough light.',
    ],
    portfolio: { views: { isolate: 'train', landscape: 'train', match: 'car', tradeoff: 'dusk' }, labels: { isolate: 'Isolation', landscape: 'Landscape', match: 'Matched blur', tradeoff: 'Balanced at dusk' }, fill: [{ step: 'isolate', stop: 'f/1.4' }, { step: 'landscape', stop: 'f/22' }, { step: 'match', stop: 'f/4' }, { step: 'tradeoff', stop: 'f/5.6' }] },
    cta: { label: 'Launch Sandbox Mode', id: 'go:sandbox' },
    secondary: { label: 'Next lesson: Shutter speed →', id: 'next-lesson' },
  },
  {
    id: 'sandbox', title: 'Sandbox', move: 1.6, view: 'photoCar', layout: 'split', hidden: true, modes: true,
    card: { title: 'Play freely', body: 'Every control is yours: turn the aperture, **click** to focus, switch **A** and **M**, change the view. Nothing to pass here.' },
    prompt: 'Try f/1.4 on the car, then f/16 at dusk.',
    controls: ['aperture'], viewfinder: vf(), tapFocus: true, switches: [{ knob: 'plane', label: 'SHARP SLICE' }, { knob: 'zebra', label: 'ZEBRA' }],
    views: [{ label: 'Lens', step: 'scale' }, { label: 'Car', step: 'shallow' }, { label: 'Train', step: 'isolate' }, { label: 'Dusk', step: 'tradeoff' }],
  },
] as StepIn[];

const motion = await readMotion(ID) as MotionDoc;
const seq = motion.sequences[TAKE] as Sequence;
const clips: Sequence['clips'] = [];
let t = 0, was: View = VIEWS.start, wasView = 'start';
(seq.instances.find(i => i.id === 'camera') as { params: Record<string, unknown> }).params.orbit = VIEWS.start.orbit;
const ease = (id: string, target: string, channel: string, value: number | number[], start: number, length: number) =>
  clips.push({ id, target, verb: 'keys', channel, keys: [[0, null], [1, value, 'eio']], start: { at: Math.round(start * 1000) / 1000 }, length, by: 'hand' } as unknown as Sequence['clips'][number]);
const kindOf = (view: string) => view === 'start' ? 'start' : VIEWS[view].photo ? 'photo' : 'face';
for (const s of STEPS) {
  const v = VIEWS[s.view], len = s.move!, a = kindOf(wasView), b = kindOf(s.view);
  // between the lens and a photo the camera goes through the lens; elsewhere on an arc (the opening aims at the lens early)
  const through = a === 'face' && b === 'photo' ? { inward: true, side: true } : a === 'photo' && b === 'face' ? { inward: false, side: true } : null;
  const same = was.orbit.every((n, i) => n === v.orbit[i]);
  const keys = same ? [[0, was.orbit], [1, v.orbit, 'linear']] : through ? throughKeys(was.orbit, v.orbit, through) : arcKeys(was.orbit, v.orbit, a === 'start' ? [0, .45] : undefined);
  clips.push({ id: `cam-${s.id}`, target: 'camera', verb: 'keys', channel: 'orbit', keys, start: { at: Math.round(t * 1000) / 1000 }, length: len, by: 'hand' } as unknown as Sequence['clips'][number]);
  if (v.photo !== was.photo) { const [at, l] = through ? (through.inward ? [t + .62 * len, .38 * len] : [t, .38 * len]) : [t, len]; ease(`photo-${s.id}`, 'fx', 'photo', v.photo, at, Math.round(l * 1000) / 1000); }
  if (v.focus !== undefined && v.focus !== was.focus) ease(`focus-${s.id}`, 'fx', 'focus', v.focus, t, len);
  if ((v.dusk ?? 0) !== (was.dusk ?? 0)) ease(`dusk-${s.id}`, 'fx', 'dusk', v.dusk ?? 0, t, len);
  t += len;
  was = { ...v, focus: v.focus ?? was.focus };
  wasView = s.view;
}
seq.clips = clips;
seq.scene = STEPS[0].id;
seq.span = STEPS.map(s => s.id);
seq.length = Math.round(t * 1000) / 1000;
motion.play = Object.fromEntries(STEPS.map(s => [s.id, TAKE]));
await writeMotion(ID, motion);

const sw = (label: string, drives: string, ms: number) => ({ label, stops: ['Off', 'On'], drives: [drives], ms, sound: 'toggle' as const });
const lesson: LessonFile = {
  take: TAKE, chrome: 'camera', viewport: [1440, 810],
  camera: {
    focal: '50mm', iso: 100, shutter: ['1/4000', '1/2000', '1/1000', '1/500', '1/250', '1/125', '1/60', '1/30', '1/15'], locked: '1/250', knob: 'aperture',
    mode: 'mode', zero: 'f/5.6', scene: 'town', focus: 'fx.focus', coc: .024, band: .09, sharp: .002, blurred: .006, reset: ['mode', 'zebra', 'plane', 'cutaway', 'caliper', 'ghost'],
  },
  knobs: {
    aperture: { label: 'Aperture', stops: STOPS, drives: ['lens.aperture', 'fx.aperture'], start: 'f/4', ends: ['Large opening', 'Small opening'],
      notes: ['36 mm opening', '25 mm opening', '18 mm opening', '12.5 mm opening', '9 mm opening', '6 mm opening', '4.5 mm opening', '3 mm opening', '2.3 mm opening'] },
    cutaway: { label: 'Cutaway', stops: ['Whole', 'Cutaway'], drives: ['lens.cut'], ms: 900, sound: 'toggle' },
    caliper: sw('Caliper', 'lens.caliper', 260),
    plane: sw('Focus plane', 'fx.plane', 260),
    zebra: sw('Zebra', 'fx.zebra', 200),
    mode: { label: 'Exposure mode', stops: ['A', 'M'], drives: ['fx.light'], ms: 320, sound: 'toggle' },
    ghost: { label: 'Reference ghost', stops: ['Off', 'On'], drives: [], sound: 'toggle' },
  },
  pins: {
    frontGlass: { on: 'lens', anchor: 'frontGlass', n: 1, text: 'Front glass', tip: 'Gathers the light from the scene and bends it toward the opening. Its coating gives the green-gold sheen.', offset: [-120, 150], set: { cutaway: 'Cutaway' } },
    blades: { on: 'lens', anchor: 'blades', n: 2, text: 'Diaphragm blades', tip: 'Nine blades slide over each other like the iris of your eye. The hole they leave is the aperture.', offset: [70, 190], hit: ['blades', 'light', 'iris-rim'], set: { cutaway: 'Cutaway' } },
    ring: { on: 'lens', anchor: 'ringTop', n: 3, text: 'Aperture ring', tip: 'Turn it to move the blades. Each click halves or doubles the light.', offset: [-150, -110], hit: ['aperture-ring'] },
    sensor: { on: 'lens', anchor: 'sensor', n: 4, text: 'Sensor plane', tip: 'The camera\'s light-sensitive surface, just behind the lens. A wider opening lets more light land on it.', offset: [110, -130], hit: ['sensor'], set: { cutaway: 'Cutaway' } },
  },
  moves: {
    'breathe-once': { drives: ['lens.breathe'], keys: [[0, 0], [.9, -1], [2, .8], [3, 0]] },
    glow: { drives: ['lens.glow'], keys: [[0, 0], [.25, 1], [1.6, 1], [2.4, 0]] },
    beam: { drives: ['lens.beam'], keys: [[0, 0], [.9, 1]], hold: true },
  },
  steps: STEPS.map(({ view: _view, ...s }) => s),
} as unknown as LessonFile;
// (the Export workspace keeps its last settings in lesson.json: carried over, not laid out here)
const was0 = await readFile(path.join(projectDir(ID), 'lesson.json'), 'utf8').then(t => JSON.parse(t) as { export?: unknown }, () => ({} as { export?: unknown }));
if (was0.export) (lesson as unknown as { export: unknown }).export = was0.export;
await writeFile(path.join(projectDir(ID), 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`laid out ${STEPS.length} steps on ${TAKE}: ${seq.length} s, ${clips.length} clips`);
for (const [k, v] of Object.entries(VIEWS)) console.log(k.padEnd(13), JSON.stringify(v.orbit), v.focus ?? '');
