// Step 1 and 2 of the generator with the Shapes connector: build a still scene, then change it with
// prompts. The language model writes only title and objects; the animation and the lighting are separate
// steps (sequence.ts, lighting.ts). Changing a scene that is already animated keeps its timeline, minus the
// steps whose objects the change removed. A model file in the scene (from Blender or TRELLIS) is kept
// exactly as it is, and so are its lights and stage lighting.
import type { SceneDoc } from '../engine/index.ts';
import { restoreLighting, withoutLighting } from './lights.ts';
import type { GenerationTask } from './pipeline.ts';
import { stillProblems } from './pipeline.ts';
import { SCENE_SCHEMA, buildSceneMessages, modelView } from './prompt.ts';

type Step = SceneDoc['timeline'][number];
type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * Put the scene's model files back as they were, with any group they sit in that the reply left out. The
 * reply cannot write a model (its schema has no such type), so this is also how the model survives at all.
 */
function keepModels(objects: unknown[], current: SceneDoc): { objects: unknown[]; fixes: string[] } {
  const models = current.objects.filter(o => o.type === 'model');
  if (!models.length) return { objects, fixes: [] };
  const byId = new Map(current.objects.map(o => [o.id, o]));
  const modelIds = new Set(models.map(m => m.id));
  const out = objects.filter(o => !(isObj(o) && modelIds.has(String(o.id))));
  const have = new Set(out.flatMap(o => isObj(o) && typeof o.id === 'string' ? [o.id] : []));
  const restored: unknown[] = [];
  for (const model of models) {
    const chain: unknown[] = [];
    for (let id = model.parent, depth = 0; id && !have.has(id) && depth < 32; id = byId.get(id)?.parent, depth++) {
      const group = byId.get(id);
      if (!group) break;
      chain.unshift(structuredClone(group));
      have.add(id);
    }
    restored.push(...chain);
  }
  const fixes = [`kept the model file${models.length > 1 ? 's' : ''} ${models.map(m => `"${m.id}"`).join(', ')} as ${models.length > 1 ? 'they are' : 'it is'}`];
  if (restored.length) fixes.push(`restored ${restored.length} group(s) the model sits in`);
  return { objects: [...restored, ...out, ...models.map(m => structuredClone(m))], fixes };
}

const STILL_CHECKLIST = 'Check recognizability, proportions, connected parts, symmetry, ground contact and camera readability, and that every part that could move later sits in its own group at its pivot.';

/** Keep the steps whose targets still exist; a list keeps the targets that remain. */
function keepSteps(timeline: Step[], ids: Set<string>): { timeline: Step[]; dropped: number } {
  let dropped = 0;
  const out: Step[] = [];
  for (const step of timeline) {
    const target = step.target;
    if (target === undefined || target === 'camera') { out.push(step); continue; }
    const list = Array.isArray(target) ? target : [target];
    const kept = list.filter(t => typeof t !== 'string' || ids.has(t));
    if (!kept.length) { dropped++; continue; }
    out.push(kept.length === list.length ? step : { ...step, target: Array.isArray(target) ? kept : kept[0] });
  }
  return { timeline: out, dropped };
}

export function sceneTask(input: { prompt: string; current?: SceneDoc | null; image?: string | null; images?: string[] }): GenerationTask {
  const { current } = input;
  const timeline = current ? structuredClone(modelView(current).timeline) : [];
  return {
    messages: buildSceneMessages(input),
    schema: SCENE_SCHEMA,
    prepare(raw) {
      const reply: Raw = isObj(raw) ? { ...raw } : {};
      const fixes: string[] = [];
      let objects: unknown[] = Array.isArray(reply.objects) ? reply.objects : [];
      if (current) {
        const kept = keepModels(objects, current);
        objects = kept.objects;
        fixes.push(...kept.fixes);
      }
      const lit = restoreLighting(objects, current);
      reply.objects = lit.objects;
      fixes.push(...lit.fixes);
      // The stage is lit in the lighting step too: a change keeps it, and a new scene starts from the default.
      if (current?.stage) reply.stage = structuredClone(current.stage);
      else delete reply.stage;
      const wrote = Array.isArray(reply.timeline) && reply.timeline.length > 0;
      if (!timeline.length) {
        if (wrote) fixes.push('dropped the reply\'s animation; the scene stays still until you animate it');
        return { raw: { ...reply, timeline: [] }, fixes };
      }
      const ids = new Set(lit.objects.flatMap(o => o && typeof o === 'object' && typeof (o as { id?: unknown }).id === 'string' ? [(o as { id: string }).id] : []));
      const kept = keepSteps(timeline, ids);
      if (wrote) fixes.push('kept the existing animation; changed only the scene');
      if (kept.dropped) fixes.push(`dropped ${kept.dropped} animation step(s) whose objects the change removed`);
      return { raw: { ...reply, timeline: kept.timeline }, fixes };
    },
    // A kept timeline was timed on purpose; a still scene has nothing to time.
    together: false,
    output(doc) { const view = modelView(withoutLighting(doc)); return { title: view.title, objects: view.objects }; },
    quality: stillProblems,
    checklist: STILL_CHECKLIST,
  };
}
