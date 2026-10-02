import { CAMERA_PROPS, EASES, IMAGE_SRC, STAGE_DEFAULTS, VERBS, propsFor, type EaseName, type Interp, type PropKind, type PropSpec } from './registry.ts';
import { EASING, HEX, clamp, isCell, isFaces, isPoints, isVec, lerp, mixHex, round } from './math.ts';
import type { Anchor, CameraDef, CaptionState, FrameState, Props, SceneDoc, StageDef, Step, Vec3 } from './types.ts';

export const CAMERA_ID = 'camera';
/** What a `camera` step can change. */
export const CAMERA_STEP_KEYS = ['position', 'lookAt', 'fov', 'aperture', 'focus'] as const;
const FADE = 0.25;

interface Segment {
  start: number;
  end: number;
  from: unknown;
  to: unknown;
  ease: (t: number) => number;
  interp: Interp;
  kind: PropKind;
  arc?: Vec3;
  wiggle?: number;
  orbit?: { center: Vec3; degrees: number };
}

export interface ResolvedStep {
  index: number;
  verb: string;
  start: number;
  end: number;
  targets: string[];
  summary: string;
  marker: boolean;
  note?: string;
}

export interface Caption { start: number; end: number; text: string; style: CaptionState['style']; position: CaptionState['position'] }

export interface Compiled {
  doc: SceneDoc;
  duration: number;
  contentEnd: number;
  stage: StageDef;
  order: string[];
  types: Record<string, string>;
  parents: Record<string, string | undefined>;
  base: Record<string, Props>;
  cameraBase: CameraDef;
  tracks: Map<string, Map<string, Segment[]>>;
  captions: Caption[];
  labels: Record<string, number>;
  steps: ResolvedStep[];
}

type Resolve = (current: unknown) => { from?: unknown; to: unknown };
interface Op {
  id: string;
  prop: string;
  start: number;
  end: number;
  ease: EaseName;
  seq: number;
  resolve: Resolve;
  arc?: Vec3;
  wiggle?: number;
  orbitDegrees?: number;
}

// ---------- value helpers ----------

const vecOp = (a: unknown, b: unknown, f: (x: number, y: number) => number) =>
  (a as number[]).map((x, i) => f(x, (b as number[])[i] ?? 0));

export function normalizeValue(spec: PropSpec, value: unknown): unknown {
  if (value === undefined) return spec.kind === 'scale' ? [1, 1, 1] : structuredClone(spec.default);
  if (spec.kind === 'scale') return typeof value === 'number' ? [value, value, value] : isVec(value, 3) ? [...value] : [1, 1, 1];
  if (spec.kind === 'vec3') return isVec(value, 3) ? [...value] : structuredClone(spec.default);
  if (spec.kind === 'vec2') return isVec(value, 2) ? [...value] : structuredClone(spec.default);
  if (spec.kind === 'number') return typeof value === 'number' && Number.isFinite(value) ? value : spec.default;
  if (spec.kind === 'color') return typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : spec.default;
  if (spec.kind === 'boolean') return typeof value === 'boolean' ? value : spec.default;
  if (spec.kind === 'string') return typeof value === 'string' ? value : String(value);
  if (spec.kind === 'enum') return spec.options?.includes(value as string) ? value : spec.default;
  // Geometry the renderer walks point by point: a malformed value falls back to the default rather
  // than reaching three.js, so a half-typed edit in the studio cannot break the viewport.
  if (spec.kind === 'path2') return isPoints(value, 2) ? structuredClone(value) : structuredClone(spec.default);
  if (spec.kind === 'path3') return isPoints(value, 3) ? structuredClone(value) : structuredClone(spec.default);
  if (spec.kind === 'paths2') return Array.isArray(value) && value.every(path => isPoints(path, 2)) ? structuredClone(value) : structuredClone(spec.default);
  if (spec.kind === 'faces') return isFaces(value) ? structuredClone(value) : structuredClone(spec.default);
  if (spec.kind === 'ids') return Array.isArray(value) ? value.filter(id => typeof id === 'string') : structuredClone(spec.default);
  if (spec.kind === 'image') return typeof value === 'string' && (value === '' || IMAGE_SRC.test(value)) ? value : spec.default;
  if (spec.kind === 'cells') return Array.isArray(value) ? value.filter(isCell).map(([r, c]) => [r, c]) : structuredClone(spec.default);
  return structuredClone(value); // anchor
}

/**
 * Morphing: point lists blend point by point when both sides have the same shape, so an outline,
 * profile, path or vertex list can be animated. A different number of points cannot be blended, so
 * it switches at the end of the step instead.
 */
function morph(a: unknown, b: unknown, e: number, depth: number): unknown {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return e >= 1 ? b : a;
  return a.map((item, i) => depth > 1 ? morph(item, b[i], e, depth - 1) : lerp(item as number, b[i] as number, e));
}

function interpolate(kind: PropKind, a: unknown, b: unknown, e: number): unknown {
  switch (kind) {
    case 'vec3': case 'vec2': case 'scale': return vecOp(a, b, (x, y) => lerp(x, y, e));
    case 'path2': case 'path3': return morph(a, b, e, 2);
    case 'paths2': return morph(a, b, e, 3);
    case 'number': return lerp(a as number, b as number, e);
    case 'color': return mixHex(a as string, b as string, e);
    case 'anchor':
      if (isVec(a, 3) && isVec(b, 3)) return vecOp(a, b, (x, y) => lerp(x, y, e));
      return e <= 0 ? a : e >= 1 ? b : { mix: [a as Anchor, b as Anchor], t: e };
    default: return e >= 1 ? b : a;
  }
}

function addDelta(kind: PropKind, current: unknown, delta: unknown): unknown {
  if (kind === 'scale') return vecOp(current, typeof delta === 'number' ? [delta, delta, delta] : delta, (x, y) => x * y);
  if (kind === 'vec3' || kind === 'vec2') return vecOp(current, delta, (x, y) => x + y);
  if (kind === 'number') return (current as number) + (delta as number);
  return delta;
}

function rotateY(point: Vec3, center: Vec3, degrees: number): Vec3 {
  const r = degrees * Math.PI / 180, dx = point[0] - center[0], dz = point[2] - center[2];
  return [center[0] + dx * Math.cos(r) + dz * Math.sin(r), point[1], center[2] - dx * Math.sin(r) + dz * Math.cos(r)];
}

function evalSegment(s: Segment, t: number): unknown {
  if (t >= s.end) return s.to;
  if (s.interp === 'step' || s.end <= s.start) return t >= s.start ? s.to : s.from;
  const raw = clamp((t - s.start) / (s.end - s.start));
  const e = s.ease(raw);
  if (s.orbit) return rotateY(s.from as Vec3, s.orbit.center, s.orbit.degrees * e);
  let v = interpolate(s.kind, s.from, s.to, e);
  if (s.arc) v = vecOp(v, s.arc, (x, a) => x + a * 4 * e * (1 - e));
  if (s.wiggle) v = vecOp(v, [s.wiggle * Math.sin(raw * Math.PI * 6) * (1 - raw), 0, 0], (x, w) => x + w);
  return v;
}

/** Last segment whose start is <= t wins: a newer animation on a property interrupts an older one. */
function evalTrack(track: Segment[], t: number, base: unknown): unknown {
  let lo = 0, hi = track.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (track[mid].start <= t) lo = mid + 1; else hi = mid; }
  return lo === 0 ? base : evalSegment(track[lo - 1], t);
}

// ---------- timing ----------

const AT_RELATIVE = /^([<>])\s*([+-]\s*\d*\.?\d+)?$/;
const AT_END = /^([+-])=\s*(\d*\.?\d+)$/;
const AT_LABEL = /^([A-Za-z_][\w-]*)\s*([+-]\s*\d*\.?\d+)?$/;
const num = (s?: string) => s ? Number(s.replace(/\s+/g, '')) : 0;

export interface TimingContext { prevStart: number; prevEnd: number; timelineEnd: number; labels: Record<string, number> }

export function resolveAt(at: unknown, ctx: TimingContext): number | string {
  if (at === undefined || at === null || at === '') return ctx.prevEnd;
  if (typeof at === 'number') return Number.isFinite(at) && at >= 0 ? at : 'must be a non-negative number';
  if (typeof at !== 'string') return 'must be a number or a position string';
  const s = at.trim();
  if (/^\d*\.?\d+$/.test(s)) return Number(s);
  let m = AT_RELATIVE.exec(s);
  if (m) return Math.max(0, (m[1] === '<' ? ctx.prevStart : ctx.prevEnd) + num(m[2]));
  m = AT_END.exec(s);
  if (m) return Math.max(0, ctx.timelineEnd + (m[1] === '-' ? -1 : 1) * Number(m[2]));
  m = AT_LABEL.exec(s);
  if (m) {
    if (!(m[1] in ctx.labels)) return `unknown label "${m[1]}" (labels must be defined earlier in the timeline)`;
    return Math.max(0, ctx.labels[m[1]] + num(m[2]));
  }
  return `cannot parse "${s}". Use a number, "<", ">", "<+0.2", ">+0.3", "+=0.5", or "label+0.5"`;
}

/**
 * Moves the sequence cursor. Markers (captions, labels) take no time: the next step starts with the
 * marker, or when the previous step ends if that is later.
 */
export function advance(ctx: TimingContext, start: number, end: number, marker: boolean) {
  ctx.timelineEnd = Math.max(ctx.timelineEnd, end);
  if (marker) { ctx.prevStart = start; ctx.prevEnd = Math.max(ctx.prevEnd, start); }
  else { ctx.prevStart = start; ctx.prevEnd = end; }
}

export function targetsOf(step: Step): string[] {
  if (Array.isArray(step.target)) return step.target.filter((t): t is string => typeof t === 'string');
  return typeof step.target === 'string' ? [step.target] : [];
}

export function stepDuration(step: Step): number {
  const verb = VERBS[step.do];
  if (step.do === 'set' || step.do === 'label') return 0;
  if (typeof step.duration === 'number' && step.duration >= 0) return step.duration;
  if (step.do === 'appear' && step.style === 'drop') return 0.9;
  return verb?.duration ?? 0.6;
}

function staggerDelays(step: Step, count: number): number[] {
  const stagger = typeof step.stagger === 'number' && step.do !== 'swap' ? Math.max(0, step.stagger) : 0;
  const center = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => {
    if (step.staggerFrom === 'end') return (count - 1 - i) * stagger;
    if (step.staggerFrom === 'center') return (Math.abs(i - center) - (count % 2 ? 0 : 0.5)) * stagger;
    return i * stagger;
  });
}

export function repeatsOf(step: Step): number {
  return typeof step.repeat === 'number' && step.repeat >= 1 ? Math.min(1000, Math.floor(step.repeat)) : 1;
}

/** One run of a step for one target. A highlight with `hold` also includes its return. */
export function iterationLength(step: Step): number {
  const d = stepDuration(step);
  return step.do === 'highlight' && typeof step.hold === 'number' ? 2 * d + Math.max(0, step.hold) : d;
}

export function stepSpan(step: Step, targets: string[]): number {
  const delays = staggerDelays(step, Math.max(1, targets.length));
  return iterationLength(step) * repeatsOf(step) + Math.max(0, ...delays);
}

function summarize(step: Step, targets: string[]): string {
  const who = targets.length > 4 ? `${targets.slice(0, 3).join(', ')} +${targets.length - 3}` : targets.join(', ');
  switch (step.do) {
    case 'caption': return `“${String(step.text ?? '')}”`;
    case 'label': return `# ${String(step.name ?? '')}`;
    case 'wait': return 'wait';
    case 'camera': return `camera ${CAMERA_STEP_KEYS.filter(k => step[k] !== undefined).join(' + ')}`;
    case 'orbit': return `orbit ${step.degrees}°`;
    case 'to': case 'by': case 'set': return `${step.do} ${who}: ${Object.keys((step.props as object) ?? {}).join(', ')}`;
    case 'appear': case 'disappear': return `${step.do} ${step.style ?? VERBS[step.do].params.style.default} ${who}`;
    case 'flip': return `flip ${who}${step.text !== undefined ? ` → ${step.text}` : ''}`;
    case 'move': return `move ${who}${typeof step.to === 'string' ? ` → ${step.to}` : ''}`;
    default: return `${step.do} ${who}`;
  }
}

// ---------- compile ----------

export function stageOf(doc: SceneDoc): StageDef {
  return { ...STAGE_DEFAULTS, ...(doc.stage ?? {}) } as StageDef;
}

export function compile(doc: SceneDoc): Compiled {
  const objects = Array.isArray(doc.objects) ? doc.objects : [];
  const timeline = Array.isArray(doc.timeline) ? doc.timeline : [];
  const order: string[] = [];
  const types: Record<string, string> = {};
  const parents: Record<string, string | undefined> = {};
  const base: Record<string, Props> = {};
  const specs: Record<string, Record<string, PropSpec>> = { [CAMERA_ID]: CAMERA_PROPS };

  for (const obj of objects) {
    const props = propsFor(obj?.type);
    if (!props || typeof obj.id !== 'string' || obj.id in base || obj.id === CAMERA_ID) continue;
    order.push(obj.id);
    types[obj.id] = obj.type;
    parents[obj.id] = typeof obj.parent === 'string' ? obj.parent : undefined;
    specs[obj.id] = props;
    base[obj.id] = Object.fromEntries(Object.entries(props).map(([k, spec]) => [k, normalizeValue(spec, obj[k])]));
  }
  const cameraBase: CameraDef = {
    position: normalizeValue(CAMERA_PROPS.position, doc.camera?.position) as Vec3,
    lookAt: normalizeValue(CAMERA_PROPS.lookAt, doc.camera?.lookAt) as Vec3,
    fov: normalizeValue(CAMERA_PROPS.fov, doc.camera?.fov) as number,
    aperture: normalizeValue(CAMERA_PROPS.aperture, doc.camera?.aperture) as number,
    focus: normalizeValue(CAMERA_PROPS.focus, doc.camera?.focus) as CameraDef['focus'],
  };
  base[CAMERA_ID] = cameraBase as unknown as Props;

  // Pass 1: resolve when every step starts.
  const ctx: TimingContext = { prevStart: 0, prevEnd: 0, timelineEnd: 0, labels: {} };
  const steps: ResolvedStep[] = [];
  const captions: Caption[] = [];
  timeline.forEach((step, index) => {
    if (!step || !VERBS[step.do]) return;
    const verb = VERBS[step.do];
    const targets = verb.target === 'none' ? [] : targetsOf(step).filter(t => t in base && t !== CAMERA_ID);
    const at = resolveAt(step.at, ctx);
    const start = typeof at === 'number' ? at : ctx.prevEnd;
    const end = start + stepSpan(step, targets);
    steps.push({ index, verb: step.do, start, end, targets, summary: summarize(step, targetsOf(step)), marker: !!verb.marker, note: step.note });
    if (step.do === 'label' && typeof step.name === 'string') ctx.labels[step.name] = start;
    if (step.do === 'caption') captions.push({ start, end, text: String(step.text ?? ''), style: step.style === 'title' ? 'title' : 'caption', position: (['top', 'center'].includes(step.position as string) ? step.position : 'bottom') as Caption['position'] });
    advance(ctx, start, end, !!verb.marker);
  });

  // A newer caption at the same position replaces the older one: the older fades out as the newer starts.
  for (let i = 0; i < captions.length; i++) {
    const next = captions.slice(i + 1).find(c => c.position === captions[i].position && c.start >= captions[i].start && c.start < captions[i].end);
    if (next) captions[i].end = Math.min(captions[i].end, Math.max(captions[i].start + FADE, next.start));
  }

  // Objects whose first appearance is `appear` start hidden; arrows whose first step is `draw` start undrawn.
  const first = new Map<string, string>();
  [...steps].sort((a, b) => a.start - b.start || a.index - b.index).forEach(s => s.targets.forEach(t => { if (!first.has(t)) first.set(t, s.verb); }));
  for (const [id, verb] of first) {
    if (verb === 'appear') base[id].visible = false;
    if (verb === 'draw' && 'progress' in base[id]) base[id].progress = 0;
  }

  // Pass 2: expand steps into property operations.
  const ops: Op[] = [];
  let seq = 0;
  const tracks = new Map<string, Map<string, Segment[]>>();
  const trackOf = (id: string, prop: string) => {
    let byProp = tracks.get(id);
    if (!byProp) tracks.set(id, byProp = new Map());
    let track = byProp.get(prop);
    if (!track) byProp.set(prop, track = []);
    return track;
  };
  const valueAt = (id: string, prop: string, t: number) => evalTrack(tracks.get(id)?.get(prop) ?? [], t, base[id]?.[prop]);

  for (const rs of steps) {
    const step = timeline[rs.index];
    const d = stepDuration(step);
    const ease = (EASES as readonly string[]).includes(step.ease as string) ? step.ease as EaseName : VERBS[step.do].ease;
    const delays = staggerDelays(step, Math.max(1, rs.targets.length));
    const add = (id: string, prop: string, start: number, end: number, resolve: Resolve, extra: Partial<Op> = {}) => {
      if (!specs[id]?.[prop]) return;
      ops.push({ id, prop, start, end, ease, seq: seq++, resolve, ...extra });
    };
    const arcOf = (arc: unknown): Vec3 | undefined => typeof arc === 'number' ? [0, arc, 0] : isVec(arc, 3) ? arc as Vec3 : undefined;
    const props = (step.props && typeof step.props === 'object' ? step.props : {}) as Record<string, unknown>;

    const expand = (t0: number) => {
      if (step.do === 'camera') {
        for (const k of CAMERA_STEP_KEYS) if (step[k] !== undefined) add(CAMERA_ID, k, t0, t0 + d, () => ({ to: normalizeValue(CAMERA_PROPS[k], step[k]) }));
        return;
      }
      if (step.do === 'orbit') {
        add(CAMERA_ID, 'position', t0, t0 + d, cur => ({ to: rotateY(cur as Vec3, valueAt(CAMERA_ID, 'lookAt', t0) as Vec3, Number(step.degrees) || 0) }), { orbitDegrees: Number(step.degrees) || 0 });
        return;
      }
      if (step.do === 'swap') {
        const [a, b] = rs.targets;
        if (!a || !b) return;
        const h = typeof step.arc === 'number' ? step.arc : 1.2;
        add(a, 'position', t0, t0 + d, () => ({ to: valueAt(b, 'position', t0) }), { arc: [0, h, 0] });
        add(b, 'position', t0, t0 + d, () => ({ to: valueAt(a, 'position', t0) }), { arc: [0, 0, h * 0.9] });
        return;
      }
      if (targetsOf(step).includes(CAMERA_ID) && (step.do === 'to' || step.do === 'set' || step.do === 'by')) {
        for (const [k, v] of Object.entries(props)) {
          if (!CAMERA_PROPS[k]) continue;
          add(CAMERA_ID, k, t0, step.do === 'set' ? t0 : t0 + d, cur => ({ to: step.do === 'by' ? addDelta(CAMERA_PROPS[k].kind, cur, v) : normalizeValue(CAMERA_PROPS[k], v) }));
        }
      }

      rs.targets.forEach((id, i) => {
        const s = t0 + delays[i], e = s + d, spec = specs[id];
        const shown = (cur: unknown) => (cur as number) < 0.01 ? 1 : cur;
        switch (step.do) {
          case 'to': case 'set': case 'by':
            for (const [k, v] of Object.entries(props)) {
              if (!spec[k]) continue;
              add(id, k, s, step.do === 'set' ? s : e,
                cur => ({ to: step.do === 'by' ? addDelta(spec[k].kind, cur, v) : normalizeValue(spec[k], v) }),
                k === 'position' ? { arc: arcOf(step.arc) } : {});
            }
            break;
          case 'move': {
            const dest = step.to, offset = isVec(step.offset, 3) ? step.offset : [0, 0, 0];
            add(id, 'position', s, e, cur => ({
              to: typeof dest === 'string' ? vecOp(valueAt(dest, 'position', s), offset, (x, y) => x + y)
                : isVec(dest, 3) ? [...dest] : isVec(step.by, 3) ? addDelta('vec3', cur, step.by) : cur,
            }), { arc: arcOf(step.arc) });
            break;
          }
          case 'appear': {
            const style = (step.style as string) ?? 'pop';
            add(id, 'visible', s, s, () => ({ to: true }));
            if (style === 'pop') {
              add(id, 'opacity', s, s, cur => ({ to: shown(cur) }));
              add(id, 'scale', s, e, cur => ({ from: vecOp(cur, cur, x => x * 0.001), to: cur }), { ease: step.ease ? ease : 'outBack' });
            } else {
              add(id, 'opacity', s, style === 'drop' ? s + d * 0.25 : e, cur => ({ from: 0, to: shown(cur) }));
              if (style === 'rise') add(id, 'position', s, e, cur => ({ from: vecOp(cur, [0, -0.6, 0], (x, y) => x + y), to: cur }));
              if (style === 'drop') {
                add(id, 'position', s, e, cur => ({ from: vecOp(cur, [0, 3, 0], (x, y) => x + y), to: cur }), { ease: step.ease ? ease : 'outBounce' });
                add(id, 'rotation', s, e, cur => ({ from: vecOp(cur, [10, 0, -24], (x, y) => x + y), to: cur }), { ease: 'outCubic' });
              }
            }
            break;
          }
          case 'disappear': {
            const style = (step.style as string) ?? 'fade';
            const restore = (prop: string) => add(id, prop, e, e, () => ({ to: valueAt(id, prop, s) }));
            if (style === 'shrink') add(id, 'scale', s, e, cur => ({ to: vecOp(cur, cur, x => x * 0.001) }));
            else add(id, 'opacity', s, e, () => ({ to: 0 }));
            if (style === 'sink') add(id, 'position', s, e, cur => ({ to: vecOp(cur, [0, -0.6, 0], (x, y) => x + y) }));
            add(id, 'visible', e, e, () => ({ to: false }));
            restore(style === 'shrink' ? 'scale' : 'opacity');
            if (style === 'sink') restore('position');
            break;
          }
          case 'highlight': {
            const color = typeof step.color === 'string' && HEX.test(step.color) ? step.color : VERBS.highlight.params.color.default;
            const glow = typeof step.glow === 'number' ? step.glow : 0.25;
            add(id, 'color', s, e, () => ({ to: color }));
            add(id, 'glow', s, e, () => ({ to: glow }));
            if (typeof step.hold === 'number') {
              const back = e + Math.max(0, step.hold);
              add(id, 'color', back, back + d, () => ({ to: valueAt(id, 'color', s) }));
              add(id, 'glow', back, back + d, () => ({ to: valueAt(id, 'glow', s) }));
            }
            break;
          }
          case 'unhighlight':
            add(id, 'color', s, e, () => ({ to: base[id].color }));
            add(id, 'glow', s, e, () => ({ to: base[id].glow }));
            break;
          case 'pulse': {
            const k = 1 + (typeof step.amount === 'number' ? step.amount : 0.15);
            add(id, 'scale', s, s + d / 2, cur => ({ to: vecOp(cur, cur, x => x * k) }));
            add(id, 'scale', s + d / 2, e, () => ({ to: valueAt(id, 'scale', s) }));
            break;
          }
          case 'shake':
            add(id, 'position', s, e, cur => ({ to: cur }), { wiggle: typeof step.amount === 'number' ? step.amount : 0.12 });
            break;
          case 'flip':
            add(id, 'rotation', s, e, cur => ({ to: vecOp(cur, [360, 0, 0], (x, y) => x + y) }));
            if (step.text !== undefined) add(id, 'text', s + d / 2, s + d / 2, () => ({ to: String(step.text) }));
            break;
          case 'play': {
            // The clip is posed from clipTime alone, so a step is just a ramp through it: the same
            // scrub-anywhere rule as every other property, and `repeat` replays it as a loop cycle.
            const speed = typeof step.speed === 'number' && Number.isFinite(step.speed) && step.speed !== 0 ? step.speed : 1;
            const from = typeof step.from === 'number' && Number.isFinite(step.from) ? Math.max(0, step.from) : 0;
            if (typeof step.clip === 'string' && step.clip) add(id, 'clip', s, s, () => ({ to: step.clip }));
            add(id, 'clipTime', s, e, () => ({ from, to: from + d * speed }));
            break;
          }
          case 'open': add(id, 'open', s, e, () => ({ to: 1 })); break;
          case 'close': add(id, 'open', s, e, () => ({ to: 0 })); break;
          case 'draw':
            add(id, 'visible', s, s, () => ({ to: true }));
            add(id, 'progress', s, e, () => ({ from: 0, to: 1 }));
            break;
        }
      });
    };

    // Repeats run back to back. A yoyo run returns every property the first run touched
    // to its value just before the step began.
    const runs = repeatsOf(step), iter = iterationLength(step);
    let firstRun: Op[] = [];
    for (let r = 0; r < runs; r++) {
      const offset = r * iter;
      if (step.yoyo === true && r % 2 === 1) {
        const startOf = new Map<string, number>();
        for (const op of firstRun) startOf.set(op.id, Math.min(startOf.get(op.id) ?? Infinity, op.start));
        const done = new Set<string>();
        for (const op of firstRun) {
          const key = `${op.id}.${op.prop}`;
          if (done.has(key)) continue;
          done.add(key);
          const s0 = startOf.get(op.id)!;
          add(op.id, op.prop, s0 + offset, s0 + offset + d, () => ({ to: valueAt(op.id, op.prop, s0 - 1e-6) }), { arc: op.arc });
        }
        continue;
      }
      const before = ops.length;
      expand(rs.start + offset);
      if (r === 0) firstRun = ops.slice(before);
    }
  }

  // Pass 3: in start order, each operation starts from the property's value at that moment.
  ops.sort((a, b) => a.start - b.start || a.seq - b.seq);
  for (const op of ops) {
    const spec = specs[op.id][op.prop];
    const current = valueAt(op.id, op.prop, op.start);
    const { from = current, to } = op.resolve(current);
    const seg: Segment = { start: op.start, end: op.end, from, to, ease: EASING[op.ease], interp: spec.interp, kind: spec.kind };
    if (op.arc && op.prop === 'position') seg.arc = op.arc;
    if (op.wiggle) seg.wiggle = op.wiggle;
    if (op.orbitDegrees) seg.orbit = { center: valueAt(CAMERA_ID, 'lookAt', op.start) as Vec3, degrees: op.orbitDegrees };
    trackOf(op.id, op.prop).push(seg);
  }

  const contentEnd = Math.max(0, ...steps.map(s => s.end));
  const duration = typeof doc.duration === 'number' && doc.duration > 0 ? doc.duration : round(Math.max(1, contentEnd + 1), 2);
  return { doc, duration, contentEnd, stage: stageOf(doc), order, types, parents, base, cameraBase, tracks, captions, labels: ctx.labels, steps };
}

// ---------- sample ----------

export function sample(c: Compiled, time: number): FrameState {
  const t = clamp(Number.isFinite(time) ? time : 0, 0, c.duration);
  const objects: Record<string, Props> = {};
  for (const id of c.order) {
    const props = { ...c.base[id] };
    const byProp = c.tracks.get(id);
    if (byProp) for (const [prop, track] of byProp) props[prop] = evalTrack(track, t, props[prop]);
    objects[id] = props;
  }
  const cam = { ...c.cameraBase } as Record<string, unknown>;
  const camTracks = c.tracks.get(CAMERA_ID);
  if (camTracks) for (const [prop, track] of camTracks) cam[prop] = evalTrack(track, t, cam[prop]);
  const captions = c.captions
    .filter(cap => t >= cap.start && t <= cap.end)
    .map(cap => ({ text: cap.text, style: cap.style, position: cap.position, opacity: clamp(Math.min((t - cap.start) / FADE, (cap.end - t) / FADE, 1)) }))
    .filter(cap => cap.opacity > 0 || t === c.duration);
  return { time: t, objects, camera: cam as unknown as CameraDef, captions };
}

/** The scene as defined in `objects`, before any timeline step: the "setup" pose the studio edits. */
export function sampleBase(c: Compiled): FrameState {
  const objects: Record<string, Props> = {};
  for (const id of c.order) objects[id] = { ...c.base[id] };
  return { time: 0, objects, camera: { ...c.cameraBase }, captions: [] };
}

export function outline(c: Compiled): string {
  const fmt = (n: number) => n.toFixed(2).padStart(6);
  const lines = c.steps.map(s => {
    const step = c.doc.timeline[s.index];
    const extra = `${step.stagger ? ` (stagger ${step.stagger}${step.staggerFrom ? ` from ${step.staggerFrom}` : ''})` : ''}${repeatsOf(step) > 1 ? ` ×${repeatsOf(step)}${step.yoyo ? ' yoyo' : ''}` : ''}`;
    return `${fmt(s.start)} – ${fmt(s.end)}  [${s.index}] ${s.summary}${extra}`;
  });
  return [`duration ${c.duration}s, ${c.order.length} objects, ${c.steps.length} steps`, ...lines].join('\n');
}
