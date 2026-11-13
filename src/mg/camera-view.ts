// The Camera view of the players: a scene's camera seen from outside, so the creator can see what each move does and
// comment on one by its clips rather than describe it in words. It is the left of a split frame (what the camera sees
// is on the right) and takes any shape. A 3D world is drawn through its own renderer from an orbit round it (isometric
// to start; dragged to move it, ⌘-dragged to turn, wheeled to zoom), with the camera's path over the scene as a
// tube, the stretch picked for a comment in orange, a dot where each move starts, and the camera itself where it is at
// the playhead: a body with its lens and the cone it sees. A 2D scene is its stage from the world with the camera's
// frame moving over it and the path of its centre. The moves are the camera node's clips, in the scene's seconds.
import * as THREE from 'three';
import { cameraOf, evaluate } from './evaluate.ts';
import type { MotionScene } from './playback.ts';
import type { Renderer3D } from './render3d.ts';
import type { FrameState, View, View3D } from './types.ts';
import { paintWireframe } from './wireframe.ts';

/** One move of the camera: its clip and when it runs in the scene (seconds from the scene's start, inside it). */
export interface CameraMove {
  id: string; from: number; to: number; /** It ends where it starts: a hold. */ still: boolean;
  /** Its colour, the same on the timeline and on the path (a hold's is grey). */ colour: string;
  /** The clip's ease, as the graph names it. */ ease: string;
  /** How far along the move the camera is, 0 → 1, at even steps over it: its easing as it plays (may overshoot). */ curve: number[];
}
/** The moves' colours in order: none of them the orange of what is picked. */
export const MOVE_COLOURS = ['#7c5cff', '#22b8a6', '#e2b33c', '#e0559a', '#4c9be8', '#8cc04a', '#b07cf0', '#3fc7d9'];
const HOLD_COLOUR = '#8a919b';
/** How the Camera view looks at the world: degrees round (0 from +z) and above the ground, how close, and how far its
 *  centre is moved from the middle of the camera's path (world units; x and y alone on a 2D stage). */
export interface CameraOrbit {
  yaw: number; pitch: number; zoom: number; pan: [number, number, number];
  /** How it looks: round the world (orbit), from behind the scene's camera (follow, third person), or straight onto a
   *  plane of the world (xy from +z, xz from above, yz from +x), orthographic. */
  view?: CameraViewMode;
  /** Following: degrees round the camera from straight behind it, and above it. */
  fyaw?: number; fpitch?: number;
}
export type CameraViewMode = 'orbit' | 'follow' | 'xy' | 'xz' | 'yz';
export const DEFAULT_ORBIT: CameraOrbit = { yaw: 45, pitch: 35.26, zoom: 1, pan: [0, 0, 0], view: 'orbit', fyaw: 0, fpitch: 14 };
/** Where each straight-on view looks from, and its up. */
const PLANES: Record<'xy' | 'xz' | 'yz', { dir: [number, number, number]; up: [number, number, number]; yaw: number; pitch: number }> = {
  xy: { dir: [0, 0, 1], up: [0, 1, 0], yaw: 0, pitch: 2 },
  xz: { dir: [0, 1, 0], up: [0, 0, -1], yaw: 0, pitch: 89 },
  yz: { dir: [1, 0, 0], up: [0, 1, 0], yaw: 90, pitch: 2 },
};
/** The orbit that turns on from a straight-on view (a ⌘-drag starts from where it was looking). */
export const orbitFrom = (o: CameraOrbit): CameraOrbit => o.view === 'xy' || o.view === 'xz' || o.view === 'yz' ? { ...o, view: 'orbit', yaw: PLANES[o.view].yaw, pitch: PLANES[o.view].pitch } : o;
/** How a drag moves the view, from the last drawing: the world's directions right and up on screen, and world units
 *  per canvas pixel. A drag of dx, dy canvas px moves pan by −right·dx·perPx + up·dy·perPx. */
export interface CameraNav {
  right: [number, number, number]; up: [number, number, number]; perPx: number;
  /** The key light as drawn (3D, when it shows): where its sun is in the pane (CSS px), whether it is on the side
   *  facing the view, and the direction (scene → light) a point of the pane puts it at, on that side. */
  light?: { at: [number, number]; front: boolean; from(x: number, y: number, front: boolean): [number, number, number] | null };
}
export const panBy = (pan: [number, number, number], nav: CameraNav, dx: number, dy: number): [number, number, number] =>
  [0, 1, 2].map(i => pan[i] - nav.right[i] * dx * nav.perPx + nav.up[i] * dy * nav.perPx) as [number, number, number];

const sceneLength = (ms: MotionScene) => ms.played.span?.length ?? ms.played.duration;
const offset = (ms: MotionScene) => ms.played.span?.offset ?? 0;

/** The camera's path over the scene, a sample every 1/20 s or so: its view (2D) or eye and target (3D) at each. */
interface Path { t: number[]; view: (View | View3D)[] }
const paths = new WeakMap<object, Path>();
function pathOf(ms: MotionScene): Path {
  const now = ms.shown(), had = paths.get(now);
  if (had) return had;
  const len = sceneLength(ms), off = offset(ms), n = Math.max(40, Math.min(600, Math.round(len * 20)));
  const p: Path = { t: [], view: [] };
  for (let i = 0; i <= n; i++) {
    const t = len * i / n;
    try { const f = evaluate(now.seq, t + off, { timing: now.timing, defs: ms.played.defs }); p.t.push(t); p.view.push(now.seq.dim === '3d' ? f.view3d ?? [0, 60, 80, 0, 0, 0, 35] : f.view); } catch { /* a frame that does not evaluate is left out */ }
  }
  paths.set(now, p);
  return p;
}

/** The scene's camera moves, in order: the camera node's clips that run inside it, cut to it. Worked out once a take. */
const movesCache = new WeakMap<object, CameraMove[]>();
export function cameraMoves(ms: MotionScene): CameraMove[] {
  const now = ms.shown(), had = movesCache.get(now);
  if (had) return had;
  const { seq, timing } = now, cam = cameraOf(seq)?.id ?? 'camera', off = offset(ms), len = sceneLength(ms), path = pathOf(ms), dim3 = seq.dim === '3d';
  const at = (t: number) => { let k = 0; while (k < path.t.length - 1 && path.t[k + 1] <= t) k++; return path.view[k]; };
  // the components a move is measured on: eye and target (3D), or centre and zoom (2D, zoom on a log scale)
  const comps = (v: View | View3D) => dim3 ? v.slice(0, 6) : [v[0], v[1], Math.log(Math.max(1e-3, v[2])) * 1000];
  let k = 0;
  const moves = seq.clips.filter(c => c.target === cam).flatMap(c => {
    const w = timing.solved.get(c.id) ?? timing.laid.get(c.id);
    if (!w) return [];
    const from = Math.max(0, w[0] - off), to = Math.min(len, w[1] - off);
    if (to - from < 1e-3) return [];
    const a = at(from), b = at(to), still = !!a && !!b && a.every((v, i) => Math.abs(v - (b[i] ?? 0)) < 1e-3);
    // its easing: how far along it the camera is at even steps, each component weighted by how far it goes
    const curve: number[] = [];
    if (a && b && !still) {
      const ca = comps(a), cb = comps(b), d = ca.map((x, i) => cb[i] - x), wsum = d.reduce((s, x) => s + Math.abs(x), 0) || 1;
      for (let i = 0; i <= 32; i++) {
        const v = at(from + (to - from) * i / 32), cv = v ? comps(v) : ca;
        curve.push(d.reduce((s, x, j) => s + (Math.abs(x) < 1e-9 ? 0 : (cv[j] - ca[j]) / x * Math.abs(x)), 0) / wsum);
      }
    }
    const ease = c.ease ?? c.keys?.at(-1)?.[2] ?? 'linear';
    return [{ id: c.id, from, to, still, ease, curve, colour: still ? HOLD_COLOUR : '' }];
  }).sort((x, y) => x.from - y.from);
  for (const m of moves) if (!m.still) m.colour = MOVE_COLOURS[k++ % MOVE_COLOURS.length];
  movesCache.set(now, moves);
  return moves;
}

/** How a picked node is marked in the picture (frame px): a 3D node by its bounding box's edges as the camera sees
 *  them, a 2D one by the box round its outline; `at` is where its name goes. */
export type NodeMark = { edges: [[number, number], [number, number]][]; at: [number, number] } | { rect: [number, number, number, number]; at: [number, number] };
let scratch: CanvasRenderingContext2D | null = null;
export function nodeMark(ms: MotionScene, id: string, s: number): NodeMark | null {
  const { seq, timing } = ms.shown();
  if (seq.dim === '3d') {
    const r = ms.world?.();
    // the renderer's own record of what it built (private to it: read, never changed, here)
    const obj = (r?.['built'] as Map<string, { obj: THREE.Object3D }> | undefined)?.get(id)?.obj;
    if (!r || !obj || !obj.visible) return null;
    // what shows of it: its visible meshes, not parts it keeps hidden (or faded out) for other moments
    const b = new THREE.Box3(), part = new THREE.Box3();
    obj.updateMatrixWorld(true);
    obj.traverseVisible(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      if (mats.every(x => x.transparent && x.opacity < .05)) return;
      m.geometry.boundingBox ?? m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) b.union(part.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    });
    if (b.isEmpty()) return null;
    const [FW, FH] = r.framePx, cam = r.camera;
    const corner = (i: number) => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam);
    const q = [0, 1, 2, 3, 4, 5, 6, 7].map(corner), px = (v: THREE.Vector3): [number, number] => [(v.x + 1) / 2 * FW, (1 - v.y) / 2 * FH];
    const edges: [[number, number], [number, number]][] = [];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { const c = a | bit; if (c === a) continue; if (q[a].z < 1 && q[c].z < 1 && q[a].z > -1 && q[c].z > -1) edges.push([px(q[a]), px(q[c])]); }
    if (!edges.length) return null;
    const pts = edges.flat(), top = pts.reduce((m, p) => (p[1] < m[1] ? p : m));
    return { edges, at: [Math.max(4, Math.min(FW - 80, top[0])), Math.max(18, top[1])] };
  }
  scratch ??= Object.assign(document.createElement('canvas'), { width: 1600, height: 900 }).getContext('2d');
  if (!scratch) return null;
  const frame = evaluate(seq, s + offset(ms), { timing, defs: ms.played.defs });
  const hit = paintWireframe(scratch, frame, { mode: 'camera' }).find(h => h.id === id);
  if (!hit?.pts.length) return null;
  const [FW, FH] = ms.played.frame ?? [1600, 900];
  const xs = hit.pts.map(p => p[0] * FW / 1600), ys = hit.pts.map(p => p[1] * FH / 900);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { rect: [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0], at: [x0, Math.max(18, y0)] };
}

/** The moves a stretch of the scene covers (any part of them). */
export const movesIn = (moves: CameraMove[], [a, b]: [number, number]) => moves.filter(m => m.to > a + .05 && m.from < b - .05);

/** A comment's words with what it is about: the stretch, the camera clips in it and the take. Read by the agents. */
export function cameraNoteText(words: string, o: { scene: string; range: [number, number]; moves: CameraMove[]; take?: string }) {
  const f = (v: number) => v.toFixed(1), clips = o.moves.map(m => `${m.id} (${f(m.from)}–${f(m.to)} s${m.still ? ', a hold' : ''})`);
  return `${words}\n[Camera: ${f(o.range[0])}–${f(o.range[1])} s of scene ${o.scene}; ${clips.length ? `camera clips ${clips.join(', ')}` : 'no camera clip runs then'}${o.take ? `; take ${o.take}` : ''}]`;
}

// The key light: the look's sun (its shadow-casting directional light, else its brightest), shown in the Camera view
// and dragged there to try it from another direction. A trial lives only in the player's world, never in the look: the
// creator sends it to the agent as a comment and the agent writes it into the look's code. A look may place its sun
// again every frame (to fit the shadow to the camera), so the trial turns it just before each draw, keeping the look's
// target and distance and changing only where it shines from.
interface KeyLight {
  light: THREE.DirectionalLight;
  /** Where the look has it shine from, scene → light (unit), and how far from its target. */ look: THREE.Vector3; dist: number;
  /** The direction tried, or none. */ dir: THREE.Vector3 | null;
  /** Where the trial last put it (its local position): a different one means the look placed it since. */ set: THREE.Vector3 | null;
}
const keyLights = new WeakMap<Renderer3D, KeyLight | null>();
const wp = new THREE.Vector3(), wt = new THREE.Vector3();
function measure(k: KeyLight) {
  k.light.getWorldPosition(wp); k.light.target.getWorldPosition(wt);
  const d = wp.sub(wt), len = d.length();
  if (len > 1e-6) { k.look.copy(d).divideScalar(len); k.dist = len; }
}
/** Run just before every draw of the world: the look's light measured, then turned to the trial (or back from it). */
function aimLight(k: KeyLight) {
  const L = k.light;
  if (!k.set || L.position.distanceToSquared(k.set) > 1e-8) measure(k);
  const dir = k.dir ?? (k.set ? k.look : null);
  if (!dir) return;
  L.target.getWorldPosition(wt);
  const p = wt.clone().addScaledVector(dir, k.dist);
  if (L.parent) L.parent.worldToLocal(p);
  L.position.copy(p); L.updateMatrixWorld(true);
  k.set = k.dir ? L.position.clone() : null;
}
function keyLightOf(r: Renderer3D): KeyLight | null {
  if (keyLights.has(r)) return keyLights.get(r) ?? null;
  const all: THREE.DirectionalLight[] = [];
  r.scene.traverse(o => { if ((o as THREE.DirectionalLight).isDirectionalLight) all.push(o as THREE.DirectionalLight); });
  const light = all.sort((a, b) => Number(b.castShadow) - Number(a.castShadow) || b.intensity - a.intensity)[0];
  if (!light) { keyLights.set(r, null); return null; }
  const k: KeyLight = { light, look: new THREE.Vector3(0, 1, 0), dist: 1000, dir: null, set: null };
  measure(k);
  const own = r.scene.onBeforeRender.bind(r.scene);
  r.scene.onBeforeRender = (...a: Parameters<THREE.Scene['onBeforeRender']>) => { own(...a); aimLight(k); };
  keyLights.set(r, k);
  return k;
}
const worldOf = (ms: MotionScene | null) => (ms && ms.world && ms.shown().seq.dim === '3d' ? ms.world() : null);
type Vec = [number, number, number];
/** A scene's key light: where it shines from now (the trial's, when one is on) and where the look has it, scene →
 *  light (unit). Null when the scene is not 3D or its world has no directional light. */
export function keyLight(ms: MotionScene | null): { dir: Vec; look: Vec; trial: boolean } | null {
  const r = worldOf(ms), k = r && keyLightOf(r);
  if (!k) return null;
  return { dir: (k.dir ?? k.look).toArray() as Vec, look: k.look.toArray() as Vec, trial: !!k.dir };
}
/** Tries the scene's key light from another direction (scene → light), or puts the look's back (null). Drawn next frame. */
export function tryLight(ms: MotionScene | null, dir: Vec | null) {
  const r = worldOf(ms), k = r && keyLightOf(r);
  if (k) k.dir = dir ? new THREE.Vector3(...dir).normalize() : null;
}
/** A direction as degrees round (from +z toward +x, as the views' yaw) and above the ground. */
export const lightAngles = ([x, y, z]: Vec) => ({ round: Math.round(THREE.MathUtils.radToDeg(Math.atan2(x, z))), up: Math.round(THREE.MathUtils.radToDeg(Math.asin(Math.max(-1, Math.min(1, y))))) });
/** A comment on the key light: the creator's words with the direction tried and the look's. Read by the agents. */
export function lightNoteText(words: string, o: { scene: string; dir: Vec; look: Vec; take?: string }) {
  const v = (d: Vec) => `(${d.map(x => x.toFixed(3)).join(', ')})`, a = (d: Vec) => { const g = lightAngles(d); return `${g.round}° round from +z toward +x, ${g.up}° above the ground`; };
  return `${words}\n[Light: the look's key light (its shadow-casting sun) tried shining from ${v(o.dir)}, ${a(o.dir)}; the look has it from ${v(o.look)}, ${a(o.look)}. A direction is the unit vector from the scene to the light. Scene ${o.scene}${o.take ? `; take ${o.take}` : ''}. Set this direction in the look's code.]`;
}

/**
 * The Camera view of a scene at `s` seconds into it, drawn into c, a canvas of any shape (`dpr` canvas px a CSS px, for
 * its labels). Null when the scene plays no graph; else how a drag moves the view.
 */
export function paintCameraView(c: CanvasRenderingContext2D, ms: MotionScene | null, s: number, o: { range?: [number, number] | null; orbit?: CameraOrbit; dpr?: number } = {}): CameraNav | null {
  if (!ms) return null;
  const { seq, timing } = ms.shown(), frame = evaluate(seq, s + offset(ms), { timing, defs: ms.played.defs });
  const path = pathOf(ms), moves = cameraMoves(ms), orbit = o.orbit ?? DEFAULT_ORBIT, dpr = o.dpr ?? 1;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  try {
    if (seq.dim === '3d' && ms.world) return outside3d(c, ms.world(), frame, path, moves, s, o.range ?? null, orbit, dpr);
    return outside2d(c, frame, path, moves, s, o.range ?? null, ms.played.frame ?? [1600, 900], orbit, dpr);
  } finally { c.restore(); }
}

const ORANGE = 0xe8603c, CAMERA = 0xffffff, MARK = '#34d2e8', SUN = '#ffd34d';

// Materials shared by every drawing (one shader each, compiled once), and each world's helpers kept between frames: the
// path, its moves and the picked stretch built again only when they change; the camera at the playhead only moved.
const materials = new Map<string, THREE.Material>();
const basic = (colour: string | number, opacity: number) => {
  const key = `b${colour}|${opacity}`;
  let m = materials.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: colour, opacity, transparent: true, depthTest: false }); materials.set(key, m); }
  return m;
};
const lineMat = (colour: string | number, opacity: number, dashed = 0) => {
  const key = `l${colour}|${opacity}|${dashed}`;
  let m = materials.get(key);
  if (!m) { m = dashed ? new THREE.LineDashedMaterial({ color: colour, opacity, transparent: true, depthTest: false, dashSize: dashed, gapSize: dashed * .7 }) : new THREE.LineBasicMaterial({ color: colour, opacity, transparent: true, depthTest: false }); materials.set(key, m); }
  return m;
};
/** A stretch of the path drawn over the picture at a fixed width on screen, however far it is. */
interface Stroke { pts: THREE.Vector3[]; colour: string; width: number; alpha: number }
interface Helpers { key: string; still: THREE.Group; cam: THREE.Group; camFov: number; aim: THREE.Line; target: THREE.Mesh; size: number; strokes: Stroke[]; dots: { p: THREE.Vector3; colour: string }[] }
const helpersOf = new WeakMap<Renderer3D, Helpers>();
const pathIds = new WeakMap<object, number>();
let nextPath = 1;
const idOf = (o: object) => { let id = pathIds.get(o); if (!id) { id = nextPath++; pathIds.set(o, id); } return id; };
function disposeTree(o: THREE.Object3D) { o.traverse(x => { const g = (x as THREE.Mesh).geometry; if (g) g.dispose(); }); }
/** The frame each world last placed, so the Camera view does not draw a world its camera's picture just drew. */
const placed = new WeakMap<Renderer3D, number>();
function track(r: Renderer3D) {
  if (placed.has(r)) return;
  placed.set(r, NaN);
  const own = r.frame.bind(r);
  r.frame = (f: FrameState) => { placed.set(r, f.t); own(f); };
}

/** A 3D world from an orbit round it, with the camera's path and the camera drawn into it. */
function outside3d(c: CanvasRenderingContext2D, r: Renderer3D, frame: FrameState, path: Path, moves: CameraMove[], s: number, range: [number, number] | null, orbit: CameraOrbit, dpr: number): CameraNav {
  // the frame as it plays: every node built and placed, unless the camera's own picture beside this one just did
  track(r);
  if (!(Math.abs((placed.get(r) ?? NaN) - frame.t) < 1e-4)) r.frame(frame);
  const eyes = path.view.map(v => new THREE.Vector3(v[0], v[1], v[2]));
  // fitted to where the camera goes and what it looks at (a world's ground runs far past what the scene shows)
  const box = new THREE.Box3();
  for (const v of path.view) { box.expandByPoint(new THREE.Vector3(v[0], v[1], v[2])); box.expandByPoint(new THREE.Vector3(v[3], v[4], v[5])); }
  if (box.isEmpty()) box.set(new THREE.Vector3(-50, 0, -50), new THREE.Vector3(50, 40, 50));
  box.expandByScalar(Math.max(4, box.getSize(new THREE.Vector3()).length() * .12));
  const centre = box.getCenter(new THREE.Vector3()).add(new THREE.Vector3(...orbit.pan)), size = box.getSize(new THREE.Vector3()), diag = Math.max(1, size.length());
  const aspect = r.framePx[0] / r.framePx[1], thin = diag * .0011;
  const eyeAt = (t: number) => { let k = 0; while (k < path.t.length - 1 && path.t[k + 1] <= t) k++; return path.view[k]; };

  // the helpers that change only with the path, its moves and the stretch picked
  const key = `${idOf(path)}|${moves.map(m => `${m.id}:${m.from}:${m.to}`).join(',')}|${range?.join(':') ?? ''}|${diag.toFixed(3)}`;
  let h = helpersOf.get(r);
  if (!h || h.key !== key) {
    if (h) { disposeTree(h.still); disposeTree(h.cam); h.aim.geometry.dispose(); h.target.geometry.dispose(); }
    const still = new THREE.Group(), strokes: Stroke[] = [], dots: { p: THREE.Vector3; colour: string }[] = [];
    const span = (a: number, b: number) => eyes.filter((_, i) => path.t[i] >= a - 1e-6 && path.t[i] <= b + 1e-6);
    // the path whole, faint; each move over it in its colour; the stretch picked in orange: drawn over the picture at
    // a width in pixels, so a near stretch is no fatter than a far one
    strokes.push({ pts: dedupe(eyes), colour: HOLD_COLOUR, width: 1.5, alpha: .7 });
    for (const m of moves) if (!m.still) { strokes.push({ pts: dedupe(span(m.from, m.to)), colour: m.colour, width: 2.5, alpha: 1 }); const v = eyeAt(m.from); if (v) dots.push({ p: new THREE.Vector3(v[0], v[1], v[2]), colour: m.colour }); }
    if (range) {
      strokes.push({ pts: dedupe(span(range[0], range[1])), colour: '#e8603c', width: 3, alpha: 1 });
      for (const t of range) { const w = eyeAt(t); if (w) { const g = cameraIcon(w as View3D, diag * .014, aspect, ORANGE, .9, true); still.add(g); } }
    }
    const aim = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lineMat(CAMERA, .7, diag * .006));
    aim.renderOrder = 11;
    const target = new THREE.Mesh(new THREE.SphereGeometry(thin * 1.6, 10, 8), basic(CAMERA, .8));
    target.renderOrder = 11; target.visible = false;
    h = { key, still, cam: new THREE.Group(), camFov: NaN, aim, target, size: diag * .014, strokes, dots };
    helpersOf.set(r, h);
  }
  // the camera at the playhead: the short cone it sees (in the world, moved each frame, built again only when its field
  // of view changes) and a small glyph at its eye drawn over the picture, the same size at any zoom
  const v = frame.view3d ?? [0, 60, 80, 0, 0, 0, 35];
  const fov = v[7] && v[7] > 0 ? 40 : v[6];
  if (Math.abs(fov - h.camFov) > .05) { disposeTree(h.cam); h.cam = frustum(fov, aspect, diag * .035, MARK); h.camFov = fov; }
  h.cam.position.set(v[0], v[1], v[2]); h.cam.lookAt(v[3], v[4], v[5]); h.cam.rotateY(Math.PI);
  const pos = h.aim.geometry.getAttribute('position') as THREE.BufferAttribute;
  pos.setXYZ(0, v[0], v[1], v[2]); pos.setXYZ(1, v[3], v[4], v[5]); pos.needsUpdate = true;
  h.aim.computeLineDistances(); h.aim.geometry.computeBoundingSphere();
  h.target.position.set(v[3], v[4], v[5]);

  // the orbit's camera: orthographic, round the world's centre, fitted to it and the path, in the pane's shape; drawn
  // into the corner of the world's canvas that has that shape
  const W = r.canvas.width, H = r.canvas.height, CW = c.canvas.width, CH = c.canvas.height, k = CW / Math.max(1, CH);
  const [vw, vh] = k >= W / H ? [W, Math.max(1, Math.round(W / k))] : [Math.max(1, Math.round(H * k)), H];
  const mode = orbit.view ?? 'orbit', eye = new THREE.Vector3(v[0], v[1], v[2]), aimAt = new THREE.Vector3(v[3], v[4], v[5]);
  let out: THREE.OrthographicCamera | THREE.PerspectiveCamera, perPx: number;
  if (mode === 'follow') {
    // third person: behind the camera and a little above it (turned round it by fyaw, fpitch), looking where it looks
    const fwd = aimAt.clone().sub(eye).normalize(), Y = new THREE.Vector3(0, 1, 0);
    const dist = THREE.MathUtils.clamp(eye.distanceTo(aimAt) * .35, diag * .03, diag * .3) / Math.max(.05, orbit.zoom);
    const back = fwd.clone().negate().applyAxisAngle(Y, THREE.MathUtils.degToRad(orbit.fyaw ?? 0));
    const side = new THREE.Vector3().crossVectors(back, Y);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    back.applyAxisAngle(side.normalize(), THREE.MathUtils.degToRad(THREE.MathUtils.clamp(orbit.fpitch ?? 14, -80, 80)));
    const lens = Math.min(75, (fov || 35) * 1.4), pc = new THREE.PerspectiveCamera(lens, k, dist * .02, diag * 20);
    pc.position.copy(eye).addScaledVector(back, dist); pc.up.set(0, 1, 0); pc.lookAt(eye.clone().addScaledVector(fwd, dist * .8));
    pc.updateProjectionMatrix(); pc.updateMatrixWorld();
    out = pc; perPx = 2 * dist * Math.tan(THREE.MathUtils.degToRad(lens) / 2) / Math.max(1, CH);
  } else {
    // round the world's centre, or straight onto one of its planes: orthographic, fitted to the world and the path
    const plane = mode === 'orbit' ? null : PLANES[mode];
    const yaw = THREE.MathUtils.degToRad(orbit.yaw), pitch = THREE.MathUtils.degToRad(Math.min(89, Math.max(2, orbit.pitch)));
    const dir = plane ? new THREE.Vector3(...plane.dir) : new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const tall = diag * .62 / Math.max(.05, orbit.zoom);
    const oc = new THREE.OrthographicCamera(-tall * k / 2, tall * k / 2, tall / 2, -tall / 2, -diag * 10, diag * 10);
    oc.position.copy(centre).addScaledVector(dir, diag * 2); oc.up.set(...(plane?.up ?? [0, 1, 0])); oc.lookAt(centre); oc.updateProjectionMatrix(); oc.updateMatrixWorld();
    out = oc; perPx = tall / Math.max(1, CH);
  }

  // the shadows the camera's picture just worked out serve this view too (they do not depend on where it looks from);
  // the fog is thinned to nothing rather than taken away, which would switch every material's shader and back each frame
  const scene = r.scene, fog = scene.fog, sm = r.renderer.shadowMap, auto = sm.autoUpdate;
  const was = fog instanceof THREE.FogExp2 ? { density: fog.density } : fog instanceof THREE.Fog ? { near: fog.near, far: fog.far } : null;
  if (fog instanceof THREE.FogExp2) fog.density = 0; else if (fog instanceof THREE.Fog) { fog.near = 1e9; fog.far = 2e9; }
  scene.add(h.still); sm.autoUpdate = false;
  r.renderer.setViewport(0, H - vh, vw, vh);
  try { r.renderer.render(scene, out); }
  finally { r.renderer.setViewport(0, 0, W, H); scene.remove(h.still); if (fog && was) Object.assign(fog, was); sm.autoUpdate = auto; }
  c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, CW, CH);
  c.imageSmoothingQuality = 'high';
  c.drawImage(r.canvas, 0, 0, vw, vh, 0, 0, CW, CH);
  // labels: each move's clip where it starts, in its colour, and the camera's own
  const project = (p: THREE.Vector3) => p.clone().project(out), seen = (q: THREE.Vector3) => q.z > -1 && q.z < 1;
  const screen = (p: THREE.Vector3): [number, number] => { const q = project(p); return [(q.x + 1) / 2 * CW / dpr, (1 - q.y) / 2 * CH / dpr]; };
  c.scale(dpr, dpr);
  strokesOver(c, out, h.strokes, CW / dpr, CH / dpr);
  for (const d of h.dots) { const q = project(d.p); if (!seen(q)) continue; const [x, y] = screen(d.p); c.fillStyle = d.colour; c.strokeStyle = '#0b0c0e'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill(); c.stroke(); }
  // where the camera looks: a dashed white line from its eye to what it looks at, 2 px in a dark edge
  const W2 = CW / dpr, H2 = CH / dpr;
  linesOver(c, out, [[eye, aimAt]], W2, H2, { colour: '#ffffff', width: 2, dash: [6, 4] });
  { const q = project(aimAt); if (seen(q)) { const [x, y] = screen(aimAt); c.fillStyle = '#ffffff'; c.strokeStyle = '#0b0c0e'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill(); c.stroke(); } }
  // the camera as Blender draws one: its lens's pyramid out to a frame of the picture's shape, a triangle on the frame's
  // top for which way is up; sized to read the same on screen at any distance
  {
    const fwd = aimAt.clone().sub(eye).normalize(), upHint = new THREE.Vector3(...(frame.up3d ?? [0, 1, 0]));
    const rgt = new THREE.Vector3().crossVectors(fwd, upHint);
    if (rgt.lengthSq() < 1e-8) rgt.set(1, 0, 0);
    rgt.normalize();
    const camUp = new THREE.Vector3().crossVectors(rgt, fwd).normalize();
    // world units a CSS px at the eye's depth, so the pyramid is about 90 px long however near or far it is
    const depth = Math.max(1e-3, eye.clone().applyMatrix4(out.matrixWorldInverse).z * -1);
    const perCss = (out as THREE.PerspectiveCamera).isPerspectiveCamera ? 2 * depth * Math.tan(THREE.MathUtils.degToRad((out as THREE.PerspectiveCamera).fov) / 2) / H2 : perPx * dpr;
    const d = 90 * perCss, hh = Math.tan(THREE.MathUtils.degToRad(fov) / 2) * d, hw = hh * aspect;
    const at = (x: number, y: number) => eye.clone().addScaledVector(fwd, d).addScaledVector(rgt, x).addScaledVector(camUp, y);
    const cs = [at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)];
    const tri = [at(-hw * .4, hh * 1.12), at(hw * .4, hh * 1.12), at(0, hh * 1.6)];
    const segs: [THREE.Vector3, THREE.Vector3][] = [...cs.map(p => [eye, p] as [THREE.Vector3, THREE.Vector3]), ...cs.map((p, i) => [p, cs[(i + 1) % 4]] as [THREE.Vector3, THREE.Vector3])];
    polyOver(c, out, cs, W2, H2, 'rgba(52,210,232,.16)');
    polyOver(c, out, tri, W2, H2, MARK);
    linesOver(c, out, segs, W2, H2, { colour: MARK, width: 1.5 });
  }
  // the key light: a sun on a sphere round what the camera looks at, where it shines from, a dashed line from it to
  // that middle; when one is being tried, the look's own sun faint where it was. Dragged in the pane (Board.tsx).
  const sun = keyLightOf(r);
  let light: CameraNav['light'];
  if (sun) {
    const aims = new THREE.Box3();
    for (const w of path.view) aims.expandByPoint(new THREE.Vector3(w[3], w[4], w[5]));
    const hub = aims.isEmpty() ? box.getCenter(new THREE.Vector3()) : aims.getCenter(new THREE.Vector3()), R = diag * .28;
    const now = (sun.dir ?? sun.look).clone(), sunAt = hub.clone().addScaledVector(now, R);
    const toViewer = new THREE.Vector3().setFromMatrixColumn(out.matrixWorld, 2).normalize();
    if (sun.dir) {
      const was = hub.clone().addScaledVector(sun.look, R);
      linesOver(c, out, [[was, hub]], W2, H2, { colour: 'rgba(255,211,77,.45)', width: 1, dash: [3, 4] });
      if (seen(project(was))) { const [x, y] = screen(was); c.save(); c.strokeStyle = 'rgba(255,211,77,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.stroke(); c.restore(); }
    }
    linesOver(c, out, [[sunAt, hub]], W2, H2, { colour: SUN, width: 1.5, dash: [5, 4] });
    if (seen(project(sunAt))) {
      const [x, y] = screen(sunAt);
      c.save(); c.lineCap = 'round';
      c.strokeStyle = 'rgba(11,12,14,.75)'; c.lineWidth = 4;
      const rays = () => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); c.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); } };
      rays(); c.stroke(); c.strokeStyle = SUN; c.lineWidth = 2; rays(); c.stroke();
      c.fillStyle = SUN; c.strokeStyle = '#0b0c0e'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 6.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
      const g = lightAngles(now.toArray() as Vec);
      c.font = '500 11px "DM Mono", ui-monospace, monospace'; c.textBaseline = 'bottom';
      label(c, `light ${g.round}° · ${g.up}° up`, x + 17, y - 6, SUN);
      // a point of the pane to a direction: where the ray through it meets the sphere, on the side the drag began on
      // (past its edge, the edge), never under the ground
      const ray = new THREE.Raycaster(), low = Math.sin(THREE.MathUtils.degToRad(2));
      light = {
        at: [x, y], front: now.dot(toViewer) >= 0,
        from(px, py, front) {
          ray.setFromCamera(new THREE.Vector2(px / W2 * 2 - 1, 1 - py / H2 * 2), out);
          const { origin, direction } = ray.ray, oc = origin.clone().sub(hub), b = oc.dot(direction), disc = b * b - (oc.lengthSq() - R * R);
          const t = disc < 0 ? -b : -b + (front ? -1 : 1) * Math.sqrt(disc);
          const d = origin.clone().addScaledVector(direction, t).sub(hub);
          if (d.lengthSq() < 1e-9) return null;
          d.normalize();
          if (d.y < low) { const flat = new THREE.Vector3(d.x, 0, d.z); if (flat.lengthSq() < 1e-9) flat.set(0, 0, 1); flat.normalize().multiplyScalar(Math.cos(Math.asin(low))); d.set(flat.x, low, flat.z); }
          return d.toArray() as Vec;
        },
      };
    }
  }
  c.font = '500 11px "DM Mono", ui-monospace, monospace'; c.textBaseline = 'bottom';
  const picked = range ? new Set(movesIn(moves, range).map(m => m.id)) : new Set<string>();
  for (const m of moves) {
    const w = eyeAt(m.from); if (!w || m.still || !seen(project(new THREE.Vector3(w[0], w[1], w[2])))) continue;
    const [x, y] = screen(new THREE.Vector3(w[0], w[1], w[2]));
    label(c, m.id, x + 7, y - 4, picked.has(m.id) ? '#ff8a66' : m.colour);
  }
  if (seen(project(eye))) {
    const [cx, cy] = screen(eye);
    label(c, `${s.toFixed(1)} s`, cx + 10, cy + 20, '#ffffff');
  }
  const right = new THREE.Vector3().setFromMatrixColumn(out.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(out.matrixWorld, 1);
  axes(c, CH / dpr, ([x, y, z]) => [x * right.x + y * right.y + z * right.z, -(x * up.x + y * up.y + z * up.z)], ['X', 'Y', 'Z']);
  return { right: right.toArray() as [number, number, number], up: up.toArray() as [number, number, number], perPx, light };
}

/**
 * Lines through world points drawn over the picture at a fixed width in CSS px, as the camera `cam` sees them: each
 * segment cut where it passes behind a perspective camera's near plane, so a path running past the eye stays whole.
 */
function strokesOver(c: CanvasRenderingContext2D, cam: THREE.Camera, strokes: Stroke[], W: number, H: number) {
  const view = cam.matrixWorldInverse, proj = cam.projectionMatrix, persp = (cam as THREE.PerspectiveCamera).isPerspectiveCamera;
  const near = persp ? -(cam as THREE.PerspectiveCamera).near : Infinity;
  const toScreen = (v: THREE.Vector3): [number, number] => { const q = v.clone().applyMatrix4(proj); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of strokes) {
    if (s.pts.length < 2) continue;
    c.strokeStyle = s.colour; c.lineWidth = s.width; c.globalAlpha = s.alpha;
    c.beginPath();
    let pen = false;
    const vs = s.pts.map(p => p.clone().applyMatrix4(view));
    for (let i = 1; i < vs.length; i++) {
      let a = vs[i - 1], b = vs[i];
      const ina = a.z <= near, inb = b.z <= near;
      if (!ina && !inb) { pen = false; continue; }
      if (!ina || !inb) { const k = (near - a.z) / (b.z - a.z), cut = a.clone().lerp(b, k); if (!ina) a = cut; else b = cut; }
      const [ax, ay] = toScreen(a), [bx, by] = toScreen(b);
      if (!pen || !ina) c.moveTo(ax, ay);
      c.lineTo(bx, by);
      pen = inb;
    }
    c.stroke();
  }
  c.restore();
}

/** A segment in view space cut at a perspective camera's near plane, then on screen (CSS px); null when all behind. */
function clipped(cam: THREE.Camera, a: THREE.Vector3, b: THREE.Vector3, W: number, H: number): [[number, number], [number, number]] | null {
  const persp = (cam as THREE.PerspectiveCamera).isPerspectiveCamera, near = persp ? -(cam as THREE.PerspectiveCamera).near : Infinity;
  let va = a.clone().applyMatrix4(cam.matrixWorldInverse), vb = b.clone().applyMatrix4(cam.matrixWorldInverse);
  const ina = va.z <= near, inb = vb.z <= near;
  if (!ina && !inb) return null;
  if (!ina) va = va.clone().lerp(vb, (near - va.z) / (vb.z - va.z));
  if (!inb) vb = vb.clone().lerp(va, (near - vb.z) / (va.z - vb.z));
  const px = (v: THREE.Vector3): [number, number] => { const q = v.applyMatrix4(cam.projectionMatrix); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
  return [px(va), px(vb)];
}
/** World segments drawn over the picture at a fixed width, each in a dark edge so it reads on light and dark alike. */
function linesOver(c: CanvasRenderingContext2D, cam: THREE.Camera, segs: [THREE.Vector3, THREE.Vector3][], W: number, H: number, o: { colour: string; width: number; dash?: number[] }) {
  const parts = segs.map(([a, b]) => clipped(cam, a, b, W, H)).filter((x): x is NonNullable<typeof x> => !!x);
  if (!parts.length) return;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const trace = () => { c.beginPath(); for (const [p, q] of parts) { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } };
  c.setLineDash(o.dash ?? []); trace(); c.lineWidth = o.width + 2; c.strokeStyle = 'rgba(11,12,14,.75)'; c.stroke();
  trace(); c.lineWidth = o.width; c.strokeStyle = o.colour; c.stroke();
  c.restore();
}
/** A world polygon filled over the picture, when every corner is in front of the camera. */
function polyOver(c: CanvasRenderingContext2D, cam: THREE.Camera, pts: THREE.Vector3[], W: number, H: number, fill: string) {
  const q = pts.map(p => clipped(cam, p, p, W, H));
  if (q.some(x => !x)) return;
  c.save(); c.fillStyle = fill; c.beginPath(); q.forEach((x, i) => (i ? c.lineTo(x![0][0], x![0][1]) : c.moveTo(x![0][0], x![0][1]))); c.closePath(); c.fill(); c.restore();
}

/** The short cone a camera sees, its tip at the origin looking down −z (a camera's front), set at the eye each frame. */
function frustum(fov: number, aspect: number, d: number, colour: string) {
  const h = Math.tan(THREE.MathUtils.degToRad(fov) / 2) * d, w = h * aspect;
  const corners = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new THREE.Vector3(x, y, -d)), o = new THREE.Vector3();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) pts.push(o, corners[i], corners[i], corners[(i + 1) % 4]);
  const g = new THREE.Group(), lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat(colour, .95));
  lines.renderOrder = 12; g.add(lines);
  return g;
}

/** Which way the world's axes point, in the pane's bottom left: X red, Y green, Z blue (the far ones fainter). */
function axes(c: CanvasRenderingContext2D, H: number, onScreen: (v: [number, number, number]) => [number, number], names: string[]) {
  const ox = 34, oy = H - 34, len = 22;
  const all = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as [number, number, number][]).slice(0, names.length).map((v, i) => ({ d: onScreen(v), colour: ['#ef5b5b', '#5bd16b', '#5b9bef'][i], name: names[i] }));
  c.save();
  c.fillStyle = '#0b0c0e99'; c.beginPath(); c.arc(ox, oy, 30, 0, Math.PI * 2); c.fill();
  c.lineWidth = 2; c.font = '600 10px "DM Mono", ui-monospace, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const a of all) {
    const [dx, dy] = a.d, x = ox + dx * len, y = oy + dy * len;
    c.strokeStyle = a.colour; c.globalAlpha = Math.hypot(dx, dy) < .25 ? .45 : 1;
    c.beginPath(); c.moveTo(ox, oy); c.lineTo(x, y); c.stroke();
    c.fillStyle = a.colour; c.fillText(a.name, ox + dx * (len + 8), oy + dy * (len + 8));
  }
  c.restore();
}

/** A camera as a small body with its lens, and the short cone it sees, set at the view's eye, aimed at its target. */
function cameraIcon(v: View3D, size: number, aspect: number, colour: string | number, opacity: number, outline = false) {
  const g = new THREE.Group(), solid = basic(colour, opacity);
  const body = new THREE.Mesh(new THREE.BoxGeometry(size, size * .7, size * 1.1), solid);
  body.position.z = size * .55;   // behind the eye (a camera looks down its −z)
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(size * .26, size * .32, size * .5, 12), solid);
  lens.rotation.x = Math.PI / 2; lens.position.z = -size * .2;
  // an outline camera (where a stretch starts and ends) is its edges alone
  if (outline) for (const m of [body, lens]) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), lineMat(colour, opacity)); e.position.copy(m.position); e.rotation.copy(m.rotation); g.add(e); m.geometry.dispose(); }
  else g.add(body, lens);
  // the cone it sees: the frame's corners out in front of it
  const fov = v[7] && v[7] > 0 ? 40 : v[6], d = size * 2, h = Math.tan(THREE.MathUtils.degToRad(fov) / 2) * d, w = h * aspect;
  const c0 = new THREE.Vector3(0, 0, -size * .45), corners = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new THREE.Vector3(x, y, -d));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) pts.push(c0, corners[i], corners[i], corners[(i + 1) % 4]);
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat(colour, opacity * .8)));
  g.traverse(o => { o.renderOrder = 12; });
  g.position.set(v[0], v[1], v[2]);
  g.lookAt(v[3], v[4], v[5]);
  // Object3D.lookAt points +z at the target for objects; a camera's front is −z, so turn it round
  g.rotateY(Math.PI);
  return g;
}

/** A 2D scene's stage from the world, the camera's frame on it, and the path of its centre, each move in its colour. */
function outside2d(c: CanvasRenderingContext2D, frame: FrameState, path: Path, moves: CameraMove[], s: number, range: [number, number] | null, [FW, FH]: [number, number], orbit: CameraOrbit, dpr: number): CameraNav {
  // the world seen so the camera's whole path (each frame's corners) fits, with a margin
  const xs: number[] = [], ys: number[] = [];
  for (const v of path.view as View[]) { const hw = FW / 2 / v[2], hh = FH / 2 / v[2]; xs.push(v[0] - hw, v[0] + hw); ys.push(v[1] - hh, v[1] + hh); }
  const x0 = Math.min(...xs, 0), x1 = Math.max(...xs, FW), y0 = Math.min(...ys, 0), y1 = Math.max(...ys, FH);
  const zoom = Math.min(1600 * .86 / (x1 - x0), 900 * .86 / (y1 - y0)) * orbit.zoom, world: View = [(x0 + x1) / 2 + orbit.pan[0], (y0 + y1) / 2 + orbit.pan[1], zoom];
  // the 1600 × 900 stage fitted into the pane, centred, the rest of the pane its ground
  const CW = c.canvas.width, CH = c.canvas.height, k = Math.min(CW / 1600, CH / 900);
  c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, CW, CH);
  c.setTransform(k, 0, 0, k, (CW - 1600 * k) / 2, (CH - 900 * k) / 2);
  paintWireframe(c, frame, { mode: 'world', world, selected: 'camera' });
  const S = ([x, y]: [number, number]): [number, number] => [800 + (x - world[0]) * zoom, 450 + (y - world[1]) * zoom];
  const line = (pts: [number, number][], colour: string, width: number) => { if (pts.length < 2) return; c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); pts.map(S).forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
  const centres = (path.view as View[]).map(v => [v[0], v[1]] as [number, number]);
  const span = (a: number, b: number) => centres.filter((_, i) => path.t[i] >= a && path.t[i] <= b);
  line(centres, '#8a919b88', 1);
  for (const m of moves) if (!m.still) line(span(m.from, m.to), m.colour, 2);
  if (range) line(span(range[0], range[1]), '#e8603c', 3);
  c.font = '500 13px "DM Mono", ui-monospace, monospace'; c.textBaseline = 'bottom';
  const atT = (t: number) => { let i = 0; while (i < path.t.length - 1 && path.t[i + 1] <= t) i++; return centres[i]; };
  for (const m of moves) { if (m.still) continue; const p = atT(m.from); if (!p) continue; const [a, b] = S(p); c.fillStyle = m.colour; c.beginPath(); c.arc(a, b, 3.5, 0, Math.PI * 2); c.fill(); label(c, m.id, a + 7, b - 4, m.colour); }
  void s;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  axes(c, CH / dpr, ([x, y]) => [x, y], ['X', 'Y']);
  return { right: [1, 0, 0], up: [0, -1, 0], perPx: 1 / (zoom * k) };
}

function dedupe(pts: THREE.Vector3[]) { return pts.filter((p, i) => !i || p.distanceToSquared(pts[i - 1]) > 1e-6); }
function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string) {
  const w = c.measureText(text).width;
  c.fillStyle = '#0b0c0ecc'; c.fillRect(x - 3, y - 14, w + 6, 16);
  c.fillStyle = colour; c.fillText(text, x, y);
}
