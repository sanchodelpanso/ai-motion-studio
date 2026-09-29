// Step 3 of the generator, and sequence-only editing for any existing scene: the language model writes or
// rewrites the timeline, while the preparation step restores the title and every object from the current
// scene before validation. The lights and the steps that animate them belong to the lighting step
// (lighting.ts): the animator never sees them, and they are put back after its timeline unchanged.
import type { SceneDoc } from '../engine/index.ts';
import { lightingOf, stripLightingSteps, withoutLighting } from './lights.ts';
import type { ChatMessage } from './ollama.ts';
import type { GenerationTask } from './pipeline.ts';
import { motionProblems } from './pipeline.ts';
import { GENERATION_SCHEMA, TIMELINE_GUIDE, modelView } from './prompt.ts';

type Schema = Record<string, any>;

export const SEQUENCE_SYSTEM_PROMPT = `You are a 3D animator and animation sequence editor. The scene is already built and its objects are read-only: you cannot add, remove, reshape or recolor them at rest. Write only its timeline, to animate it as the request asks.

Reply with one JSON object: {"timeline": [...]}. Do not return title, objects, camera or stage.

HOW TO ANIMATE
- Use only object ids from the supplied read-only objects.
- Animate groups at pivots, not loose parts: a group turns its children around its own position. To travel, move the root group. To turn a wheel, door, lid, limb or rotor, turn the group it sits in. If a part has no group at its pivot, animate the nearest group that has one rather than spinning the part around its own centre.
- A model object is one rigid mesh; animate its parent groups to travel, turn, hop, tilt, flip, squash or stretch it.
- With a current sequence, return the complete replacement timeline, including unchanged steps that should remain. With none, write the whole animation.
- "appear" and "disappear" also take style (pop, fade, rise, drop / fade, shrink, sink) and stagger. Everything is visible from the start unless its first step is "appear", so a reveal is optional.

${TIMELINE_GUIDE}

MOTION RECIPES
- Wheels: roll all wheel groups in one step: {"do": "by", "target": [the wheel groups], "props": {"rotation": [0, 0, -360]}, "duration": 1.6, "ease": "linear", "repeat": 4}. A vehicle faces +x: drive its root group along +x with "at": "<" so it moves while the wheels spin.
- Arm or leg: swing the joint group with a "by" rotation of 40-80 degrees around z (arms) or x (legs), "ease": "inOutSine", "repeat": 6, "yoyo": true.
- Door: "to" rotation [0, -100, 0] on the hinge group. Lid hinged along its back edge: "to" rotation [-100, 0, 0].
- Rotor, fan, propeller: "by" rotation [0, 0, -360] on the hub group, "ease": "linear", "repeat": 5.
- Orbit: "by" rotation [0, 360, 0] on the centre group, "ease": "linear", "repeat": 3. Give each orbit its own speed.
- Bounce or hover: "by" position [0, 1, 0], "ease": "inOutSine", "repeat": 6, "yoyo": true.`;

const SEQUENCE_CHECKLIST = 'The objects are fixed, so judge only the motion: whether the sequence clearly shows the requested motion from the camera, parts turn around their real pivots, nothing passes through the model or the floor, each beat has time to read, and the whole runs about 8-15 seconds.';

/** A timeline-only version of either the shapes schema or the mesh schema. */
export function sequenceSchema(sceneSchema: object = GENERATION_SCHEMA) {
  const schema = structuredClone(sceneSchema) as Schema;
  return {
    type: 'object', required: ['timeline'],
    properties: { timeline: schema.properties.timeline },
  };
}

export function sequenceMessages(current: SceneDoc, prompt: string, images: string[] = []): ChatMessage[] {
  const view = modelView(withoutLighting(current));
  const request = view.timeline.length
    ? `Current sequence:\n${JSON.stringify(view.timeline)}\n\nModify the sequence: ${prompt}`
    : `The scene has no animation yet.\n\nAnimate it: ${prompt}`;
  const pictures = images.length ? `\nThe ${images.length === 1 ? 'attached picture shows' : `${images.length} attached pictures show`} the poses or motion to aim for.` : '';
  return [
    { role: 'system', content: SEQUENCE_SYSTEM_PROMPT },
    { role: 'user', content: `Scene: ${current.title}\n\nRead-only objects:\n${JSON.stringify(view.objects)}\n\n${request}${pictures}`, ...(images.length ? { images } : {}) },
  ];
}

/**
 * Wrap an existing generation task (for example the mesh animator) in sequence-only mode. Its schema,
 * preparation and quality checks are reused, but title and objects always come from `current`.
 */
export function sequenceTask(input: { current: SceneDoc; prompt: string; base?: GenerationTask; images?: string[] }): GenerationTask {
  const { current, prompt, base } = input;
  const lighting = lightingOf(current);
  return {
    messages: sequenceMessages(current, prompt, input.images),
    schema: sequenceSchema(base?.schema),
    prepare(raw) {
      const reply = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
      const motion = stripLightingSteps(Array.isArray(reply.timeline) ? reply.timeline : [], lighting.ids);
      const locked = {
        title: current.title,
        ...(current.stage && { stage: structuredClone(current.stage) }),
        objects: structuredClone(modelView(current).objects),
        // The lighting steps are timed from the start of the scene, so they keep their moment wherever they sit.
        timeline: [...motion.steps, ...structuredClone(lighting.timeline)],
      };
      const prepared = base?.prepare?.(locked) ?? { raw: locked, fixes: [] };
      const triedObjects = 'objects' in reply || 'title' in reply;
      return {
        raw: prepared.raw,
        fixes: [
          ...prepared.fixes,
          ...(triedObjects ? ['kept the model fixed; changed only its sequence'] : []),
          ...(motion.dropped ? [`dropped ${motion.dropped} step(s) that animated the lighting: lights and glow belong to the lighting step`] : []),
        ],
      };
    },
    together: base?.together,
    output(doc) { return { timeline: modelView(withoutLighting(doc)).timeline }; },
    // The objects are locked, so only motion problems are worth another turn.
    quality: base?.quality ?? motionProblems,
    checklist: base?.checklist ?? SEQUENCE_CHECKLIST,
  };
}
