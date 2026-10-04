// The timeline: a validated scene and a time give the full state of that frame, from scratch, with no accumulated
// state, so seeking anywhere (including backwards) gives the same frame.
import type { OrbitState, Vec3 } from './camera.ts';
import { EASE, type Ease } from './ease.ts';
import { boundedTrack, CAMERA_TARGET } from './registry.ts';
import type { Scene, SceneNode, Track } from './schema.ts';

export interface NodeState { node: SceneNode; position: Vec3; world: Vec3; opacity: number }
export interface FrameState { time: number; camera: OrbitState; nodes: Map<string, NodeState> }

type Value = number | Vec3;

/** A track's value at t: holds before its first key and after its last; the arriving key's ease shapes each segment. */
export function trackValue(track: Track, t: number): Value {
  const keys = track.keys;
  if (t <= keys[0].time) return keys[0].value as Value;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t > b.time) continue;
    const eased = EASE[(b.ease ?? 'linear') as Ease]((t - a.time) / (b.time - a.time));
    // Valid endpoints stay valid throughout a bounded segment, including back/overshoot easing.
    const bounded = boundedTrack(track.target, track.property);
    const p = bounded ? Math.min(1, Math.max(0, eased)) : eased;
    if (Array.isArray(a.value) && Array.isArray(b.value)) return a.value.map((v, k) => v + ((b.value as Vec3)[k] - v) * p) as Vec3;
    const from = a.value as number, to = b.value as number;
    const value = from + (to - from) * p;
    // Also contain floating-point cancellation when a positive camera value approaches a tiny endpoint.
    return bounded ? Math.min(Math.max(from, to), Math.max(Math.min(from, to), value)) : value;
  }
  return keys[keys.length - 1].value as Value;
}

export interface SampleOptions {
  /** Keep the camera at the scene's reference camera, ignoring camera tracks (for reference-view comparisons). */
  referenceCamera?: boolean;
}

export function sample(scene: Scene, time: number, o: SampleOptions = {}): FrameState {
  const t = Math.min(scene.duration, Math.max(0, time));
  const camera: OrbitState = { ...scene.camera, target: [...scene.camera.target] as Vec3 };
  const local = new Map<string, { position: Vec3; opacity: number }>();
  for (const n of scene.nodes) local.set(n.id, { position: [...n.position] as Vec3, opacity: n.opacity ?? 1 });
  for (const track of scene.tracks) {
    const v = trackValue(track, t);
    if (track.target === CAMERA_TARGET) {
      if (!o.referenceCamera) (camera as unknown as Record<string, Value>)[track.property] = v;
    } else {
      (local.get(track.target) as unknown as Record<string, Value>)[track.property] = v;
    }
  }
  // Parents translate and fade their children; validation has ruled out cycles.
  const byId = new Map(scene.nodes.map(n => [n.id, n]));
  const nodes = new Map<string, NodeState>();
  const resolve = (id: string): NodeState => {
    const done = nodes.get(id);
    if (done) return done;
    const node = byId.get(id)!, own = local.get(id)!;
    const parent = node.parent ? resolve(node.parent) : undefined;
    const state: NodeState = {
      node, position: own.position,
      world: parent ? [parent.world[0] + own.position[0], parent.world[1] + own.position[1], parent.world[2] + own.position[2]] : own.position,
      opacity: own.opacity * (parent?.opacity ?? 1),
    };
    nodes.set(id, state);
    return state;
  };
  for (const n of scene.nodes) resolve(n.id);
  return { time: t, camera, nodes };
}
