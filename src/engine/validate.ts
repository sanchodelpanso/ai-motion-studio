import { ASPECTS, CAMERA_PROPS, EASES, PRIMITIVES, STEP_COMMON, VERBS, propsFor, type ParamSpec, type PropSpec } from './registry.ts';
import { HEX, isVec } from './math.ts';
import { CAMERA_ID, advance, compile, resolveAt, stepDuration, stepSpan, targetsOf, type TimingContext } from './timeline.ts';
import type { SceneDoc, Step } from './types.ts';

export interface Issue { path: string; message: string }
export interface Validation { ok: boolean; errors: Issue[]; warnings: Issue[] }

export const ID_PATTERN = /^[A-Za-z_][\w-]*$/;
const OBJECT_KEYS = new Set(['id', 'type', 'parent']);
const DOC_KEYS = new Set(['$schema', 'version', 'title', 'description', 'duration', 'stage', 'camera', 'objects', 'timeline', 'meta']);
const STAGE_KEYS: Record<string, (v: unknown) => string | null> = {
  background: v => typeof v === 'string' && HEX.test(v) ? null : 'expected a hex color like "#2a2e35"',
  floor: v => typeof v === 'boolean' ? null : 'expected true or false',
  floorY: v => typeof v === 'number' && Number.isFinite(v) ? null : 'expected a number',
  lighting: v => ['studio', 'soft', 'dramatic'].includes(v as string) ? null : 'expected "studio", "soft" or "dramatic"',
  aspect: v => typeof v === 'string' && v in ASPECTS ? null : `expected one of ${Object.keys(ASPECTS).map(a => `"${a}"`).join(', ')}`,
};

function distance(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function suggest(word: string, options: Iterable<string>) {
  let best = '', score = Infinity;
  for (const o of options) { const d = distance(word, o); if (d < score) { score = d; best = o; } }
  return best && score <= Math.max(2, Math.floor(word.length / 3)) ? ` Did you mean "${best}"?` : '';
}

const q = (v: unknown) => JSON.stringify(v)?.slice(0, 60);

export function checkPropValue(spec: PropSpec, v: unknown, ids: Set<string>): string | null {
  const range = (n: number) => spec.min !== undefined && n < spec.min ? `must be ≥ ${spec.min}` : spec.max !== undefined && n > spec.max ? `must be ≤ ${spec.max}` : null;
  switch (spec.kind) {
    case 'vec3': return isVec(v, 3) ? null : `expected [x, y, z] numbers, got ${q(v)}`;
    case 'vec2': return isVec(v, 2) ? null : `expected [width, height] numbers, got ${q(v)}`;
    case 'scale': return (typeof v === 'number' && Number.isFinite(v)) || isVec(v, 3) ? null : `expected a number or [x, y, z], got ${q(v)}`;
    case 'number': return typeof v === 'number' && Number.isFinite(v) ? range(v) : `expected a number, got ${q(v)}`;
    case 'color': return typeof v === 'string' && HEX.test(v) ? null : `expected a hex color like "#e8603c", got ${q(v)}`;
    case 'string': return typeof v === 'string' || typeof v === 'number' ? null : `expected text, got ${q(v)}`;
    case 'boolean': return typeof v === 'boolean' ? null : `expected true or false, got ${q(v)}`;
    case 'enum': return spec.options?.includes(v as string) ? null : `expected one of ${spec.options?.map(o => `"${o}"`).join(', ')}, got ${q(v)}`;
    case 'anchor': {
      if (isVec(v, 3)) return null;
      const ref = typeof v === 'string' ? { id: v } : v as { id?: unknown; offset?: unknown };
      if (!ref || typeof ref !== 'object' || typeof ref.id !== 'string') return `expected [x, y, z], an object id, or {"id": ..., "offset": [x, y, z]}, got ${q(v)}`;
      if (!ids.has(ref.id)) return `unknown object "${ref.id}".${suggest(ref.id, ids)}`;
      if ('offset' in ref && ref.offset !== undefined && !isVec(ref.offset, 3)) return 'offset must be [x, y, z]';
      return null;
    }
  }
}

function checkParam(spec: ParamSpec, v: unknown, ids: Set<string>): string | null {
  switch (spec.kind) {
    case 'number': return typeof v === 'number' && Number.isFinite(v) ? null : `expected a number, got ${q(v)}`;
    case 'string': return typeof v === 'string' || typeof v === 'number' ? null : `expected text, got ${q(v)}`;
    case 'color': return typeof v === 'string' && HEX.test(v) ? null : `expected a hex color, got ${q(v)}`;
    case 'vec3': return isVec(v, 3) ? null : `expected [x, y, z], got ${q(v)}`;
    case 'number|vec3': return typeof v === 'number' || isVec(v, 3) ? null : `expected a number or [x, y, z], got ${q(v)}`;
    case 'vec3|id': return isVec(v, 3) ? null : typeof v === 'string' ? ids.has(v) ? null : `unknown object "${v}".${suggest(v, ids)}` : `expected [x, y, z] or an object id, got ${q(v)}`;
    case 'enum': return spec.options?.includes(v as string) ? null : `expected one of ${spec.options?.map(o => `"${o}"`).join(', ')}, got ${q(v)}`;
    case 'boolean': return typeof v === 'boolean' ? null : `expected true or false, got ${q(v)}`;
    default: return null;
  }
}

export function validateScene(input: unknown): Validation {
  const errors: Issue[] = [], warnings: Issue[] = [];
  const err = (path: string, message: string) => errors.push({ path, message });
  const warn = (path: string, message: string) => warnings.push({ path, message });

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    err('', 'A scene must be a JSON object with version, title, objects and timeline.');
    return { ok: false, errors, warnings };
  }
  const doc = input as Record<string, unknown>;
  for (const key of Object.keys(doc)) if (!DOC_KEYS.has(key)) err(key, `unknown top-level field.${suggest(key, DOC_KEYS)}`);
  if (doc.version !== 1) err('version', 'must be 1');
  if (typeof doc.title !== 'string' || !doc.title.trim()) err('title', 'required text');
  if (doc.duration !== undefined && !(typeof doc.duration === 'number' && doc.duration > 0)) err('duration', 'must be a positive number of seconds (or omit it)');
  if (doc.stage !== undefined) {
    if (!doc.stage || typeof doc.stage !== 'object') err('stage', 'must be an object');
    else for (const [k, v] of Object.entries(doc.stage)) {
      const check = STAGE_KEYS[k];
      if (!check) err(`stage.${k}`, `unknown stage setting.${suggest(k, Object.keys(STAGE_KEYS))}`);
      else { const m = check(v); if (m) err(`stage.${k}`, m); }
    }
  }
  if (doc.camera !== undefined) {
    if (!doc.camera || typeof doc.camera !== 'object') err('camera', 'must be an object');
    else for (const [k, v] of Object.entries(doc.camera)) {
      const spec = CAMERA_PROPS[k];
      if (!spec) err(`camera.${k}`, `unknown camera setting.${suggest(k, Object.keys(CAMERA_PROPS))}`);
      else { const m = checkPropValue(spec, v, new Set()); if (m) err(`camera.${k}`, m); }
    }
  }

  const objects = Array.isArray(doc.objects) ? doc.objects : (err('objects', 'must be an array'), []);
  const timeline = Array.isArray(doc.timeline) ? doc.timeline : (err('timeline', 'must be an array'), []);
  const ids = new Set<string>();
  const types = new Map<string, string>();
  const parents = new Map<string, string>();

  objects.forEach((o, i) => {
    const path = `objects[${i}]`;
    if (!o || typeof o !== 'object') return err(path, 'must be an object');
    const obj = o as Record<string, unknown>;
    if (typeof obj.id !== 'string' || !ID_PATTERN.test(obj.id)) err(`${path}.id`, 'required; letters, digits, _ and - only, not starting with a digit');
    else if (obj.id === CAMERA_ID) err(`${path}.id`, '"camera" is reserved for the scene camera');
    else if (ids.has(obj.id)) err(`${path}.id`, `duplicate id "${obj.id}"`);
    else { ids.add(obj.id); types.set(obj.id, String(obj.type)); if (typeof obj.parent === 'string') parents.set(obj.id, obj.parent); }
  });

  objects.forEach((o, i) => {
    if (!o || typeof o !== 'object') return;
    const obj = o as Record<string, unknown>;
    const path = `objects[${i}]${typeof obj.id === 'string' ? ` (${obj.id})` : ''}`;
    const props = propsFor(obj.type as string);
    if (!props) return err(`${path}.type`, `unknown type ${q(obj.type)}. Use one of: ${Object.keys(PRIMITIVES).join(', ')}.${suggest(String(obj.type), Object.keys(PRIMITIVES))}`);
    if (obj.parent !== undefined) {
      if (typeof obj.parent !== 'string' || !ids.has(obj.parent)) err(`${path}.parent`, `unknown object ${q(obj.parent)}.${suggest(String(obj.parent), ids)}`);
      else if (obj.type === 'arrow') warn(`${path}.parent`, 'arrows live in world space; parent is ignored');
    }
    for (const [k, v] of Object.entries(obj)) {
      if (OBJECT_KEYS.has(k)) continue;
      const spec = props[k];
      if (!spec) { err(`${path}.${k}`, `"${obj.type}" has no property "${k}".${suggest(k, Object.keys(props))}`); continue; }
      const m = checkPropValue(spec, v, ids);
      if (m) err(`${path}.${k}`, m);
    }
  });

  for (const id of ids) {
    const seen = new Set([id]);
    for (let p = parents.get(id); p; p = parents.get(p)) {
      if (seen.has(p)) { err(`objects (${id}).parent`, 'parent chain forms a cycle'); break; }
      seen.add(p);
    }
  }

  const ctx: TimingContext = { prevStart: 0, prevEnd: 0, timelineEnd: 0, labels: {} };
  const stepIds = new Set<string>();
  timeline.forEach((s, i) => {
    const path = `timeline[${i}]`;
    if (!s || typeof s !== 'object') return err(path, 'must be an object');
    const step = s as Step;
    const verb = VERBS[step.do];
    if (!verb) return err(`${path}.do`, `unknown verb ${q(step.do)}. Use one of: ${Object.keys(VERBS).join(', ')}.${suggest(String(step.do), Object.keys(VERBS))}`);
    if (step.id !== undefined) {
      if (typeof step.id !== 'string' || !ID_PATTERN.test(step.id)) err(`${path}.id`, 'must use letters, digits, _ and -, not starting with a digit');
      else if (stepIds.has(step.id)) err(`${path}.id`, `duplicate step id "${step.id}"`);
      else stepIds.add(step.id);
    }

    for (const [k, v] of Object.entries(step)) {
      if (k === 'do') continue;
      const spec = verb.params[k] ?? STEP_COMMON[k];
      if (!spec) { err(`${path}.${k}`, `"${step.do}" has no parameter "${k}".${suggest(k, [...Object.keys(verb.params), ...Object.keys(STEP_COMMON)])}`); continue; }
      if (k === 'at' || k === 'target' || spec.kind === 'props') continue;
      const m = checkParam(spec, v, ids);
      if (m) err(`${path}.${k}`, m);
      else if ((k === 'duration' || k === 'stagger') && (v as number) < 0) err(`${path}.${k}`, 'must be ≥ 0');
      else if (k === 'repeat' && !(Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 1000)) err(`${path}.repeat`, 'must be a whole number from 1 to 1000');
    }
    for (const [k, spec] of Object.entries(verb.params)) if (spec.required && step[k] === undefined) err(`${path}.${k}`, `"${step.do}" requires ${k}`);
    if (step.ease !== undefined && !(EASES as readonly string[]).includes(step.ease)) err(`${path}.ease`, `unknown ease.${suggest(String(step.ease), EASES)}`);
    if (step.yoyo === true && !(typeof step.repeat === 'number' && step.repeat >= 2)) warn(`${path}.yoyo`, 'has no effect without repeat ≥ 2');

    const targets = targetsOf(step);
    if (step.target !== undefined && targets.length !== (Array.isArray(step.target) ? step.target.length : 1)) err(`${path}.target`, 'must be an id or a list of ids');
    const cameraOk = ['to', 'by', 'set'].includes(step.do);
    for (const t of targets) {
      if (t === CAMERA_ID && cameraOk) continue;
      if (!ids.has(t)) err(`${path}.target`, `unknown object "${t}".${suggest(t, ids)}`);
    }
    if (verb.target === 'required' && targets.length === 0) err(`${path}.target`, `"${step.do}" needs a target`);
    if (verb.target === 'two' && targets.length !== 2) err(`${path}.target`, `"${step.do}" needs exactly two targets`);
    if (verb.target === 'none' && step.target !== undefined) warn(`${path}.target`, `"${step.do}" ignores target`);
    if (step.do === 'camera' && !['position', 'lookAt', 'fov'].some(k => step[k] !== undefined)) err(path, '"camera" needs position, lookAt or fov');
    if (step.do === 'move' && step.to === undefined && step.by === undefined) err(path, '"move" needs `to` or `by`');

    if (verb.params.props && step.props !== undefined) {
      if (!step.props || typeof step.props !== 'object' || Array.isArray(step.props)) err(`${path}.props`, 'must be an object of property values');
      else {
        const entries = Object.entries(step.props as Record<string, unknown>);
        if (!entries.length) err(`${path}.props`, 'is empty');
        for (const t of targets) {
          const props = t === CAMERA_ID ? CAMERA_PROPS : propsFor(types.get(t) ?? '');
          if (!props) continue;
          for (const [k, v] of entries) {
            const spec = props[k];
            if (!spec) { err(`${path}.props.${k}`, `"${t}" (${t === CAMERA_ID ? 'camera' : types.get(t)}) has no property "${k}".${suggest(k, Object.keys(props))}`); continue; }
            if (step.do === 'by') {
              if (!['vec3', 'vec2', 'number', 'scale'].includes(spec.kind)) err(`${path}.props.${k}`, `"by" only works on numbers and vectors; use "to" for ${k}`);
              else if (spec.kind === 'number' ? typeof v !== 'number' : checkPropValue(spec, v, ids)) err(`${path}.props.${k}`, `expected a ${spec.kind} delta, got ${q(v)}`);
            } else { const m = checkPropValue(spec, v, ids); if (m) err(`${path}.props.${k}`, m); }
          }
        }
      }
    }
    if (step.do === 'open' || step.do === 'close') for (const t of targets) if (types.get(t) && types.get(t) !== 'locker') err(`${path}.target`, `"${t}" is a ${types.get(t)}; only lockers open`);
    if (step.do === 'draw') for (const t of targets) if (types.get(t) && types.get(t) !== 'arrow') err(`${path}.target`, `"${t}" is a ${types.get(t)}; only arrows draw`);
    if (step.do === 'flip' && step.text !== undefined) for (const t of targets) if (types.get(t) && !('text' in (propsFor(types.get(t)!) ?? {}))) err(`${path}.text`, `"${t}" has no text`);
    if (step.do === 'move' && typeof step.to === 'string') for (const t of targets) if (parents.get(t) !== parents.get(step.to)) warn(`${path}.to`, `"${t}" and "${step.to}" have different parents; positions are local, so the destination may be off`);

    const at = resolveAt(step.at, ctx);
    if (typeof at === 'string') err(`${path}.at`, at);
    const start = typeof at === 'number' ? at : ctx.prevEnd;
    const end = start + stepSpan(step, targets);
    if (step.do === 'label' && typeof step.name === 'string') { if (step.name in ctx.labels) warn(`${path}.name`, `label "${step.name}" redefined`); ctx.labels[step.name] = start; }
    advance(ctx, start, end, !!verb.marker);
    if (typeof doc.duration === 'number' && end > doc.duration + 1e-6) warn(path, `ends at ${end.toFixed(2)}s, after the scene duration ${doc.duration}s; it will be cut off`);
    if (stepDuration(step) === 0 && step.do !== 'set' && typeof step.duration === 'number' && step.do !== 'wait') warn(`${path}.duration`, 'is 0, so this step jumps instantly');
  });

  if (!errors.length) {
    const c = compile(doc as unknown as SceneDoc);
    const solid = new Set(['block', 'locker', 'node', 'shape']);
    const visible = c.order.filter(id => solid.has(c.types[id]) && c.base[id].visible && (c.base[id].opacity as number) > 0.05);
    for (let a = 0; a < visible.length; a++) for (let b = a + 1; b < visible.length; b++) {
      const [i, j] = [visible[a], visible[b]];
      if (c.parents[i] !== c.parents[j]) continue;
      const [p, r] = [c.base[i].position as number[], c.base[j].position as number[]];
      if (Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) < 0.25) warn(`objects (${j})`, `starts on top of "${i}" and both are visible at t=0; hide one or move it`);
    }
    if (!timeline.length) warn('timeline', 'is empty; the scene is a still image');
  }
  return { ok: errors.length === 0, errors, warnings };
}

export function formatIssues(v: Validation) {
  const line = (i: Issue) => `- ${i.path ? `${i.path}: ` : ''}${i.message}`;
  return [
    ...(v.errors.length ? [`${v.errors.length} error(s):`, ...v.errors.map(line)] : []),
    ...(v.warnings.length ? [`${v.warnings.length} warning(s):`, ...v.warnings.map(line)] : []),
  ].join('\n');
}
