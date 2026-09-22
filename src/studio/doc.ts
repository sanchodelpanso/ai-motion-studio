import { CAMERA_ID, PRIMITIVES, VERBS, propsFor, round, targetsOf, type Compiled, type SceneDoc, type SceneObject, type Step, type Vec3 } from '../engine';

export const KEY_DURATION = 0.6;

export function newScene(title: string): SceneDoc {
  return {
    version: 1,
    title,
    camera: { position: [0, 2.2, 11], lookAt: [0, 0.2, 0], fov: 34 },
    stage: { floorY: -0.6 },
    objects: [
      { id: 'b0', type: 'block', text: '7', position: [-1.1, 0, 0], label: '0' },
      { id: 'b1', type: 'block', text: '42', position: [0, 0, 0], label: '1' },
      { id: 'b2', type: 'block', text: '3', position: [1.1, 0, 0], label: '2' },
    ],
    timeline: [
      { do: 'appear', target: ['b0', 'b1', 'b2'], stagger: 0.1 },
      { do: 'highlight', target: 'b1', hold: 0.8 },
    ],
  };
}

const STARTERS: Record<string, Record<string, unknown>> = {
  block: { text: '0' },
  locker: { number: '00', contents: '42' },
  frame: { label: 'MEMORY BLOCK', size: [6, 2] },
  text: { text: 'Label', size: 0.4 },
  arrow: { from: [-1, 0, 0], to: [1, 0, 0] },
  bracket: { label: 'range', width: 3 },
  pointer: { text: 'i' },
  node: { text: 'A' },
  shape: { shape: 'box' },
  group: {},
};

export function uniqueId(doc: SceneDoc, base: string) {
  const taken = new Set(doc.objects.map(o => o.id));
  const stem = base.replace(/\d+$/, '') || 'obj';
  for (let i = 0; ; i++) if (!taken.has(`${stem}${i}`)) return `${stem}${i}`;
}

export function makeObject(doc: SceneDoc, type: string, position: Vec3 = [0, 0, 0]): SceneObject {
  const id = uniqueId(doc, { block: 'b', locker: 'locker', frame: 'frame', text: 'label', arrow: 'arrow', bracket: 'brace', pointer: 'ptr', node: 'n', shape: 'shape', group: 'group' }[type] ?? type);
  return { id, type, ...(PRIMITIVES[type].transform ? { position } : {}), ...structuredClone(STARTERS[type] ?? {}) } as SceneObject;
}

function mapAnchor(a: unknown, from: string, to: string | null, fallback?: Vec3): unknown {
  if (a === from) return to ?? fallback;
  if (a && typeof a === 'object' && !Array.isArray(a) && (a as { id: string }).id === from) return to ? { ...(a as object), id: to } : fallback;
  return a;
}

/** Rename an object and every reference to it. */
export function renameObject(doc: SceneDoc, from: string, to: string) {
  for (const o of doc.objects) {
    if (o.id === from) o.id = to;
    if (o.parent === from) o.parent = to;
    if (o.type === 'arrow') { o.from = mapAnchor(o.from, from, to); o.to = mapAnchor(o.to, from, to); }
  }
  for (const s of doc.timeline) {
    if (s.target === from) s.target = to;
    else if (Array.isArray(s.target)) s.target = s.target.map(t => t === from ? to : t);
    if (s.to === from) s.to = to;
    const props = s.props as Record<string, unknown> | undefined;
    if (props) for (const k of ['from', 'to']) if (k in props) props[k] = mapAnchor(props[k], from, to);
  }
}

/** Delete an object: children move up to its parent, steps drop it, arrows keep their last point. */
export function removeObject(doc: SceneDoc, id: string, compiled: Compiled) {
  const victim = doc.objects.find(o => o.id === id);
  if (!victim) return;
  const where = (compiled.base[id]?.position as Vec3 | undefined) ?? [0, 0, 0];
  doc.objects = doc.objects.filter(o => o.id !== id);
  for (const o of doc.objects) {
    if (o.parent === id) { if (victim.parent) o.parent = victim.parent; else delete o.parent; }
    if (o.type === 'arrow') { o.from = mapAnchor(o.from, id, null, where); o.to = mapAnchor(o.to, id, null, where); }
  }
  doc.timeline = doc.timeline.filter(s => {
    if (s.to === id) return false;
    if (Array.isArray(s.target)) { s.target = s.target.filter(t => t !== id); if (s.target.length === 1 && s.do !== 'swap') s.target = s.target[0]; }
    else if (s.target === id) return false;
    const verb = VERBS[s.do];
    const n = targetsOf(s).length;
    return !(verb?.target === 'required' && n === 0) && !(verb?.target === 'two' && n !== 2);
  });
}

export function duplicateObject(doc: SceneDoc, id: string) {
  const src = doc.objects.find(o => o.id === id);
  if (!src) return null;
  const copy = structuredClone(src);
  copy.id = uniqueId(doc, id);
  if (Array.isArray(copy.position)) copy.position = [round((copy.position as number[])[0] + 1.2), (copy.position as number[])[1], (copy.position as number[])[2]];
  doc.objects.splice(doc.objects.indexOf(src) + 1, 0, copy);
  return copy.id;
}

/**
 * Animate mode: record `props` so they are reached at time `t`. Reuses a keyframe that already ends
 * at `t` for this target, else appends a `to` (or `set` for instant props) that ends at `t`.
 */
export function upsertKeyframe(doc: SceneDoc, compiled: Compiled, target: string, props: Record<string, unknown>, t: number): number {
  const specs = target === CAMERA_ID ? null : propsFor(compiled.types[target]);
  const instant = !!specs && Object.keys(props).every(k => specs[k]?.interp === 'step');
  const existing = compiled.steps.find(s => (s.verb === 'to' || s.verb === 'set') && Math.abs(s.end - t) < 1e-3 && targetsOf(doc.timeline[s.index]).length === 1 && targetsOf(doc.timeline[s.index])[0] === target);
  if (existing) {
    const step = doc.timeline[existing.index];
    step.props = { ...(step.props as object), ...props };
    return existing.index;
  }
  const duration = round(Math.min(KEY_DURATION, t), 2);
  const step: Step = instant || duration < 0.05
    ? { do: 'set', target, at: round(t, 2), props }
    : { do: 'to', target, at: round(t - duration, 2), duration, props };
  doc.timeline.push(step);
  return doc.timeline.length - 1;
}

export const roundVec = (v: number[], digits = 3) => v.map(x => round(x, digits)) as Vec3;
