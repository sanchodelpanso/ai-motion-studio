// A scene at a time, as a pure function of the time: the tree walked with prefabs and repeats expanded, every anim
// component and clip applied, transforms, spaces and anchors resolved, and what to draw collected in blocks. Each
// entity at the top of the scene is a block: blocks sort by layer, then (in world space) by depth, back to front;
// inside a block things draw in tree order. Painting is paint.ts.
import { compile, ease, num, type Scope } from './expr.ts';
import type { Anim, CameraDef, Entity, Gradient, Key, Kit, Material, Paint, Point, SceneDoc, Shape, StrokeLayer, Style, Theme } from './types.ts';

export type V2 = [number, number];
export type V3 = [number, number, number];
export type Space = 'world' | 'plane' | 'screen';

/** How world points land on the frame (before the camera's pan and zoom), and which way is back. */
export interface Projection {
  kind: 'flat' | 'iso' | 'perspective';
  toScreen(p: V3): V2;
  fromGround(px: number, py: number): V3;
  depth(p: V3): number;
  /** A ground circle of radius r around a world point, drawn as an ellipse [rx, ry] (frame pixels). */
  circleAt(p: V3, r: number): V2;
}
/** The evaluated camera: the 2D pan and zoom over the frame, and (perspective) the eye, focal length and centre. */
export interface CameraState { at: V2; zoom: number; eye: V3; focal: number; center: V2 }
export function projection(cam: CameraDef, state?: CameraState): Projection {
  if (cam.projection === 'iso') {
    const k = cam.circle ?? [1.2247, 0.7071];
    return {
      kind: 'iso', circleAt: (_p, r) => [r * k[0], r * k[1]],
      toScreen: ([x, y, z]) => [(x - y) * 0.866, (x + y) * 0.5 - z],
      fromGround: (px, py) => [(px / 0.866 + 2 * py) / 2, (2 * py - px / 0.866) / 2, 0],
      depth: ([x, y]) => x + y,
    };
  }
  if (cam.projection === 'perspective') {
    // A lens at the eye looking along +y with z up: things further away are smaller and draw first.
    const [ex, ey, ez] = state?.eye ?? [0, -1000, 300], f = state?.focal ?? 900, [cx, cy] = state?.center ?? [800, 450];
    const toScreen = ([x, y, z]: V3): V2 => { const d = Math.max(1, y - ey); return [cx + (x - ex) * f / d, cy - (z - ez) * f / d]; };
    return {
      kind: 'perspective', toScreen,
      fromGround: (px, py) => { const d = py > cy ? (ez * f) / (py - cy) : 1e5; return [ex + (px - cx) * d / f, ey + d, 0]; },
      depth: ([, y]) => -y,
      circleAt: ([x, y, z], r) => { const a = toScreen([x - r, y, z]), b = toScreen([x + r, y, z]), c = toScreen([x, y - r, z]), d = toScreen([x, y + r, z]); return [Math.abs(b[0] - a[0]) / 2, Math.abs(c[1] - d[1]) / 2]; },
    };
  }
  const k = cam.circle ?? [1, 1];
  return { kind: 'flat', circleAt: (_p, r) => [r * k[0], r * k[1]], toScreen: ([x, y, z]) => [x, y - z], fromGround: (px, py) => [px, py, 0], depth: () => 0 };
}

/** A paint with its numbers resolved: a colour, a gradient whose ends are in the shape's unit frame, or a pattern. */
export type RPaint = string
  | { stops: [number, string][]; from: number[]; to: number[]; axis?: 'x' | 'y'; radial?: { at: number[]; r0: number; r1: number } }
  | { pattern: 'halftone' | 'hatch' | 'grain'; col: string; size: number; gap: number; density: number; lw: number; angle: number; offset: V2 };
export interface RStyle {
  fill?: RPaint; stroke?: RPaint; width?: number; dash?: number[]; cap?: CanvasLineCap; join?: CanvasLineJoin; alpha?: number;
  shadow?: { color: string; blur: number; dx: number; dy: number }; blend?: GlobalCompositeOperation; rule?: CanvasFillRule;
}
export interface RLayer { stroke: RPaint; width: number; offset: V2; dash?: number[]; alpha: number }
export interface RMaterial { top?: RPaint; left?: RPaint; right?: RPaint; front?: RPaint; side?: RPaint; edges?: { points: number[][]; stroke: RPaint; width: number; alpha: number }[]; topStroke?: RPaint; topWidth?: number }

/** One shape to paint, with everything resolved. */
export interface Item {
  id: string;
  shape: Record<string, unknown> & { kind: Shape['kind'] };
  space: Space;
  world: V3; scale: V3;
  /** The entity's point on the frame before the camera (projection, plus nudges). */
  origin: V2; nudge: V2;
  opacity: number;
  style: RStyle;
  material?: RMaterial;
  layers?: RLayer[];
  shadow?: { dx: number; dy: number; color: string; blur: number; alpha: number };
  /** A line's (or curve's) points, on the frame. */
  points?: V2[];
  /** Turned in the frame about its origin (plane and screen space). */
  rot: number;
  words?: { at: number; out: number; stagger: number; hl: number[]; hlFill: string; hlInk: string };
  type?: { at: number; cps: number; caret: boolean };
  /** This shape clips what follows in its block until the matching end. */
  mask?: 'begin' | 'end';
}
export interface Block { layer: number; depth: number; order: number; space: Space; items: Item[] }
export interface Frame { t: number; camera: CameraState; background: Block[]; scene: Block[]; overlay: Block[]; warnings: string[] }

interface State { pos: V3; scale: V3; rot: number; opacity: number; layer: number; nudge: V2; visible: boolean; props: Record<string, unknown>; words?: Item['words']; type?: Item['type']; camera?: CameraState }
interface Parent { space: Space; world: V3; origin: V2; scale: V3; rot: number; opacity: number; nudge: V2 }

const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul3 = (a: V3, b: V3): V3 => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const lerpN = (a: number, b: number, p: number) => a + (b - a) * p;

// ── Colours ───────────────────────────────────────────────────────────────────────────────────────────────

function rgb(c: string): [number, number, number, number] | null {
  const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (h) { const s = h[1].length === 3 ? h[1].split('').map(x => x + x).join('') : h[1], v = parseInt(s, 16); return [v >> 16, (v >> 8) & 255, v & 255, 1]; }
  const m = /^rgba?\(([^)]+)\)$/i.exec(c.trim());
  if (m) { const p = m[1].split(',').map(x => Number(x.trim())); return [p[0], p[1], p[2], p[3] ?? 1]; }
  return null;
}
/** A colour string: a palette key, #hex, rgb(), or mix(a, b, k) with k an expression. */
export function colour(c: string, palette: Record<string, string>, scope: Scope): string {
  const s = c.trim();
  if (s in palette) return palette[s];
  // "=col": a paint a prefab takes as a parameter.
  if (s.startsWith('=')) { const v = compile(s.slice(1))(scope); return typeof v === 'string' && v !== s ? colour(v, palette, scope) : String(v ?? ''); }
  const m = /^mix\((.*)\)$/.exec(s);
  if (m) {
    const parts: string[] = []; let depth = 0, cur = '';
    for (const ch of m[1]) { if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue; } if (ch === '(') depth++; if (ch === ')') depth--; cur += ch; }
    parts.push(cur);
    const a = rgb(colour(parts[0], palette, scope)), b = rgb(colour(parts[1], palette, scope)), k = Math.min(1, Math.max(0, num(parts[2], scope)));
    if (!a || !b) return s;
    const ch = (i: number) => Math.round(lerpN(a[i], b[i], k));
    return `rgb(${ch(0)},${ch(1)},${ch(2)})`;
  }
  return s;
}
function paint(p: Paint | undefined, palette: Record<string, string>, scope: Scope): RPaint | undefined {
  if (p === undefined) return undefined;
  if (typeof p === 'string') return colour(p, palette, scope);
  if ('pattern' in p) return { pattern: p.pattern, col: colour(p.col ?? 'ink', palette, scope), size: num(p.size ?? 2, scope, 2), gap: num(p.gap ?? 10, scope, 10), density: num(p.density ?? 0.35, scope, 0.35), lw: num(p.lw ?? 2, scope, 2), angle: num(p.angle ?? 0, scope), offset: [num(p.offset?.[0] ?? 0, scope), num(p.offset?.[1] ?? 0, scope)] };
  const g = p as Gradient;
  return {
    stops: g.stops.map(([o, c]) => [num(o, scope), colour(c, palette, scope)]), from: (g.from ?? [0, 0]).map(v => num(v, scope)), to: (g.to ?? [1, 0]).map(v => num(v, scope)), ...(g.axis && { axis: g.axis }),
    ...(g.radial && { radial: { at: g.radial.at.map(v => num(v, scope)), r0: num(g.radial.r0, scope), r1: num(g.radial.r1, scope) } }),
  };
}
function style(s: Style | undefined, palette: Record<string, string>, scope: Scope): RStyle {
  if (!s) return {};
  return {
    ...(s.fill !== undefined && { fill: paint(s.fill, palette, scope) }), ...(s.stroke !== undefined && { stroke: paint(s.stroke, palette, scope) }),
    ...(s.width !== undefined && { width: num(s.width, scope) }), ...(s.dash && { dash: s.dash.map(d => num(d, scope)) }),
    ...(s.cap && { cap: s.cap }), ...(s.join && { join: s.join }), ...(s.alpha !== undefined && { alpha: num(s.alpha, scope, 1) }),
    ...(s.shadow && { shadow: { color: colour(s.shadow.color, palette, scope), blur: num(s.shadow.blur, scope), dx: num(s.shadow.dx ?? 0, scope), dy: num(s.shadow.dy ?? 0, scope) } }),
    ...(s.blend && { blend: (s.blend.startsWith('=') ? String(compile(s.blend.slice(1))(scope)) : s.blend) as GlobalCompositeOperation }), ...(s.rule && { rule: s.rule }),
  };
}
function material(m: Material | undefined, palette: Record<string, string>, scope: Scope): RMaterial | undefined {
  if (!m) return undefined;
  return {
    top: paint(m.top, palette, scope), left: paint(m.left, palette, scope), right: paint(m.right, palette, scope), front: paint(m.front, palette, scope), side: paint(m.side, palette, scope),
    edges: m.edges?.map(e => ({ points: e.points, stroke: paint(e.stroke, palette, scope)!, width: num(e.width, scope), alpha: num(e.alpha ?? 1, scope, 1) })),
    topStroke: paint(m.topStroke, palette, scope), ...(m.topWidth !== undefined && { topWidth: num(m.topWidth, scope) }),
  };
}

// ── Values ────────────────────────────────────────────────────────────────────────────────────────────────

/** A value of a prefab parameter, by the type its default has: number (or expression), point, list, text, flag. */
function param(v: unknown, def: unknown, scope: Scope, ctx: Ctx): unknown {
  if (typeof def === 'string') return typeof v === 'string' && v.startsWith('=') ? compile(v.slice(1))(scope) : v;
  if (Array.isArray(def) || Array.isArray(v) || (v && typeof v === 'object')) return point(v as Point, scope, ctx) ?? v;
  if (typeof def === 'boolean') return !!num(v as never, scope);
  return num(v as never, scope);
}
/** A point as world (or frame) coordinates: a list of numbers, a ground pixel, or "id.anchor". */
function point(v: Point | undefined, scope: Scope, ctx: Ctx): number[] | undefined {
  if (v === undefined) return undefined;
  if (typeof v === 'string') { const r = ctx.refs.get(v); if (!r) ctx.missing.add(v); return r ? [...r] : undefined; }
  if (Array.isArray(v)) return v.map(x => (Array.isArray(x) ? x.map(y => num(y as never, scope)) : num(x, scope))) as number[];
  if (typeof v === 'object' && 'ground' in v) { const g = ctx.proj.fromGround(num(v.ground[0], scope), num(v.ground[1], scope)); return [g[0], g[1], num(v.z ?? 0, scope)]; }
  return undefined;
}
const v3 = (a: number[] | undefined, fill = 0): V3 => [a?.[0] ?? fill, a?.[1] ?? fill, a?.[2] ?? (a && a.length >= 2 ? 0 : fill)];

// ── Motion ────────────────────────────────────────────────────────────────────────────────────────────────

function keyValue(keys: Key[], t: number, scope: Scope): number | number[] {
  const at = keys.map(k => num(k[0], scope)), val = (k: Key) => (Array.isArray(k[1]) ? k[1].map(x => num(x, scope)) : num(k[1], scope));
  if (t <= at[0]) return val(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    if (t < at[i]) {
      const a = val(keys[i - 1]), b = val(keys[i]), p = ease(keys[i][2], (t - at[i - 1]) / Math.max(1e-9, at[i] - at[i - 1]));
      return Array.isArray(a) && Array.isArray(b) ? a.map((x, j) => lerpN(x, b[j] ?? x, p)) : lerpN(a as number, b as number, p);
    }
  }
  return val(keys[keys.length - 1]);
}
function setProp(st: State, prop: string, v: number | number[], add = false) {
  const n = (x: number | number[]) => (Array.isArray(x) ? x[0] : x);
  const put = (cur: number, x: number) => (add ? cur + x : x);
  switch (prop) {
    case 'x': st.pos[0] = put(st.pos[0], n(v)); return;
    case 'y': st.pos[1] = put(st.pos[1], n(v)); return;
    case 'z': st.pos[2] = put(st.pos[2], n(v)); return;
    case 'at': { const a = Array.isArray(v) ? v : [v]; a.forEach((x, i) => { st.pos[i] = put(st.pos[i], x); }); return; }
    case 'scale': { const a = Array.isArray(v) ? v : [v, v, v]; st.scale = add ? [st.scale[0] + a[0], st.scale[1] + (a[1] ?? a[0]), st.scale[2] + (a[2] ?? a[0])] : [a[0], a[1] ?? a[0], a[2] ?? a[0]]; return; }
    case 'opacity': st.opacity = put(st.opacity, n(v)); return;
    case 'rotate': st.rot = put(st.rot, n(v)); return;
    case 'layer': st.layer = put(st.layer, n(v)); return;
    case 'nudge': { const a = Array.isArray(v) ? v : [v, 0]; st.nudge = [put(st.nudge[0], a[0]), put(st.nudge[1], a[1] ?? 0)]; return; }
    case 'nudge.x': st.nudge[0] = put(st.nudge[0], n(v)); return;
    case 'nudge.y': st.nudge[1] = put(st.nudge[1], n(v)); return;
    case 'camera.at': if (st.camera) st.camera.at = (Array.isArray(v) ? [v[0], v[1]] : [v, v]) as V2; return;
    case 'camera.zoom': if (st.camera) st.camera.zoom = n(v); return;
    case 'camera.eye': if (st.camera && Array.isArray(v)) st.camera.eye = [v[0], v[1] ?? 0, v[2] ?? 0]; return;
    case 'camera.focal': if (st.camera) st.camera.focal = n(v); return;
    case 'camera.center': if (st.camera && Array.isArray(v)) st.camera.center = [v[0], v[1]]; return;
  }
  if (prop.startsWith('props.')) { const k = prop.slice(6), cur = st.props[k]; st.props[k] = add && typeof cur === 'number' ? cur + n(v) : v; }
}

/** Anim times shifted by dt: a clip's offset for each of its targets. */
function shift(a: Anim, dt: number): Anim {
  const s = (v: unknown) => (dt === 0 ? v : typeof v === 'number' ? v + dt : `(${v})+${dt}`) as never;
  if ('keys' in a) return { keys: Object.fromEntries(Object.entries(a.keys).map(([k, ks]) => [k, ks.map(([t, v, e]) => [s(t), v, e] as Key)])) };
  if ('pop' in a) return { ...a, pop: s(a.pop) };
  if ('fade' in a) return { fade: { ...(a.fade.in && { in: [s(a.fade.in[0]), a.fade.in[1]] }), ...(a.fade.out && { out: [s(a.fade.out[0]), a.fade.out[1]] }) } };
  if ('show' in a) return { show: s(a.show) };
  if ('hide' in a) return { hide: s(a.hide) };
  if ('draw' in a) return { ...a, draw: [s(a.draw[0]), s(a.draw[1])] };
  if ('move' in a) return { move: { ...a.move, at: s(a.move.at) } };
  if ('land' in a) return { land: { ...a.land, at: s(a.land.at) } };
  if ('shake' in a) return { shake: { ...a.shake, at: s(a.shake.at) } };
  if ('words' in a) return { words: { ...a.words, at: s(a.words.at), ...(a.words.out !== undefined && { out: s(a.words.out) }) } };
  if ('type' in a) return { type: { ...a.type, at: s(a.type.at) } };
  return a;
}

// ── The walk ──────────────────────────────────────────────────────────────────────────────────────────────

interface Ctx {
  t: number; theme: Theme; kit?: Kit; kitVars: Scope; proj: Projection; refs: Map<string, V3>; missing: Set<string>;
  clips: Map<string, Anim[]>; warnings: string[]; camera: CameraState; order: number;
}

function animate(e: Entity, st: State, scope: Scope, parent: Parent, ctx: Ctx) {
  const t = ctx.t, anims = [...(e.anim ?? []), ...(e.id ? ctx.clips.get(e.id) ?? [] : [])];
  for (const a of anims) {
    if ('keys' in a) { for (const [prop, ks] of Object.entries(a.keys)) if (ks.length) setProp(st, prop, keyValue(ks, t, scope)); continue; }
    if ('pop' in a) { const at = num(a.pop, scope), k = t < at ? 0 : ease('bout', (t - at) / num(a.dur ?? 0.35, scope, 0.35)); if (k <= 0.001) st.visible = false; st.scale = [st.scale[0] * k, st.scale[1] * k, st.scale[2] * k]; continue; }
    if ('fade' in a) {
      if (a.fade.in) { const s0 = num(a.fade.in[0], scope), d = num(a.fade.in[1], scope); st.opacity *= ease('linear', (t - s0) / Math.max(1e-9, d)); }
      if (a.fade.out) { const s0 = num(a.fade.out[0], scope), d = num(a.fade.out[1], scope); st.opacity *= 1 - ease('linear', (t - s0) / Math.max(1e-9, d)); }
      continue;
    }
    if ('show' in a) { if (t < num(a.show, scope)) st.visible = false; continue; }
    if ('hide' in a) { if (t >= num(a.hide, scope)) st.visible = false; continue; }
    if ('draw' in a) { const s0 = num(a.draw[0], scope), s1 = num(a.draw[1], scope); st.props[a.prop ?? 'p'] = ease(a.ease, s1 > s0 ? (t - s0) / (s1 - s0) : t >= s0 ? 1 : 0); continue; }
    if ('move' in a) {
      const m = a.move, at = num(m.at, scope), dur = num(m.dur, scope);
      if (t <= at) continue;
      let target = point(m.to, scope, ctx);
      if (!target) continue;
      // A ground pixel or an anchor is a world point: into the parent's frame.
      if (typeof m.to === 'string' || (!Array.isArray(m.to) && typeof m.to === 'object')) target = [0, 1, 2].map(i => (target![i] - parent.world[i]) / (parent.scale[i] || 1));
      const end: V3 = [target[0], target[1], m.z !== undefined ? num(m.z, scope) : target[2] ?? st.pos[2]], start: V3 = [...st.pos];
      const p = ease(m.ease ?? 'eio', dur > 0 ? (t - at) / dur : 1);
      st.pos = [lerpN(start[0], end[0], p), lerpN(start[1], end[1], p), lerpN(start[2], end[2], p)];
      if (m.arc !== undefined && p > 0 && p < 1) {
        // The kit's arc: a quadratic through the midpoint raised `arc` frame pixels above the higher end.
        const s0 = ctx.proj.toScreen(add3(parent.world, mul3(parent.scale, start))), s1 = ctx.proj.toScreen(add3(parent.world, mul3(parent.scale, end)));
        const h = num(m.arc, scope), lin = lerpN(s0[1], s1[1], p), q = (1 - p) ** 2 * s0[1] + 2 * (1 - p) * p * (Math.min(s0[1], s1[1]) - h) + p * p * s1[1];
        st.pos[2] += (lin - q) / (parent.scale[2] || 1);
      }
      continue;
    }
    if ('land' in a) { const at = num(a.land.at, scope); if (t >= at) { const sq = num(a.land.k ?? 0.2, scope) * Math.exp(-(t - at) * 9) * Math.cos((t - at) * 24); st.scale = [st.scale[0] * (1 + sq * 0.4), st.scale[1] * (1 + sq * 0.4), st.scale[2] * (1 - sq)]; } continue; }
    if ('shake' in a) {
      const at = num(a.shake.at, scope), d = num(a.shake.dur ?? 0.3, scope), amp = num(a.shake.amp ?? 14, scope);
      if (t >= at && t <= at + d) st.nudge[a.shake.axis === 'y' ? 1 : 0] += amp * (1 - (t - at) / d) * Math.sin((t - at) * 70);
      continue;
    }
    if ('wave' in a) { const w = a.wave; setProp(st, w.prop, num(w.amp, scope) * Math.sin(t * num(w.freq, scope) + num(w.phase ?? 0, scope)), true); continue; }
    if ('words' in a) {
      const w = a.words;
      st.words = { at: num(w.at, scope), out: w.out !== undefined ? num(w.out, scope) : Infinity, stagger: num(w.stagger ?? 0.07, scope), hl: w.hl ?? [], hlFill: colour(w.hlFill ?? 'accent', ctx.theme.palette, scope), hlInk: colour(w.hlInk ?? 'ind', ctx.theme.palette, scope) };
      continue;
    }
    if ('type' in a) st.type = { at: num(a.type.at, scope), cps: num(a.type.cps ?? 28, scope, 28), caret: a.type.caret !== false };
  }
}

function visit(e: Entity, parent: Parent, scope: Scope, ctx: Ctx, out: Block[], block: Block | null) {
  if (e.repeat) {
    const n = Math.max(0, Math.floor(num(e.repeat.count, scope)));
    const { repeat, ...one } = e;
    for (let i = 0; i < n; i++) visit({ ...one, ...(e.id && { id: `${e.id}#${i}` }) }, parent, { ...scope, [repeat.as]: i }, ctx, out, block);
    return;
  }
  if (e.clip) return;
  if (e.if !== undefined && !num(e.if, scope)) return;

  const prefab = e.use ? ctx.theme.prefabs[e.use] ?? ctx.kit?.prefabs[e.use] : undefined;
  if (e.use && !prefab) ctx.warnings.push(`${e.id ?? e.use}: no prefab "${e.use}" in ${ctx.theme.id}.`);
  const space: Space = e.space ?? parent.space;
  const ground = e.ground ? ctx.proj.fromGround(num(e.ground[0], scope), num(e.ground[1], scope)) : null;
  const sc = e.scale === undefined ? [1, 1, 1] : Array.isArray(e.scale) ? e.scale.map(v => num(v, scope, 1)) : [num(e.scale, scope, 1)];
  const st: State = {
    pos: ground ? [(ground[0] - parent.world[0]) / (parent.scale[0] || 1), (ground[1] - parent.world[1]) / (parent.scale[1] || 1), num(e.at?.[2] ?? 0, scope)] : v3(e.at?.map(v => num(v, scope))),
    scale: [sc[0], sc[1] ?? sc[0], sc[2] ?? sc[0]], rot: num(e.rotate ?? 0, scope), opacity: num(e.opacity ?? 1, scope, 1), layer: num(e.layer ?? 0, scope),
    nudge: [num(e.nudge?.[0] ?? 0, scope), num(e.nudge?.[1] ?? 0, scope)], visible: true, props: {},
    ...(e.camera && { camera: cameraBase(e.camera, ctx.theme.camera, scope) }),
  };
  if (prefab) for (const [k, def] of Object.entries(prefab.params)) st.props[k] = e.props && k in e.props ? param(e.props[k], def, scope, ctx) : def;
  animate(e, st, scope, parent, ctx);
  if (st.camera) return; // evaluated first, by cameraAt
  if (!st.visible) return;

  // Where it is: world entities by the projection; plane and screen ones in frame pixels from their parent.
  const scale = mul3(parent.scale, st.scale), nudge: V2 = [parent.nudge[0] + st.nudge[0] * parent.scale[0], parent.nudge[1] + st.nudge[1] * parent.scale[1]];
  let world: V3, origin: V2;
  if (space === 'world') {
    // A turned parent turns its children's places about itself (about z: in a flat look, the frame's own turn).
    const px = st.pos[0] * parent.scale[0], py = st.pos[1] * parent.scale[1], pr = parent.space === 'world' ? parent.rot : 0, pc = Math.cos(pr), ps = Math.sin(pr);
    world = [parent.world[0] + px * pc - py * ps, parent.world[1] + px * ps + py * pc, parent.world[2] + st.pos[2] * parent.scale[2]];
    const s = ctx.proj.toScreen(world); origin = [s[0] + nudge[0], s[1] + nudge[1]];
  } else {
    // In frame pixels from the parent's point on the frame (a label stuck to a world thing starts at its point), turned
    // with the parent; screen space under anything else starts from the frame's corner.
    world = parent.world;
    const base: V2 = space === 'screen' && parent.space !== 'screen' ? [0, 0] : parent.origin, rot = space === 'screen' && parent.space !== 'screen' ? 0 : parent.rot;
    const lx = st.pos[0] * parent.scale[0], ly = st.pos[1] * parent.scale[1], cos = Math.cos(rot), sin = Math.sin(rot);
    origin = [base[0] + lx * cos - ly * sin + st.nudge[0], base[1] + lx * sin + ly * cos + st.nudge[1]];
  }
  const opacity = parent.opacity * st.opacity;
  if (e.id) ctx.refs.set(e.id, world);

  const mine = block ?? { layer: st.layer, depth: space === 'world' ? ctx.proj.depth(world) : 0, order: ctx.order++, space, items: [] };
  if (!block) out.push(mine);
  const turn = (space === 'screen' && parent.space !== 'screen' ? 0 : space === 'world' && parent.space !== 'world' ? 0 : parent.rot) + st.rot;
  const here: Parent = { space, world, origin, scale, rot: turn, opacity, nudge: space === 'world' ? nudge : [0, 0] };
  const inner: Scope = prefab ? { ...ctx.kitVars, t: ctx.t, ...st.props } : scope;

  let masked = false;
  if (e.shape) {
    try { const it = item(e, inner, here, st, ctx); if (e.mask) { it.mask = 'begin'; masked = true; } mine.items.push(it); }
    catch (err) { ctx.warnings.push(`${e.id ?? e.shape.kind}: ${(err as Error).message}`); }
  }
  if (prefab) {
    for (const [name, local] of Object.entries(prefab.anchors ?? {})) {
      const l = v3(local.map(v => num(v, inner)));
      if (e.id) ctx.refs.set(`${e.id}.${name}`, add3(world, mul3(scale, l)));
    }
    for (const c of prefab.children) visit(c, here, inner, ctx, out, mine);
  }
  for (const c of e.children ?? []) visit(c, here, inner, ctx, out, mine);
  if (masked) mine.items.push({ ...mine.items.find(x => x.mask === 'begin' && x.id === (e.id ?? e.shape!.kind))!, mask: 'end' });
}

/** A camera's starting state: the theme's camera, then the entity's own values. */
function cameraBase(e: CameraDef, theme: CameraDef, scope: Scope): CameraState {
  const c = { ...theme, ...e };
  return {
    at: [num(c.at?.[0] ?? 800, scope), num(c.at?.[1] ?? 450, scope)], zoom: num(c.zoom ?? 1, scope, 1),
    eye: [num(c.eye?.[0] ?? 0, scope), num(c.eye?.[1] ?? -1000, scope), num(c.eye?.[2] ?? 300, scope)],
    focal: num(c.focal ?? 900, scope, 900), center: [num(c.center?.[0] ?? 800, scope), num(c.center?.[1] ?? 450, scope)],
  };
}
/** The camera at time t: the scene's camera entity (the first at the top) with its anims, else the theme's camera. */
function cameraAt(doc: SceneDoc, theme: Theme, t: number, clips: Map<string, Anim[]>): CameraState {
  const e = doc.root.children?.find(c => c.camera);
  const st = { pos: [0, 0, 0] as V3, scale: [1, 1, 1] as V3, rot: 0, opacity: 1, layer: 0, nudge: [0, 0] as V2, visible: true, props: {}, camera: cameraBase(e?.camera ?? {}, theme.camera, { t }) } as State;
  if (e) {
    const anims = [...(e.anim ?? []), ...(e.id ? clips.get(e.id) ?? [] : [])];
    for (const a of anims) {
      if ('keys' in a) for (const [prop, ks] of Object.entries(a.keys)) if (ks.length) setProp(st, prop, keyValue(ks, t, { t }));
      if ('wave' in a) setProp(st, a.wave.prop, num(a.wave.amp, { t }) * Math.sin(t * num(a.wave.freq, { t }) + num(a.wave.phase ?? 0, { t })), true);
      if ('shake' in a) { const at = num(a.shake.at, { t }), d = num(a.shake.dur ?? 0.3, { t }), amp = num(a.shake.amp ?? 14, { t }); if (t >= at && t <= at + d) st.camera!.at[a.shake.axis === 'y' ? 1 : 0] += amp * (1 - (t - at) / d) * Math.sin((t - at) * 70); }
    }
  }
  return st.camera!;
}

function item(e: Entity, scope: Scope, here: Parent, st: State, ctx: Ctx): Item {
  const pal = ctx.theme.palette, s = e.shape!;
  const shape: Record<string, unknown> & { kind: Shape['kind'] } = { kind: s.kind };
  for (const [k, v] of Object.entries(s)) {
    if (k === 'kind' || k === 'points' || k === 'layers' || (s.kind === 'path' && k === 'd') || (s.kind === 'curve' && (k === 'from' || k === 'to'))) continue;
    if (k === 'text') shape.text = typeof v === 'string' && v.startsWith('=') ? String(compile(v.slice(1))(scope) ?? '') : v;
    else if (typeof v === 'number' || (typeof v === 'string' && !['part', 'plane', 'align', 'baseline', 'font'].includes(k))) shape[k] = num(v, scope);
    else shape[k] = v;
  }
  const out: Item = {
    id: e.id ?? s.kind, shape, space: here.space, world: here.world, scale: here.scale, origin: here.origin, nudge: here.nudge, opacity: here.opacity, rot: here.rot,
    style: style(e.style, pal, scope), material: material(e.material ? ctx.theme.materials[e.material] : undefined, pal, scope), ...(st.words && { words: st.words }), ...(st.type && { type: st.type }),
  };
  if (e.material && !ctx.theme.materials[e.material]) ctx.warnings.push(`${out.id}: no material "${e.material}".`);
  if (e.shadow) {
    const sh = ctx.theme.shadows[e.shadow.style ?? 'cast'];
    if (sh) out.shadow = { dx: num(e.shadow.dx, scope) * here.scale[0], dy: num(e.shadow.dy, scope) * here.scale[0], color: colour(sh.color, pal, scope), blur: sh.blur, alpha: sh.alpha * num(e.shadow.alpha ?? 1, scope, 1) };
  }
  const onFrame = (p: Point) => {
    const v = point(p, scope, ctx) ?? [0, 0, 0];
    if (here.space !== 'world') {
      const lx = v[0] * here.scale[0], ly = v[1] * here.scale[1], cos = Math.cos(here.rot), sin = Math.sin(here.rot);
      return [here.origin[0] + lx * cos - ly * sin, here.origin[1] + lx * sin + ly * cos] as V2;
    }
    const l = v3(v), wx = l[0] * here.scale[0], wy = l[1] * here.scale[1], wc = Math.cos(here.rot), ws = Math.sin(here.rot);
    const w: V3 = typeof p === 'string' || (!Array.isArray(p) && typeof p === 'object') ? l : [here.world[0] + wx * wc - wy * ws, here.world[1] + wx * ws + wy * wc, here.world[2] + l[2] * here.scale[2]];
    const sp = ctx.proj.toScreen(w);
    return [sp[0] + here.nudge[0], sp[1] + here.nudge[1]] as V2;
  };
  if (s.kind === 'curve') { out.points = [onFrame(s.from as Point), onFrame(s.to as Point)]; shape.progress = s.progress === undefined ? 1 : num(s.progress, scope, 1); }
  if (s.kind === 'line') {
    // Points: local ones through this entity's transform; ground pixels and anchors are world points already.
    out.points = s.points.map(onFrame);
    shape.progress = s.progress === undefined ? 1 : num(s.progress, scope, 1);
    if (s.layers) out.layers = s.layers.map((l: StrokeLayer) => ({ stroke: paint(l.stroke, pal, scope)!, width: num(l.width, scope), offset: [num(l.offset?.[0] ?? 0, scope), num(l.offset?.[1] ?? 0, scope)] as V2, ...(l.dash && { dash: l.dash.map(d => num(d, scope)) }), alpha: num(l.alpha ?? 1, scope, 1) }));
  }
  if (s.kind === 'poly') shape.points = s.points.map(p => p.map(v => num(v, scope)));
  if (s.kind === 'path') shape.d = s.d.map(cmd => cmd.map((v, i) => (i === 0 ? v : num(v, scope))));
  return out;
}

/** Every clip's anims, by the entity each targets, shifted to its start and its stagger; a clip's child clips start
 *  from their parent's start, so a choreography moves in time as one. */
function clipsOf(root: Entity, scope: Scope): Map<string, Anim[]> {
  const out = new Map<string, Anim[]>();
  const walk = (e: Entity, base: number) => {
    let start = base;
    if (e.clip) {
      start = base + num(e.clip.at ?? 0, scope);
      const st = num(e.clip.stagger ?? 0, scope);
      e.clip.targets.forEach((id, i) => out.set(id, [...(out.get(id) ?? []), ...e.clip!.anim.map(a => shift(a, start + i * st))]));
    }
    e.children?.forEach(c => walk(c, start));
  };
  walk(root, 0);
  return out;
}

/** The scene at time t. Anchors are resolved from a first pass when anything moves to one. */
export function evaluate(doc: SceneDoc, theme: Theme, t: number, kit?: Kit): Frame {
  const clips = clipsOf(doc.root, { t }), camera = cameraAt(doc, theme, t, clips), proj = projection(theme.camera, camera);
  const ks = theme.kit?.shadow, kitVars: Scope = { kitShadow: ks ? 1 : 0, kitShadowDx: Array.isArray(ks) ? ks[0] : 0, kitShadowDy: Array.isArray(ks) ? ks[1] : -1, kitR: theme.radius ?? 16 };
  const run = (refs: Map<string, V3>) => {
    const ctx: Ctx = { t, theme, kit, kitVars, proj, refs, missing: new Set(), clips, warnings: [], camera, order: 0 };
    const top: Parent = { space: 'world', world: [0, 0, 0], origin: [0, 0], scale: [1, 1, 1], rot: 0, opacity: 1, nudge: [0, 0] };
    const background: Block[] = [], scene: Block[] = [], overlay: Block[] = [];
    for (const b of theme.background) visit({ space: 'screen', ...b }, { ...top, space: 'screen' }, { t }, ctx, background, null);
    for (const c of doc.root.children ?? []) visit(c, top, { t }, ctx, scene, null);
    for (const b of theme.overlay ?? []) visit({ space: 'screen', ...b }, { ...top, space: 'screen' }, { t }, ctx, overlay, null);
    return { ctx, background, scene, overlay };
  };
  let r = run(new Map());
  if (r.ctx.missing.size) r = run(new Map(r.ctx.refs));
  for (const m of r.ctx.missing) r.ctx.warnings.push(`nothing is called "${m}".`);
  const sort = (bs: Block[]) => bs.sort((a, b) => a.layer - b.layer || a.depth - b.depth || a.order - b.order);
  return { t, camera, background: sort(r.background), scene: sort(r.scene), overlay: sort(r.overlay), warnings: r.ctx.warnings };
}
