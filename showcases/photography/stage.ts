// The ten-step aperture lesson laid out on its board (phase 2, lesson-plan.md): the stage's parts, one take whose
// camera visits each step's view and whose optics (fx: photo, focus, light) follow it, and lesson.json. Run while the
// views were being tuned; after that the board's files are the lesson, edited in the app (Lesson, Motion graph,
// Objects, the chat) or by hand, not by running this again over them.
//   node --import tsx showcases/photography/stage.ts
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import type { LessonFile } from '../../src/lesson/build.ts';
import type { MotionDoc, Sequence } from '../../src/mg/types.ts';
import { projectDir, readMotion, writeMotion } from '../../tools/motion/store.ts';

const ID = 'demystifying-aperture', TAKE = 'scale@lesson';
type V3 = [number, number, number];
/** An orbit (the camera's channel) from where it stands and what it looks at, and its lens (vertical degrees). */
function orbit(eye: V3, target: V3, lens: number): number[] {
  const d = [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]], dist = Math.hypot(...d);
  const r = (n: number, k = 10) => Math.round(n * k) / k;
  return [r(target[0]), r(target[1]), r(target[2]), r(Math.atan2(d[0], d[2]) * 180 / Math.PI, 100), r(Math.asin(d[1] / dist) * 180 / Math.PI, 100), r(dist), lens];
}
const dist = (a: V3, b: V3) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));

/**
 * Where the camera must look from `eye` (lens: vertical degrees) for `subject` to land at `at` on the 912 × 492
 * picture: clear of a step's card at its top left and its dock at its foot. Found by turning the camera a little at a
 * time until it is there.
 */
function aim(eye: V3, subject: V3, at: [number, number], lens: number): V3 {
  const cam = new THREE.PerspectiveCamera(lens, 912 / 492, 1, 20000), target = new THREE.Vector3(...subject), p = new THREE.Vector3();
  const right = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < 60; i++) {
    cam.position.set(...eye); cam.up.set(0, 1, 0); cam.lookAt(target); cam.updateMatrixWorld();
    p.set(...subject).project(cam);
    const ex = at[0] - (p.x + 1) / 2 * 912, ey = at[1] - (1 - p.y) / 2 * 492;
    if (Math.hypot(ex, ey) < .5) break;
    const d = target.distanceTo(cam.position), ppu = 246 / (d * Math.tan(lens * Math.PI / 360));
    right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
    target.addScaledVector(right, -ex / ppu * .8).addScaledVector(up, ey / ppu * .8);
  }
  return [target.x, target.y, target.z];
}

/** An orbit's eye and target. */
function eyeOf(o: number[]): { eye: V3; target: V3; lens: number } {
  const [tx, ty, tz, yaw, pitch, d, lens] = o, y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  return { target: [tx, ty, tz], eye: [tx + Math.sin(y) * Math.cos(p) * d, ty + Math.sin(p) * d, tz + Math.cos(y) * Math.cos(p) * d], lens };
}
/**
 * A camera move as keys of its orbit: the eye and the target carried from one view to the next on an arc that rises
 * over the town (a third of the way across, at most 420 mm), eased in and out, its yaw never turning the long way round.
 * (Orbits eased straight from one to the next swung the camera through the cars, a house and a mountain.)
 */
function arcKeys(from: number[], to: number[], lag: [number, number] = [.22, .8]): unknown[] {
  const a = eyeOf(from), b = eyeOf(to), N = 8, keys: unknown[] = [[0, from]];
  // a turn rises too: from the lens to the town the camera barely moves but looks the other way, and a low turn sweeps
  // across bare studio; risen, it looks down on both (a crane up and over)
  const dir = (v: { eye: V3; target: V3 }) => { const d = [v.target[0] - v.eye[0], v.target[1] - v.eye[1], v.target[2] - v.eye[2]], l = Math.hypot(...d); return d.map(x => x / l); };
  const da = dir(a), db = dir(b), turn = Math.acos(Math.max(-1, Math.min(1, da[0] * db[0] + da[1] * db[1] + da[2] * db[2]))) * 180 / Math.PI;
  const lift = Math.min(450, Math.max(dist(a.eye, b.eye) * .35, turn / 180 * 420));
  let lastYaw = from[3];
  for (let k = 1; k <= N; k++) {
    const u = k / N, e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
    const L = (p: V3, q: V3, f: number): V3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
    // the eye on its arc; the aim stays on the old subject as the eye rises and reaches the new one as it comes down,
    // panning across at the top (aimed straight along the gap between them, it looked down at bare floor)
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

/** The lens's middle and its axis (the lens at the origin, its glass toward +z). */
const LENS: V3 = [0, 36.6, 0];
/**
 * A move between the lens and a photo of the town, through the lens: round to the lens's back with the lens in the
 * middle of the picture, in through its back, through the iris's opening (the town seen through it) and out past its
 * glass into the photo; or the same backwards. The photo is what the lens sees, and the picture is never empty (a turn
 * from the lens to the town in the open swept across bare studio). `from` and `to` are the two ends' orbits; `side`
 * puts in the way round from a view of the lens's face (the side it is already on); `back` the reverse.
 */
function throughKeys(from: number[], to: number[], o: { inward: boolean; side: boolean }): unknown[] {
  const a = eyeOf(from), b = eyeOf(to), ahead: V3 = [0, 37, 700];
  // from outside behind the lens to just past its glass, each looking along the axis (the first at the lens itself)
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

// what the camera looks at: the lens (its views as orbits round it, the camera about 0.3 m in front of it), or the town
// through the lens (photo: the camera between the lens and the town, focused on its subject, which lands at a spot of
// the picture). The town stands TOWN mm farther than its own origin, so the lens's views have room in front of it.
const TOWN = 220;
const CAR: V3 = [-12, 26, 305 + TOWN], CAR2: V3 = [383, 26, 771 + TOWN], TRAIN: V3 = [-363, 38, 810 + TOWN], PEAK: V3 = [-80, 883, 2760 + TOWN], PINES: V3 = [60, 106, 520 + TOWN];
interface View { orbit: number[]; photo: 0 | 1; focus?: number; light?: 0 | 1 }
const photo = (eye: V3, subject: V3, at: [number, number], lens: number, focusOn: V3 = subject, light: 0 | 1 = 0): View =>
  ({ orbit: orbit(eye, aim(eye, subject, at, lens), lens), photo: 1, focus: dist(eye, focusOn), light });
const VIEWS: Record<string, View> = {
  start: { orbit: orbit([-1100, 900, -800], [-60, 60, 900 + TOWN], 34), photo: 0 },
  lensIntro: { orbit: [-44, 22, 6, 22, 12, 290, 28], photo: 0 },
  lensFront: { orbit: [-39, 8, 17.4, 24, 12, 300, 28], photo: 0 },
  photoCar: photo([0, 40, 210], CAR, [600, 222], 27),
  photoTrain: photo([90, 90, 400], TRAIN, [600, 268], 40),
  photoTown: photo([120, 95, 300], [-300, 60, 1300 + TOWN], [560, 170], 40, CAR2, 1),
  // the lens's face whole, its turning arrows and its glow clear of the picture's top and the readout below it
  lensRing: { orbit: orbit([-140, 165, 255], aim([-140, 165, 255], [0, 36.6, -2], [640, 215], 28), 28), photo: 0 },
  photoTrainClose: photo([-190, 44, 780], TRAIN, [585, 205], 28),
  // the near pines on the right, the peak at the top's middle, nothing cut at an edge (worked out by projecting the town)
  photoLandscape: photo([260, 80, 320], PEAK, [540, 75], 42, PINES),
  photoQuiz: photo([40, 50, 260], CAR, [600, 300], 32),
  // over the lens's shoulder: the lens before the town, the mountains and the sky filling the back
  overview: { orbit: orbit([-230, 110, -300], aim([-230, 110, -300], [0, 36, 0], [600, 360], 34), 34), photo: 0 },
};

const STOPS = ['f/1.4', 'f/2', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11', 'f/16', 'f/22'];
type StepIn = LessonFile['steps'][number] & { view: string };
const STEPS: StepIn[] = [
  {
    id: 'intro', title: 'Intro to aperture', move: 1.8, view: 'lensIntro', layout: 'split',
    card: { title: 'What is aperture?', body: 'Inside every lens is a ring of overlapping blades called the **diaphragm**. The hole they leave, the **aperture**, controls two things in every photo: **how much light** gets in, and **how much of the scene** stays sharp.' },
    prompt: 'Point at the lens to see its blades move, then click or tap it.',
    pins: ['blades'], hover: { on: 'lens', move: 'breathe' }, enter: ['breathe-once'],
    goal: { kind: 'clicked', on: 'lens' },
    passed: 'That\'s the diaphragm: nine blades sliding over each other.',
  },
  {
    id: 'scale', title: 'The f-stop scale', move: 1.2, view: 'lensFront', layout: 'lab',
    card: { title: 'The golden rule of f-numbers', body: 'Aperture is measured in **f-stops**, and the scale runs backwards. The f-number divides the **focal length**: on this 50 mm lens, **f/2** is a 25 mm opening and **f/16** about 3 mm. **Small number, big opening.**' },
    prompt: 'Drag across three stops and watch the blades.',
    controls: ['aperture'], pins: ['blades'],
    goal: { kind: 'visited', knob: 'aperture', count: 3 },
    passed: 'Got it! A smaller f-number means a wider opening.',
  },
  {
    id: 'shallow', title: 'Shallow focus', move: 2.2, view: 'photoCar', layout: 'lab', set: { aperture: 'f/8' }, reveal: 'after',
    card: { title: 'Creating soft blur', body: 'Wide open, the lens keeps only a **thin slice** of the scene sharp. The toy car stays crisp while the trees and peaks behind it melt into a creamy blur photographers call **bokeh**. Drag the **loupe** over the car, then the trees.' },
    prompt: 'Open the lens all the way, to f/2 or f/1.4, and watch what happens behind the car.',
    controls: ['aperture'], viewfinder: { knob: 'aperture', badge: true }, loupe: { after: true, at: [585, 222] },
    goal: { kind: 'range', knob: 'aperture', from: 'f/1.4', to: 'f/2', hold: .5 },
    passed: 'That\'s shallow focus: the background melts away.',
    retry: { above: 'Wider still: smaller f-numbers open the lens. Go down to f/2 or f/1.4.' },
  },
  {
    id: 'deep', title: 'Deep focus', move: 1.8, view: 'photoTrain', layout: 'lab', set: { aperture: 'f/2' }, reveal: 'after',
    card: { title: 'Keeping everything sharp', body: 'Closed down to a small opening like **f/16**, the lens keeps a **deep** slice of the scene sharp: the track, the train, the pines and the far peaks all at once. Drag the divider to see the same scene at **f/2**.' },
    prompt: 'Close the lens down to f/16 and watch the mountains.',
    controls: ['aperture'], viewfinder: { knob: 'aperture', badge: true }, compare: { knob: 'aperture', with: 'f/2', after: true },
    goal: { kind: 'range', knob: 'aperture', from: 'f/11', to: 'f/22', hold: .5 },
    passed: 'Deep focus: sharp from the track to the peaks.',
    retry: { below: 'Not yet: the peaks are still soft. Close down further, toward f/16.' },
  },
  {
    id: 'light', title: 'Light effects', move: 1.4, view: 'photoTown', layout: 'lab', set: { aperture: 'f/5.6' },
    card: { title: 'The light trade-off', body: 'Aperture controls **light** too. With the camera\'s other settings locked, opening up floods the sensor and the photo brightens; closing down starves it and the photo darkens. Every full stop **doubles** or **halves** the light: one **EV**.' },
    prompt: 'Turn to both ends of the scale and watch the light meter.',
    controls: ['aperture'], meter: { knob: 'aperture', zero: 'f/5.6' }, viewfinder: { knob: 'aperture', badge: true },
    goal: { kind: 'visited', knob: 'aperture', stops: ['f/1.4', 'f/22'] },
    passed: 'Eight stops from end to end: 256 times the light.',
  },
  {
    id: 'ring', title: 'Change the f-stop', move: 2.2, view: 'lensRing', layout: 'split', set: { aperture: 'f/1.4' },
    card: { title: 'Turn the ring', body: 'On a real lens each full stop is a **click** you can feel. Turning toward bigger numbers closes the blades; toward smaller ones opens them.' },
    prompt: 'Turn the aperture ring to f/4.',
    hint: 'Bigger numbers close the blades. Go past f/2.8 and stop on f/4.',
    ring: { knob: 'aperture', on: 'lens', axis: 'axis' }, onPass: ['glow'],
    goal: { kind: 'equals', knob: 'aperture', value: 'f/4', hold: .4 },
    passed: 'Spot on! You dialled in f/4.',
    retry: { below: 'Still too open: turn on toward the bigger numbers.', above: 'Too far: that\'s narrower than f/4. Turn back toward f/1.4.' },
  },
  {
    id: 'isolate', title: 'Target isolation', move: 2.2, view: 'photoTrainClose', layout: 'lab', set: { aperture: 'f/5.6' },
    card: { title: 'Mission: isolate the train', body: 'The houses and trees behind the train compete for attention. Set an aperture that blurs them away and keeps the train crisp, then press **Capture**.' },
    prompt: 'Make the train stand out, then press Capture.',
    controls: ['aperture'],
    viewfinder: { knob: 'aperture', badge: true, reticles: [{ on: 'town', anchor: 'train', label: 'Train', want: 'sharp' }, { on: 'town', anchor: 'houseTeal', label: 'Background', want: 'soft', sharpFrom: 'f/5.6' }] },
    goal: { kind: 'range', knob: 'aperture', from: 'f/1.4', to: 'f/4', capture: true },
    passed: 'Great shot! Opening up blurred the clutter and made the train the star.',
    retry: { above: 'The background is still too sharp. A smaller f-number opens the lens and blurs it more.' },
  },
  {
    id: 'landscape', title: 'Landscape focus', move: 1.8, view: 'photoLandscape', layout: 'lab', set: { aperture: 'f/5.6' },
    card: { title: 'Mission: landscape focus', body: 'Pines up close, peaks far away: a landscape photographer wants **both** sharp. Set an aperture that brings the far peaks into focus too, then press **Capture**.' },
    prompt: 'Bring the peaks into focus too, then press Capture.',
    controls: ['aperture'],
    viewfinder: { knob: 'aperture', grid: true, badge: true, reticles: [{ on: 'town', anchor: 'pineNear', label: 'Pines', want: 'sharp' }, { on: 'town', anchor: 'peak', label: 'Peaks', want: 'sharp', sharpFrom: 'f/11' }] },
    goal: { kind: 'range', knob: 'aperture', from: 'f/11', to: 'f/22', capture: true },
    passed: 'Perfect landscape setting! The small opening brought the far peaks into focus.',
    retry: { below: 'Look at the peaks: they\'re still soft. Raise the f-number to shrink the opening.' },
  },
  {
    id: 'quiz', title: 'Quick check', move: 1.6, view: 'photoQuiz', layout: 'split', set: { aperture: ['f/1.4', 'f/5.6', 'f/22'] },
    card: { title: 'Read the blur', body: 'Look at the far trees and the peaks. How sharp are they next to the car?' },
    prompt: 'Which f-stop made this photo?',
    viewfinder: {},
    goal: { kind: 'choice', knob: 'aperture', options: ['f/1.4', 'f/5.6', 'f/22'], explain: {
      'f/1.4': 'f/1.4 is wide open: only the car is sharp, the trees and peaks melt into blur.',
      'f/5.6': 'f/5.6 sits in the middle of the scale: the background softens, but stays easy to read.',
      'f/22': 'f/22 is the smallest opening: everything from the car to the peaks is crisp.',
    } },
    passed: 'Correct!', retry: { other: 'Not quite.' },
  },
  {
    id: 'done', title: 'Summary', move: 2.2, view: 'overview', layout: 'split', celebrate: true,
    card: { title: 'You can read the scale', body: '' },
    checklist: [
      '**Size:** a low f-number is a wide opening, a high one a narrow one.',
      '**Focus:** wide open blurs the background; closed down keeps it all sharp.',
      '**Light:** each stop wider doubles the light; each narrower halves it.',
    ],
    xp: 100, cta: { label: 'Next lesson: Shutter speed', id: 'next-lesson' }, secondary: { label: 'Sandbox mode', go: 'sandbox' }, end: true,
  },
  {
    id: 'sandbox', title: 'Sandbox', move: 1.6, view: 'photoCar', layout: 'lab', hidden: true,
    card: { title: 'Play freely', body: 'Turn the aperture and switch views. Nothing to pass here: try **f/1.4** on the car, **f/16** on the landscape.' },
    prompt: 'Turn the aperture, switch views, drag the loupe.',
    controls: ['aperture'], views: [{ label: 'Lens', step: 'scale' }, { label: 'Car', step: 'shallow' }, { label: 'Train', step: 'isolate' }, { label: 'Landscape', step: 'landscape' }],
    loupe: { at: [505, 195] },
  },
];

const motion = await readMotion(ID) as MotionDoc;
const seq = motion.sequences[TAKE] as Sequence;
const lensDef = motion.components.lens as unknown as { channels: Record<string, unknown> };
lensDef.channels = {
  aperture: { kind: 'progress', default: 0, about: '0 → 1 the blades close from f/1.4 (wide open) to f/22, an eighth of the way per full stop' },
  breathe: { kind: 'number', default: 0, about: '−1 → 1 added to the aperture, a quarter of the scale either way: the blades breathing (a move of the lesson\'s own)' },
  glow: { kind: 'progress', default: 0, about: '0 → 1 the aperture ring lit mint round its edges' },
};
motion.components.lensfx = {
  about: 'The camera\'s optics over the whole picture when it is a photo through the lens: depth of field and light, from the same f-stop the lens shows. Draws nothing.',
  size: [10, 10], params: {},
  channels: {
    aperture: { kind: 'progress', default: 0, about: '0 → 1 is f/1.4 → f/22, as the lens\'s (the learner\'s knob drives both)' },
    photo: { kind: 'progress', default: 0, about: '0 → 1 how much the picture is a photo through the lens: 0 in the lens\'s own views' },
    focus: { kind: 'number', default: 300, about: 'mm from the camera to what is sharp' },
    light: { kind: 'progress', default: 0, about: '0 → 1 how much brightness follows the stops (1 where the camera\'s other settings are locked)' },
  },
  code: { file: 'parts/lensfx/lensfx.js' }, made: { by: 'hand', at: Date.now() },
} as MotionDoc['components'][string];
motion.components.toytown = {
  about: 'A toy town on a felt mat in front of the lens: a road with a coral and an amber vintage car, an orange-and-blue train on a loop of track, houses, pines, snow-capped toy mountains, a painted sky. Anchors: car, car2, train, house, pineNear, peak.',
  size: [2700, 3000], params: {}, channels: {},
  code: { file: 'parts/toytown/toytown.js' }, made: { by: 'hand', at: Date.now() },
} as MotionDoc['components'][string];

// the take: the camera from its opening view to each step's, the optics with it
const at0 = { x: 0, y: 0, z: 0 };
seq.instances = [
  { id: 'camera', type: 'camera', about: 'One camera through the lesson: the lens\'s own views, and photo views from where its glass is, looking through it at the town.', at: at0, params: { orbit: VIEWS.start.orbit } },
  { id: 'lens', type: 'lens', about: 'The 50 mm lens on the table, its glass toward the town.', at: at0, params: {} },
  { id: 'fx', type: 'lensfx', about: 'The picture\'s optics: depth of field and light, when it is a photo through the lens.', at: at0, params: {} },
  { id: 'town', type: 'toytown', about: 'The toy town in front of the lens.', at: { x: 0, y: 0, z: TOWN }, params: {} },
] as Sequence['instances'];
const clips: Sequence['clips'] = [];
let t = 0, was: View = VIEWS.start;
const ease = (id: string, target: string, channel: string, value: number | number[], start: number, length: number) =>
  clips.push({ id, target, verb: 'keys', channel, keys: [[0, null], [1, value, 'eio']], start: { at: Math.round(start * 1000) / 1000 }, length, by: 'hand' } as unknown as Sequence['clips'][number]);
// what each view is: the lens's face, a photo of the town, behind the lens (the summary's), the opening's
const kindOf = (view: string) => ({ start: 'start', lensIntro: 'face', lensFront: 'face', lensRing: 'face', overview: 'behind' } as Record<string, string>)[view] ?? 'photo';
let wasView = 'start';
for (const s of STEPS) {
  const v = VIEWS[s.view], len = s.move!, a = kindOf(wasView), b = kindOf(s.view);
  // between the lens and a photo the camera goes through the lens; elsewhere on an arc (the opening aims at the lens early)
  const through = a !== 'photo' && a !== 'start' && b === 'photo' ? { inward: true, side: a === 'face' } : a === 'photo' && b !== 'photo' ? { inward: false, side: b === 'face' } : null;
  const keys = through ? throughKeys(was.orbit, v.orbit, through) : arcKeys(was.orbit, v.orbit, a === 'start' ? [0, .45] : undefined);
  clips.push({ id: `cam-${s.id}`, target: 'camera', verb: 'keys', channel: 'orbit', keys, start: { at: Math.round(t * 1000) / 1000 }, length: len, by: 'hand' } as unknown as Sequence['clips'][number]);
  // the picture becomes a photo as the camera comes out past the glass, and stops being one as it goes back in
  if (v.photo !== was.photo) { const [at, l] = through ? (through.inward ? [t + .62 * len, .38 * len] : [t, .38 * len]) : [t, len]; ease(`photo-${s.id}`, 'fx', 'photo', v.photo, at, Math.round(l * 1000) / 1000); }
  if (v.focus !== undefined && v.focus !== was.focus) ease(`focus-${s.id}`, 'fx', 'focus', v.focus, t, len);
  if ((v.light ?? 0) !== (was.light ?? 0)) ease(`light-${s.id}`, 'fx', 'light', v.light ?? 0, t, Math.min(len, .8));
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

const lesson: LessonFile = {
  take: TAKE,
  knobs: { aperture: { label: 'Aperture', stops: STOPS, drives: ['lens.aperture', 'fx.aperture'], start: 'f/4', ends: ['Large opening', 'Small opening'],
    notes: ['36 mm opening', '25 mm opening', '18 mm opening', '12.5 mm opening', '9 mm opening', '6 mm opening', '4.5 mm opening', '3 mm opening', '2.3 mm opening'] } },
  pins: {
    blades: { on: 'lens', anchor: 'blades', text: 'Diaphragm blades', tip: 'Like the iris of your eye: the blades open wide in dim light and close down in bright light.', offset: [-120, 44], hit: ['blades', 'light', 'iris-rim'] },
  },
  moves: {
    breathe: { drives: ['lens.breathe'], keys: [[0, 0], [1.4, 1], [2.8, 0], [4.2, -1], [5.6, 0]], loop: true },
    'breathe-once': { drives: ['lens.breathe'], keys: [[0, 0], [.9, -1], [2, .8], [3, 0]] },
    glow: { drives: ['lens.glow'], keys: [[0, 0], [.25, 1], [1.6, 1], [2.4, 0]] },
  },
  steps: STEPS.map(({ view: _view, ...s }) => s),
};
await writeFile(path.join(projectDir(ID), 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`laid out ${STEPS.length} steps on ${TAKE}: ${seq.length} s, ${clips.length} clips`);
