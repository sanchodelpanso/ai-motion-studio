// Evaluation (MG-09): a moment on the clock turned into the frame's state, as a pure function of time. It draws
// nothing: every channel's value, every transform and the camera, which the flat path (flat.ts) hands to the
// components' code. Seeking is playing: nothing is kept between calls.
import type { Timing, Window } from './time.ts';
import type { Clip, ComponentDef, Ease, FrameState, Instance, LayerState, Orbit3D, Sequence, Transform, Value, View, View3D } from './types.ts';
import { POINTING } from './kit.ts';
import { channelOf, resolveDefs, sequenceDefs, validate } from './validate.ts';

// The motion kit's eases (ANIMATIC_KIT in src/storyboard/animatic.ts), the same arithmetic, so a lifted scene draws
// the same pixels as its drawing.
const EASES: Record<Ease, (p: number) => number> = {
  linear: p => p,
  ein: p => p * p * p,
  eout: p => 1 - Math.pow(1 - p, 3),
  eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p),
  // (0 at its start exactly: the sum leaves 2e-16 there, and a component drawn at any "in" above 0 shows before it enters)
  bout: p => { if (p <= 0) return 0; const k = 1.70158; return 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); },
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** The reference camera: the frame's centre at zoom 1. */
export const REFERENCE_VIEW: View = [800, 450, 1];
/** A 3D sequence's camera when it gives none: above and in front of the origin, looking down at it. */
export const REFERENCE_VIEW3D: View3D = [0, 60, 80, 0, 0, 0, 35];

/**
 * How far into its window a clip is at t, 0..1. A clip the solve moved plays its layout window in its solved one, by
 * the kit's own warp (__warp then seg), so its progress is the drawing's to the last bit; one it left plays as laid.
 */
export function progress(laid: Window, solved: Window, t: number): number {
  const [a, b] = laid, [a1, b1] = solved;
  const u = a1 === a && b1 === b ? t : t <= a1 ? a + t - a1 : t >= b1 ? b + t - b1 : a + (t - a1) * (b - a) / (b1 - a1);
  return b > a ? clamp((u - a) / (b - a)) : u >= a ? 1 : 0;
}

const mix = (a: Value, b: Value, p: number): Value =>
  typeof a === 'number' && typeof b === 'number' ? lerp(a, b, p)
    : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => mix(v, b[i], p))
      : p < 1 ? a : b;

/**
 * A keys clip's value at progress p: the keys at fractions of its length, each eased in by its own ease; a first key
 * of null is `was`, wherever the property is as the clip starts.
 */
function keyed(keys: NonNullable<Clip['keys']>, p: number, was: Value): Value {
  const at = (i: number) => i === 0 && keys[0][1] === null ? was : keys[i][1];
  if (p <= keys[0][0]) return at(0);
  for (let i = 1; i < keys.length; i++) {
    const [f0] = keys[i - 1], [f1, , ease] = keys[i];
    if (p <= f1) return mix(at(i - 1), at(i), EASES[ease ?? 'linear'](f1 > f0 ? (p - f0) / (f1 - f0) : 1));
  }
  return at(keys.length - 1);
}

export interface Env {
  timing: Timing;
  defs: Record<string, ComponentDef>;
  /** Program seconds at which the sequence starts: the ambient clock (x.t) is program time. */
  start?: number;
}

/**
 * A property's value at t from the clips that drive it, in start order: before the first, its start value; inside
 * one, eased from its `from` (or wherever the property was) to its `to`; after one, held until the next starts.
 */
function driven(clips: Clip[], rest: Value, t: number, env: Env): Value {
  let v = rest;
  clips.forEach((clip, i) => {
    const laid = env.timing.laid.get(clip.id)!, solved = env.timing.solved.get(clip.id)!;
    if (i > 0 && t < solved[0]) return;
    const p = EASES[clip.ease ?? 'linear'](progress(laid, solved, t));
    if (clip.verb === 'keys') { v = keyed(clip.keys!, p, v); return; }
    // A drive goes 0 → 1 unless told otherwise; a later clip with no `from` starts where the one before left it.
    const was = i ? v as number : undefined;
    const from = clip.from ?? (clip.verb === 'enter' ? 0 : clip.verb === 'exit' ? was ?? 1 : was ?? 0);
    v = lerp(from, clip.to ?? (clip.verb === 'exit' ? 0 : 1), p);
  });
  return v;
}

/** The scene's camera node, if it has one; clips on the camera target its id ("camera" when it has none). */
export const cameraOf = (seq: Sequence) => seq.instances.find(n => n.type === 'camera');

/** A node's box: its own, or its type's size round its origin. */
const boxOf = (n: { box?: LayerState['box'] }, d: ComponentDef): LayerState['box'] => n.box ?? [-d.size[0] / 2, -d.size[1] / 2, d.size[0], d.size[1]];
const paramsOf = (d: ComponentDef, own?: Record<string, Value>) =>
  ({ ...Object.fromEntries(Object.entries(d.params ?? {}).flatMap(([k, p]) => p.default === undefined ? [] : [[k, p.default]])), ...own });

export function evaluate(seq: Sequence, t: number, env: Env): FrameState {
  const errors = validate(seq, env.defs).filter(p => p.level === 'error');
  if (errors.length) throw new Error(`${errors[0].where}: ${errors[0].message}${errors.length > 1 ? ` (and ${errors.length - 1} more)` : ''}`);
  const defs = resolveDefs(sequenceDefs(env.defs, seq)), camera = cameraOf(seq), camId = camera?.id ?? 'camera';
  const on = new Map<string, Clip[]>();
  // (a 3D world's camera has only its 3D view, by eye and target or by angles: its keys are on it, whichever channel
  // they name)
  const orbiting = seq.dim === '3d' && Array.isArray(camera?.params?.orbit);
  const cameraChannel = seq.dim !== '3d' ? 'view' : orbiting ? 'orbit' : 'view3d';
  for (const clip of seq.clips) {
    const key = `${clip.target}|${clip.target === camId ? cameraChannel : channelOf(clip)}`;
    on.set(key, [...on.get(key) ?? [], clip]);
  }
  for (const list of on.values()) list.sort((x, y) => env.timing.solved.get(x.id)![0] - env.timing.solved.get(y.id)![0]);
  const value = (target: string, channel: string, rest: Value) => {
    const clips = on.get(`${target}|${channel}`);
    return clips ? driven(clips, rest, t, env) : rest;
  };
  const transform = (at: Transform): Required<Transform> => ({ z: 0, sc: 1, rot: 0, rx: 0, rz: 0, a: 1, ...at });

  // A higher-level component's parts: nodes inside it, their channels wired to its own, its params passed down.
  const partsOf = (id: string, d: ComponentDef, params: Record<string, Value>, ch: Record<string, number>): LayerState[] => {
    const parts = d.parts ?? [];
    const one = (p: NonNullable<ComponentDef['parts']>[number]): LayerState => {
      const pd = defs[p.type], pid = `${id}/${p.id}`;
      const own = Object.fromEntries(Object.entries(p.params ?? {}).map(([k, v]) => [k, typeof v === 'string' && v.startsWith('=') ? params[v.slice(1)] : v]));
      const pp = paramsOf(pd, own);
      const pch = Object.fromEntries(Object.entries(pd.channels).map(([k, spec]) => [k, p.wire?.[k] !== undefined ? ch[p.wire[k]] : spec.default]));
      return {
        id: pid, type: p.type, about: p.about, box: boxOf(p, pd), params: pp, ch: pch, at: transform(p.at), space: 'world', composite: !!pd.parts,
        children: [...partsOf(pid, pd, pp, pch), ...parts.filter(q => q.parent === p.id).map(one)],
      };
    };
    return parts.filter(p => !p.parent).map(one);
  };

  const layer = (inst: Instance): LayerState => {
    const d = defs[inst.type];
    const ch = Object.fromEntries(Object.entries(d.channels).map(([k, spec]) => [k, value(inst.id, k, spec.default) as number]));
    const at = Object.fromEntries(Object.entries(transform(inst.at)).map(([k, v]) => [k, value(inst.id, `at.${k}`, v) as number])) as Required<Transform>;
    const params = paramsOf(d, inst.params);
    return {
      id: inst.id, type: inst.type, about: inst.about, box: boxOf(inst, d), params, ch, at, space: inst.space ?? 'world', composite: !!d.parts,
      children: [...partsOf(inst.id, d, params, ch), ...seq.instances.filter(i => i.parent === inst.id).map(layer)],
    };
  };
  const layers = seq.instances.filter(i => !i.parent && i.type !== 'camera').map(layer);
  resolvePointing(layers);
  const view = (camera?.params?.view as View | undefined) ?? REFERENCE_VIEW;
  if (seq.dim !== '3d') return { t, view: value(camId, 'view', view) as View, layers };
  if (orbiting) return { t, view, ...orbitView3d(value(camId, 'orbit', camera!.params!.orbit) as Orbit3D), layers };
  return { t, view, view3d: value(camId, 'view3d', (camera?.params?.view3d as View3D | undefined) ?? REFERENCE_VIEW3D) as View3D, layers };
}

/**
 * An orbit camera as the eye and target it puts the camera at, and which way is up in its picture: the ground's
 * direction away from the eye as it looks straight down, the sky's as it looks level, and between them all the way.
 */
export function orbitView3d(o: Orbit3D): { view3d: View3D; up3d: [number, number, number] } {
  const [tx, ty, tz, yaw, pitch, dist, lens, ortho] = o, y = yaw * Math.PI / 180, p = Math.min(90, Math.max(-89.9, pitch)) * Math.PI / 180;
  const d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const view3d: View3D = [tx + d[0] * dist, ty + d[1] * dist, tz + d[2] * dist, tx, ty, tz, lens];
  if (ortho) view3d.push(ortho);
  return { view3d, up3d: [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)] };
}

/** A 2D affine transform, [a, b, c, d, e, f] as a canvas has it. */
type Affine = [number, number, number, number, number, number];
const times = (m: Affine, n: Affine): Affine => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const onto = (m: Affine, [x, y]: [number, number]): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
function inverse(m: Affine): Affine {
  const det = m[0] * m[3] - m[1] * m[2] || 1e-9;
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
}
/** A layer's own transform, as paintFlat applies it: translate, rotate, scale. */
const own = (at: Required<Transform>): Affine => {
  const c = Math.cos(at.rot) * at.sc, s = Math.sin(at.rot) * at.sc;
  return [c, s, -s, c, at.x, at.y];
};
/** A point of a box by its anchor's name. */
export function anchorOf([x, y, w, h]: [number, number, number, number], name = 'center'): [number, number] {
  const ax = name.endsWith('left') ? x : name.endsWith('right') ? x + w : x + w / 2;
  const ay = name.startsWith('top') ? y : name.startsWith('bottom') ? y + h : y + h / 2;
  return [ax, ay];
}
/**
 * The kit's tag, flow and focus, pointed at other nodes: where those are now (their anchors, or their bounds for
 * focus), in the pointing node's own px, as params _to, _from and _rect, so its code draws to them.
 */
function resolvePointing(layers: LayerState[]) {
  const world = new Map<string, Affine>(), all = new Map<string, LayerState>();
  const walk = (l: LayerState, parent: Affine) => { const m = times(parent, own(l.at)); world.set(l.id, m); all.set(l.id, l); l.children.forEach(k => walk(k, m)); };
  layers.forEach(l => walk(l, [1, 0, 0, 1, 0, 0]));
  for (const l of all.values()) {
    if (!POINTING.has(l.type)) continue;
    const back = inverse(world.get(l.id)!);
    const target = (ref: Value | undefined) => {
      if (typeof ref !== 'string') return null;
      const dot = ref.indexOf('.'), id = dot < 0 ? ref : ref.slice(0, dot), t = all.get(id);
      return t ? { t, anchor: dot < 0 ? 'center' : ref.slice(dot + 1), m: times(back, world.get(id)!) } : null;
    };
    const point = (ref: Value | undefined): [number, number] | undefined => {
      const g = target(ref);
      return g ? onto(g.m, anchorOf(g.t.box, g.anchor)) : undefined;
    };
    const extra: Record<string, Value> = {};
    if (l.type === 'focus') {
      const g = target(l.params.to);
      if (g) {
        const [x, y, w, h] = g.t.box, pts = ([[x, y], [x + w, y], [x, y + h], [x + w, y + h]] as [number, number][]).map(p => onto(g.m, p));
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        extra._rect = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
      }
    } else {
      const to = point(l.params.to), from = point(l.params.from);
      if (to) extra._to = to;
      if (from) extra._from = from;
    }
    l.params = { ...l.params, ...extra };
  }
}

/** The ambient clock a frame's components run their own motion on (x.t): program seconds. */
export const ambient = (frame: FrameState, env: Pick<Env, 'start'>) => (env.start ?? 0) + frame.t;
