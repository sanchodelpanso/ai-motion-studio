import { ASPECTS, CAMERA_PROPS, HEX_COLOR, ID_PATTERN, IMAGE_SRC, LIGHTING_PRESETS, PRIMITIVES, STAGE_LIMITS, STEP_COMMON, VERBS, propsFor, type PropSpec, type SceneDoc, type SceneObject, type StageDef, type Step } from '../engine/index.ts';
import { lightingIds } from './lights.ts';
import { SHAPES } from './prompt.ts';

// Local models get the idea right more often than the exact format. This turns their output into a
// valid scene where the intent is clear, and reports each change so the UI can show it.

const NAMED: Record<string, string> = {
  black: '#1f2328', white: '#f4f4f2', gray: '#8a8f98', grey: '#8a8f98', silver: '#c0c4ca', red: '#d64541', darkred: '#8b1e1e',
  orange: '#e8803c', yellow: '#f2c94c', gold: '#d4a93a', green: '#4caf6a', darkgreen: '#2f6b3f', lime: '#9bd35a', olive: '#7d8f3a',
  teal: '#2a9d8f', cyan: '#4cc9e0', blue: '#3b7dd8', navy: '#23395d', skyblue: '#87c7ec', lightblue: '#a9d3f5', purple: '#8a5cc7',
  violet: '#a78bdb', magenta: '#d64fa6', pink: '#f29bb8', brown: '#8b5a3c', tan: '#d2b48c', beige: '#e6d8bd', cream: '#f2ead3',
  wood: '#9c6b43', stone: '#9a968f', concrete: '#a7a6a2', steel: '#9aa4ae', copper: '#b87333', bronze: '#a97142', ivory: '#f3efe2',
};
const KEY_ALIASES: Record<string, string> = {
  pos: 'position', location: 'position', translate: 'position', translation: 'position', rot: 'rotation', rotate: 'rotation',
  colour: 'color', dimensions: 'size', dims: 'size', parentId: 'parent', parent_id: 'parent', name: 'id', geometry: 'shape', kind: 'shape',
};
const SHAPE_ALIASES: Record<string, string> = {
  cube: 'box', cuboid: 'box', rectangle: 'box', block: 'box', ball: 'sphere', orb: 'sphere', tube: 'cylinder', pipe: 'cylinder', rod: 'cylinder',
  disc: 'cylinder', disk: 'cylinder', pyramid: 'cone', donut: 'torus', doughnut: 'torus', pill: 'capsule', ground: 'plane', quad: 'plane',
  lathe: 'cylinder', extrude: 'box',
};
/** The modeling types carry their own geometry; without it the model meant a plain solid. */
const GEOMETRY_PROP: Record<string, string> = { extrude: 'points', lathe: 'profile', tube: 'path', mesh: 'vertices' };
const VERB_ALIASES: Record<string, Partial<Step>> = {
  rotate: { do: 'by' }, spin: { do: 'by' }, animate: { do: 'to' }, tween: { do: 'to' }, fadein: { do: 'appear', style: 'fade' },
  fadeout: { do: 'disappear', style: 'fade' }, show: { do: 'appear' }, hide: { do: 'disappear' }, delay: { do: 'wait' }, pause: { do: 'wait' },
  translate: { do: 'move' }, bounce: { do: 'move' }, grow: { do: 'pulse' }, wobble: { do: 'shake' },
};

export interface Normalized { doc: SceneDoc; fixes: string[] }

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown) => typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined;

export function toColor(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim().toLowerCase().replace(/[\s_-]/g, '');
  if (HEX_COLOR.test(s)) return s;
  if (/^([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) return `#${s}`;
  if (/^#[0-9a-f]{8}$/.test(s)) return s.slice(0, 7);
  const rgb = /^rgba?\((\d+),(\d+),(\d+)/.exec(s);
  if (rgb) return `#${rgb.slice(1, 4).map(x => Math.min(255, Number(x)).toString(16).padStart(2, '0')).join('')}`;
  return NAMED[s];
}

/** Coerce common vector spellings: 2, {x,y,z}, "1,2,3", [w,h]. */
export function toVec(v: unknown, kind: 'position' | 'rotation' | 'size'): number[] | undefined {
  if (typeof v === 'string') v = v.split(/[,\s]+/).filter(Boolean);
  if (typeof v === 'number') return kind === 'size' ? [v, v, v] : undefined;
  if (isObj(v)) { const fill = kind === 'size' ? 1 : 0; return ['x', 'y', 'z'].map(k => num(v[k]) ?? fill); }
  if (!Array.isArray(v)) return undefined;
  const n = v.slice(0, 3).map(num);
  if (n.some(x => x === undefined || !Number.isFinite(x))) return undefined;
  if (n.length === 3) return n as number[];
  if (n.length === 2 && kind === 'size') return [n[0]!, n[1]!, n[0]!];
  return undefined;
}

function coerce(spec: PropSpec, name: string, v: unknown): { ok: true; value: unknown } | { ok: false } {
  switch (spec.kind) {
    case 'vec3': { const r = toVec(v, name === 'rotation' ? 'rotation' : name === 'size' ? 'size' : 'position'); return r ? { ok: true, value: r } : { ok: false }; }
    case 'vec2': { const r = Array.isArray(v) ? v.slice(0, 2).map(num) : undefined; return r && r.length === 2 && r.every(x => x !== undefined) ? { ok: true, value: r } : { ok: false }; }
    case 'scale': { const n = num(v); if (n !== undefined) return { ok: true, value: n }; const r = toVec(v, 'size'); return r ? { ok: true, value: r } : { ok: false }; }
    case 'number': {
      let n = num(v);
      if (n === undefined) return { ok: false };
      if (spec.min !== undefined) n = Math.max(spec.min, n);
      if (spec.max !== undefined) n = Math.min(spec.max, n);
      return { ok: true, value: n };
    }
    case 'color': { const c = toColor(v); return c ? { ok: true, value: c } : { ok: false }; }
    case 'boolean': return typeof v === 'boolean' ? { ok: true, value: v } : v === 'true' || v === 'false' ? { ok: true, value: v === 'true' } : { ok: false };
    case 'enum': return spec.options!.includes(String(v)) ? { ok: true, value: String(v) } : { ok: false };
    case 'string': return typeof v === 'string' || typeof v === 'number' ? { ok: true, value: String(v) } : { ok: false };
    default: return { ok: true, value: v };
  }
}

/** `together: false` keeps the reply's own timing: no queued motions are started together. */
export function normalizeScene(raw: unknown, { together = true }: { together?: boolean } = {}): Normalized {
  const fixes: string[] = [];
  const fix = (m: string) => { if (!fixes.includes(m)) fixes.push(m); };
  let root = isObj(raw) ? raw : {};
  if (!isObj(raw)) fix('reply was not a JSON object');
  if (isObj(root.scene)) { root = root.scene; fix('unwrapped "scene"'); }

  // ---- objects ----
  const ids = new Set<string>();
  const renamed = new Map<string, string>();
  const objects: SceneObject[] = [];
  const rawObjects = Array.isArray(root.objects) ? root.objects : [];
  rawObjects.forEach((item, i) => {
    if (!isObj(item)) return fix(`dropped objects[${i}]: not an object`);
    const o: Record<string, unknown> = {};
    // An alias never renames a property the object's own type has: a light's "kind" is not a shape.
    const own = propsFor(String(item.type ?? '').toLowerCase());
    for (const [k, v] of Object.entries(item)) o[KEY_ALIASES[k] && !(KEY_ALIASES[k] in item) && !own?.[k] ? KEY_ALIASES[k] : k] = v;
    if (isObj(o.material)) { for (const k of ['color', 'roughness', 'metalness', 'opacity']) if (o[k] === undefined && o.material[k] !== undefined) o[k] = o.material[k]; delete o.material; }

    let type = String(o.type ?? '').toLowerCase();
    const shapeName = (s: unknown) => { const t = String(s ?? '').toLowerCase(); return SHAPES.find(name => name.toLowerCase() === t) ?? SHAPE_ALIASES[t]; };
    const asSolid = (asShape: string) => { if (type !== 'shape') fix(`type "${type}" → shape "${asShape}"`); o.shape = shapeName(o.shape) ?? asShape; type = 'shape'; };
    if (!PRIMITIVES[type]) {
      const asShape = shapeName(type) ?? (['primitive', 'object', 'part', ''].includes(type) ? shapeName(o.shape) ?? 'box' : undefined);
      if (asShape) asSolid(asShape);
      else { fix(`dropped "${String(o.id ?? i)}": unknown type "${type}"`); return; }
    } else if (GEOMETRY_PROP[type] && o[GEOMETRY_PROP[type]] === undefined) {
      // A modeling type with no geometry: the model named a solid, not a part it had worked out.
      asSolid(shapeName(type) ?? 'box');
    }
    if (type === 'shape' && o.shape !== undefined && !SHAPES.includes(String(o.shape))) {
      const s = shapeName(o.shape);
      fix(`shape "${o.shape}" → "${s ?? 'box'}"`);
      o.shape = s ?? 'box';
    }

    const original = typeof o.id === 'string' || typeof o.id === 'number' ? String(o.id) : '';
    let id = original.trim().replace(/[^\w-]+/g, '_').replace(/^(\d)/, '_$1') || `${o.shape ?? type}_${i}`;
    if (!ID_PATTERN.test(id)) id = `${type}_${i}`;
    if (id === 'camera') id = 'camera_model';
    let unique = id;
    for (let n = 2; ids.has(unique); n++) unique = `${id}_${n}`;
    if (original && unique !== original) { fix(`renamed "${original}" → "${unique}"`); if (!renamed.has(original)) renamed.set(original, unique); }
    ids.add(unique);

    const specs = propsFor(type)!;
    const out: SceneObject = { id: unique, type };
    if (o.parent !== undefined && o.parent !== null && o.parent !== '') out.parent = String(o.parent);
    for (const [k, v] of Object.entries(o)) {
      if (k === 'id' || k === 'type' || k === 'parent' || v === null || v === undefined) continue;
      const spec = specs[k];
      // Models ask for "wood" or "metal" as a texture; only a picture file in scenes/ is one.
      if (!spec || (spec.kind === 'image' && !IMAGE_SRC.test(String(v)))) { fix(`removed unsupported "${k}" from ${type}s`); continue; }
      const c = coerce(spec, k, v);
      if (c.ok) out[k] = c.value; else fix(`dropped ${unique}.${k}: could not read ${JSON.stringify(v)?.slice(0, 30)}`);
    }
    objects.push(out);
  });

  // Parents must exist and must not form cycles.
  const byId = new Map(objects.map(o => [o.id, o]));
  for (const o of objects) {
    if (!o.parent) continue;
    const p = renamed.get(o.parent) ?? o.parent;
    if (!byId.has(p) || p === o.id) { fix(`${o.id}: parent "${o.parent}" not found, removed`); delete o.parent; continue; }
    o.parent = p;
  }
  for (const o of objects) {
    const seen = new Set([o.id]);
    for (let p = o.parent; p; p = byId.get(p)?.parent) {
      if (seen.has(p)) { fix(`${o.id}: parent chain loops, detached`); delete o.parent; break; }
      seen.add(p);
    }
  }

  adoptOrphans(objects, fix);

  // ---- timeline ----
  const resolveId = (t: unknown) => { const s = String(t); return byId.has(s) ? s : renamed.get(s); };
  const timeline: Step[] = [];
  const rawSteps = Array.isArray(root.timeline) ? root.timeline : Array.isArray(root.animations) ? root.animations : [];
  rawSteps.forEach((item, i) => {
    if (!isObj(item)) return;
    const s: Record<string, unknown> = { ...item };
    if (s.action !== undefined && s.do === undefined) { s.do = s.action; delete s.action; }
    let verb = String(s.do ?? '').replace(/[\s_-]/g, '').toLowerCase();
    if (!VERBS[verb] && VERB_ALIASES[verb]) { const alias = VERB_ALIASES[verb]; fix(`step "${s.do}" → "${alias.do}"`); Object.assign(s, alias, s.style ? { style: s.style } : {}); verb = alias.do!; }
    if (!VERBS[verb]) return fix(`dropped step ${i}: unknown "${String(s.do)}"`);
    const spec = VERBS[verb];
    const step: Step = { do: verb };

    // Spinning often arrives as {do: "rotate", axis/degrees}; rebuild it as a `by` rotation.
    if (verb === 'by' && !isObj(s.props) && (s.degrees !== undefined || s.rotation !== undefined)) {
      const r = toVec(s.rotation, 'rotation') ?? (() => { const d = num(s.degrees) ?? 360; const axis = String(s.axis ?? 'y').toLowerCase(); return [axis === 'x' ? d : 0, axis === 'y' ? d : 0, axis === 'z' ? d : 0]; })();
      s.props = { rotation: r };
      delete s.degrees; delete s.rotation; delete s.axis;
    }

    if (spec.target !== 'none') {
      const list = (Array.isArray(s.target) ? s.target : s.target !== undefined ? [s.target] : Array.isArray(s.targets) ? s.targets : []) as unknown[];
      const cameraOk = verb === 'to' || verb === 'by';
      const targets = list.map(t => String(t) === 'camera' && cameraOk ? 'camera' : resolveId(t)).filter((t): t is string => !!t);
      if (targets.length < list.length) fix(`step ${i}: removed unknown targets`);
      if (!targets.length) return fix(`dropped step ${i} (${verb}): no known target`);
      if (spec.target === 'two' && targets.length !== 2) return fix(`dropped step ${i}: ${verb} needs two targets`);
      step.target = targets.length === 1 ? targets[0] : targets;
    } else if (s.target !== undefined) fix(`step ${i}: ${verb} has no target, removed it`);

    for (const [k, v] of Object.entries(s)) {
      if (['do', 'target', 'targets', 'action'].includes(k) || v === null || v === undefined) continue;
      if (k === 'props') continue;
      if (k === 'at') {
        const n = num(v);
        if (n !== undefined && n >= 0) step.at = n;
        else if (typeof v === 'string' && /^([<>]([+-]\d*\.?\d+)?|[+-]=\d*\.?\d+)$/.test(v.replace(/\s+/g, ''))) step.at = v.replace(/\s+/g, '');
        else fix(`step ${i}: ignored "at": ${JSON.stringify(v)}`);
        continue;
      }
      const p = spec.params[k] ?? STEP_COMMON[k];
      if (!p || k === 'note') { fix(`step ${i}: removed unsupported "${k}"`); continue; }
      if (p.kind === 'number') {
        let n = num(v);
        if (n === undefined || n < 0 && k !== 'degrees' && k !== 'arc') { fix(`step ${i}: dropped ${k}`); continue; }
        if (k === 'repeat') n = Math.max(1, Math.min(50, Math.round(n)));
        if (k === 'duration') n = Math.min(60, n);
        step[k] = n;
      } else if (p.kind === 'vec3' || p.kind === 'vec3|id' || p.kind === 'number|vec3') {
        const r = p.kind === 'number|vec3' && num(v) !== undefined ? num(v) : toVec(v, 'position');
        if (r !== undefined) step[k] = r; else if (p.kind === 'vec3|id' && resolveId(v)) step[k] = resolveId(v); else fix(`step ${i}: dropped ${k}`);
      } else if (p.kind === 'enum') {
        if (p.options!.includes(String(v))) step[k] = String(v); else fix(`step ${i}: ignored ${k} "${v}"`);
      } else if (p.kind === 'color') {
        const c = toColor(v); if (c) step[k] = c; else fix(`step ${i}: dropped ${k}`);
      } else if (p.kind === 'boolean') step[k] = v === true || v === 'true';
      else step[k] = v;
    }

    if (spec.params.props) {
      const props: Record<string, unknown> = {};
      const targets = step.target === undefined ? [] : Array.isArray(step.target) ? step.target : [step.target];
      for (const [k0, v] of Object.entries(isObj(s.props) ? s.props : {})) {
        const k = KEY_ALIASES[k0] ?? k0;
        const specs = targets.map(t => t === 'camera' ? CAMERA_PROPS[k] : propsFor(byId.get(t)!.type)?.[k]);
        if (specs.some(x => !x)) { fix(`step ${i}: removed "${k}" (not on every target)`); continue; }
        if (verb === 'by' && !['vec3', 'number', 'scale'].includes(specs[0]!.kind)) { fix(`step ${i}: "by" cannot change ${k}`); continue; }
        const kind = specs[0]!.kind;
        let value: unknown;
        if (verb === 'by') value = kind === 'number' ? num(v) : kind === 'scale' ? num(v) ?? toVec(v, 'size') : toVec(v, k === 'rotation' ? 'rotation' : 'position');
        else { const c = coerce(specs[0]!, k, v); value = c.ok ? c.value : undefined; }
        if (value !== undefined) props[k] = value; else fix(`step ${i}: dropped ${k}`);
      }
      if (!Object.keys(props).length) return fix(`dropped step ${i} (${verb}): nothing to animate`);
      step.props = props;
    }
    if (verb === 'move' && step.to === undefined && step.by === undefined) return fix(`dropped step ${i}: move without to/by`);
    if (verb === 'orbit' && step.degrees === undefined) step.degrees = 360;
    if (step.yoyo && !step.repeat) step.repeat = 2;
    timeline.push(step);
  });

  if (together) runContinuousTogether(timeline, objects, fix);
  const title = typeof root.title === 'string' && root.title.trim() ? root.title.trim().slice(0, 120) : 'Generated model';
  const stage = normalizeStage(root.stage, fix);
  return { doc: { version: 1, title, ...(stage && { stage }), objects, timeline }, fixes };
}

/** The reply's stage settings, each read and brought into range; anything unreadable is left out. */
function normalizeStage(raw: unknown, fix: (m: string) => void): Partial<StageDef> | undefined {
  if (!isObj(raw)) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === null || v === undefined) continue;
    const n = num(v);
    if (k === 'background') {
      const c = toColor(v);
      if (c) out[k] = c; else fix(`stage: dropped background ${JSON.stringify(v)?.slice(0, 30)}`);
    } else if (k === 'lighting' || k === 'aspect') {
      const options: readonly string[] = k === 'lighting' ? LIGHTING_PRESETS : Object.keys(ASPECTS);
      if (options.includes(String(v))) out[k] = String(v); else fix(`stage: ignored ${k} "${v}"`);
    } else if (k === 'floor') out[k] = v === true || v === 'true';
    else if (k === 'floorY') { if (n !== undefined) out[k] = n; else fix('stage: dropped floorY'); }
    else if (k in STAGE_LIMITS) {
      if (n === undefined) { fix(`stage: dropped ${k}`); continue; }
      const max = STAGE_LIMITS[k as keyof typeof STAGE_LIMITS];
      const clamped = Math.min(max, Math.max(0, n));
      if (clamped !== n) fix(`stage.${k} ${n} → ${clamped} (it runs from 0 to ${max})`);
      out[k] = clamped;
    } else fix(`stage: removed unsupported "${k}"`);
  }
  return Object.keys(out).length ? out as Partial<StageDef> : undefined;
}

const len = (v: unknown) => Array.isArray(v) ? Math.hypot(...(v as number[])) : 0;
const isIdentity = (o: SceneObject) => len(o.position) < 1e-6 && len(o.rotation) < 1e-6 && (o.scale === undefined || o.scale === 1);

/**
 * Models often write child offsets but forget "parent". Re-attach a loose part when its id extends a
 * group's id and its position only makes sense relative to that group; then collect the remaining
 * loose parts into the identity root group, which cannot move anything on screen.
 */
function adoptOrphans(objects: SceneObject[], fix: (m: string) => void) {
  const groups = objects.filter(o => o.type === 'group');
  // A light left at the top is placed in the world on purpose: a key light must not ride along with the model.
  const lighting = lightingIds(objects);
  for (const o of objects) {
    if (o.parent || o.type === 'group' && groups.every(g => g === o)) continue;
    const match = groups
      .filter(g => g !== o && o.id.startsWith(g.id.replace(/_?group$/, '')) && o.id !== g.id)
      .sort((a, b) => b.id.length - a.id.length)[0];
    if (match && len(o.position) < len(match.position) && !descends(objects, match.id, o.id)) {
      o.parent = match.id;
      fix(`put "${o.id}" inside group "${match.id}" (its position was relative to it)`);
    }
  }
  // Only the first object can be the root (the prompt asks for it first): an identity group lower in the
  // list may be an orbit or pivot, and adopting parts into it would make them turn with it.
  const tops = objects.filter(o => !o.parent && !lighting.has(o.id));
  const root = objects[0]?.type === 'group' && !objects[0].parent && isIdentity(objects[0]) ? objects[0] : undefined;
  if (root && tops.length > 1) {
    for (const o of tops) if (o !== root) o.parent = root.id;
    fix(`put ${tops.length - 1} loose part(s) inside the root group "${root.id}"`);
  }
}

function descends(objects: SceneObject[], id: string, ancestor: string) {
  const byId = new Map(objects.map(o => [o.id, o]));
  for (let p = byId.get(id)?.parent; p; p = byId.get(p)?.parent) if (p === ancestor) return true;
  return false;
}

/**
 * Models tend to list simultaneous motions one after another: four wheels spinning in turn, the car
 * moving only after they stop. Consecutive continuous motions (repeated turns, orbits) start together,
 * and so do a motion of an object and continuous motions of its descendants, in either order.
 */
function runContinuousTogether(timeline: Step[], objects: SceneObject[], fix: (m: string) => void) {
  const continuous = (s: Step) => (s.do === 'by' && (s.repeat as number) >= 2) || s.do === 'orbit';
  const motion = (s: Step) => ['move', 'to', 'by'].includes(s.do);
  const targets = (s: Step) => s.target === undefined ? [] : Array.isArray(s.target) ? s.target : [s.target];
  const carries = (outer: Step, inner: Step) => targets(inner).some(i => targets(outer).some(o => descends(objects, i, o)));
  const related = (a: Step, b: Step) => (continuous(a) && continuous(b))
    || (continuous(a) && motion(b) && carries(b, a)) || (motion(a) && continuous(b) && carries(a, b));
  let group: Step[] = [];
  let joined = 0;
  for (const step of timeline) {
    if (step.at === undefined && group.some(g => related(step, g))) { step.at = '<'; group.push(step); joined++; }
    else group = [step];
  }
  if (joined) fix(`started ${joined} motion(s) together with the one before (they were queued one after another)`);
}
