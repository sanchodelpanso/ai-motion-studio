// Where every part actually is. A scene is authored in local coordinates under nested groups, and at a
// given moment those are composed with whatever the timeline has animated. Resolving that hierarchy is the
// one piece of spatial reasoning a language model reliably gets wrong, so it is done here once and shared:
// the camera fit (frame.ts) and the review report (inspect.ts) both read parts from this module.
import * as THREE from 'three';
import { compile, sample, sampleBase, type Compiled, type FrameState, type Props, type SceneDoc } from '../engine/index.ts';

export const SOLID = new Set(['shape', 'block', 'node', 'locker', 'pointer', 'model', 'extrude', 'lathe', 'tube', 'mesh']);
const deg = THREE.MathUtils.degToRad;

/** The finite n-tuples in a hand-written point list; a model can put anything in one. */
export function points(value: unknown, n: number): number[][] {
  if (!Array.isArray(value)) return [];
  return value.filter(p => Array.isArray(p) && p.length >= n && p.slice(0, n).every(v => typeof v === 'number' && Number.isFinite(v))) as number[][];
}

/** Keep a hand-written outline under `max` points, evenly, so a 128-point profile does not explode the cloud. */
function thin<T>(list: T[], max: number): T[] {
  if (list.length <= max) return list;
  return Array.from({ length: max }, (_, i) => list[Math.round((i * (list.length - 1)) / (max - 1))]);
}

const sizeOf = (p: Props): [number, number, number] => {
  const s = (p.size as number[] | undefined) ?? [1, 1, 1];
  return [Math.abs(s[0] ?? 1), Math.abs(s[1] ?? 1), Math.abs(s[2] ?? 1)];
};

/**
 * A part's box in its own space. A solid shape carries an explicit size, but extruded, lathed, tubular and
 * indexed geometry is defined by the outline it is built from. Measuring that instead of assuming a unit
 * cube is what keeps the camera - and the staging checks - honest about where those parts really are.
 * The centering matches the builders in render/geometry.ts: an extrusion straddles z = 0, a lathe spins
 * its [radius, y] profile about the y axis, a tube follows its path, a mesh is its vertices.
 */
export function localBox(type: string, p: Props): THREE.Box3 | null {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const add = (x: number, y: number, z: number) => box.expandByPoint(v.set(x, y, z));
  if (type === 'extrude') {
    const half = Math.abs(Number(p.depth) || 0) / 2;
    for (const [x, y] of points(p.points, 2)) { add(x, y, -half); add(x, y, half); }
  } else if (type === 'lathe') {
    const profile = points(p.profile, 2);
    const radius = profile.reduce((r, [x]) => Math.max(r, Math.abs(x)), 0);
    for (const [, y] of profile) { add(-radius, y, -radius); add(radius, y, radius); }
  } else if (type === 'tube') {
    const r = Math.abs(Number(p.radius) || 0);
    for (const [x, y, z] of points(p.path, 3)) { add(x - r, y - r, z - r); add(x + r, y + r, z + r); }
  } else if (type === 'mesh') {
    for (const [x, y, z] of points(p.vertices, 3)) add(x, y, z);
  } else {
    const [sx, sy, sz] = sizeOf(p);
    const depth = p.shape === 'plane' ? 0 : sz;
    add(-sx / 2, -sy / 2, -depth / 2);
    add(sx / 2, sy / 2, depth / 2);
  }
  return box.isEmpty() ? null : box;
}

const ring = (n: number) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);

/**
 * Points on a part's surface, in its own space: enough of them that the convex hull of their projection is
 * the part's real silhouette rather than its bounding box. This is what lets the drawing show an extruded
 * body's wheel arches and a tyre's round face instead of two rectangles.
 */
export function localPoints(type: string, p: Props): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const add = (x: number, y: number, z: number) => out.push(new THREE.Vector3(x, y, z));
  if (type === 'extrude') {
    const half = Math.abs(Number(p.depth) || 0) / 2;
    for (const [x, y] of thin(points(p.points, 2), 32)) { add(x, y, -half); add(x, y, half); }
  } else if (type === 'lathe') {
    const profile = thin(points(p.profile, 2), 16);
    for (const a of ring(12)) for (const [r, y] of profile) add(Math.sin(a) * r, y, Math.cos(a) * r);
  } else if (type === 'tube') {
    const r = Math.abs(Number(p.radius) || 0);
    for (const [x, y, z] of thin(points(p.path, 3), 24)) {
      for (const a of ring(6)) { add(x + Math.cos(a) * r, y + Math.sin(a) * r, z); add(x, y + Math.sin(a) * r, z + Math.cos(a) * r); }
    }
  } else if (type === 'mesh') {
    for (const [x, y, z] of thin(points(p.vertices, 3), 64)) add(x, y, z);
  } else {
    const [sx, sy, sz] = sizeOf(p);
    const shape = String(p.shape ?? 'box');
    const [rx, ry, rz] = [sx / 2, sy / 2, sz / 2];
    if (shape === 'sphere' || /hedron$/.test(shape)) {
      add(0, ry, 0); add(0, -ry, 0);
      for (const t of [-0.5, 0, 0.5]) for (const a of ring(12)) {
        const k = Math.sqrt(Math.max(0, 1 - 4 * t * t));
        add(Math.cos(a) * rx * k, t * sy, Math.sin(a) * rz * k);
      }
    } else if (shape === 'cylinder' || shape === 'capsule' || shape === 'cone') {
      for (const a of ring(12)) {
        add(Math.cos(a) * rx, -ry, Math.sin(a) * rz);
        if (shape !== 'cone') add(Math.cos(a) * rx, ry, Math.sin(a) * rz);
      }
      if (shape === 'cone') add(0, ry, 0);
    } else if (shape === 'torus' || shape === 'ring') {
      // Both lie in the local XY plane facing +z.
      const inner = shape === 'ring' ? Number(p.innerRadius ?? 0.58) : 1 - 2 * Number(p.tubeRadius ?? 0.16);
      for (const a of ring(16)) {
        add(Math.cos(a) * rx, Math.sin(a) * ry, rz);
        add(Math.cos(a) * rx, Math.sin(a) * ry, -rz);
        add(Math.cos(a) * rx * inner, Math.sin(a) * ry * inner, 0);
      }
    } else {
      const depth = shape === 'plane' ? 0 : rz;
      for (const x of [-rx, rx]) for (const y of [-ry, ry]) for (const z of [-depth, depth]) add(x, y, z);
    }
  }
  return out;
}

/** Memoized local-to-world matrix for every object in one frame, composing the whole parent chain. */
export function worldMatrices(c: Compiled, frame: FrameState) {
  const cache = new Map<string, THREE.Matrix4>();
  const world = (id: string): THREE.Matrix4 => {
    const hit = cache.get(id);
    if (hit) return hit;
    const p = frame.objects[id];
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.position as [number, number, number])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...((p.rotation as number[]).map(deg) as [number, number, number]))),
      new THREE.Vector3(...(p.scale as [number, number, number])),
    );
    const parent = c.parents[id];
    const m = parent && frame.objects[parent] ? world(parent).clone().multiply(local) : local;
    cache.set(id, m);
    return m;
  };
  return world;
}

/** Whether an object and every ancestor is drawn. */
export function shownIn(frame: FrameState, parents: Record<string, string | undefined>) {
  const shown = (id: string): boolean => {
    const p = frame.objects[id];
    return !!p && (p.visible as boolean) && (p.opacity as number) > 0.05 && (!parents[id] || shown(parents[id]!));
  };
  return shown;
}

/** One solid part, resolved into world space. */
export interface Part {
  id: string;
  type: string;
  box: THREE.Box3;
  /** Surface samples in world space, for silhouettes. Empty unless `withPoints` was asked for. */
  points: THREE.Vector3[];
  /**
   * An extrusion's outline, in order, on its mid-plane. A convex hull cannot express a notch, so the
   * one silhouette that really matters - a body with wheel arches cut into it - is carried literally.
   */
  outline?: THREE.Vector3[];
  /** A large thin prop (floor, road, backdrop) rather than part of the model. */
  flat: boolean;
}

const isFinitePoint = (b: THREE.Box3) => Number.isFinite(b.min.x + b.min.y + b.min.z + b.max.x + b.max.y + b.max.z);

/** Every solid in one already-sampled frame, in world space. */
export function partsInFrame(c: Compiled, frame: FrameState, opts: { atRest?: boolean; withPoints?: boolean } = {}): Part[] {
  const world = worldMatrices(c, frame);
  const shown = shownIn(frame, c.parents);
  const out: Part[] = [];
  for (const id of Object.keys(frame.objects)) {
    // At rest, visibility is ignored on purpose: the base pose carries every object's authored size and
    // place, but anything with an "appear" step is still hidden there.
    if (!SOLID.has(c.types[id]) || (!opts.atRest && !shown(id))) continue;
    const local = localBox(c.types[id], frame.objects[id]);
    if (!local) continue;
    const m = world(id);
    const box = local.applyMatrix4(m);
    // An unresolved anchor leaves a pointer's position non-numeric; one NaN would poison the whole frame.
    if (!isFinitePoint(box)) continue;
    const extent = box.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b);
    const flat = extent[2] > 2 && extent[0] < extent[2] * 0.03;
    const pts = opts.withPoints ? localPoints(c.types[id], frame.objects[id]).map(v => v.applyMatrix4(m)) : [];
    // The AABB of a rotated box overstates it - a spinning wheel's grows by 40% and dips under the floor -
    // so when surface samples are available, measure from those instead.
    const measured = pts.length ? new THREE.Box3().setFromPoints(pts) : box;
    const outline = opts.withPoints && c.types[id] === 'extrude'
      ? points(frame.objects[id].points, 2).map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(m))
      : undefined;
    out.push({ id, type: c.types[id], box: measured, points: pts, ...(outline?.length ? { outline } : {}), flat });
  }
  return out;
}

/** A light resolved into world space. */
export interface SceneLight {
  id: string;
  kind: string;
  position: THREE.Vector3;
  /** Unit vector it shines along. Spot and directional lights point down their own -y. */
  aim: THREE.Vector3;
  color: string;
  intensity: number;
  distance: number;
  angle: number;
  visible: boolean;
}

/**
 * Every light at a moment, with its parent chain applied. A light is not solid, so it never appears in the
 * geometry the camera frames - but where it ended up after three nested groups is exactly the kind of thing
 * that goes wrong unseen.
 */
export function lightsAt(doc: SceneDoc, time?: number): SceneLight[] {
  const c = probeScene(doc);
  const frame = time === undefined ? sampleBase(c) : sample(c, time);
  const world = worldMatrices(c, frame);
  const shown = shownIn(frame, c.parents);
  const out: SceneLight[] = [];
  for (const id of Object.keys(frame.objects)) {
    if (c.types[id] !== 'light') continue;
    const p = frame.objects[id];
    const m = world(id);
    const position = new THREE.Vector3().setFromMatrixPosition(m);
    const aim = new THREE.Vector3(0, -1, 0).transformDirection(m).normalize();
    if (!Number.isFinite(position.x + position.y + position.z + aim.x + aim.y + aim.z)) continue;
    out.push({
      id, kind: String(p.kind ?? 'point'), position, aim,
      color: String(p.color ?? '#ffffff'),
      intensity: Number(p.intensity ?? 0), distance: Number(p.distance ?? 0), angle: Number(p.angle ?? 40),
      visible: time === undefined ? true : shown(id),
    });
  }
  return out;
}

/** Compile a scene for inspection: orbit and camera steps dropped, so only the model's own geometry counts. */
export function probeScene(doc: SceneDoc): Compiled {
  return compile({ ...doc, camera: undefined, timeline: doc.timeline.filter(s => s.do !== 'orbit' && s.do !== 'camera') });
}

/** Every solid at a moment, or at rest when `time` is omitted. */
export function partsAt(doc: SceneDoc, time?: number, opts: { withPoints?: boolean } = {}): Part[] {
  const c = probeScene(doc);
  return time === undefined
    ? partsInFrame(c, sampleBase(c), { atRest: true, ...opts })
    : partsInFrame(c, sample(c, time), opts);
}
