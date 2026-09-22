import { EASES, PRIMITIVES, type SceneDoc } from '../engine/index.ts';
import type { ChatMessage } from './ollama.ts';

export const SHAPES = PRIMITIVES.shape.props.shape.options as readonly string[];
export const GEN_VERBS = ['appear', 'disappear', 'to', 'by', 'move', 'pulse', 'shake', 'wait', 'orbit'] as const;

const vec3 = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 };
const target = { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' }, minItems: 1 }] };
const at = { anyOf: [{ type: 'number' }, { type: 'string' }] };
const props = { type: 'object', properties: { position: vec3, rotation: vec3, scale: { type: 'number' }, color: { type: 'string' }, opacity: { type: 'number' } } };
const step = (verb: string, required: Record<string, unknown>, optional: Record<string, unknown> = {}) => ({
  type: 'object',
  required: ['do', ...Object.keys(required)],
  properties: { do: { const: verb }, ...required, ...optional },
});

/**
 * Output schema for Ollama's constrained decoding: a scene restricted to shapes, groups and motion.
 * One branch per object type and per verb, so each step carries only its own fields, and fields a
 * small model tends to skip (sizes, colors, durations, repeat) are required.
 */
export const GENERATION_SCHEMA = {
  type: 'object',
  required: ['title', 'objects', 'timeline'],
  properties: {
    title: { type: 'string' },
    objects: {
      type: 'array',
      minItems: 1,
      items: {
        anyOf: [
          { type: 'object', required: ['id', 'type', 'parent', 'position'], properties: { id: { type: 'string' }, type: { const: 'group' }, parent: { type: 'string' }, position: vec3, rotation: vec3 } },
          {
            type: 'object',
            required: ['id', 'type', 'parent', 'shape', 'size', 'position', 'color'],
            properties: {
              id: { type: 'string' }, type: { const: 'shape' }, parent: { type: 'string' }, shape: { enum: SHAPES }, size: vec3, position: vec3, color: { type: 'string' },
              rotation: vec3, roughness: { type: 'number' }, metalness: { type: 'number' },
            },
          },
        ],
      },
    },
    timeline: {
      type: 'array',
      minItems: 2,
      items: {
        anyOf: [
          step('appear', { target }, { style: { enum: ['pop', 'fade', 'rise', 'drop'] }, stagger: { type: 'number' }, at }),
          step('by', { target, props, duration: { type: 'number' }, ease: { enum: EASES }, repeat: { type: 'integer' } }, { yoyo: { type: 'boolean' }, at }),
          step('to', { target, props, duration: { type: 'number' } }, { ease: { enum: EASES }, repeat: { type: 'integer' }, yoyo: { type: 'boolean' }, at }),
          step('move', { target, to: vec3, duration: { type: 'number' } }, { arc: { type: 'number' }, ease: { enum: EASES }, at }),
          step('pulse', { target }, { amount: { type: 'number' }, repeat: { type: 'integer' }, at }),
          step('shake', { target }, { amount: { type: 'number' }, at }),
          step('disappear', { target }, { style: { enum: ['fade', 'shrink', 'sink'] }, at }),
          step('wait', { duration: { type: 'number' } }),
          step('orbit', { degrees: { type: 'number' }, duration: { type: 'number' } }, { at }),
        ],
      },
    },
  },
};

const EXAMPLE = {
  title: 'Windmill',
  objects: [
    { id: 'windmill', type: 'group', parent: '', position: [0, 0, 0] },
    { id: 'base', type: 'shape', parent: 'windmill', shape: 'cylinder', size: [1.8, 0.3, 1.8], position: [0, 0.15, 0], color: '#8a7f72' },
    { id: 'tower', type: 'shape', parent: 'windmill', shape: 'cylinder', size: [1, 4, 1], position: [0, 2.3, 0], color: '#e8dcc8', roughness: 0.8 },
    { id: 'roof', type: 'shape', parent: 'windmill', shape: 'cone', size: [1.3, 0.9, 1.3], position: [0, 4.75, 0], color: '#b5533c' },
    { id: 'rotor', type: 'group', parent: 'windmill', position: [0, 4, 0.6] },
    { id: 'hub', type: 'shape', parent: 'rotor', shape: 'cylinder', size: [0.35, 0.3, 0.35], rotation: [90, 0, 0], color: '#3a3f47', metalness: 0.5 },
    { id: 'blade_up', type: 'shape', parent: 'rotor', shape: 'box', size: [0.35, 2, 0.06], position: [0, 1.1, 0], color: '#f2efe8' },
    { id: 'blade_right', type: 'shape', parent: 'rotor', shape: 'box', size: [0.35, 2, 0.06], position: [1.1, 0, 0], rotation: [0, 0, 90], color: '#f2efe8' },
    { id: 'blade_down', type: 'shape', parent: 'rotor', shape: 'box', size: [0.35, 2, 0.06], position: [0, -1.1, 0], color: '#f2efe8' },
    { id: 'blade_left', type: 'shape', parent: 'rotor', shape: 'box', size: [0.35, 2, 0.06], position: [-1.1, 0, 0], rotation: [0, 0, 90], color: '#f2efe8' },
  ],
  timeline: [
    { do: 'appear', target: ['base', 'tower', 'roof'], style: 'rise', stagger: 0.15 },
    { do: 'appear', target: 'rotor', style: 'pop' },
    { do: 'by', target: 'rotor', props: { rotation: [0, 0, -360] }, duration: 2, ease: 'linear', repeat: 5 },
    { do: 'orbit', degrees: 60, duration: 10, at: '<' },
  ],
};

export const SYSTEM_PROMPT = `You are a 3D modeler and animator. You build a model out of simple shapes, then animate it. Reply with one JSON object: {"title", "objects", "timeline"}.

WORLD
- y is up. The ground is y = 0. 1 unit is about 1 meter. Center the model on x = 0, z = 0 and rest it on the ground.
- The viewer looks from the front (+z) and slightly above, so put the most important side of the model toward +z.

OBJECTS
- shape: {"id", "type": "shape", "parent", "shape": one of ${SHAPES.join(', ')}, "size": [x, y, z], "position": [x, y, z], "rotation": [x°, y°, z°], "color": "#rrggbb", "roughness": 0-1, "metalness": 0-1}
  - A shape is centered on its position. To rest a box of height 2 on the ground, use position y = 1.
  - cylinder, capsule and cone stand upright along y, with size [diameter, height, diameter]; the cone's tip points up.
  - sphere: size [d, d, d]. torus: a ring facing +z (rotation [90, 0, 0] lays it flat). plane: a flat sheet facing +z.
- group: {"id", "type": "group", "parent", "position", "rotation"}. An invisible pivot. Children name it as "parent". Their position and rotation are relative to it, and they turn around the group's position.
- "parent" is the id of the group the object sits in, or "" only for the one root group.

HOW TO MODEL
1. Break the object into 6-40 parts and give each a descriptive id (wheel_front_left, arm_upper).
2. Put the whole model in one root group (e.g. "car" at [0, 0, 0], parent ""). Every other object has a parent: the root or a sub-group. To travel, move the root group, never loose parts.
3. Parts that move together share a group placed exactly at the pivot (hub, axle, hinge, shoulder). Animate the group, not its parts.
4. Parts touch or overlap a little so the model looks solid. Check each position against its parent's size.
5. Use 3-5 different colors that fit the object: body, accents, dark details. Metal: metalness 0.7, roughness 0.3. Wood or stone: roughness 0.8.

PART RECIPES
- Vehicle: faces +x and drives along +x, so the viewer sees its side. Its axles run along z. Each wheel is a group ("wheel_fl") at the axle end, holding a cylinder with rotation [90, 0, 0] and size [d, width, d]. Roll all wheels in one step: {"do": "by", "target": [the 4 wheel groups], "props": {"rotation": [0, 0, -360]}, "ease": "linear", "repeat": 4}.
- Arm or leg: group at the joint (shoulder, hip); the limb hangs down inside it at [0, -length/2, 0]. Wave or swing with a "by" rotation of 40-80 degrees around z (arms) or x (legs), "ease": "inOutSine", "repeat": 6, "yoyo": true.
- Door or lid: group at the hinge edge; the panel sits beside it at [width/2, 0, 0]. Open with "to" rotation [0, -100, 0].
- Rotor, fan, propeller: group at the hub facing the viewer; blades inside, rotated around z. Spin the group with "by" rotation [0, 0, -360], "ease": "linear", "repeat": 5.
- Orbit: group at the center with the orbiting body inside at [radius, 0, 0]. Spin the group with "by" rotation [0, 360, 0], "ease": "linear", "repeat": 3. Give each orbit its own speed.
- Bounce or hover: "by" position [0, 1, 0], "ease": "inOutSine", "repeat": 6, "yoyo": true.

TIMELINE (steps run one after another; "at": "<" starts a step together with the previous one; "at": number = seconds from the start)
- {"do": "appear", "target": id or [ids], "style": "pop|fade|rise|drop", "stagger": 0.1}. An object whose first step is appear starts hidden.
- {"do": "by", "target", "props": {"rotation": [x, y, z]} or {"position": [dx, dy, dz]}, "duration", "ease", "repeat"}: change by an amount. "repeat" runs it again (1 = once); "yoyo": true alternates there and back.
- {"do": "to", "target", "props": {"position", "rotation", "scale", "color", "opacity"}, "duration"}: animate to exact values.
- {"do": "move", "target", "to": [x, y, z], "duration", "arc": 1}: travel to a point, with an optional hop.
- {"do": "pulse" | "shake", "target"}, {"do": "disappear", "target", "style"}, {"do": "wait", "duration"}.
- {"do": "orbit", "degrees": 90, "duration": 6}: the camera circles the model. It has no target.
- Continuous motion is ONE step with "repeat", not many copies. Identical motions share one step with a target list (all four wheels). Different motions at the same time: the later step gets "at": "<" (the car moves while its wheels spin).
- Plan about 8-15 seconds in total: a short reveal (1-2 s), then the main motion with durations of 1-3 s and repeats.

EXAMPLE for "a windmill whose blades turn":
${JSON.stringify(EXAMPLE)}`;

export interface BuildInput {
  prompt: string;
  /** The scene to change instead of starting over. */
  current?: SceneDoc | null;
  /** Base64 reference image for vision models. */
  image?: string | null;
}

/** The part of a scene the model writes. Camera and stage, including camera-follow steps, are computed afterwards. */
export function modelView(doc: SceneDoc) {
  return { title: doc.title, objects: doc.objects, timeline: doc.timeline.filter(s => s.target !== 'camera' && s.do !== 'camera') };
}

export function buildMessages({ prompt, current, image }: BuildInput): ChatMessage[] {
  const text = current
    ? `Here is the current scene:\n${JSON.stringify(modelView(current))}\n\nChange it: ${prompt}\nKeep everything else the same and return the complete updated scene.`
    : `Build this 3D model and animate it: ${prompt}${image ? '\nUse the attached image as the reference for the parts, proportions and colors.' : ''}`;
  return [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: text, ...(image ? { images: [image] } : {}) }];
}

export function repairMessages(previous: ChatMessage[], output: string, problems: string[]): ChatMessage[] {
  return [
    ...previous,
    { role: 'assistant', content: output },
    { role: 'user', content: `That scene has problems:\n${problems.map(p => `- ${p}`).join('\n')}\nFix them and return the complete corrected JSON.` },
  ];
}
