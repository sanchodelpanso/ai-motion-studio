import * as THREE from 'three';
import { VERBS, compile, round, sample, sampleBase, stepDuration, type FrameState, type SceneDoc, type Step, type Vec3 } from '../engine/index.ts';

const SOLID = new Set(['shape', 'block', 'node', 'locker', 'pointer', 'model']);
const deg = THREE.MathUtils.degToRad;

/**
 * World-space bounds of every visible solid in one frame, with large flat props (a road, a floor, a
 * backdrop) kept apart: they only count when the scene has nothing else, so they cannot shrink the
 * model to a speck.
 */
function frameBounds(frame: FrameState, parents: Record<string, string | undefined>, types: Record<string, string>) {
  const cache = new Map<string, THREE.Matrix4>();
  const world = (id: string): THREE.Matrix4 => {
    const hit = cache.get(id);
    if (hit) return hit;
    const p = frame.objects[id];
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.position as Vec3)),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...((p.rotation as Vec3).map(deg) as Vec3))),
      new THREE.Vector3(...(p.scale as Vec3)),
    );
    const parent = parents[id];
    const m = parent && frame.objects[parent] ? world(parent).clone().multiply(local) : local;
    cache.set(id, m);
    return m;
  };
  const shown = (id: string): boolean => {
    const p = frame.objects[id];
    return !!p && (p.visible as boolean) && (p.opacity as number) > 0.05 && (!parents[id] || shown(parents[id]!));
  };
  const box = new THREE.Box3(), flat = new THREE.Box3();
  for (const id of Object.keys(frame.objects)) {
    if (!SOLID.has(types[id]) || !shown(id)) continue;
    const size = (frame.objects[id].size as number[] | undefined) ?? [1, 1, 1];
    const depth = frame.objects[id].shape === 'plane' ? 0 : size[2] ?? 1;
    const part = new THREE.Box3(new THREE.Vector3(-size[0] / 2, -size[1] / 2, -depth / 2), new THREE.Vector3(size[0] / 2, size[1] / 2, depth / 2)).applyMatrix4(world(id));
    const extent = part.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b);
    (extent[2] > 2 && extent[0] < extent[2] * 0.03 ? flat : box).union(part);
  }
  return { box, flat };
}

/** The model's main group: the top-level group holding the most parts (props such as a road sit outside it). */
function rootGroup(doc: SceneDoc) {
  const parent = new Map(doc.objects.map(o => [o.id, o.parent]));
  const topOf = (id: string) => { let cur = id; for (let p = parent.get(cur); p; p = parent.get(cur)) cur = p; return cur; };
  const counts = new Map<string, number>();
  for (const o of doc.objects) if (o.type !== 'group' && o.parent) counts.set(topOf(o.id), (counts.get(topOf(o.id)) ?? 0) + 1);
  const [id, parts] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
  return id && parts >= 1 && doc.objects.find(o => o.id === id)?.type === 'group' ? id : null;
}

/** Steps that move the whole model (its main group) through the world. */
function travelSteps(doc: SceneDoc): number[] {
  const root = rootGroup(doc);
  if (!root || doc.timeline.some(s => s.do === 'camera' || s.target === 'camera')) return [];
  const onlyRoot = (s: Step) => (Array.isArray(s.target) ? s.target : [s.target]).every(t => t === root);
  return doc.timeline.flatMap((s, i) => onlyRoot(s) && (s.do === 'move' || ((s.do === 'to' || s.do === 'by') && (s.props as Record<string, unknown>)?.position)) ? [i] : []);
}

/**
 * Local models rarely place a camera well, so the camera, floor and look-at point are computed: the
 * model's extent over its animation, seen three-quarters from the front and above. When the whole model
 * travels, the camera frames the model itself and follows it instead of backing off to fit the path.
 */
export function frameScene(doc: SceneDoc, { fov = 34, direction = [0.62, 0.48, 1] as Vec3 } = {}): SceneDoc {
  const travel = new Set(travelSteps(doc));
  // Following a traveling model beats orbiting the spot it leaves, and the two would fight over the camera.
  // An orbit becomes a wait with the same timing, so steps placed relative to it stay put.
  if (travel.size && doc.timeline.some(s => s.do === 'orbit')) {
    const timeline = doc.timeline.map(s => s.do === 'orbit' ? { do: 'wait', duration: stepDuration(s), ...(s.at !== undefined && { at: s.at }) } : s);
    return frameScene({ ...doc, timeline }, { fov, direction });
  }
  const probe = compile({ ...doc, camera: undefined, timeline: doc.timeline.filter((s, i) => s.do !== 'orbit' && s.do !== 'camera' && !travel.has(i)) });
  const start = frameBounds(sampleBase(probe), probe.parents, probe.types);
  const solid = start.box.clone(), flat = start.flat.clone();
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const f = frameBounds(sample(probe, (probe.contentEnd * i) / steps), probe.parents, probe.types);
    solid.union(f.box);
    flat.union(f.flat);
  }
  const bounds = solid.isEmpty() ? flat : solid;
  const resting = start.box.clone().union(start.flat);
  if (bounds.isEmpty()) return { ...doc, camera: { position: [0, 2, 10], lookAt: [0, 0.5, 0], fov } };

  // A camera that follows exactly makes a traveling model look parked against a plain floor, so it lags a
  // little: the model drifts along its path by at most about its own size, and the frame leaves room for that.
  let follow = 1;
  if (travel.size) {
    const root = rootGroup(doc)!;
    const full = compile({ ...doc, camera: undefined, timeline: doc.timeline.filter(s => s.do !== 'orbit') });
    const origin = new THREE.Vector3(...(sampleBase(full).objects[root].position as Vec3));
    const lo = new THREE.Vector3(), hi = new THREE.Vector3();
    for (let i = 0; i <= steps; i++) {
      const d = new THREE.Vector3(...(sample(full, (full.contentEnd * i) / steps).objects[root].position as Vec3)).sub(origin);
      lo.min(d); hi.max(d);
    }
    const span = hi.clone().sub(lo).length();
    const lag = span > 0 ? Math.min(0.25, bounds.getBoundingSphere(new THREE.Sphere()).radius / span) : 0;
    follow = 1 - lag;
    const model = bounds.clone();
    bounds.union(model.clone().translate(lo.multiplyScalar(lag))).union(model.clone().translate(hi.multiplyScalar(lag)));
  }

  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(0.5, sphere.radius);
  const distance = (radius / Math.sin(deg(fov) / 2)) * 1.02;
  const dir = new THREE.Vector3(...direction).normalize();
  const eye = sphere.center.clone().addScaledVector(dir, distance);
  const floorY = resting.isEmpty() ? bounds.min.y : Math.min(resting.min.y, bounds.min.y);
  const framed: SceneDoc = {
    ...doc,
    camera: { position: eye.toArray().map(v => round(v, 2)) as Vec3, lookAt: sphere.center.toArray().map(v => round(v, 2)) as Vec3, fov },
    stage: { ...doc.stage, floor: true, floorY: round(floorY - 0.002, 3) },
  };
  return travel.size ? followTravel(framed, [...travel], follow) : framed;
}

/** After each travel step, a camera step with the same timing moves by `follow` × the same displacement. */
function followTravel(doc: SceneDoc, indexes: number[], follow: number): SceneDoc {
  const c = compile(doc);
  const root = rootGroup(doc)!;
  const timeline = [...doc.timeline];
  for (const i of [...indexes].sort((a, b) => b - a)) {
    const step = doc.timeline[i];
    const start = c.steps.find(s => s.index === i)!.start;
    const from = sample(c, start).objects[root].position as Vec3;
    const props = (step.props ?? {}) as { position?: Vec3 };
    const delta: Vec3 | undefined = step.do === 'by' ? props.position
      : step.do === 'to' ? props.position?.map((v, k) => v - from[k]) as Vec3
      : Array.isArray(step.to) ? (step.to as Vec3).map((v, k) => v - from[k]) as Vec3
      : step.by as Vec3 | undefined;
    if (!delta) continue;
    const move = delta.map(v => round(v * follow, 3)) as Vec3;
    const runs = step.do === 'by' || step.yoyo ? step.repeat : undefined;
    timeline.splice(i + 1, 0, {
      do: 'by', target: 'camera', props: { position: move, lookAt: move }, at: '<',
      duration: stepDuration(step), ease: step.ease ?? VERBS[step.do].ease,
      ...(runs !== undefined && { repeat: runs }), ...(step.yoyo !== undefined && { yoyo: step.yoyo }),
    });
  }
  return { ...doc, timeline };
}
