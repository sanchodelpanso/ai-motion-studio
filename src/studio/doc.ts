import { CAMERA_ID, PRIMITIVES, VERBS, propsFor, round, targetsOf, type Compiled, type SceneDoc, type SceneObject, type Step, type Vec3 } from '../engine';
import * as THREE from 'three';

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
  code: { code: 'for i = n - 1 down to index:\n  a[i + 1] = a[i]', variables: 'i = 4' },
  arrow: { from: [-1, 0, 0], to: [1, 0, 0] },
  bracket: { label: 'range', width: 3 },
  pointer: { text: 'i' },
  node: { text: 'A' },
  shape: { shape: 'box' },
  extrude: {},
  lathe: {},
  tube: {},
  mesh: {},
  bone: {},
  group: {},
};

export function uniqueId(doc: SceneDoc, base: string) {
  const taken = new Set(doc.objects.map(o => o.id));
  const stem = base.replace(/\d+$/, '') || 'obj';
  for (let i = 0; ; i++) if (!taken.has(`${stem}${i}`)) return `${stem}${i}`;
}

export function makeObject(doc: SceneDoc, type: string, position: Vec3 = [0, 0, 0]): SceneObject {
  const id = uniqueId(doc, { block: 'b', locker: 'locker', frame: 'frame', text: 'label', code: 'code', arrow: 'arrow', bracket: 'brace', pointer: 'ptr', node: 'n', shape: 'shape', extrude: 'extrude', lathe: 'lathe', tube: 'tube', mesh: 'mesh', bone: 'bone', group: 'group' }[type] ?? type);
  return { id, type, ...(PRIMITIVES[type].transform ? { position } : {}), ...structuredClone(STARTERS[type] ?? {}) } as SceneObject;
}

function mapAnchor(a: unknown, from: string, to: string | null, fallback?: Vec3): unknown {
  if (a === from) return to ?? fallback;
  if (a && typeof a === 'object' && !Array.isArray(a) && (a as { id: string }).id === from) return to ? { ...(a as object), id: to } : fallback;
  return a;
}

function remapStepRefs(step: Step, from: string, to: string | null, fallback?: Vec3) {
  if (step.to !== undefined) step.to = mapAnchor(step.to, from, to, fallback);
  const props = step.props as Record<string, unknown> | undefined;
  if (props) for (const key of ['from', 'to']) if (key in props) props[key] = mapAnchor(props[key], from, to, fallback);
}

function remapStep(step: Step, ids: Map<string, string>) {
  const mapId = (id: string) => ids.get(id) ?? id;
  if (typeof step.target === 'string') step.target = mapId(step.target);
  else if (Array.isArray(step.target)) step.target = step.target.map(mapId);
  for (const [from, to] of ids) remapStepRefs(step, from, to);
}

function localMatrix(compiled: Compiled, id: string) {
  const p = compiled.base[id] ?? {};
  const position = (p.position as Vec3 | undefined) ?? [0, 0, 0];
  const rotation = (p.rotation as Vec3 | undefined) ?? [0, 0, 0];
  const scale = (p.scale as Vec3 | undefined) ?? [1, 1, 1];
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation.map(THREE.MathUtils.degToRad) as Vec3, 'XYZ')),
    new THREE.Vector3(...scale),
  );
}

function worldMatrix(compiled: Compiled, id: string, cache = new Map<string, THREE.Matrix4>()): THREE.Matrix4 {
  const hit = cache.get(id);
  if (hit) return hit.clone();
  const local = localMatrix(compiled, id);
  const parent = compiled.parents[id];
  const world = parent ? worldMatrix(compiled, parent, cache).multiply(local) : local;
  cache.set(id, world.clone());
  return world;
}

function writeTransform(object: SceneObject, matrix: THREE.Matrix4) {
  const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
  matrix.decompose(position, rotation, scale);
  const euler = new THREE.Euler().setFromQuaternion(rotation, 'XYZ');
  object.position = roundVec(position.toArray());
  object.rotation = roundVec([euler.x, euler.y, euler.z].map(THREE.MathUtils.radToDeg));
  object.scale = roundVec(scale.toArray());
}

export function baseWorldTransform(compiled: Compiled, id: string) {
  const matrix = worldMatrix(compiled, id), position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
  matrix.decompose(position, rotation, scale);
  const euler = new THREE.Euler().setFromQuaternion(rotation, 'XYZ');
  return { position: roundVec(position.toArray()), rotation: roundVec([euler.x, euler.y, euler.z].map(THREE.MathUtils.radToDeg)), scale: roundVec(scale.toArray()) };
}

export function setObjectBaseWorldTransform(doc: SceneDoc, compiled: Compiled, id: string, prop: 'position' | 'rotation' | 'scale', value: unknown) {
  const object = doc.objects.find(item => item.id === id); if (!object) return;
  const world = baseWorldTransform(compiled, id);
  if (prop === 'position' && Array.isArray(value)) world.position = value as Vec3;
  if (prop === 'rotation' && Array.isArray(value)) world.rotation = value as Vec3;
  if (prop === 'scale') world.scale = (typeof value === 'number' ? [value, value, value] : value) as Vec3;
  const desired = new THREE.Matrix4().compose(new THREE.Vector3(...world.position), new THREE.Quaternion().setFromEuler(new THREE.Euler(...world.rotation.map(THREE.MathUtils.degToRad) as Vec3, 'XYZ')), new THREE.Vector3(...world.scale));
  const parentWorld = object.parent ? worldMatrix(compiled, object.parent) : new THREE.Matrix4();
  writeTransform(object, parentWorld.clone().invert().multiply(desired));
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
    remapStepRefs(s, from, to);
  }
}

/** Delete an object: children move up to its parent, steps drop it, arrows keep their last point. */
export function removeObject(doc: SceneDoc, id: string, compiled: Compiled) {
  const victim = doc.objects.find(o => o.id === id);
  if (!victim) return;
  const cache = new Map<string, THREE.Matrix4>();
  const victimWorld = worldMatrix(compiled, id, cache);
  const where = roundVec(new THREE.Vector3().setFromMatrixPosition(victimWorld).toArray());
  const newParentWorld = victim.parent ? worldMatrix(compiled, victim.parent, cache) : new THREE.Matrix4();
  const reparent = doc.objects.filter(o => o.parent === id).map(o => ({ object: o, world: worldMatrix(compiled, o.id, cache) }));
  doc.objects = doc.objects.filter(o => o.id !== id);
  for (const o of doc.objects) {
    if (o.parent === id) {
      const before = reparent.find(x => x.object === o)!.world;
      writeTransform(o, newParentWorld.clone().invert().multiply(before));
      if (victim.parent) o.parent = victim.parent; else delete o.parent;
    }
    if (o.type === 'arrow') { o.from = mapAnchor(o.from, id, null, where); o.to = mapAnchor(o.to, id, null, where); }
  }
  doc.timeline = doc.timeline.filter(s => {
    if (s.to === id) return false;
    if (Array.isArray(s.target)) { s.target = s.target.filter(t => t !== id); if (s.target.length === 1 && s.do !== 'swap') s.target = s.target[0]; }
    else if (s.target === id) return false;
    remapStepRefs(s, id, null, where);
    const verb = VERBS[s.do];
    const n = targetsOf(s).length;
    return !(verb?.target === 'required' && n === 0) && !(verb?.target === 'two' && n !== 2);
  });
}

/** Duplicate an object and its complete descendant hierarchy, including steps that only target that hierarchy. */
export function duplicateObject(doc: SceneDoc, id: string) {
  const src = doc.objects.find(o => o.id === id);
  if (!src) return null;
  const subtree = new Set<string>([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const object of doc.objects) if (object.parent && subtree.has(object.parent) && !subtree.has(object.id)) { subtree.add(object.id); changed = true; }
  }
  const ids = new Map<string, string>();
  for (const object of doc.objects.filter(o => subtree.has(o.id))) ids.set(object.id, uniqueId({ ...doc, objects: [...doc.objects, ...[...ids.values()].map(id => ({ id, type: 'group' }))] }, object.id));
  const copies = doc.objects.filter(o => subtree.has(o.id)).map(object => {
    const copy = structuredClone(object);
    copy.id = ids.get(object.id)!;
    if (copy.parent && ids.has(copy.parent)) copy.parent = ids.get(copy.parent);
    if (copy.type === 'arrow') {
      for (const [from, to] of ids) { copy.from = mapAnchor(copy.from, from, to); copy.to = mapAnchor(copy.to, from, to); }
    }
    if (object.id === id && Array.isArray(copy.position)) copy.position = [round((copy.position as number[])[0] + 1.2), (copy.position as number[])[1], (copy.position as number[])[2]];
    return copy;
  });
  doc.objects.splice(doc.objects.indexOf(src) + subtree.size, 0, ...copies);
  const animated = doc.timeline.filter(step => {
    const targets = targetsOf(step);
    return targets.length > 0 && targets.every(target => subtree.has(target));
  }).map(step => { const copy = structuredClone(step); remapStep(copy, ids); return copy; });
  doc.timeline.push(...animated);
  return ids.get(id)!;
}

/** Place selected objects in a new group without changing their world-space poses. */
export function groupObjects(doc: SceneDoc, compiled: Compiled, selected: string[]) {
  const ids = [...new Set(selected)].filter(id => compiled.base[id] && PRIMITIVES[compiled.types[id]]?.transform);
  const top = ids.filter(id => !ids.some(parent => {
    for (let p = compiled.parents[id]; p; p = compiled.parents[p]) if (p === parent) return true;
    return false;
  }));
  if (top.length < 1) return null;
  const cache = new Map<string, THREE.Matrix4>();
  const worlds = top.map(id => worldMatrix(compiled, id, cache));
  const center = worlds.reduce((sum, m) => sum.add(new THREE.Vector3().setFromMatrixPosition(m)), new THREE.Vector3()).multiplyScalar(1 / worlds.length);
  const commonParent = top.every(id => compiled.parents[id] === compiled.parents[top[0]]) ? compiled.parents[top[0]] : undefined;
  const parentWorld = commonParent ? worldMatrix(compiled, commonParent, cache) : new THREE.Matrix4();
  const groupWorld = new THREE.Matrix4().makeTranslation(...center.toArray());
  const group: SceneObject = { id: uniqueId(doc, 'group'), type: 'group' };
  if (commonParent) group.parent = commonParent;
  writeTransform(group, parentWorld.clone().invert().multiply(groupWorld));
  doc.objects.splice(Math.min(...top.map(id => doc.objects.findIndex(o => o.id === id))), 0, group);
  for (let i = 0; i < top.length; i++) {
    const object = doc.objects.find(o => o.id === top[i])!;
    object.parent = group.id;
    writeTransform(object, groupWorld.clone().invert().multiply(worlds[i]));
  }
  return group.id;
}

export function alignObjects(doc: SceneDoc, compiled: Compiled, selected: string[], axis: 0 | 1 | 2) {
  const objects = selected.map(id => doc.objects.find(o => o.id === id)).filter((o): o is SceneObject => !!o && !!compiled.base[o.id]?.position);
  if (objects.length < 2) return;
  const cache = new Map<string, THREE.Matrix4>();
  const points = objects.map(o => new THREE.Vector3().setFromMatrixPosition(worldMatrix(compiled, o.id, cache)));
  const target = points.reduce((sum, p) => sum + p.getComponent(axis), 0) / points.length;
  objects.forEach((object, index) => {
    const world = points[index]; world.setComponent(axis, target);
    const parentWorld = object.parent ? worldMatrix(compiled, object.parent, cache) : new THREE.Matrix4();
    const local = world.applyMatrix4(parentWorld.clone().invert());
    object.position = roundVec(local.toArray());
  });
}

export function distributeObjects(doc: SceneDoc, compiled: Compiled, selected: string[], axis: 0 | 1 | 2) {
  const objects = selected.map(id => doc.objects.find(o => o.id === id)).filter((o): o is SceneObject => !!o && !!compiled.base[o.id]?.position);
  if (objects.length < 3) return;
  const cache = new Map<string, THREE.Matrix4>();
  const entries = objects.map(object => ({ object, point: new THREE.Vector3().setFromMatrixPosition(worldMatrix(compiled, object.id, cache)) })).sort((a, b) => a.point.getComponent(axis) - b.point.getComponent(axis));
  const first = entries[0].point.getComponent(axis), last = entries.at(-1)!.point.getComponent(axis);
  entries.forEach((entry, index) => {
    entry.point.setComponent(axis, first + (last - first) * index / (entries.length - 1));
    const parentWorld = entry.object.parent ? worldMatrix(compiled, entry.object.parent, cache) : new THREE.Matrix4();
    entry.object.position = roundVec(entry.point.applyMatrix4(parentWorld.clone().invert()).toArray());
  });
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
