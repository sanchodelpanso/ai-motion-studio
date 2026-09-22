// Sequence-only editing for an existing model. The language model may rewrite the timeline, while
// the preparation step restores the title and every object from the current scene before validation.
import type { SceneDoc } from '../engine/index.ts';
import type { ChatMessage } from './ollama.ts';
import type { GenerationTask } from './pipeline.ts';
import { qualityProblems } from './pipeline.ts';
import { GENERATION_SCHEMA, modelView } from './prompt.ts';

type Schema = Record<string, any>;

export const SEQUENCE_SYSTEM_PROMPT = `You are a 3D animation sequence editor. The model is already built and its objects are read-only. Rewrite only its timeline to satisfy the request.

Reply with one JSON object: {"timeline": [...]}. Do not return title, objects, camera or stage.

TIMELINE
- Steps run one after another unless "at" says otherwise. "at": "<" starts with the previous step; a number starts at an absolute time.
- "appear" and "disappear": target, optional style (pop, fade, rise, drop, shrink, sink) and stagger.
- "to": target, props, duration, optional ease, repeat and yoyo. Props can include position, rotation, scale, color and opacity.
- "by": target, props, duration, ease and repeat, with optional yoyo. Use it for continuous turns, travel offsets and repeated motion.
- "move": target, to [x,y,z], duration, optional arc and ease.
- "pulse" and "shake": target, optional amount and repeat.
- "wait": duration. "orbit": degrees and duration; it moves the camera and has no target.
- Use only object ids from the supplied read-only objects. A model object is one rigid mesh; animate its parent groups to travel, turn, hop, tilt, flip, squash or stretch it.
- Return the complete replacement timeline, including unchanged steps that should remain. Aim for a readable 8-15 second sequence.`;

/** A timeline-only version of either the shapes schema or the mesh schema. */
export function sequenceSchema(sceneSchema: object = GENERATION_SCHEMA) {
  const schema = structuredClone(sceneSchema) as Schema;
  return {
    type: 'object', required: ['timeline'],
    properties: { timeline: schema.properties.timeline },
  };
}

export function sequenceMessages(current: SceneDoc, prompt: string): ChatMessage[] {
  const view = modelView(current);
  return [
    { role: 'system', content: SEQUENCE_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Scene: ${current.title}\n\nRead-only objects:\n${JSON.stringify(view.objects)}\n\nCurrent sequence:\n${JSON.stringify(view.timeline)}\n\nModify the sequence: ${prompt}`,
    },
  ];
}

/**
 * Wrap an existing generation task (for example the mesh animator) in sequence-only mode. Its schema,
 * preparation and quality checks are reused, but title and objects always come from `current`.
 */
export function sequenceTask(input: { current: SceneDoc; prompt: string; base?: GenerationTask }): GenerationTask {
  const { current, prompt, base } = input;
  return {
    messages: sequenceMessages(current, prompt),
    schema: sequenceSchema(base?.schema),
    prepare(raw) {
      const reply = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
      const locked = {
        title: current.title,
        objects: structuredClone(modelView(current).objects),
        timeline: Array.isArray(reply.timeline) ? reply.timeline : [],
      };
      const prepared = base?.prepare?.(locked) ?? { raw: locked, fixes: [] };
      const triedObjects = 'objects' in reply || 'title' in reply;
      return { raw: prepared.raw, fixes: [...prepared.fixes, ...(triedObjects ? ['kept the model fixed; changed only its sequence'] : [])] };
    },
    together: base?.together,
    output(doc) { return { timeline: modelView(doc).timeline }; },
    quality: base?.quality ?? qualityProblems,
  };
}
