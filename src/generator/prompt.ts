import { EASES, PRIMITIVES, type SceneDoc } from '../engine/index.ts';
import { withoutLighting } from './lights.ts';
import type { ChatMessage } from './ollama.ts';

export const SHAPES = PRIMITIVES.shape.props.shape.options as readonly string[];
export const GEN_VERBS = ['appear', 'disappear', 'to', 'by', 'move', 'pulse', 'shake', 'wait', 'orbit'] as const;

const vec3 = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 };
const vec2 = { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 };
// These match the engine's own limits in registry.ts. They used to be a quarter to an eighth of them,
// so the renderer could draw detail the model was never allowed to write.
const path2 = { type: 'array', items: vec2, minItems: 2, maxItems: 128 };
const outline2 = { type: 'array', items: vec2, minItems: 3, maxItems: 128 };
const path3 = { type: 'array', items: vec3, minItems: 2, maxItems: 128 };
const vertices = { type: 'array', items: vec3, minItems: 3, maxItems: 512 };
const scale = { anyOf: [{ type: 'number' }, vec3] };
const target = { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' }, minItems: 1 }] };
const at = { anyOf: [{ type: 'number' }, { type: 'string' }] };
const props = {
  type: 'object',
  properties: {
    position: vec3, rotation: vec3, scale, color: { type: 'string' }, opacity: { type: 'number' },
    points: outline2, profile: path2, path: path3, vertices,
  },
};
const step = (verb: string, required: Record<string, unknown>, optional: Record<string, unknown> = {}) => ({
  type: 'object',
  required: ['do', ...Object.keys(required)],
  properties: { do: { const: verb }, ...required, ...optional },
});

/**
 * Provider-neutral output schema. The same modeling vocabulary is sent to Ollama, Claude and Codex;
 * Ollama uses it for constrained decoding and the CLI providers receive it as a structured contract.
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
          { type: 'object', required: ['id', 'type', 'parent', 'position'], properties: { id: { type: 'string' }, type: { const: 'group' }, parent: { type: 'string' }, position: vec3, rotation: vec3, scale } },
          {
            type: 'object',
            required: ['id', 'type', 'parent', 'shape', 'size', 'position', 'color'],
            properties: {
              id: { type: 'string' }, type: { const: 'shape' }, parent: { type: 'string' }, shape: { enum: SHAPES }, size: vec3, position: vec3, color: { type: 'string' },
              rotation: vec3, scale, roughness: { type: 'number' }, metalness: { type: 'number' }, roundness: { type: 'number' }, innerRadius: { type: 'number' }, tubeRadius: { type: 'number' }, detail: { type: 'integer' },
              wireframe: { type: 'boolean' }, flatShading: { type: 'boolean' }, doubleSided: { type: 'boolean' }, glow: { type: 'number' }, skin: { type: 'array', items: { type: 'string' } },
            },
          },
          {
            type: 'object', required: ['id', 'type', 'parent', 'points', 'depth', 'position', 'color'],
            properties: {
              id: { type: 'string' }, type: { const: 'extrude' }, parent: { type: 'string' }, points: outline2,
              holes: { type: 'array', items: outline2, maxItems: 16 }, depth: { type: 'number' }, bevel: { type: 'number' }, bevelSegments: { type: 'integer' }, smooth: { type: 'boolean' }, curveSegments: { type: 'integer' },
              position: vec3, rotation: vec3, scale, color: { type: 'string' }, roughness: { type: 'number' }, metalness: { type: 'number' }, flatShading: { type: 'boolean' }, doubleSided: { type: 'boolean' }, glow: { type: 'number' }, skin: { type: 'array', items: { type: 'string' } },
            },
          },
          {
            type: 'object', required: ['id', 'type', 'parent', 'profile', 'position', 'color'],
            properties: {
              id: { type: 'string' }, type: { const: 'lathe' }, parent: { type: 'string' }, profile: path2,
              segments: { type: 'integer' }, sweep: { type: 'number' }, smooth: { type: 'boolean' }, curveSegments: { type: 'integer' },
              position: vec3, rotation: vec3, scale, color: { type: 'string' }, roughness: { type: 'number' }, metalness: { type: 'number' }, flatShading: { type: 'boolean' }, doubleSided: { type: 'boolean' }, glow: { type: 'number' }, skin: { type: 'array', items: { type: 'string' } },
            },
          },
          {
            type: 'object', required: ['id', 'type', 'parent', 'path', 'radius', 'position', 'color'],
            properties: {
              id: { type: 'string' }, type: { const: 'tube' }, parent: { type: 'string' }, path: path3, radius: { type: 'number' },
              segments: { type: 'integer' }, radialSegments: { type: 'integer' }, closed: { type: 'boolean' }, caps: { enum: ['flat', 'round', 'none'] },
              position: vec3, rotation: vec3, scale, color: { type: 'string' }, roughness: { type: 'number' }, metalness: { type: 'number' }, flatShading: { type: 'boolean' }, doubleSided: { type: 'boolean' }, glow: { type: 'number' }, skin: { type: 'array', items: { type: 'string' } },
            },
          },
          {
            type: 'object', required: ['id', 'type', 'parent', 'vertices', 'faces', 'position', 'color'],
            properties: {
              id: { type: 'string' }, type: { const: 'mesh' }, parent: { type: 'string' },
              vertices,
              faces: { type: 'array', items: { type: 'array', items: { type: 'integer' }, minItems: 3, maxItems: 32 }, minItems: 1, maxItems: 1024 },
              position: vec3, rotation: vec3, scale, color: { type: 'string' }, roughness: { type: 'number' }, metalness: { type: 'number' }, flatShading: { type: 'boolean' }, doubleSided: { type: 'boolean' }, glow: { type: 'number' }, skin: { type: 'array', items: { type: 'string' } },
            },
          },
          {
            type: 'object', required: ['id', 'type', 'parent', 'position'],
            properties: { id: { type: 'string' }, type: { const: 'bone' }, parent: { type: 'string' }, position: vec3, rotation: vec3, scale, length: { type: 'number' } },
          },
          {
            type: 'object', required: ['id', 'type', 'parent', 'kind', 'position', 'color', 'intensity'],
            properties: {
              id: { type: 'string' }, type: { const: 'light' }, parent: { type: 'string' }, kind: { enum: ['point', 'spot', 'directional'] },
              position: vec3, rotation: vec3, color: { type: 'string' }, intensity: { type: 'number' },
              distance: { type: 'number' }, angle: { type: 'number' }, penumbra: { type: 'number' }, castShadow: { type: 'boolean' },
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

// One tyre and one rim, shared by the four wheels of the example below.
const TYRE = [[0, -0.17], [0.32, -0.17], [0.48, -0.13], [0.52, -0.05], [0.52, 0.05], [0.48, 0.13], [0.36, 0.17], [0.3, 0.13], [0, 0.13]];
const RIM = [[0, 0.08], [0.28, 0.08], [0.32, 0.14], [0.32, 0.16], [0, 0.16]];
const wheel = (id: string, x: number, z: number) => [
  { id, type: 'group', parent: 'jeep', position: [x, 0.52, z] },
  { id: `tyre_${id}`, type: 'lathe', parent: id, profile: TYRE, rotation: [z > 0 ? 90 : -90, 0, 0], position: [0, 0, 0], color: '#23272e', roughness: 0.85 },
  { id: `rim_${id}`, type: 'lathe', parent: id, profile: RIM, rotation: [z > 0 ? 90 : -90, 0, 0], position: [0, 0, 0], color: '#98a1ae', metalness: 0.55 },
];

/**
 * The worked example. It is deliberately not built from boxes: the body is one extruded silhouette
 * whose outline carries the hood, cowl, beltline and both wheel arches, the tyres and lamps are lathed,
 * and the bumper is a swept tube. A model copies the example far more readily than it follows prose,
 * and an all-`shape` example is what taught every generated model to be a stack of blocks.
 */
export const EXAMPLE = {
  title: 'Jeep',
  objects: [
    { id: 'jeep', type: 'group', parent: '', position: [0, 0, 0] },
    {
      id: 'body', type: 'extrude', parent: 'jeep', depth: 1.72, bevel: 0.07, position: [0, 0, 0], color: '#c62f2a', roughness: 0.5,
      points: [[-2, 0.42], [-1.84, 0.42], [-1.78, 0.84], [-1.5, 1.04], [-1.18, 1.08], [-0.86, 1.04], [-0.58, 0.84], [-0.52, 0.42], [0.52, 0.42], [0.58, 0.84], [0.86, 1.04], [1.2, 1.08], [1.54, 1.04], [1.82, 0.84], [1.88, 0.42], [2.06, 0.44], [2.18, 0.64], [2.18, 1.34], [0.7, 1.38], [0.62, 1.72], [-1.52, 1.74], [-2, 1.54]],
    },
    { id: 'roof', type: 'shape', parent: 'jeep', shape: 'roundedBox', size: [2.16, 0.14, 1.78], position: [-0.48, 2.12, 0], color: '#ece6d6' },
    { id: 'windscreen', type: 'shape', parent: 'jeep', shape: 'roundedBox', size: [0.07, 0.5, 1.58], position: [0.52, 1.89, 0], rotation: [0, 0, -29], color: '#a9d4e8' },
    { id: 'window_left', type: 'shape', parent: 'jeep', shape: 'roundedBox', size: [1.86, 0.4, 0.06], position: [-0.56, 1.88, 0.86], color: '#a9d4e8' },
    { id: 'window_right', type: 'shape', parent: 'jeep', shape: 'roundedBox', size: [1.86, 0.4, 0.06], position: [-0.56, 1.88, -0.86], color: '#a9d4e8' },
    { id: 'grille', type: 'shape', parent: 'jeep', shape: 'roundedBox', size: [0.1, 0.44, 0.74], position: [2.2, 1, 0], color: '#1d2128' },
    { id: 'light_left', type: 'lathe', parent: 'jeep', profile: [[0, -0.06], [0.14, -0.06], [0.15, 0.02], [0.12, 0.06], [0, 0.06]], rotation: [0, 0, -90], position: [2.18, 1.02, 0.62], color: '#f2ead0' },
    { id: 'light_right', type: 'lathe', parent: 'jeep', profile: [[0, -0.06], [0.14, -0.06], [0.15, 0.02], [0.12, 0.06], [0, 0.06]], rotation: [0, 0, -90], position: [2.18, 1.02, -0.62], color: '#f2ead0' },
    { id: 'bumper', type: 'tube', parent: 'jeep', path: [[0, 0, -1], [0.06, -0.03, 0], [0, 0, 1]], radius: 0.1, caps: 'round', position: [2.2, 0.62, 0], color: '#1d2128' },
    ...wheel('wheel_fl', 1.2, 0.94), ...wheel('wheel_fr', 1.2, -0.94), ...wheel('wheel_rl', -1.18, 0.94), ...wheel('wheel_rr', -1.18, -0.94),
  ],
  timeline: [
    { do: 'appear', target: ['body', 'roof', 'windscreen', 'window_left', 'window_right', 'grille', 'light_left', 'light_right', 'bumper'], style: 'rise', stagger: 0.08 },
    { do: 'appear', target: ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'], style: 'pop', stagger: 0.06 },
    { do: 'by', target: ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'], props: { rotation: [0, 0, -360] }, duration: 1.6, ease: 'linear', repeat: 5 },
    { do: 'by', target: 'jeep', props: { position: [3.2, 0, 0] }, duration: 8, ease: 'inOutSine', at: '<' },
  ],
};

const WORLD = `WORLD
- y is up. The ground is y = 0. 1 unit is about 1 meter. Center the model on x = 0, z = 0 and rest it on the ground.
- The viewer looks from the front (+z) and slightly above, so put the most important side of the model toward +z.`;

const LIGHT_OBJECT = `- light: {"id", "type":"light", "parent", "kind":"point|spot|directional", "position", "rotation", "color", "intensity"}. An extra light on top of the stage lighting. It shines along its own -y, so rotate it to aim. point and spot fall off with distance and want intensity 8-60 a few units away; directional does not fall off and wants 0.5-4. Optional "distance", "angle" (spot cone half-angle in degrees), "penumbra", "castShadow". A light is invisible itself: pair it with a shape that has "glow" when the source should be seen.`;

const OBJECTS = `OBJECTS
- shape: {"id", "type": "shape", "parent", "shape": one of ${SHAPES.join(', ')}, "size": [x, y, z], "position": [x, y, z], "rotation": [x°, y°, z°], "color": "#rrggbb", "roughness": 0-1, "metalness": 0-1}
  - A shape is centered on its position. To rest a box of height 2 on the ground, use position y = 1.
  - cylinder, capsule and cone stand upright along y, with size [diameter, height, diameter]; the cone's tip points up.
  - sphere: size [d, d, d]. torus: a ring facing +z (rotation [90, 0, 0] lays it flat). plane: a flat sheet facing +z.
- group: {"id", "type": "group", "parent", "position", "rotation"}. An invisible pivot. Children name it as "parent". Their position and rotation are relative to it, and they turn around the group's position.
- extrude: {"id", "type":"extrude", "parent", "points":[[x,y],...], "depth", "position", "rotation", "color"}. Draw a closed 2D outline in local XY and give it thickness along local z. Up to 128 points, so draw the real silhouette, not a rectangle: a car body whose outline carries the hood, the cowl, the beltline and both wheel arches is ONE part, and it reads far better than six boxes stacked into the same shape. Optional "holes" (up to 16 cut-outs), "bevel" to round the edges, "smooth" to curve through the points.
- lathe: {"id", "type":"lathe", "parent", "profile":[[radius,y],...], "position", "color"}. Spin a side profile around y, up to 128 points. Use for tyres, wheels, bottles, bowls, cups, columns, knobs, lamps, nozzles and domes. A tyre profile with a shoulder and a recessed rim beats a plain cylinder every time. Start/end radius 0 for a closed solid; radius > 0 leaves an opening. Rotate [90,0,0] to lay the disc on the z axis (a road wheel).
- tube: {"id", "type":"tube", "parent", "path":[[x,y,z],...], "radius", "position", "color"}. Sweep a round tube through up to 128 path points. Use for bumpers, roll bars, pipes, cables, handles, railings, branches, tails and curved limbs. Optional "closed" and "caps":"flat|round|none".
- mesh: {"id", "type":"mesh", "parent", "vertices":[[x,y,z],...], "faces":[[indices...],...], "position", "color"}. Up to 512 vertices and 1024 faces of 3-32 zero-based indices. For an irregular faceted form the other types cannot express: crystals, rocks, angular shells. Winding is repaired for you.
${LIGHT_OBJECT}
- bone: {"id", "type":"bone", "parent", "position", "rotation", "length"}. Invisible joint. Chain bones and put their ids in a part's "skin" array; animate the bones to bend a tube, extrude, lathe, mesh or shape.
- "parent" is the id of the group the object sits in, or "" only for the one root group.`;

const LIGHTS_ITEM = '6. The stage is already lit, so most models need no light of their own. Add one only when the subject has a source that should read - a lamp, a headlight, a screen, a fire - or when one part must be picked out. Two or three are plenty; past that they wash each other out.';

const HOW_TO_MODEL = `HOW TO MODEL
1. Break the object into 8-40 meaningful parts and give each a descriptive id (wheel_front_left, arm_upper). Include defining details that make the requested subject recognizable, not just a generic body.
2. Put the whole model in one root group (e.g. "car" at [0, 0, 0], parent ""). Every other object has a parent: the root or a sub-group. To travel, move the root group, never loose parts.
3. Parts that move together share a group placed exactly at the pivot (hub, axle, hinge, shoulder). Animate the group, not its parts.
4. Parts touch or overlap a little so the model looks solid. Check each position against its parent's size.
5. Use 3-5 different colors that fit the object: body, accents, dark details. Metal: metalness 0.7, roughness 0.3. Wood or stone: roughness 0.8.
${LIGHTS_ITEM}
7. Choose the geometry that states the form, not the one that is quickest to type. Reach for extrude, lathe and tube first and fall back to shape: a silhouette with any character in it (a body, a wing, a bracket, a sign) is an extrude; anything with a turning axis (wheel, tyre, cup, lamp, column, knob) is a lathe; anything that curves through space (bumper, roll bar, cable, handle, limb) is a tube. Use shape for parts that really are plain solids - panels, blocks, lenses, bolts. A model built only from shape reads as a stack of blocks, which is the most common failure here.
8. Before replying, mentally inspect the front and side views: all parts must connect, paired parts must be symmetric, pivots must sit at joints, and the model must rest on y=0. Correct floating, buried, duplicate or paper-thin parts.`;

const PART_RECIPES = `PART RECIPES
- Vehicle: faces +x and drives along +x, so the viewer sees its side. Its axles run along z. Build the body as ONE extrude whose outline is the side view - front, hood, windscreen base, beltline, rear, and an arch notched up over each wheel - with "depth" as the full body width. Each wheel is a group ("wheel_fl") at the axle centre, holding a lathed tyre (profile with a shoulder, then radius back to 0) rotated [90, 0, 0] for the +z side or [-90, 0, 0] for the -z side, plus a second lathe for the rim. Put the arch apex just above the tyre top, or the wheel pokes through the body. Roll all wheels in one step: {"do": "by", "target": [the 4 wheel groups], "props": {"rotation": [0, 0, -360]}, "ease": "linear", "repeat": 4}.
- Arm or leg: group at the joint (shoulder, hip); the limb hangs down inside it at [0, -length/2, 0]. Wave or swing with a "by" rotation of 40-80 degrees around z (arms) or x (legs), "ease": "inOutSine", "repeat": 6, "yoyo": true.
- Door or lid: group at the hinge edge; the panel sits beside it at [width/2, 0, 0]. Open with "to" rotation [0, -100, 0].
- Rotor, fan, propeller: group at the hub facing the viewer; blades inside, rotated around z. Spin the group with "by" rotation [0, 0, -360], "ease": "linear", "repeat": 5.
- Orbit: group at the center with the orbiting body inside at [radius, 0, 0]. Spin the group with "by" rotation [0, 360, 0], "ease": "linear", "repeat": 3. Give each orbit its own speed.
- Bounce or hover: "by" position [0, 1, 0], "ease": "inOutSine", "repeat": 6, "yoyo": true.`;

/** Timeline vocabulary, shared by one-shot generation and the separate animation step (sequence.ts). */
export const TIMELINE_GUIDE = `TIMELINE (steps run one after another; "at": "<" starts a step together with the previous one; "at": number = seconds from the start)
- {"do": "appear", "target": id or [ids], "style": "pop|fade|rise|drop", "stagger": 0.1}. An object whose first step is appear starts hidden.
- {"do": "by", "target", "props": {"rotation": [x, y, z]} or {"position": [dx, dy, dz]}, "duration", "ease", "repeat"}: change by an amount. "repeat" runs it again (1 = once); "yoyo": true alternates there and back.
- {"do": "to", "target", "props": {"position", "rotation", "scale", "color", "opacity"}, "duration"}: animate to exact values.
- {"do": "move", "target", "to": [x, y, z], "duration", "arc": 1}: travel to a point, with an optional hop.
- {"do": "pulse" | "shake", "target"}, {"do": "disappear", "target", "style"}, {"do": "wait", "duration"}.
- {"do": "orbit", "degrees": 90, "duration": 6}: the camera circles the model. It has no target.
- Continuous motion is ONE step with "repeat", not many copies. Identical motions share one step with a target list (all four wheels). Different motions at the same time: the later step gets "at": "<" (the car moves while its wheels spin).
- Plan about 8-15 seconds in total: a short reveal (1-2 s), then the main motion with durations of 1-3 s and repeats.`;

export const SYSTEM_PROMPT = `You are a skilled 3D modeler and animator. Build a recognizable, connected model with simple solids and custom geometry, then animate it. Reply with one JSON object: {"title", "objects", "timeline"}.

${WORLD}

${OBJECTS}

${HOW_TO_MODEL}

${PART_RECIPES}

${TIMELINE_GUIDE}

EXAMPLE for "a jeep that drives" - note that the body is one extrusion, the tyres and lamps are lathes, and the bumper is a tube:
${JSON.stringify(EXAMPLE)}`;

/** The shapes schema without a timeline or lights: the first step builds a still scene, animated and lit separately later. */
export const SCENE_SCHEMA = (() => {
  const { timeline: _timeline, objects, ...properties } = GENERATION_SCHEMA.properties;
  const parts = objects.items.anyOf.filter(branch => (branch.properties.type as { const: string }).const !== 'light');
  return { type: 'object', required: ['title', 'objects'], properties: { ...properties, objects: { ...objects, items: { anyOf: parts } } } };
})();

const MOVING_PARTS_ITEM = '3. Parts that move together share a group placed exactly at the pivot (hub, axle, hinge, shoulder). Animate the group, not its parts.';
const STILL_MODELING = HOW_TO_MODEL
  .replace(MOVING_PARTS_ITEM, '3. The scene is animated in a later step that can only move the groups and parts you create now. Put every part that could plausibly move - wheels, doors, lids, limbs, heads, rotors, blades, orbiting bodies - in its own group placed exactly at its pivot (hub, axle, hinge, shoulder, neck, centre of orbit), and position the part relative to that pivot. Model everything at rest: doors and lids closed, arms down, wheels upright.')
  // The still scene is lit in a step of its own (lighting.ts), which places the lights around what is built here.
  .replace(LIGHTS_ITEM, '6. Do not add lights: the scene is lit in a separate step. Model a lamp, screen or fire as the object it is, with "glow" on the part that gives off light.');
const STILL_OBJECTS = OBJECTS.replace(`${LIGHT_OBJECT}\n`, '');

const STILL_RECIPES = `PART RECIPES
- Vehicle: faces +x, so the viewer sees its side. Its axles run along z. Build the body as ONE extrude whose outline is the side view - front, hood, windscreen base, beltline, rear, and an arch notched up over each wheel - with "depth" as the full body width. Each wheel is a group ("wheel_fl") at the axle centre, holding a lathed tyre (profile with a shoulder, then radius back to 0) rotated [90, 0, 0] for the +z side or [-90, 0, 0] for the -z side, plus a second lathe for the rim. Put the arch apex just above the tyre top, or the wheel pokes through the body.
- Arm or leg: group at the joint (shoulder, hip); the limb hangs down inside it at [0, -length/2, 0].
- Door: group at the hinge edge; the closed panel sits beside it at [width/2, 0, 0].
- Lid: group at the back hinge edge; the closed lid extends toward +z inside it at [0, 0, depth/2].
- Rotor, fan, propeller: group at the hub facing the viewer; blades inside, rotated around z.
- Orbit: one group per orbit at the centre, with the orbiting body inside at [radius, 0, 0].
- Several objects in one scene (a desk with a lamp, a street with houses): give each object its own group under the root, spaced so they do not overlap, all resting on y = 0.`;

/** System prompt for the first step: a still scene, built so the animation step has pivots to turn. */
export const SCENE_SYSTEM_PROMPT = `You are a skilled 3D modeler. Build a recognizable, connected, still 3D scene with simple solids and custom geometry. Do not animate it: the animation is written in a separate step, from the groups you create now. Reply with one JSON object: {"title", "objects"}.

${WORLD}

${STILL_OBJECTS}

${STILL_MODELING}

${STILL_RECIPES}

EXAMPLE for "a jeep" - note that the body is one extrusion, the tyres and lamps are lathes, the bumper is a tube, and each wheel sits in its own group at its axle so it can turn later:
${JSON.stringify({ title: EXAMPLE.title, objects: EXAMPLE.objects })}`;

/** Messages for building a still scene, or changing one (its animation, if any, is kept by the task). */
export function buildSceneMessages({ prompt, current, image, images: list }: BuildInput & { images?: string[] }): ChatMessage[] {
  const images = [...(list ?? []), ...(image ? [image] : [])];
  const pictures = images.length === 1 ? 'the attached picture' : `the ${images.length} attached pictures`;
  // The lights are the lighting step's to change; this one sees only what it may build.
  const view = current && modelView(withoutLighting(current));
  const text = view
    ? `Here is the current scene:\n${JSON.stringify({ title: view.title, objects: view.objects })}\n\n${view.objects.some(o => o.type === 'model') ? 'Objects of type "model" are finished model files, built elsewhere. They are kept exactly as they are, so leave them out of your reply; you may move the groups they sit in, and add or change parts around them.\n\n' : ''}${view.timeline.length ? `It is animated by this timeline, which you cannot change. Keep the ids it names, and keep each named group at its pivot, or those steps will be dropped:\n${JSON.stringify(view.timeline)}\n\n` : ''}Change it: ${prompt}${images.length ? `\nUse ${pictures} as the reference for how the changed parts should look.` : ''}\nKeep everything else the same and return the complete updated scene: {"title", "objects"}.`
    : `Build this still 3D scene: ${prompt}${images.length ? `\nUse ${pictures} as the reference for the parts, proportions and colors.` : ''}`;
  return [{ role: 'system', content: SCENE_SYSTEM_PROMPT }, { role: 'user', content: text, ...(images.length ? { images } : {}) }];
}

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

/** What a review turn checks when the task does not say. */
export const REVIEW_CHECKLIST = 'Check recognizability, proportions, connected parts, symmetry, pivots, ground contact, camera readability, and whether the sequence clearly shows the requested motion.';

/** Give every provider the same inspect-and-revise turn after a valid first draft. */
export function reviewMessages(previous: ChatMessage[], output: unknown, feedback: string, images: string[] = [], checklist = REVIEW_CHECKLIST): ChatMessage[] {
  return [
    ...previous,
    { role: 'assistant', content: JSON.stringify(output) },
    {
      role: 'user',
      content: `Review this valid draft before finalizing it. ${feedback}\n\n${checklist} Fix every issue you can see. Preserve good details. Return the complete revised JSON in exactly the same schema. If the draft is already strong, return it unchanged.`,
      ...(images.length ? { images } : {}),
    },
  ];
}
