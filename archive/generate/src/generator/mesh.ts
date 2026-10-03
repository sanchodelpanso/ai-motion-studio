// Animating a finished mesh. TRELLIS.2 builds a static, textured model; a language model (Claude or a local
// Qwen) then stages it in a rig of pivot groups and writes the timeline. The model file is fixed: the
// reply can move, turn and scale it, never replace it.
import { compile, round, validateScene, type SceneDoc, type SceneObject, type Vec3 } from '../engine/index.ts';
import { frameScene } from './frame.ts';
import { fitSize, type GlbClip } from './glb.ts';
import type { ChatMessage } from './ollama.ts';
import type { GenerationTask } from './pipeline.ts';
import { GENERATION_SCHEMA, SHAPES, modelView } from './prompt.ts';
import type { MeshFile } from './trellis.ts';

export interface MeshAsset {
  /** The model's object id in the scene. */
  id: string;
  /** GLB path inside scenes/. */
  src: string;
  /** What it is, in a few words, for the animator: "a toy robot". */
  label: string;
  /** World size [x, y, z], with the file's proportions. */
  size: Vec3;
  /** Turn around y (degrees) so the model's front faces +z, the viewer. */
  yaw?: number;
  /** The picture it was built from, inside scenes/; shown to vision models. */
  image?: string;
  /** Baked animations the file carries. A Blender model has these; a TRELLIS.2 mesh never does. */
  clips?: GlbClip[];
}

const RIG = ['stage', 'base', 'body'];

/** A library file as a scene asset whose longest side is `longest` units. */
export function meshAsset(file: MeshFile, longest = 2, yaw = 0): MeshAsset {
  let id = file.label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'model';
  if (/^\d/.test(id)) id = `m_${id}`;
  if (RIG.includes(id) || id === 'camera') id = `${id}_model`;
  return {
    id, src: file.src, label: file.label, size: fitSize(file.size, longest),
    ...(yaw && { yaw }), ...(file.image && { image: file.image }), ...(file.clips?.length && { clips: file.clips }),
  };
}

/**
 * Three nested pivots, so motions combine without fighting: "stage" travels, "base" (on the ground under
 * the model) turns, tilts and squashes, "body" (the model's center) hops, flips and rolls.
 */
export function meshRig(a: MeshAsset, { withFile = true } = {}): SceneObject[] {
  return [
    { id: 'stage', type: 'group', position: [0, 0, 0] },
    { id: 'base', type: 'group', parent: 'stage', position: [0, 0, 0] },
    { id: 'body', type: 'group', parent: 'base', position: [0, round(a.size[1] / 2, 3), 0] },
    { id: a.id, type: 'model', parent: 'body', ...(withFile && { src: a.src, size: a.size }), position: [0, 0, 0], rotation: [0, a.yaw ?? 0, 0] },
  ];
}

/** The mesh on a slow turntable: what the preview shows before it is animated. */
export function meshPreview(a: MeshAsset): SceneDoc {
  return frameScene({
    version: 1,
    title: a.label,
    objects: meshRig(a),
    timeline: [
      { do: 'appear', target: a.id, style: 'pop' },
      // Hold on the front first, so a model that faces the wrong way is easy to spot.
      { do: 'wait', duration: 1.5 },
      { do: 'by', target: 'base', props: { rotation: [0, 360, 0] }, duration: 8, ease: 'inOutSine', repeat: 3 },
      // A model that carries its own animation runs it under the turntable, so the preview shows what it does.
      ...(a.clips?.length
        ? [{ do: 'play', target: a.id, clip: a.clips[0].name, duration: Math.max(0.2, a.clips[0].duration), repeat: Math.max(1, Math.ceil(24 / Math.max(0.2, a.clips[0].duration))), at: 0 } as SceneDoc['timeline'][number]]
        : []),
    ],
  });
}

const EXAMPLE = {
  title: 'Robot hops in and looks around',
  objects: [
    { id: 'stage', type: 'group', parent: '', position: [-3, 0, 0] },
    { id: 'base', type: 'group', parent: 'stage', position: [0, 0, 0], rotation: [0, 90, 0] },
    { id: 'body', type: 'group', parent: 'base', position: [0, 0.8, 0] },
    { id: 'robot', type: 'model', parent: 'body', position: [0, 0, 0], rotation: [0, 0, 0] },
  ],
  timeline: [
    { do: 'appear', target: 'robot', style: 'fade', duration: 0.4 },
    { do: 'by', target: 'stage', props: { position: [3, 0, 0] }, duration: 2.4, ease: 'inOutSine' },
    { do: 'by', target: 'body', props: { position: [0, 0.5, 0] }, duration: 0.3, ease: 'outQuad', repeat: 8, yoyo: true, at: '<' },
    { do: 'to', target: 'base', props: { scale: [1.15, 0.8, 1.15] }, duration: 0.12, ease: 'outQuad' },
    { do: 'to', target: 'base', props: { scale: [1, 1, 1], rotation: [0, 0, 0] }, duration: 0.5, ease: 'outBack' },
    { do: 'by', target: 'base', props: { rotation: [0, 35, 0] }, duration: 0.8, ease: 'inOutSine', repeat: 4, yoyo: true },
    { do: 'by', target: 'body', props: { position: [0, 0.6, 0] }, duration: 0.35, ease: 'outQuad', repeat: 2, yoyo: true },
    { do: 'by', target: 'base', props: { rotation: [0, 360, 0] }, duration: 0.7, ease: 'inOutCubic', at: '<' },
    { do: 'pulse', target: 'robot' },
  ],
};

/** True of a TRELLIS.2 mesh, and of any GLB with no clips in it. */
const RIGID = `- It is ONE rigid piece. Its parts cannot move on their own: no bending limbs, turning wheels or opening lids. Move the whole model: travel, hop, turn, tilt, sway, spin, flip, squash and stretch, grow, pulse, shake, appear.`;

/** True of a model built in Blender: its own parts move, and a "play" step is what runs them. */
const clipped = (clips: GlbClip[]) => `- It was BUILT WITH ITS OWN ANIMATION: ${clips.map(c => `"${c.name}" (${c.duration} s)`).join(', ')}. Run one with {"do": "play", "target": the model id, "clip": the name, "duration": the clip's own seconds, "repeat": how many times}. Give "duration" the clip's length for natural speed; "repeat" loops it.
- Its clips animate its own parts. Everything else about it is rigid, so the groups below move the whole model: travel, hop, turn, tilt, sway, squash and stretch, appear.
- Play a clip while the model travels or turns by giving the later step "at": "<".`;

export const MESH_SYSTEM_PROMPT = `You are an animator. A finished 3D model is already built. You stage it and animate it. Reply with one JSON object: {"title", "objects", "timeline"}.

WORLD
- y is up. The ground is y = 0. 1 unit is about 1 meter. The viewer looks from the front (+z), a little from above. The camera is placed for you and follows the model when it travels.

THE MODEL
${RIGID}
- It is centered on its position. Its front, the side shown in the reference picture, faces +z (the viewer).
- In "objects" it is {"id", "type": "model", "parent", "position", "rotation"}, with the id you are given. Its file and size are filled in for you. Keep its rotation as given; turn its groups instead.

THE RIG (start from it)
- "stage": group on the ground, parent "". Move it to travel.
- "base": group inside "stage" at [0, 0, 0], the pivot on the ground under the model. Turn it around y to face another way; tilt it around x or z to rock, lean or waddle; scale it to squash and stretch without leaving the ground.
- "body": group inside "base" at [0, height / 2, 0], the model's center. Move it up to hop; turn it around x or z to flip or roll.
- The model sits inside "body" at [0, 0, 0].
- You may add groups (an orbit center, say) and up to 6 simple props when the motion needs them (a platform, a ramp, a ball):
  {"id", "type": "shape", "parent", "shape": one of ${SHAPES.join(', ')}, "size": [x, y, z], "position", "rotation", "color": "#rrggbb"}. A shape is centered on its position.
- "parent" is the id of the group an object sits in, or "" only for "stage".

MOTION RECIPES (h = the model's height)
- Hop: {"do": "by", "target": "body", "props": {"position": [0, h * 0.4, 0]}, "duration": 0.35, "ease": "outQuad", "repeat": 6, "yoyo": true}.
- Land with a squash: {"do": "to", "target": "base", "props": {"scale": [1.15, 0.8, 1.15]}, "duration": 0.12, "ease": "outQuad"}, then back to "scale": [1, 1, 1] with "duration": 0.4, "ease": "outBack".
- Travel: turn "base" by [0, 90, 0] so the front leads along +x, then {"do": "by", "target": "stage", "props": {"position": [4, 0, 0]}, "duration": 4, "ease": "inOutSine"} with a waddle at the same time: {"do": "by", "target": "base", "props": {"rotation": [0, 0, 6]}, "duration": 0.4, "ease": "inOutSine", "repeat": 10, "yoyo": true, "at": "<"}.
- Look around: {"do": "by", "target": "base", "props": {"rotation": [0, 35, 0]}, "duration": 0.8, "ease": "inOutSine", "repeat": 4, "yoyo": true}.
- Turntable: {"do": "by", "target": "base", "props": {"rotation": [0, 360, 0]}, "duration": 4, "ease": "linear", "repeat": 2}.
- Flip: {"do": "by", "target": "body", "props": {"rotation": [360, 0, 0]}, "duration": 0.8, "ease": "inOutCubic"}, together with a hop.
- Hover: {"do": "by", "target": "body", "props": {"position": [0, 0.3, 0]}, "duration": 1.2, "ease": "inOutSine", "repeat": 6, "yoyo": true}.
- Entrance: {"do": "appear", "target": the model id, "style": "drop"} (or pop, rise, fade).

TIMELINE (steps run one after another; "at": "<" starts a step together with the previous one; "at": number = seconds from the start)
- Most steps have no "at": each action follows the one before. Give "at": "<" only to a step that must happen during the previous one, such as hops or a waddle while traveling.
- {"do": "appear", "target": id or [ids], "style": "pop|fade|rise|drop"}. An object whose first step is appear starts hidden.
- {"do": "by", "target", "props": {"position" | "rotation" | "scale"}, "duration", "ease", "repeat"}: change by an amount ("scale" multiplies). "repeat" runs it again (1 = once); "yoyo": true alternates there and back.
- {"do": "to", "target", "props": {"position", "rotation", "scale", "opacity"}, "duration"}: animate to exact values. "scale" is a number or [x, y, z].
- {"do": "move", "target", "to": [x, y, z], "duration", "arc": 1}: travel to a point, with an optional hop.
- {"do": "pulse" | "shake", "target"}, {"do": "disappear", "target", "style": "fade|shrink|sink"}, {"do": "wait", "duration"}.
- {"do": "orbit", "degrees": 90, "duration": 6}: the camera circles the model. It has no target. Leave it out when the model travels.
- Continuous motion is ONE step with "repeat", not many copies. Motions at the same time: the later step gets "at": "<".
- Tell a small story in 8-15 seconds: an entrance (1-2 s), two or three distinct actions, then a finish (a spin, a pose, a pulse).

EXAMPLE for "a toy robot" with id "robot" and size [1, 1.6, 0.8], asked to "hop in from the left, look around, then spin":
${JSON.stringify(EXAMPLE)}`;

// ---- output schema for constrained decoding ----

const vec3 = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 };

/** The shapes schema, with the model as an object type and "scale" also as [x, y, z] (squash and stretch). */
/** The animator's instructions for this particular file: rigid, or carrying clips of its own. */
export function meshSystemPrompt(a: MeshAsset): string {
  return a.clips?.length ? MESH_SYSTEM_PROMPT.replace(RIGID, clipped(a.clips)) : MESH_SYSTEM_PROMPT;
}

export function meshSchema(a: MeshAsset) {
  const schema = JSON.parse(JSON.stringify(GENERATION_SCHEMA));
  schema.properties.objects.items.anyOf.push({
    type: 'object',
    required: ['id', 'type', 'parent', 'position'],
    properties: { id: { const: a.id }, type: { const: 'model' }, parent: { type: 'string' }, position: vec3, rotation: vec3, scale: { anyOf: [{ type: 'number' }, vec3] } },
  });
  for (const branch of schema.properties.timeline.items.anyOf) {
    const props = branch.properties?.props?.properties;
    if (props) props.scale = { anyOf: [{ type: 'number' }, vec3] };
  }
  // Only a file that carries clips gets the verb, and only under the names it actually has, so a
  // constrained model cannot ask for an animation that is not in there.
  if (a.clips?.length) {
    schema.properties.timeline.items.anyOf.push({
      type: 'object',
      required: ['do', 'target', 'clip', 'duration'],
      properties: {
        do: { const: 'play' }, target: { const: a.id }, clip: { enum: a.clips.map(c => c.name) },
        duration: { type: 'number' }, repeat: { type: 'integer' }, speed: { type: 'number' },
        at: { anyOf: [{ type: 'number' }, { type: 'string' }] },
      },
    });
  }
  return schema;
}

// ---- keeping the model fixed ----

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const idOf = (o: Raw) => typeof o.id === 'string' || typeof o.id === 'number' ? String(o.id) : '';
/** How a reply may spell "the model": a model, or a file-like type. An explicit triangle mesh has vertices. */
const isModelLike = (o: Raw) => {
  const type = String(o.type ?? '').toLowerCase();
  return ['model', 'glb', 'gltf', 'asset'].includes(type) || (type === 'mesh' && !('vertices' in o));
};
const stepTargets = (s: Raw) => [s.target, s.targets].flatMap(t => Array.isArray(t) ? t : t === undefined ? [] : [t]).map(String);

/**
 * Before normalizing a reply: exactly one model object with the asset's id, file and size, and the rig
 * groups the reply relies on but left out. Reports every change.
 */
export function placeMesh(input: unknown, a: MeshAsset): { raw: unknown; fixes: string[] } {
  if (!isObj(input)) return { raw: input, fixes: [] };
  const fixes: string[] = [];
  const doc: Raw = isObj(input.scene) ? { ...input.scene } : { ...input };
  let objects = (Array.isArray(doc.objects) ? doc.objects : []).filter(isObj).map(o => ({ ...o }));
  let timeline = (Array.isArray(doc.timeline) ? doc.timeline : Array.isArray(doc.animations) ? doc.animations : []).filter(isObj).map(s => ({ ...s }));

  const rename = (from: string, to: string) => {
    for (const o of objects) if (o.parent === from) o.parent = to;
    for (const s of timeline) {
      for (const key of ['target', 'targets'] as const) {
        const t = s[key];
        if (t === from) s[key] = to;
        else if (Array.isArray(t)) s[key] = t.map(x => x === from ? to : x);
      }
      if (s.to === from) s.to = to;
    }
  };

  let model = objects.find(o => idOf(o) === a.id);
  const others = objects.filter(o => o !== model && isModelLike(o));
  if (!model && others.length) {
    model = others.shift()!;
    fixes.push(`renamed the model "${idOf(model)}" → "${a.id}"`);
    rename(idOf(model), a.id);
    model.id = a.id;
  }
  for (const extra of others) {
    const id = idOf(extra);
    objects = objects.filter(o => o !== extra);
    for (const o of objects) if (o.parent === id) o.parent = extra.parent;
    timeline = timeline.filter(s => {
      const targets = stepTargets(s);
      if (!targets.includes(id)) return true;
      const rest = targets.filter(t => t !== id);
      if (!rest.length) return false;
      s.target = rest.length === 1 ? rest[0] : rest;
      delete s.targets;
      return true;
    });
    fixes.push(`removed a second model "${id}" (the scene has one mesh)`);
  }
  if (!model) {
    model = { id: a.id, parent: 'body', position: [0, 0, 0] };
    objects.push(model);
    fixes.push(`added the model "${a.id}", which the reply left out`);
  }
  const wasModel = String(model.type ?? '') === 'model';
  if (!wasModel) {
    // A shape's color would tint the texture.
    for (const k of ['shape', 'color', 'roughness', 'metalness', 'vertices', 'faces']) delete model[k];
    if (model.type !== undefined) fixes.push(`"${a.id}" is the model, not a ${String(model.type)}`);
  } else if ((model.src !== undefined && model.src !== a.src) || (model.size !== undefined && JSON.stringify(model.size) !== JSON.stringify(a.size))) {
    fixes.push(`kept the model's file and size as given`);
  }
  Object.assign(model, { type: 'model', src: a.src, size: a.size, rotation: [0, a.yaw ?? 0, 0] });

  // Rig groups the reply refers to (as a parent or a target) but did not define.
  const defined = new Set(objects.map(idOf));
  const rig = meshRig(a);
  const added: Raw[] = [];
  for (const group of [...rig.slice(0, 3)].reverse()) {
    if (defined.has(group.id)) continue;
    const used = [...objects, ...added].some(o => o.parent === group.id) || timeline.some(s => stepTargets(s).includes(group.id));
    if (!used) continue;
    added.unshift({ ...group, parent: group.parent ?? '' });
    defined.add(group.id);
  }
  if (added.length) {
    objects = [...added, ...objects];
    fixes.push(`added the rig group${added.length > 1 ? 's' : ''} ${added.map(g => `"${g.id}"`).join(', ')}`);
  }
  const { animations: _, ...rest } = doc;
  return { raw: { ...rest, objects, timeline }, fixes };
}

// ---- judging a reply ----

const STILL = new Set(['appear', 'disappear', 'wait', 'orbit', 'caption', 'label', 'camera']);

/** Where the model's bottom rests before anything moves, when its groups are not tilted or scaled. */
function restingBottom(doc: SceneDoc, a: MeshAsset): number | null {
  const byId = new Map(doc.objects.map(o => [o.id, o]));
  let y = 0;
  for (let o = byId.get(a.id), depth = 0; o && depth < 32; o = o.parent ? byId.get(o.parent) : undefined, depth++) {
    const r = o.rotation as number[] | undefined, s = o.scale;
    // Turning around y keeps heights; a tilt or a scale above the model moves it in ways this sum ignores.
    if (o.id !== a.id && ((r && (Math.abs(r[0]) > 1e-6 || Math.abs(r[2]) > 1e-6)) || (s !== undefined && s !== 1))) return null;
    y += (o.position as number[] | undefined)?.[1] ?? 0;
  }
  const scale = typeof byId.get(a.id)?.scale === 'number' ? byId.get(a.id)!.scale as number : 1;
  return y - (a.size[1] * scale) / 2;
}

export function meshQuality(doc: SceneDoc, a: MeshAsset): string[] {
  const out: string[] = [];
  const props = doc.objects.filter(o => o.type !== 'group' && o.type !== 'model');
  if (props.length > 8) out.push(`The scene has ${props.length} props. The model is the subject: keep at most 6 simple props, or none.`);
  const bottom = restingBottom(doc, a);
  if (bottom !== null && bottom < -a.size[1] * 0.25) {
    out.push(`The model starts ${round(-bottom, 2)} units under the ground. Its center must be at height ${round(a.size[1] / 2, 3)} to rest on the ground: keep "body" at [0, ${round(a.size[1] / 2, 3)}, 0] and the model at [0, 0, 0] inside it.`);
  }
  if (a.clips?.length && !doc.timeline.some(s => s.do === 'play')) {
    out.push(`The model carries its own animation (${a.clips.map(c => `"${c.name}"`).join(', ')}) and nothing plays it. Add {"do": "play", "target": "${a.id}", "clip": "${a.clips[0].name}", "duration": ${a.clips[0].duration}, "repeat": 3}.`);
  }
  if (!doc.timeline.some(s => !STILL.has(s.do))) out.push('Nothing moves. Animate the model through its groups: travel, hop, turn, tilt, sway, squash and stretch.');
  else if (validateScene(doc).ok) {
    const compiled = compile(doc);
    if (compiled.contentEnd < 4) out.push(`The animation lasts only ${compiled.contentEnd.toFixed(1)} seconds. Make it 8-15 seconds: two or three actions, longer durations, "repeat" for continuous motion.`);
    // Camera steps compile without targets.
    const motions = compiled.steps.filter(s => !s.marker && !STILL.has(s.verb) && s.targets.length);
    const starts = new Set(motions.map(s => round(s.start, 2)));
    if (motions.length >= 4 && starts.size <= 2) {
      out.push(`${motions.length} motions start at the same moment, so everything happens at once. Remove "at": "<" from the steps that begin a new action, so the actions follow one another; keep it only on steps that accompany the one before.`);
    }
  }
  return out;
}

// ---- the task ----

function describe(a: MeshAsset) {
  return `The model is ${a.label}. Its id is "${a.id}" and its size is [${a.size.join(', ')}] (width x, height y, depth z), so h = ${a.size[1]}.`;
}

export function meshMessages({ asset, prompt, current, image }: { asset: MeshAsset; prompt: string; current?: SceneDoc | null; image?: string | null }): ChatMessage[] {
  const text = current
    ? `${describe(asset)}\n\nHere is the current scene:\n${JSON.stringify(modelView(current))}\n\nChange it: ${prompt}\nKeep everything else the same and return the complete updated scene.`
    : `${describe(asset)}${image ? ' The attached picture shows it.' : ''}\n\nStart from this rig:\n${JSON.stringify(meshRig(asset, { withFile: false }).map(o => ({ ...o, parent: o.parent ?? '' })))}\n\nAnimate it: ${prompt}`;
  return [{ role: 'system', content: meshSystemPrompt(asset) }, { role: 'user', content: text, ...(image ? { images: [image] } : {}) }];
}

export function meshTask(input: { asset: MeshAsset; prompt: string; current?: SceneDoc | null; image?: string | null }): GenerationTask {
  return {
    messages: meshMessages(input),
    schema: meshSchema(input.asset),
    prepare: raw => placeMesh(raw, input.asset),
    // The rig nests every group, so "a parent's motion plus its child's loop" is no hint of simultaneity here.
    together: false,
    quality: doc => meshQuality(doc, input.asset),
  };
}
