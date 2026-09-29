// Which part of a scene is its lighting: the stage's lighting settings, every light, the groups that hold
// nothing but lights, the steps that animate only those, and the steps that make a part glow as its light
// comes on. The lighting step (lighting.ts) writes it and
// every other step carries it over untouched, so lighting a scene and changing or animating it never undo
// each other. Nothing here imports from the rest of the generator, so the normalizer can use it too.
import { targetsOf, type SceneDoc, type SceneObject, type StageDef, type Step } from '../engine/index.ts';

/** The stage settings the lighting step writes. The floor and aspect belong to framing and are left alone. */
export const STAGE_LIGHTING = ['lighting', 'ambient', 'keyLight', 'shadowStrength', 'exposure', 'background'] as const;

type Loose = { id: string; type?: unknown; parent?: unknown };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const rawTargets = (s: Record<string, unknown>): unknown[] => {
  const t = s.target ?? s.targets;
  return Array.isArray(t) ? t : t === undefined ? [] : [t];
};

/**
 * Ids of the scene's lighting objects: every light, and every group that holds lighting and nothing else (a
 * rig that aims or swings its lights). A group with a part anywhere inside it belongs to the model, and so
 * does an empty one. Takes raw reply objects as well as normalized ones.
 */
export function lightingIds(objects: readonly unknown[]): Set<string> {
  const list = objects.filter((o): o is Loose => isObj(o) && typeof o.id === 'string');
  const children = new Map<string, Loose[]>();
  for (const o of list) {
    if (typeof o.parent !== 'string' || !o.parent) continue;
    children.set(o.parent, [...children.get(o.parent) ?? [], o]);
  }
  const memo = new Map<string, boolean>();
  const lit = (o: Loose): boolean => {
    const known = memo.get(o.id);
    if (known !== undefined) return known;
    // Settled as "not lighting" while its children are looked at, so a parent loop ends.
    memo.set(o.id, false);
    const kids = children.get(o.id) ?? [];
    const result = o.type === 'light' || (o.type === 'group' && kids.length > 0 && kids.every(lit));
    memo.set(o.id, result);
    return result;
  };
  return new Set(list.filter(lit).map(o => o.id));
}

/**
 * A `to` or `set` that changes nothing but glow: a bulb, a shade or a screen shining as its light comes on.
 * It changes how brightly a part shines, never its shape or place, so it belongs to the lighting.
 */
const isGlowStep = (step: Record<string, unknown>) => (step.do === 'to' || step.do === 'set') && isObj(step.props)
  && Object.keys(step.props).length > 0 && Object.keys(step.props).every(k => k === 'glow');

/** A step that animates lighting and nothing else. A step with no target (a wait, an orbit) is not lighting. */
export function isLightingStep(step: Step, ids: ReadonlySet<string>): boolean {
  const targets = targetsOf(step);
  return targets.length > 0 && (targets.every(t => ids.has(t)) || isGlowStep(step));
}

export interface Lighting {
  ids: Set<string>;
  stage: Partial<StageDef>;
  objects: SceneObject[];
  timeline: Step[];
}

/** A scene's lighting: what the lighting step writes, and what every other step carries over. */
export function lightingOf(doc: SceneDoc): Lighting {
  const ids = lightingIds(doc.objects);
  const stage = Object.fromEntries(STAGE_LIGHTING.flatMap(k => doc.stage?.[k] !== undefined ? [[k, doc.stage[k]]] : []));
  return { ids, stage, objects: doc.objects.filter(o => ids.has(o.id)), timeline: doc.timeline.filter(s => isLightingStep(s, ids)) };
}

/** Whether the scene has lighting of its own, beyond the default stage. */
export const isLit = (l: Lighting) => l.objects.length > 0 || Object.keys(l.stage).length > 0;

/** The scene with its lighting objects and steps taken out: what the other steps show the model. */
export function withoutLighting(doc: SceneDoc): SceneDoc {
  const { ids } = lightingOf(doc);
  if (!ids.size) return doc;
  return { ...doc, objects: doc.objects.filter(o => !ids.has(o.id)), timeline: doc.timeline.filter(s => !isLightingStep(s, ids)) };
}

/**
 * Take lighting out of raw reply steps: another step may not animate the lights, or make parts glow. A step
 * left with no target is dropped; a step with no target to begin with (a wait) is kept.
 */
export function stripLightingSteps(steps: readonly unknown[], ids: ReadonlySet<string>): { steps: unknown[]; dropped: number } {
  let dropped = 0;
  const out: unknown[] = [];
  for (const step of steps) {
    if (!isObj(step)) { out.push(step); continue; }
    if (isGlowStep(step)) { dropped++; continue; }
    const targets = rawTargets(step);
    const kept = targets.filter(t => !ids.has(String(t)));
    if (kept.length === targets.length) { out.push(step); continue; }
    if (!kept.length) { dropped++; continue; }
    const { targets: _, ...rest } = step;
    out.push({ ...rest, target: kept.length === 1 ? kept[0] : kept });
  }
  return { steps: out, dropped };
}

/**
 * Put `from`'s lights back among the objects another step wrote, which never include them. A light comes
 * back when the model group it sits in is still there; one whose group the change removed goes with it.
 * Lights the reply wrote itself are dropped: lighting is its own step.
 */
export function restoreLighting(objects: readonly unknown[], from: SceneDoc | null | undefined): { objects: unknown[]; fixes: string[] } {
  const own = objects.filter(o => !(isObj(o) && String(o.type).toLowerCase() === 'light'));
  const fixes: string[] = [];
  if (own.length < objects.length) fixes.push(`ignored ${objects.length - own.length} light(s) in the reply: the scene is lit in its own step`);
  const lit = from && lightingOf(from);
  if (!from || !lit?.objects.length) return { objects: own, fixes };
  const present = new Set(own.flatMap(o => isObj(o) && typeof o.id === 'string' ? [o.id] : []));
  const byId = new Map(from.objects.map(o => [o.id, o]));
  const survives = (o: SceneObject) => {
    if (present.has(o.id)) return false;
    for (let p = o.parent, depth = 0; p && depth < 32; p = byId.get(p)?.parent, depth++) {
      if (present.has(p)) return !lit.ids.has(p);
      if (!lit.ids.has(p)) return false;
    }
    return true;
  };
  const kept = lit.objects.filter(survives);
  const lights = (list: SceneObject[]) => list.filter(o => o.type === 'light').length;
  if (lights(kept)) fixes.push(`kept the scene's ${lights(kept)} light(s) as they are`);
  const lost = lights(lit.objects) - lights(kept);
  if (lost) fixes.push(`dropped ${lost} light(s) whose group the change removed`);
  return { objects: [...own, ...kept.map(o => structuredClone(o))], fixes };
}
