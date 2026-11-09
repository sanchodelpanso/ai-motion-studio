// The Camera view of the players: a scene's camera seen from outside, so the creator can see what each move does and
// comment on one by its clips rather than describe it in words. A 3D world is drawn through its own renderer from an
// orbit round it (isometric by default; dragged to turn, wheeled to zoom), with the camera's path over the scene as a
// tube, the stretch picked for a comment in orange, a dot where each move starts, and the camera itself where it is at
// the playhead: a body with its lens and the cone it sees. A 2D scene is its stage from the world with the camera's
// frame moving over it and the path of its centre. The moves are the camera node's clips, in the scene's seconds.
import * as THREE from 'three';
import { cameraOf, evaluate } from './evaluate.ts';
import type { MotionScene } from './playback.ts';
import type { Renderer3D } from './render3d.ts';
import type { FrameState, Sequence, View, View3D } from './types.ts';
import { paintWireframe } from './wireframe.ts';

/** One move of the camera: its clip and when it runs in the scene (seconds from the scene's start, inside it). */
export interface CameraMove { id: string; from: number; to: number; /** It ends where it starts: a hold. */ still: boolean }
/** How the Camera view looks at the world: degrees round (0 from +z) and above the ground, and how close. */
export interface CameraOrbit { yaw: number; pitch: number; zoom: number }
export const DEFAULT_ORBIT: CameraOrbit = { yaw: 45, pitch: 35.26, zoom: 1 };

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

/** The scene's camera moves, in order: the camera node's clips that run inside it, cut to it. */
export function cameraMoves(ms: MotionScene): CameraMove[] {
  const { seq, timing } = ms.shown(), cam = cameraOf(seq)?.id ?? 'camera', off = offset(ms), len = sceneLength(ms), path = pathOf(ms);
  const at = (t: number) => { let k = 0; while (k < path.t.length - 1 && path.t[k + 1] <= t) k++; return path.view[k]; };
  return seq.clips.filter(c => c.target === cam).flatMap(c => {
    const w = timing.solved.get(c.id) ?? timing.laid.get(c.id);
    if (!w) return [];
    const from = Math.max(0, w[0] - off), to = Math.min(len, w[1] - off);
    if (to - from < 1e-3) return [];
    const a = at(from), b = at(to), still = !!a && !!b && a.every((v, i) => Math.abs(v - (b[i] ?? 0)) < 1e-3);
    return [{ id: c.id, from, to, still }];
  }).sort((x, y) => x.from - y.from);
}

/** The moves a stretch of the scene covers (any part of them). */
export const movesIn = (moves: CameraMove[], [a, b]: [number, number]) => moves.filter(m => m.to > a + .05 && m.from < b - .05);

/** A comment's words with what it is about: the stretch, the camera clips in it and the take. Read by the agents. */
export function cameraNoteText(words: string, o: { scene: string; range: [number, number]; moves: CameraMove[]; take?: string }) {
  const f = (v: number) => v.toFixed(1), clips = o.moves.map(m => `${m.id} (${f(m.from)}–${f(m.to)} s${m.still ? ', a hold' : ''})`);
  return `${words}\n[Camera: ${f(o.range[0])}–${f(o.range[1])} s of scene ${o.scene}; ${clips.length ? `camera clips ${clips.join(', ')}` : 'no camera clip runs then'}${o.take ? `; take ${o.take}` : ''}]`;
}

/**
 * The Camera view of a scene at `s` seconds into it, drawn into c (its canvas in the board's frame shape). False when
 * the scene plays no graph.
 */
export function paintCameraView(c: CanvasRenderingContext2D, ms: MotionScene | null, s: number, o: { range?: [number, number] | null; orbit?: CameraOrbit } = {}): boolean {
  if (!ms) return false;
  const { seq, timing } = ms.shown(), frame = evaluate(seq, s + offset(ms), { timing, defs: ms.played.defs });
  const path = pathOf(ms), moves = cameraMoves(ms);
  if (seq.dim === '3d' && ms.world) outside3d(c, ms.world(), frame, seq, path, moves, s, o.range ?? null, o.orbit ?? DEFAULT_ORBIT);
  else outside2d(c, frame, path, moves, s, o.range ?? null, ms.played.frame ?? [1600, 900]);
  return true;
}

const ORANGE = 0xe8603c, CAMERA = 0x7c5cff, PATH = 0x7c5cff;

/** A 3D world from an orbit round it, with the camera's path and the camera drawn into it. */
function outside3d(c: CanvasRenderingContext2D, r: Renderer3D, frame: FrameState, seq: Sequence, path: Path, moves: CameraMove[], s: number, range: [number, number] | null, orbit: CameraOrbit) {
  // the frame as it plays first: every node built and placed (and the world's canvas sized), then seen from outside
  c.save(); c.setTransform(c.canvas.width / r.framePx[0], 0, 0, c.canvas.height / r.framePx[1], 0, 0);
  r.draw(c, frame);
  c.restore();
  const eyes = path.view.map(v => new THREE.Vector3(v[0], v[1], v[2]));
  // fitted to where the camera goes and what it looks at (a world's ground runs far past what the scene shows)
  const box = new THREE.Box3();
  for (const v of path.view) { box.expandByPoint(new THREE.Vector3(v[0], v[1], v[2])); box.expandByPoint(new THREE.Vector3(v[3], v[4], v[5])); }
  if (box.isEmpty()) box.set(new THREE.Vector3(-50, 0, -50), new THREE.Vector3(50, 40, 50));
  box.expandByScalar(Math.max(4, box.getSize(new THREE.Vector3()).length() * .12));
  const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), diag = Math.max(1, size.length());

  const helpers = new THREE.Group(), own: { dispose(): void }[] = [];
  const mat = <M extends THREE.Material>(m: M) => { m.depthTest = false; m.transparent = true; own.push(m); return m; };
  const geo = <G extends THREE.BufferGeometry>(g: G) => { own.push(g); return g; };
  const tube = (pts: THREE.Vector3[], radius: number, colour: number, opacity: number) => {
    if (pts.length < 2) return;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const m = new THREE.Mesh(geo(new THREE.TubeGeometry(curve, Math.min(800, pts.length * 3), radius, 8, false)), mat(new THREE.MeshBasicMaterial({ color: colour, opacity })));
    m.renderOrder = 10; helpers.add(m);
  };
  const dot = (p: THREE.Vector3, radius: number, colour: number, opacity = 1) => {
    const m = new THREE.Mesh(geo(new THREE.SphereGeometry(radius, 16, 12)), mat(new THREE.MeshBasicMaterial({ color: colour, opacity })));
    m.position.copy(p); m.renderOrder = 11; helpers.add(m);
  };
  // the path whole, faint; the stretch picked, orange and thicker; a dot where each move starts
  const thin = diag * .003;
  tube(dedupe(eyes), thin, PATH, .8);
  if (range) tube(dedupe(eyes.filter((_, i) => path.t[i] >= range[0] - 1e-6 && path.t[i] <= range[1] + 1e-6)), thin * 2.2, ORANGE, .95);
  const eyeAt = (t: number) => { let k = 0; while (k < path.t.length - 1 && path.t[k + 1] <= t) k++; return path.view[k]; };
  for (const m of moves) { const v = eyeAt(m.from); if (v && !m.still) dot(new THREE.Vector3(v[0], v[1], v[2]), thin * 3, CAMERA, .9); }
  // the camera at the playhead, and faint ones where the stretch picked starts and ends
  const v = frame.view3d ?? [0, 60, 80, 0, 0, 0, 35], aspect = r.framePx[0] / r.framePx[1];
  const icon = (view: View3D, opacity: number, colour: number, outline = false) => {
    const g = cameraIcon(view, diag * .045, aspect, colour, opacity, mat, geo, outline);
    g.renderOrder = 12; helpers.add(g);
  };
  if (range) for (const t of range) { const w = eyeAt(t); if (w) icon(w as View3D, .9, ORANGE, true); }
  icon(v, 1, CAMERA);
  // the line from the eye to what it looks at
  const aim = new THREE.Line(geo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(v[0], v[1], v[2]), new THREE.Vector3(v[3], v[4], v[5])])), mat(new THREE.LineDashedMaterial({ color: CAMERA, dashSize: diag * .01, gapSize: diag * .007, opacity: .8 })));
  aim.computeLineDistances(); aim.renderOrder = 11; helpers.add(aim);
  dot(new THREE.Vector3(v[3], v[4], v[5]), thin * 2, CAMERA, .8);

  // the orbit's camera: orthographic, round the world's centre, fitted to it and the path
  const W = r.canvas.width, H = r.canvas.height, k = W / H;
  const yaw = THREE.MathUtils.degToRad(orbit.yaw), pitch = THREE.MathUtils.degToRad(Math.min(89, Math.max(2, orbit.pitch)));
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const tall = diag * .62 / Math.max(.2, orbit.zoom);
  const out = new THREE.OrthographicCamera(-tall * k / 2, tall * k / 2, tall / 2, -tall / 2, -diag * 10, diag * 10);
  out.position.copy(centre).addScaledVector(dir, diag * 2); out.up.set(0, 1, 0); out.lookAt(centre); out.updateProjectionMatrix(); out.updateMatrixWorld();

  const scene = r.scene, fog = scene.fog;
  scene.fog = null; scene.add(helpers);
  try { r.renderer.render(scene, out); }
  finally { scene.remove(helpers); scene.fog = fog; for (const x of own) x.dispose(); }
  const [FW, FH] = r.framePx;
  c.save(); c.setTransform(c.canvas.width / FW, 0, 0, c.canvas.height / FH, 0, 0);
  c.drawImage(r.canvas, 0, 0, FW, FH);
  // labels: each move's clip where it starts, and the camera's own
  const screen = (p: THREE.Vector3): [number, number] => { const q = p.clone().project(out); return [(q.x + 1) / 2 * FW, (1 - q.y) / 2 * FH]; };
  c.font = '500 14px "DM Mono", ui-monospace, monospace'; c.textBaseline = 'bottom';
  const picked = range ? new Set(movesIn(moves, range).map(m => m.id)) : new Set<string>();
  for (const m of moves) {
    const w = eyeAt(m.from); if (!w || m.still) continue;
    const [x, y] = screen(new THREE.Vector3(w[0], w[1], w[2]));
    label(c, m.id, x + 8, y - 6, picked.has(m.id) ? '#ff8a66' : '#c9b8ee');
  }
  const [cx, cy] = screen(new THREE.Vector3(v[0], v[1], v[2]));
  label(c, `camera · ${s.toFixed(1)} s`, cx + 14, cy + 22, '#ffffff');
  hint(c, FW, FH, 'Camera view · drag to turn, wheel to zoom');
  c.restore();
  void seq;
}

/** A camera as a small body with its lens, and the cone it sees out to `size` × 2.4, set at the view's eye, aimed at its target. */
function cameraIcon(v: View3D, size: number, aspect: number, colour: number, opacity: number, mat: <M extends THREE.Material>(m: M) => M, geo: <G extends THREE.BufferGeometry>(g: G) => G, outline = false) {
  const g = new THREE.Group(), solid = mat(new THREE.MeshBasicMaterial({ color: colour, opacity }));
  const body = new THREE.Mesh(geo(new THREE.BoxGeometry(size, size * .7, size * 1.1)), solid);
  body.position.z = size * .55;   // behind the eye (a camera looks down its −z)
  const lens = new THREE.Mesh(geo(new THREE.CylinderGeometry(size * .26, size * .32, size * .5, 16)), solid);
  lens.rotation.x = Math.PI / 2; lens.position.z = -size * .2;
  // an outline camera (where a stretch starts and ends) is its edges alone
  if (outline) for (const m of [body, lens]) { const e = new THREE.LineSegments(geo(new THREE.EdgesGeometry(m.geometry)), mat(new THREE.LineBasicMaterial({ color: colour, opacity }))); e.position.copy(m.position); e.rotation.copy(m.rotation); g.add(e); }
  else g.add(body, lens);
  // the cone it sees: the frame's corners out in front of it
  const fov = v[7] && v[7] > 0 ? 40 : v[6], d = size * 2.4, h = Math.tan(THREE.MathUtils.degToRad(fov) / 2) * d, w = h * aspect;
  const c0 = new THREE.Vector3(0, 0, -size * .45), corners = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new THREE.Vector3(x, y, -d));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) pts.push(c0, corners[i], corners[i], corners[(i + 1) % 4]);
  g.add(new THREE.LineSegments(geo(new THREE.BufferGeometry().setFromPoints(pts)), mat(new THREE.LineBasicMaterial({ color: colour, opacity: opacity * .9 }))));
  g.traverse(o => { o.renderOrder = 12; });
  g.position.set(v[0], v[1], v[2]);
  g.lookAt(v[3], v[4], v[5]);
  // Object3D.lookAt points +z at the target for objects; a camera's front is −z, so turn it round
  g.rotateY(Math.PI);
  return g;
}

/** A 2D scene's stage from the world, the camera's frame on it, and the path of the frame's centre. */
function outside2d(c: CanvasRenderingContext2D, frame: FrameState, path: Path, moves: CameraMove[], s: number, range: [number, number] | null, [FW, FH]: [number, number]) {
  // the world seen so the camera's whole path (each frame's corners) fits, with a margin
  const xs: number[] = [], ys: number[] = [];
  for (const v of path.view as View[]) { const hw = FW / 2 / v[2], hh = FH / 2 / v[2]; xs.push(v[0] - hw, v[0] + hw); ys.push(v[1] - hh, v[1] + hh); }
  const x0 = Math.min(...xs, 0), x1 = Math.max(...xs, FW), y0 = Math.min(...ys, 0), y1 = Math.max(...ys, FH);
  const zoom = Math.min(1600 * .86 / (x1 - x0), 900 * .86 / (y1 - y0)), world: View = [(x0 + x1) / 2, (y0 + y1) / 2, zoom];
  const k = c.canvas.width / 1600;
  c.save(); c.setTransform(k, 0, 0, k, 0, 0);
  paintWireframe(c, frame, { mode: 'world', world, selected: 'camera' });
  const S = ([x, y]: [number, number]): [number, number] => [800 + (x - world[0]) * zoom, 450 + (y - world[1]) * zoom];
  const line = (pts: [number, number][], colour: string, width: number) => { if (pts.length < 2) return; c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); pts.map(S).forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
  const centres = (path.view as View[]).map(v => [v[0], v[1]] as [number, number]);
  line(centres, '#d9dde3aa', 2);
  if (range) line(centres.filter((_, i) => path.t[i] >= range[0] && path.t[i] <= range[1]), '#e8603c', 4);
  c.font = '500 14px "DM Mono", ui-monospace, monospace'; c.textBaseline = 'bottom';
  const atT = (t: number) => { let i = 0; while (i < path.t.length - 1 && path.t[i + 1] <= t) i++; return centres[i]; };
  for (const m of moves) { if (m.still) continue; const p = atT(m.from); if (!p) continue; const [a, b] = S(p); c.fillStyle = '#a58bd8'; c.beginPath(); c.arc(a, b, 5, 0, Math.PI * 2); c.fill(); label(c, m.id, a + 8, b - 6, '#c9b8ee'); }
  hint(c, 1600, 900, `Camera view · ${s.toFixed(1)} s`);
  c.restore();
}

function dedupe(pts: THREE.Vector3[]) { return pts.filter((p, i) => !i || p.distanceToSquared(pts[i - 1]) > 1e-6); }
function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string) {
  const w = c.measureText(text).width;
  c.fillStyle = '#0b0c0ecc'; c.fillRect(x - 4, y - 17, w + 8, 20);
  c.fillStyle = colour; c.fillText(text, x, y);
}
function hint(c: CanvasRenderingContext2D, W: number, H: number, text: string) {
  c.font = '500 14px "DM Mono", ui-monospace, monospace'; c.textBaseline = 'bottom';
  label(c, text, 16, H - 14, '#9aa2ad');
  void W;
}
