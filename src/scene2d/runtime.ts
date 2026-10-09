// The scene 2D runtime: a look compiled with the kit, the timeline evaluated at any time as a pure function, the
// hierarchy resolved to frame positions, and every node drawn by its look's skin. `frameAt` is a draw(c, s, d);
// `inspect` gives what is where at a time (frame boxes and anchors), which checks and editors read.
import { ANIMATIC_KIT } from '../storyboard/animatic.ts';
import { expand, type Expanded, type Overlay } from './expand.ts';
import { layoutOffsets } from './layouts.ts';
import type { Box, Ease, Layout, Look2D, LookTokens, Measure, Node, ObjectDef, PartValue, Prop, Scene2D, Segment, Skin, SkinInput, StateValue, Track, Vec } from './types.ts';

type Kit = Record<string, unknown> & { P: Record<string, string>; FD(size: number, weight?: number): string; FM(size: number, weight?: number): string };
type CustomDraw = (c: CanvasRenderingContext2D, input: SkinInput) => void;
/** Which skin drew a node: the look's own (for the object or an ancestor), a token skin, or the default. */
export type SkinTier = 'look' | 'look-ancestor' | 'token' | 'default';

/** Skins shared by every look: the token kit and one skin per archetype, drawn from each look's tokens. */
export interface SharedSkins { kit: string; skins: Record<string, string> }

interface CompiledLook {
  look: Look2D; kit: Kit; skins: Map<string, Skin>; background: (c: CanvasRenderingContext2D, k: Kit) => void;
  /** The token skins, compiled with this look's tokens; `default` among them. */
  tokenSkins: Map<string, Skin>;
  /** A custom node's code as a function (c, input) with the kit in scope, as a skin's draw is. */
  custom(code: string): CustomDraw;
}

const KIT_NAMES = 'W H clamp seg lerp ein eout eio expo bout elastic pop fade land shake count hash FD FM rr qpt flash box dot kin typeOn pill arrow trace ring tick cross burst streaks camera dots vignette texture grain'.split(' ');

/** A look with the kit in scope of its skins and backdrop. A skin that does not compile is reported, not thrown. */
/** A look's tokens, or ones read off its LOOK settings when it declares none. */
export function tokensOf(look: Look2D): LookTokens {
  if (look.tokens) return look.tokens;
  const L = look.LOOK as { shadow?: unknown; r?: number; line?: { lw?: number } | null };
  return { surface: 'paper', shadow: Array.isArray(L.shadow) ? 'offset' : L.shadow === false ? 'none' : 'soft', texture: 'none', stroke: L.line?.lw ?? 3, radius: L.r ?? 8, labels: { upper: false, brackets: false } };
}

/**
 * `tokenOnly` reviews the token skins in this look's manner: the look's own skins for archetypes (and its link skin)
 * are left out, so every object falls to its token skin; overlay skins (focus, trace) stay.
 */
export function compileLook(look: Look2D, shared?: SharedSkins, o: { tokenOnly?: boolean } = {}): { compiled: CompiledLook; errors: string[] } {
  const kit = new Function('P', 'LOOK', `"use strict";\n${ANIMATIC_KIT}\nreturn { ${KIT_NAMES.join(', ')}, P, LOOK };`)(look.P, look.LOOK) as Kit;
  // Skins measure type without a canvas of their own: a shared off-screen context answers textWidth(font, text).
  // Without a canvas (generation and checks in Node) widths are estimated from the font size: close enough for layout.
  const meter = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1).getContext('2d') as unknown as CanvasRenderingContext2D
    : typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  kit.textWidth = (font: string, text: string) => {
    if (meter) { meter.font = font; return meter.measureText(text).width; }
    return text.length * Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 16) * 0.58;
  };
  const scope = `const { ${[...KIT_NAMES, 'textWidth', 'P', 'LOOK'].join(', ')} } = k;`;
  const skins = new Map<string, Skin>(), errors: string[] = [];
  for (const [object, src] of Object.entries(look.skins)) {
    if (o.tokenOnly && (object === 'link' || (shared?.skins && object in shared.skins))) continue;
    try {
      const made = new Function('k', `"use strict";\n${scope}\nreturn (${src});`)(kit) as Omit<Skin, 'object' | 'look' | 'version'> & { version?: number };
      skins.set(object, { object, look: look.id, version: made.version ?? 1, measure: made.measure, draw: made.draw });
    } catch (e) { errors.push(`${look.id}/${object}: ${(e as Error).message}`); }
  }
  const background = new Function('c', 'k', `"use strict";\n${scope}\n${look.background}`) as CompiledLook['background'];
  // Token skins: the same source for every look, drawn from this look's tokens (T) with the token kit in scope.
  const tokenSkins = new Map<string, Skin>(), T = tokensOf(look);
  for (const [object, src] of Object.entries(shared?.skins ?? {})) {
    try {
      const made = new Function('k', 'T', `"use strict";\n${scope}\n${shared!.kit}\nreturn (${src});`)(kit, T) as Omit<Skin, 'object' | 'look' | 'version'> & { version?: number };
      tokenSkins.set(object, { object, look: `${look.id}/token`, version: made.version ?? 1, measure: made.measure, draw: made.draw });
    } catch (e) { errors.push(`token/${object}: ${(e as Error).message}`); }
  }
  const customs = new Map<string, CustomDraw>();
  const custom = (code: string) => {
    let fn = customs.get(code);
    if (!fn) {
      const made = new Function('k', `"use strict";\n${scope}\nreturn function (c, input) {\n${code}\n};`)(kit) as CustomDraw;
      customs.set(code, fn = made);
    }
    return fn;
  };
  return { compiled: { look, kit, skins, background, custom, tokenSkins }, errors };
}

/**
 * Load every face a look sets type in, at the weights its text roles and skins use, before anything is drawn: a face
 * the browser has not loaded draws in a fallback first, and the same time would not give the same frame.
 */
export async function loadLookFonts(look: Look2D): Promise<void> {
  const families = [look.LOOK.font, look.LOOK.mono].filter((f): f is string => typeof f === 'string');
  const weights = new Set([400, 500, 600, 700, 800, ...Object.values(look.text).map(r => r.weight)]);
  await Promise.all(families.flatMap(f => [...weights].map(w => document.fonts.load(`${w} 24px ${f}`).catch(() => []))));
}

// ── Time ─────────────────────────────────────────────────────────────────────────────────────────────────────

const EASE: Record<Ease, (p: number) => number> = {
  linear: p => p,
  in: p => p * p * p,
  out: p => 1 - (1 - p) ** 3,
  inOut: p => p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2,
  back: p => { const k = 1.7; return 1 + (k + 1) * (p - 1) ** 3 + k * (p - 1) ** 2; },
  snap: p => p <= 0 ? 0 : 1,
};
type Value = number | StateValue;
const settle = (v: Value): number | string => typeof v === 'number' ? v : v.mix < 0.5 ? v.from : v.to;

/**
 * A track's value at t, from its base, by the rule in types.ts: segments in start order, each starting from the value
 * the property has when it starts (unless it gives `from`), a later one interrupting an earlier one.
 */
export function valueAt(base: Value, segments: Segment[], t: number): Value {
  let at: (time: number) => Value = () => base;
  for (const seg of segments) {
    if (seg.t0 > t) break;
    const prev = at, from = seg.from ?? settle(prev(seg.t0));
    at = time => {
      if (time < seg.t0) return prev(time);
      const p = seg.t1 > seg.t0 ? Math.min(1, (time - seg.t0) / (seg.t1 - seg.t0)) : 1, e = EASE[seg.ease](p);
      if (typeof seg.to === 'string') return { from: String(from), to: seg.to, mix: e };
      return Number(from) + (seg.to - Number(from)) * e;
    };
  }
  return at(t);
}

// ── Space ────────────────────────────────────────────────────────────────────────────────────────────────────

/** 2D affine [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f. */
type Mat = [number, number, number, number, number, number];
const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];
const mul = (m: Mat, n: Mat): Mat => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const local = (x: number, y: number, scale: number, deg: number): Mat => {
  const r = (deg * Math.PI) / 180, cs = Math.cos(r) * scale, sn = Math.sin(r) * scale;
  return [cs, sn, -sn, cs, x, y];
};
const invert = (m: Mat): Mat => {
  const det = m[0] * m[3] - m[1] * m[2];
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
};
const apply = (m: Mat, [x, y]: Vec): Vec => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const boxIn = (m: Mat, [x, y, w, h]: Box): Box => {
  const pts = [apply(m, [x, y]), apply(m, [x + w, y]), apply(m, [x, y + h]), apply(m, [x + w, y + h])];
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
};

// ── A scene at a time ────────────────────────────────────────────────────────────────────────────────────────

/** A node as it is at a time: where it is in the frame, what its skin is given, what it measures. */
export interface Placed {
  id: string;
  kind: Node['kind'] | Overlay['kind'];
  /** Which tier of skin drew it. */
  tier?: SkinTier;
  /** The smallest type it set, in frame pixels (after every transform), when it set any: checked against MIN_TEXT. */
  minText?: number;
  node?: Node;
  matrix: Mat;
  opacity: number;
  z: number;
  depth: number;
  input?: SkinInput;
  skin?: Skin;
  measure?: Measure;
  /** In scene coordinates (before the camera): what links and overlays attach to. */
  layout?: Box;
  ink?: Box;
  anchors?: Record<string, Vec>;
  /** As seen in the frame, after the camera: what layout checks, inspectors and debug boxes read. */
  screen?: { layout?: Box; ink?: Box; anchors?: Record<string, Vec> };
  /** The node it hangs from. */
  parent?: string;
  /** Text: how much of it is written on, 0–1 (the write verb); the whole of it measures either way. */
  written?: number;
}

export interface Prepared {
  scene: Scene2D; look: CompiledLook; defs: Map<string, ObjectDef>; cast: Map<string, { object: string; params: Record<string, unknown> }>; timeline: Expanded; tracks: Map<string, Track>;
  /** Each path layout's anchors, in scene space, where they are when the scene opens. */
  paths: Map<string, Vec[]>;
}

export function prepare(scene: Scene2D, look: CompiledLook, defs: ObjectDef[], cast: { id: string; object: string; params: Record<string, unknown> }[] = []): Prepared {
  const timeline = expand(scene, look.look);
  const p: Prepared = { scene, look, defs: new Map(defs.map(d => [d.id, d])), cast: new Map(cast.map(m => [m.id, m])), timeline, tracks: new Map(timeline.tracks.map(tr => [`${tr.target}\n${tr.prop}`, tr])), paths: new Map() };
  // A path layout runs through anchors where they are when the scene opens (its own children not yet along it).
  const pathNodes: Node[] = [];
  const findPaths = (list: Node[]) => { for (const x of list) { if (x.kind !== 'link' && x.layout?.type === 'path') pathNodes.push(x); findPaths(x.children ?? []); } };
  findPaths(scene.nodes);
  if (pathNodes.length) {
    const { placed } = placeAt(p, 0);
    for (const x of pathNodes) {
      const through = (x.layout as Extract<Layout, { type: 'path' }>).through, points = through.map(ref => { const [id, name = 'center'] = ref.split('.'); return placed.find(q => q.id === id)?.anchors?.[name]; });
      const missing = through.filter((_, i) => !points[i]);
      if (missing.length) timeline.warnings.push(`${x.id}: its path runs through ${missing.join(', ')}, which ${missing.length > 1 ? 'are' : 'is'} no anchor.`);
      else p.paths.set(x.id, points as Vec[]);
    }
  }
  // A move to `node.anchor` goes where that anchor is when the scene opens, in the moving node's parent space.
  if (timeline.pending.length) {
    const { placed } = placeAt(p, 0);
    for (const m of timeline.pending) {
      const [id, name = 'center'] = m.ref.split('.');
      const goal = placed.find(x => x.id === id)?.anchors?.[name], mover = placed.find(x => x.id === m.target);
      if (!goal || !mover) { timeline.warnings.push(`move ${m.target} to ${m.ref}: ${!goal ? `no anchor ${m.ref}` : `no node ${m.target}`}.`); continue; }
      const parent = mover.parent ? placed.find(x => x.id === mover.parent)?.matrix ?? IDENTITY : IDENTITY;
      const [x, y] = apply(invert(parent), goal);
      for (const [prop, to] of [['x', x], ['y', y]] as const) {
        const key = `${m.target}\n${prop}`, tr = p.tracks.get(key) ?? { target: m.target, prop, segments: [] };
        tr.segments.push({ t0: m.t0, t1: m.t1, to, ease: m.ease, order: m.order });
        tr.segments.sort((a, b) => a.t0 - b.t0 || a.order - b.order);
        p.tracks.set(key, tr);
      }
    }
  }
  return p;
}

/**
 * The skin that draws an object, by the fallback chain, and which tier it came from. The chain is versioned
 * (`barlist@1`, `sequence@2`): a skin is used only for the version it draws, so a skin for sequence@1 never draws a
 * specialization of sequence@2. A look's `link` skin is its skin for connectors.
 */
export function skinFor(p: Prepared, objectId: string): { skin: Skin; tier: SkinTier } | null {
  const def = p.defs.get(objectId);
  const chain = (def?.chain ?? [`${objectId}@${def?.version ?? 1}`]).map(ref => { const [id, v] = ref.split('@'); return { id, version: Number(v) || 1 }; });
  const fits = (s: Skin | undefined, version: number) => (s && s.version === version ? s : undefined);
  const lookSkin = (id: string, version: number) => fits(p.look.skins.get(id), version) ?? (id === 'connector' ? fits(p.look.skins.get('link'), version) : undefined);
  const own = lookSkin(chain[0].id, chain[0].version);
  if (own) return { skin: own, tier: 'look' };
  for (const c of chain.slice(1)) { const s = lookSkin(c.id, c.version); if (s) return { skin: s, tier: 'look-ancestor' }; }
  for (const c of chain) { const s = fits(p.look.tokenSkins.get(c.id), c.version); if (s) return { skin: s, tier: 'token' }; }
  const fallback = p.look.tokenSkins.get('default');
  return fallback ? { skin: fallback, tier: 'default' } : null;
}

function track(p: Prepared, target: string, prop: Prop, base: Value, t: number): Value {
  const tr = p.tracks.get(`${target}\n${prop}`);
  return tr ? valueAt(base, tr.segments, t) : base;
}
const n = (v: Value) => typeof v === 'number' ? v : 0;

/** Everything in the scene at time t, parents before children, in drawing order. Pure: no state between calls. */
export function placeAt(p: Prepared, t: number, c?: CanvasRenderingContext2D): { placed: Placed[]; camera: Mat; warnings: string[] } {
  const warnings = [...p.timeline.warnings], { kit } = p.look;

  const objectInput = (node: Extract<Node, { kind: 'object' }>, def: ObjectDef): SkinInput => {
    const member = node.cast ? p.cast.get(node.cast) : undefined;
    const params = { ...Object.fromEntries(Object.entries(def.params).map(([k, d]) => [k, d.default])), ...(member?.params ?? {}), ...(node.params ?? {}) };
    const state = track(p, node.id, 'state', { from: node.state ?? def.states[0], to: node.state ?? def.states[0], mix: 1 }, t);
    // Parts the timeline touches, indexed ones under their full name (slot[3], item[v8]), with their own state.
    const parts: Record<string, PartValue> = {};
    for (const key of p.tracks.keys()) {
      const [targetName, prop] = key.split('\n');
      if (targetName === node.id && prop.startsWith('param:')) params[prop.slice(6)] = n(track(p, node.id, prop as Prop, Number(params[prop.slice(6)] ?? 0), t));
      if (!targetName.startsWith(`${node.id}.`)) continue;
      const name = targetName.slice(node.id.length + 1), part = def.parts[name.replace(/\[.*$/, '')];
      if (!part || parts[name]) continue;
      const own = part.states?.[0];
      const st = own ? track(p, targetName, 'state', { from: own, to: own, mix: 1 }, t) : undefined;
      parts[name] = { opacity: n(track(p, targetName, 'opacity', 1, t)), highlight: n(track(p, targetName, 'highlight', 0, t)), progress: n(track(p, targetName, 'progress', 1, t)),
        ...(st && typeof st !== 'number' && { state: st }) };
    }
    params.__size = def.size; params.__object = def.id;
    return {
      params, parts,
      state: typeof state === 'number' ? { from: def.states[0], to: def.states[0], mix: 1 } : state,
      progress: n(track(p, node.id, 'progress', node.shown === false ? 0 : 1, t)),
      highlight: n(track(p, node.id, 'highlight', 0, t)),
    };
  };

  /** A node and its subtree, the node first, its children after it in their z order. */
  const visit = (node: Node, parent: Mat, parentOpacity: number, depth: number, parentId?: string, offset: Vec = [0, 0], inherited?: Layout): Placed[] => {
    if (node.kind === 'link') return []; // links are placed once their ends are known
    const at: Vec = [n(track(p, node.id, 'x', node.at[0] + offset[0], t)), n(track(p, node.id, 'y', node.at[1] + offset[1], t))];
    const scale = n(track(p, node.id, 'scale', node.scale ?? 1, t)), rotate = n(track(p, node.id, 'rotate', node.rotate ?? 0, t));
    let opacity = parentOpacity * n(track(p, node.id, 'opacity', node.shown === false ? 0 : node.opacity ?? 1, t));
    const matrix = mul(parent, local(at[0], at[1], scale, rotate));
    const item: Placed = { id: node.id, kind: node.kind, node, matrix, opacity, z: node.z ?? 0, depth, ...(parentId && { parent: parentId }) };
    if (node.kind === 'object') {
      const objectId = node.cast ? p.cast.get(node.cast)?.object : node.object;
      const def = objectId ? p.defs.get(objectId) : undefined, found = objectId ? skinFor(p, objectId) : null, skin = found?.skin;
      if (!def || !skin) warnings.push(`${node.id}: ${!def ? `no library object "${objectId}"` : `the look "${p.look.look.id}" has no skin for "${objectId}"`}.`);
      else {
        item.tier = found!.tier;
        if (found!.tier === 'default') warnings.push(`${node.id}: ${objectId} is drawn by the default skin in ${p.look.look.id}.`);
        const input = objectInput(node, def), measure = skin.measure(input);
        // A part the skin does not draw apart: its animation goes to the whole object, or is dropped, by its definition.
        for (const [part, v] of Object.entries(input.parts)) {
          // A skin that measures an indexed run by its base name (slot) draws every one of it apart.
          const baseName = part.replace(/\[.*$/, '');
          if (measure.parts[part] || measure.parts[baseName]) continue;
          if (def.parts[baseName]?.fallback === 'object') {
            input.highlight = Math.max(input.highlight, v.highlight);
            input.progress *= v.progress;
            opacity *= v.opacity;
          } else warnings.push(`${node.id}.${part}: the ${p.look.look.id} skin does not draw this part apart; its animation is dropped.`);
          delete input.parts[part];
        }
        item.opacity = opacity; item.input = input; item.skin = skin; item.measure = measure;
      }
    } else if (node.kind === 'text') {
      const role = p.look.look.text[node.role], font = (role.mono ? kit.FM : kit.FD)(role.size, role.weight);
      const w = (kit.textWidth as (f: string, t: string) => number)(font, node.text), x0 = node.align === 'left' ? 0 : node.align === 'right' ? -w : -w / 2;
      item.measure = { layout: [x0, -role.size * 0.8, w, role.size], ink: [x0, -role.size * 0.8, w, role.size * 1.05], anchors: { center: [x0 + w / 2, -role.size * 0.3] }, parts: {} };
      const written = n(track(p, node.id, 'param:write', 1, t));
      if (written < 1) item.written = Math.max(0, written);
    } else if (node.kind === 'custom') {
      item.measure = { layout: node.bounds, ink: node.bounds, anchors: { center: [node.bounds[0] + node.bounds[2] / 2, node.bounds[1] + node.bounds[3] / 2] }, parts: {} };
      item.input = { params: node.params ?? {}, state: { from: 'idle', to: 'idle', mix: 1 }, progress: n(track(p, node.id, 'progress', node.shown === false ? 0 : 1, t)), highlight: n(track(p, node.id, 'highlight', 0, t)), parts: {} };
    }
    if (item.measure) {
      item.layout = boxIn(matrix, item.measure.layout); item.ink = boxIn(matrix, item.measure.ink);
      item.anchors = Object.fromEntries(Object.entries(item.measure.anchors).map(([k, v]) => [k, apply(matrix, v)]));
    }
    const out = [item];
    // Children placed by the node's layout (a tree reaches down to every descendant that sets none of its own).
    const kids = node.children ?? [];
    const layout = node.layout ?? inherited;
    const offsets: Vec[] = kids.map(() => [0, 0]);
    if (layout && (layout.type === 'row' || layout.type === 'column')) {
      const sizes = kids.map(k => sizeOf(p, k, layout.type === 'row' ? 0 : 1));
      const total = sizes.reduce((a, b) => a + b, 0) + layout.gap * Math.max(0, kids.length - 1);
      let cursor = -total / 2;
      kids.forEach((_, i) => { const mid = cursor + sizes[i] / 2; offsets[i] = layout.type === 'row' ? [mid, 0] : [0, mid]; cursor += sizes[i] + layout.gap; });
    } else if (layout?.type === 'tree') {
      const widths = kids.map(k => treeWidth(p, k, layout));
      const total = widths.reduce((a, b) => a + b, 0) + layout.gap * Math.max(0, kids.length - 1);
      let cursor = -total / 2;
      kids.forEach((_, i) => { offsets[i] = [cursor + widths[i] / 2, layout.level]; cursor += widths[i] + layout.gap; });
    } else if (layout && layout.type !== 'free') {
      const sizes = kids.map((k): Vec => [sizeOf(p, k, 0), sizeOf(p, k, 1)]);
      // A path's anchors into this node's space, as it is now; an exploded layout's spread as the explode verb has it.
      const local = layout.type === 'path' ? p.paths.get(node.id)?.map(q => apply(invert(matrix), q)) : undefined;
      const spread = layout.type === 'exploded' ? n(track(p, node.id, 'param:spread', layout.spread, t)) : undefined;
      layoutOffsets(layout as Parameters<typeof layoutOffsets>[0], sizes, { ...(local && { points: local }), ...(spread !== undefined && { spread }) }).forEach((v, i) => { offsets[i] = v; });
    }
    const passDown = layout?.type === 'tree' ? layout : undefined;
    const order = kids.map((k, i) => ({ k, i })).sort((a, b) => ((a.k.z ?? 0) - (b.k.z ?? 0)) || a.i - b.i);
    for (const { k, i } of order) out.push(...visit(k, matrix, opacity, depth + 1, node.id, offsets[i], passDown));
    return out;
  };
  /** Top-level blocks, ordered by z (then as written): each node's subtree, each link, each overlay. */
  const blocks: { z: number; seq: number; items: Placed[] }[] = [];
  p.scene.nodes.forEach((node, seq) => { const items = visit(node, IDENTITY, 1, 0); if (items.length) blocks.push({ z: node.z ?? 0, seq, items }); });
  const placed = blocks.flatMap(b => b.items);

  // Links, once every anchor is known; then what the commands draw of their own.
  const anchor = (ref: string): Vec | undefined => {
    const [id, name = 'center'] = ref.split('.');
    return placed.find(x => x.id === id)?.anchors?.[name];
  };
  const links = new Map<string, Vec[]>();
  let seq = p.scene.nodes.length;
  const visitLinks = (node: Node) => {
    if (node.kind === 'link') {
      // A link drawn as a connector object takes its skin by the chain; a plain link, the look's link skin (or the token one).
      const a = anchor(node.from), b = anchor(node.to), found = node.object ? skinFor(p, node.object) : null;
      const skin = found?.skin ?? p.look.skins.get('link') ?? p.look.tokenSkins.get('connector');
      const linkDef = node.object ? p.defs.get(node.object) : undefined;
      if (!a || !b) { warnings.push(`${node.id}: cannot find ${!a ? node.from : node.to}.`); return; }
      links.set(node.id, [a, b]);
      const first = node.state ?? linkDef?.states[0] ?? 'idle', st = track(p, node.id, 'state', { from: first, to: first, mix: 1 }, t);
      const defaults = linkDef ? Object.fromEntries(Object.entries(linkDef.params).map(([k, d]) => [k, d.default])) : {};
      const input: SkinInput = { params: { ...defaults, ...(node.params ?? {}), points: [a, b] }, state: typeof st === 'number' ? { from: first, to: first, mix: 1 } : st, progress: n(track(p, node.id, 'progress', node.shown === false ? 0 : 1, t)), highlight: n(track(p, node.id, 'highlight', 0, t)), parts: {} };
      const z = node.z ?? -1;
      blocks.push({ z, seq: seq++, items: [{ id: node.id, kind: 'link', node, matrix: IDENTITY, opacity: n(track(p, node.id, 'opacity', node.shown === false ? 0 : 1, t)), z, depth: 0, input, ...(skin && { skin }), ...(found && { tier: found.tier }) }] });
    }
    for (const k of node.children ?? []) visitLinks(k);
  };
  for (const node of p.scene.nodes) visitLinks(node);
  for (const o of p.timeline.overlays) {
    const opacity = n(track(p, o.id, 'opacity', 0, t)), progress = n(track(p, o.id, 'progress', 0, t));
    if (opacity <= 0) continue;
    if (o.kind === 'focus') {
      // A part's own box when the skin measures it; else the object's.
      const [id, part] = o.target.split('.');
      const target = placed.find(x => x.id === id), skin = p.look.skins.get('focus');
      const partBox = part && target?.measure?.parts[part] ? boxIn(target.matrix, target.measure.parts[part]) : undefined;
      const box = partBox ?? target?.layout;
      if (!box || !skin) { warnings.push(`focus on ${o.target}: ${!skin ? 'the look has no focus skin' : 'nothing measured to frame'}.`); continue; }
      const [x, y, w, h] = box;
      blocks.push({ z: 50, seq: seq++, items: [{ id: o.id, kind: 'focus', matrix: [1, 0, 0, 1, x + w / 2, y + h / 2], opacity, z: 50, depth: 0, skin, input: { params: { w, h }, state: { from: 'idle', to: 'idle', mix: 1 }, progress, highlight: 0, parts: {} } }] });
    } else if (o.kind === 'trace') {
      const points = o.through.map(anchor), skin = p.look.skins.get('trace');
      if (points.some(x => !x) || !skin) { warnings.push(`trace ${o.id}: ${!skin ? 'the look has no trace skin' : `cannot find ${o.through[points.findIndex(x => !x)]}`}.`); continue; }
      blocks.push({ z: 30, seq: seq++, items: [{ id: o.id, kind: 'trace', matrix: IDENTITY, opacity, z: 30, depth: 0, skin, input: { params: { points, hop: o.hop }, state: { from: 'idle', to: 'idle', mix: 1 }, progress, highlight: 0, parts: {} } }] });
    } else {
      const path = links.get(o.link), skin = p.look.skins.get('packet');
      if (!path || !skin) { warnings.push(`flow on ${o.link}: ${!skin ? 'the look has no packet skin' : 'not a link'}.`); continue; }
      const [[x0, y0], [x1, y1]] = path;
      blocks.push({ z: 40, seq: seq++, items: [{ id: o.id, kind: 'packet', matrix: [1, 0, 0, 1, x0 + (x1 - x0) * progress, y0 + (y1 - y0) * progress], opacity, z: 40, depth: 0, skin, input: { params: {}, state: { from: 'idle', to: 'idle', mix: 1 }, progress: 1, highlight: 0, parts: {} } }] });
    }
  }
  const ordered = blocks.sort((a, b) => a.z - b.z || a.seq - b.seq).flatMap(b => b.items);
  // The camera: its own tracks, then any follow pulling its centre onto the followed node (eased on and off).
  const cam = { x: n(track(p, 'camera', 'x', 800, t)), y: n(track(p, 'camera', 'y', 450, t)), zoom: n(track(p, 'camera', 'scale', 1, t)) };
  for (const f of p.timeline.follows) {
    if (t < f.t0 || t > f.t1 + f.ease) continue;
    const box = placed.find(x => x.id === f.target.split('.')[0])?.layout;
    if (!box) { warnings.push(`follow ${f.target}: nothing measured to follow.`); continue; }
    const on = f.ease > 0 ? Math.min(1, (t - f.t0) / f.ease) : 1, off = t > f.t1 ? 1 - (t - f.t1) / f.ease : 1;
    const w = EASE.inOut(Math.max(0, Math.min(on, off)));
    cam.x += (box[0] + box[2] / 2 - cam.x) * w; cam.y += (box[1] + box[3] / 2 - cam.y) * w;
  }
  const camera = mul(mul([1, 0, 0, 1, 800, 450], [cam.zoom, 0, 0, cam.zoom, 0, 0]), [1, 0, 0, 1, -cam.x, -cam.y]);
  for (const item of ordered) {
    if (!item.layout && !item.anchors) continue;
    item.screen = {
      ...(item.layout && { layout: boxIn(camera, item.layout) }), ...(item.ink && { ink: boxIn(camera, item.ink) }),
      ...(item.anchors && { anchors: Object.fromEntries(Object.entries(item.anchors).map(([k, v]) => [k, apply(camera, v)])) }),
    };
  }
  return { placed: ordered, camera, warnings };
}

/** The width a node takes in a tree layout: its own, or its children's side by side, whichever is wider. */
function treeWidth(p: Prepared, node: Node, layout: Extract<Layout, { type: 'tree' }>): number {
  const kids = (node.children ?? []).filter(k => k.kind !== 'link');
  const own = sizeOf(p, node, 0);
  if (!kids.length || (node.layout && node.layout.type !== 'tree')) return own;
  const below = kids.reduce((a, k) => a + treeWidth(p, k, node.layout?.type === 'tree' ? node.layout : layout), 0) + layout.gap * (kids.length - 1);
  return Math.max(own, below);
}

/** A child's width (axis 0) or height (axis 1) as laid out, from its skin's measure at its starting values. */
function sizeOf(p: Prepared, node: Node, axis: 0 | 1): number {
  if (node.kind === 'object') {
    const objectId = node.cast ? p.cast.get(node.cast)?.object : node.object;
    const def = objectId ? p.defs.get(objectId) : undefined, skin = objectId ? skinFor(p, objectId)?.skin : undefined;
    if (def && skin) {
      const params = { ...Object.fromEntries(Object.entries(def.params).map(([k, d]) => [k, d.default])), ...(node.cast ? p.cast.get(node.cast)?.params : {}), ...(node.params ?? {}), __size: def.size, __object: def.id };
      return skin.measure({ params, state: { from: def.states[0], to: def.states[0], mix: 1 }, progress: 1, highlight: 0, parts: {} }).layout[2 + axis] * (node.scale ?? 1);
    }
    return def ? def.size[axis] : 0;
  }
  return node.kind === 'custom' ? node.bounds[2 + axis] : 0;
}

/** Type smaller than this, in frame pixels at 1600 × 900, is too small to read in a video. */
export const MIN_TEXT = 14;

/** Draw the scene at s seconds: its backdrop, then every node by its skin, under the camera. */
export function frameAt(p: Prepared, c: CanvasRenderingContext2D, s: number): string[] {
  const { kit, look } = p.look;
  c.save(); p.look.background(c, kit); c.restore();
  const { placed, camera, warnings } = placeAt(p, s, c);
  c.save();
  const base = c.getTransform(), baseScale = Math.hypot(base.a, base.b) || 1;
  // Every fillText is measured on screen, by node, to find type too small to read.
  const fill = c.fillText, small = new Map<string, number>();
  let current = '';
  c.fillText = function (text: string, x: number, y: number, maxWidth?: number) {
    const px = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 0), m = this.getTransform();
    const size = (px * Math.hypot(m.a, m.b)) / baseScale;
    if (size && text.trim() && this.globalAlpha > 0.05) small.set(current, Math.min(small.get(current) ?? Infinity, size));
    return maxWidth === undefined ? fill.call(this, text, x, y) : fill.call(this, text, x, y, maxWidth);
  };
  try {
    for (const item of placed) {
      if (item.opacity <= 0.001) continue;
      current = item.id;
      c.save();
      c.setTransform(base.multiply(new DOMMatrix(camera)).multiply(new DOMMatrix(item.matrix)));
      c.globalAlpha *= Math.min(1, item.opacity);
      try {
        if (item.skin && item.input) item.skin.draw(c, item.input);
        else if (item.node?.kind === 'text') {
          const role = look.text[item.node.role];
          c.font = (role.mono ? kit.FM : kit.FD)(role.size, role.weight);
          c.fillStyle = kit.P[role.colour] ?? kit.P.ink; c.textAlign = item.node.align ?? 'center'; c.textBaseline = 'alphabetic';
          if (item.written === undefined) c.fillText(item.node.text, 0, 0);
          else {
            // Typed on from where the whole line starts, so the letters already written never shift.
            const full = item.node.text, w = (kit.textWidth as (f: string, s: string) => number)(c.font, full);
            c.textAlign = 'left';
            c.fillText(full.slice(0, Math.round(full.length * item.written)), item.node.align === 'left' ? 0 : item.node.align === 'right' ? -w : -w / 2, 0);
          }
        } else if (item.node?.kind === 'custom' && item.input) p.look.custom(item.node.code)(c, item.input);
      } catch (e) { warnings.push(`${item.id}: ${(e as Error).message}`); }
      c.restore();
    }
  } finally { c.fillText = fill; }
  c.restore();
  for (const [id, size] of small) if (size < MIN_TEXT) warnings.push(`${id}: type ${size.toFixed(1)} px on screen, under ${MIN_TEXT} px.`);
  return warnings;
}
