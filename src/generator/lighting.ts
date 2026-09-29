// Step 4 of the generator: light the scene. The language model sets the stage lighting and writes the
// scene's lights and the steps that animate them; everything else is locked. The parts, model files and
// groups, and the motion timeline, come through exactly as they were, so lighting a scene never rebuilds or
// re-animates its model. Relighting replaces the previous lighting as a whole. The other steps carry the
// lighting over in turn (lights.ts), so it survives changing or animating the scene afterwards.
//
// The model works in world units only: it is shown where every group pivot and part box sits at rest, and
// writes where each light sits and what it shines at. Turning that into positions relative to the groups the
// lights ride in, and into rotations, is arithmetic, which is done here rather than asked of it.
import * as THREE from 'three';
import { EASES, LIGHTING_PRESETS, compile, outline, round, sampleBase, targetsOf, stageOf, type SceneDoc, type SceneObject, type Vec3 } from '../engine/index.ts';
import { sceneExtent } from './frame.ts';
import { STAGE_LIGHTING, isLightingStep, isLit, lightingIds, lightingOf, withoutLighting } from './lights.ts';
import { normalizeScene } from './normalize.ts';
import type { ChatMessage } from './ollama.ts';
import { lightsAt, partsAt, worldMatrices, type Part } from './parts.ts';
import type { GenerationTask } from './pipeline.ts';
import { modelView } from './prompt.ts';

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const isVec3 = (v: unknown): v is Vec3 => Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && Number.isFinite(n));
const toVec = (v: unknown) => new THREE.Vector3(...(isVec3(v) ? v : [0, 0, 0]));
const rounded = (v: THREE.Vector3, digits = 3) => v.toArray().map(x => round(x, digits) || 0) as Vec3;
const n = (v: number) => String(round(v, 2) || 0);
const span = (lo: number, hi: number) => `[${n(lo)}, ${n(hi)}]`;
const boxText = (b: THREE.Box3) => `x ${span(b.min.x, b.max.x)} y ${span(b.min.y, b.max.y)} z ${span(b.min.z, b.max.z)}`;

const vec3 = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 };
const target = { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' }, minItems: 1 }] };
const at = { type: 'number' };
const duration = { type: 'number' };
const ease = { enum: EASES };
const repeat = { type: 'integer' };
const yoyo = { type: 'boolean' };
const step = (verb: string, required: Record<string, unknown>, optional: Record<string, unknown> = {}) => ({
  type: 'object',
  required: ['do', ...Object.keys(required)],
  properties: { do: { const: verb }, ...required, ...optional },
});

/** The lighting step writes the stage's lighting, its own lights and light groups, and steps for those only. */
export const LIGHTING_SCHEMA = {
  type: 'object',
  required: ['stage', 'lights', 'timeline'],
  properties: {
    stage: {
      type: 'object',
      required: ['lighting', 'ambient', 'keyLight', 'background'],
      properties: {
        lighting: { enum: LIGHTING_PRESETS }, ambient: { type: 'number' }, keyLight: { type: 'number' },
        shadowStrength: { type: 'number' }, exposure: { type: 'number' }, background: { type: 'string' },
      },
    },
    lights: {
      type: 'array',
      maxItems: 16,
      items: {
        // A spot or directional light must say what it shines at; left out, it would point straight down.
        anyOf: [
          {
            type: 'object', required: ['id', 'type', 'parent', 'kind', 'position', 'aim', 'color', 'intensity'],
            properties: {
              id: { type: 'string' }, type: { const: 'light' }, parent: { type: 'string' }, kind: { enum: ['spot', 'directional'] },
              position: vec3, aim: vec3, color: { type: 'string' }, intensity: { type: 'number' },
              distance: { type: 'number' }, angle: { type: 'number' }, penumbra: { type: 'number' }, castShadow: { type: 'boolean' },
            },
          },
          {
            type: 'object', required: ['id', 'type', 'parent', 'kind', 'position', 'color', 'intensity'],
            properties: {
              id: { type: 'string' }, type: { const: 'light' }, parent: { type: 'string' }, kind: { const: 'point' },
              position: vec3, color: { type: 'string' }, intensity: { type: 'number' }, distance: { type: 'number' }, castShadow: { type: 'boolean' },
            },
          },
          { type: 'object', required: ['id', 'type', 'parent', 'position'], properties: { id: { type: 'string' }, type: { const: 'group' }, parent: { type: 'string' }, position: vec3, rotation: vec3 } },
        ],
      },
    },
    timeline: {
      type: 'array',
      items: {
        anyOf: [
          step('to', { target, props: { type: 'object', properties: { intensity: { type: 'number' }, color: { type: 'string' }, glow: { type: 'number' } } }, at, duration }, { ease, repeat, yoyo }),
          step('by', { target, props: { type: 'object', properties: { rotation: vec3, position: vec3, intensity: { type: 'number' } } }, at, duration }, { ease, repeat, yoyo }),
          step('set', { target, props: { type: 'object', properties: { intensity: { type: 'number' }, color: { type: 'string' }, glow: { type: 'number' } } }, at }),
          step('appear', { target, at }, { style: { enum: ['fade', 'pop'] }, duration }),
          step('disappear', { target, at }, { style: { enum: ['fade'] }, duration }),
        ],
      },
    },
  },
};

export const LIGHTING_SYSTEM_PROMPT = `You are a lighting designer for 3D scenes. The scene is already built and animated: its parts, model files, groups and motion are read-only, and you cannot add, remove, move, reshape or recolor any of them. You light it: set the stage lighting, place light sources, and animate those lights as the request asks.

Reply with one JSON object: {"stage", "lights", "timeline"}. Do not return title or objects. With current lighting, return the complete replacement, including whatever should stay; with none, design it from scratch.

WORLD
- y is up, the ground is y = 0, and 1 unit is about 1 meter. The viewer looks from the front (+z), from slightly above and to the right, so a key light from the front-right and above reads best. A light from behind (-z) draws a rim that lifts the model off the background.
- Everything you write is in world units, where things stand at rest before any motion: a light's "position" and "aim", and a light group's "position". You are given each group's pivot and each part's box in the same units.
- The floor only catches shadows: light falling on the ground does not show. A light reads through what it lights on the model, the shadows it casts, and the part that glows as its source.

STAGE: the base light every scene has. It cannot be animated.
- "lighting": "studio" (a soft key from above and in front, gentle reflections - the default), "soft" (flat and even, low contrast), "dramatic" (a hard key from the side, deep shadows).
- "ambient" (0-4) scales the preset's fill and reflections, "keyLight" (0-4) its key light; 1 keeps the preset as it is. "shadowStrength" (0-2) darkens or lightens the floor shadow. "exposure" (0.3-3) brightens or darkens the whole picture.
- "background": "#rrggbb", the backdrop and the fog. It sets the mood as much as any light: near-black blue for night, deep warm brown for firelight, pale blue-grey for daylight, #2a2e35 for the neutral studio.
- For light that changes over time (dusk falling, a lamp switched on in a dark room, lightning), turn the stage down (ambient 0.15-0.5, keyLight 0-0.4) and let your own lights carry the scene: only they can change. For an evenly lit still, the stage may be enough on its own; add lights only where they add something.

LIGHTS: {"id", "type": "light", "parent", "kind", "position", "color", "intensity"}
- "kind": "point" is a bulb, lighting every way from where it sits. "spot" is a cone. "directional" is parallel light from far away, like the sun or the moon.
- "aim": [x, y, z], the world point a spot or directional light shines at - a point, not a direction. A spot at [3, 4, 4] with "aim": [0, 1, 0] shines down onto a model centred at [0, 1, 0] from the front-right; a headlight on a car facing +x sits just past the car's front face and aims at a point on the ground a few units ahead of it. A point light needs no aim.
- A directional light's position only says which side its light comes from: put it well away from the model on that side (the sun high and to one side, a rim light behind at -z) and aim it at the model's centre.
- Put a light just outside the part it comes from, never at that part's centre: a light inside a solid part is hidden by it. A hanging lamp's light goes just below its shade, a headlight just in front of the car's front face, a fire's just above the flames, a screen's just in front of it.
- "intensity": a point or spot fades with the square of the distance, so it wants 8-60 a few units from what it lights and more from farther away. A directional light does not fade and wants 0.5-4.
- "color": warm #ffd9a8 reads as a lamp, a candle or a fire; #ffb070 as a sunset; cool #cfe4ff as daylight, a screen or moonlight; saturated colors (#ff3030, #3060ff) as signals, police lights or a club.
- Optional: "distance" (point and spot: how far the light reaches before it fades out, 0 = no limit), "angle" (spot: the cone's half-angle in degrees, 15-30 for a tight spotlight, 40-60 for a lamp), "penumbra" (spot: 0 is a hard edge, 1 all soft), "castShadow" (true on the one light that shapes the scene; each costs another shadow pass).
- "parent": "" for a light fixed in the world. To make a light move with a part of the model - a headlight, a lamp's bulb, a torch in a hand - give it that part's group as parent: it rides along from where you put it.
- A group of your own, {"id", "type": "group", "parent", "position"}, holds lights that move together: put it at the point they swing or circle around, and turn it in the timeline. Its lights are still written at their own world positions. It holds only lights and other light groups.
- Use 1-6 lights. A key light, a softer fill from the other side and a rim from behind is the classic set; past six they wash each other out.

TIMELINE: animate only your lights and light groups. The model's motion is fixed and runs as the outline says.
- Every step has "at": the second it starts, read off the motion outline, so the light changes with what happens there: the headlights come on as the car starts, a flash as the lid opens.
- {"do": "to", "target", "props": {"intensity", "color"}, "at", "duration", "ease"}: fade, brighten or recolor a light. "repeat" with "yoyo": true goes there and back: a slow pulse, a blink, or a flicker (durations of 0.05-0.15 s, "ease": "linear").
- {"do": "by", "target", "props": {"rotation": [x, y, z]} or {"position": [dx, dy, dz]}, "at", "duration", "ease", "repeat"}: turn or move a light group, to sweep a spotlight, circle a light around the model or spin a beacon ("ease": "linear").
- {"do": "set", "target", "props": {"intensity", "color"}, "at"}: switch at once.
- {"do": "appear" | "disappear", "target", "at", "duration", "style": "fade"}: fade a light in or out ("pop" switches it on at once). A light whose first step is "appear" starts dark.
- {"do": "to" | "set", "target": a part of the model, "props": {"glow": 0-1}, "at"}: make the part a light comes from shine with it - a bulb, a lamp shade, a screen, headlight lenses. Glow is the one thing you may change on the model: how brightly a part shines, never its shape, place or color.
- A lit still needs no timeline: return [].

LIGHT RECIPES
- Switch on: {"do": "appear", "target": "lamp", "style": "fade", "at": 1, "duration": 0.5}, and the part it comes from with it: {"do": "to", "target": "bulb", "props": {"glow": 0.9}, "at": 1, "duration": 0.5}.
- Flicker, then stay on: give the light its full intensity, then {"do": "to", "target": "lamp", "props": {"intensity": 2}, "at": 0.2, "duration": 0.07, "ease": "linear", "repeat": 8, "yoyo": true}. An even "repeat" with "yoyo" ends where it started.
- Blink or hazard light: {"do": "to", "target": "beacon", "props": {"intensity": 0}, "at": 0, "duration": 0.4, "ease": "linear", "repeat": 16, "yoyo": true}. Police lights: a red and a blue light blinking the same way, the blue one starting 0.4 s later.
- Headlights: two spots with the car's group as parent, just past its front face, each aimed at the ground a few units ahead ("aim": [front + 5, 0, its own z]); switch them on with "appear" as the car starts.
- Sweeping spotlight: a light group at the pivot with a spot inside it, aimed down and to one side; {"do": "by", "target": "sweep", "props": {"rotation": [0, 60, 0]}, "at": 0, "duration": 2, "ease": "inOutSine", "repeat": 4, "yoyo": true}.
- Dusk: turn the stage down, light the scene with a directional "sun" low on one side, then {"do": "to", "target": "sun", "props": {"intensity": 0.2, "color": "#ff9a5c"}, "at": 0, "duration": 6, "ease": "inOutSine"}, with a lamp switching on near the end.`;

/** Every object's world matrix at rest, before any step runs. */
function restMatrices(doc: SceneDoc) {
  const c = compile(doc);
  return { c, world: worldMatrices(c, sampleBase(c)) };
}

/** The union of the model's solids at rest. */
function restBounds(model: SceneDoc) {
  return partsAt(model).reduce((b, p) => b.union(p.box), new THREE.Box3());
}

/**
 * The scene's lighting in the reply's own schema, in world units: the current lighting, or a draft handed to a
 * review turn. A spot or directional light shows the point it shines at, as far off as the model's centre.
 */
export function lightingReply(doc: SceneDoc) {
  const lit = lightingOf(doc);
  if (!lit.objects.length) return { stage: lit.stage, lights: [], timeline: lit.timeline };
  const { world } = restMatrices(doc);
  const bounds = restBounds(withoutLighting(doc));
  const centre = bounds.isEmpty() ? new THREE.Vector3() : bounds.getCenter(new THREE.Vector3());
  const lights = lit.objects.map(o => {
    const m = world(o.id);
    const position = new THREE.Vector3().setFromMatrixPosition(m);
    const { rotation, ...rest } = o;
    const out: Raw = { ...rest, parent: o.parent ?? '', position: rounded(position, 2) };
    if (o.type === 'group' && rotation !== undefined) out.rotation = rotation;
    if (o.type === 'light' && (o.kind ?? 'point') !== 'point') {
      const dir = new THREE.Vector3(0, -1, 0).transformDirection(m);
      out.aim = rounded(position.clone().addScaledVector(dir, Math.max(1, position.distanceTo(centre))), 2);
    }
    return out;
  });
  return { stage: lit.stage, lights, timeline: lit.timeline };
}

/** Where the model is: every group's pivot and every part's box, in world units at rest. */
function modelTable(model: SceneDoc): string {
  const { world } = restMatrices(model);
  const byId = new Map(model.objects.map(o => [o.id, o]));
  const within = (o?: SceneObject) => o?.parent ? ` in ${o.parent}` : '';
  const groups = model.objects.filter(o => o.type === 'group').map(o => {
    const p = new THREE.Vector3().setFromMatrixPosition(world(o.id));
    return `${o.id}${within(o)}: pivot [${n(p.x)}, ${n(p.y)}, ${n(p.z)}]`;
  });
  const parts = partsAt(model).map(p => {
    const o = byId.get(p.id);
    const kind = o?.type === 'shape' ? String(o.shape) : p.type;
    const look = [typeof o?.color === 'string' && o.color, typeof o?.glow === 'number' && o.glow > 0 && `glow ${o.glow}`].filter(Boolean).join(', ');
    return `${p.id} (${kind}${within(o)}${look ? `, ${look}` : ''}): ${boxText(p.box)}`;
  });
  const { bounds, spread } = sceneExtent(model);
  const whole = bounds.isEmpty() ? 'The model has no solid parts at rest.' : `The whole model spans ${boxText(bounds)}, centred on [${rounded(bounds.getCenter(new THREE.Vector3()), 2).join(', ')}].`;
  const moves = spread > 1.3 ? ` Its motion carries it well beyond that, about ${n(spread)} times its own radius: a light that should stay on it needs its moving group as parent.` : '';
  return [
    ...(groups.length ? ['Groups (a light given one as parent moves with it):', ...groups, ''] : []),
    'Parts:', ...parts, '', whole + moves,
  ].join('\n');
}

export function lightingMessages(current: SceneDoc, prompt: string, images: string[] = []): ChatMessage[] {
  const model = withoutLighting(current);
  const view = modelView(model);
  const motion = view.timeline.length ? `MOTION (read-only, in seconds from the start)\n${outline(compile({ ...model, timeline: view.timeline }))}` : 'MOTION: none. The model stays still.';
  const request = isLit(lightingOf(current))
    ? `Current lighting:\n${JSON.stringify(lightingReply(current))}\n\nChange the lighting: ${prompt}`
    : `The scene has only the default stage lighting.\n\nLight it: ${prompt}`;
  const pictures = images.length ? `\nThe ${images.length === 1 ? 'attached picture shows' : `${images.length} attached pictures show`} the lighting to aim for: its direction, colors, contrast and mood.` : '';
  return [
    { role: 'system', content: LIGHTING_SYSTEM_PROMPT },
    {
      role: 'user',
      content: `Scene: ${current.title}\n\nTHE MODEL (read-only, in world units at rest)\n${modelTable(model)}\n\n${motion}\n\n${request}${pictures}`,
      ...(images.length ? { images } : {}),
    },
  ];
}

const quaternion = (rotation: unknown) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...toVec(rotation).multiplyScalar(THREE.MathUtils.DEG2RAD).toArray()));
const scaleOf = (s: unknown) => typeof s === 'number' ? new THREE.Vector3(s, s, s) : isVec3(s) ? new THREE.Vector3(...s) : new THREE.Vector3(1, 1, 1);

/**
 * The reply says where each of its lights and light groups sits in the world; the scene stores that relative
 * to the group it rides in. Parents go first, so a light inside a light group still lands where it was put.
 */
function placeInParents(doc: SceneDoc, own: ReadonlySet<string>) {
  const { world } = restMatrices(doc);
  const byId = new Map(doc.objects.map(o => [o.id, o]));
  const placed = new Map<string, THREE.Matrix4>();
  const matrixOf = (id: string): THREE.Matrix4 => {
    if (!own.has(id)) return world(id);
    const done = placed.get(id);
    if (done) return done;
    const o = byId.get(id)!;
    const parent = o.parent && byId.has(o.parent) ? matrixOf(o.parent) : new THREE.Matrix4();
    const local = toVec(o.position).applyMatrix4(parent.clone().invert());
    o.position = rounded(local);
    const m = parent.clone().multiply(new THREE.Matrix4().compose(local, quaternion(o.rotation), scaleOf(o.scale)));
    placed.set(id, m);
    return m;
  };
  for (const id of own) if (byId.has(id)) matrixOf(id);
}

const DOWN = new THREE.Vector3(0, -1, 0);

/** Turn each aimed spot or directional light so its -y points at its aim point, from where it sits at rest. */
function aimLights(doc: SceneDoc, aims: Map<string, Vec3>) {
  if (!aims.size) return;
  const { c, world } = restMatrices(doc);
  for (const o of doc.objects) {
    const aim = aims.get(o.id);
    if (!aim || o.type !== 'light' || (o.kind ?? 'point') === 'point') continue;
    const parent = o.parent && c.parents[o.id] ? world(o.parent) : new THREE.Matrix4();
    const dir = new THREE.Vector3(...aim).sub(toVec(o.position).applyMatrix4(parent));
    if (dir.lengthSq() < 1e-8) continue;
    const turn = new THREE.Quaternion();
    parent.decompose(new THREE.Vector3(), turn, new THREE.Vector3());
    dir.applyQuaternion(turn.invert()).normalize();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(DOWN, dir));
    o.rotation = [e.x, e.y, e.z].map(r => round(THREE.MathUtils.radToDeg(r), 1) || 0);
  }
}

/**
 * Parts a light can be buried in. A model file's box is only its bounds, with air inside it where a light may
 * rightly sit, and a flat prop (a road, a floor) is too thin to hide one.
 */
const solidsOf = (doc: SceneDoc) => partsAt(doc).filter(p => !p.flat && p.type !== 'model');

/**
 * A spot or directional light inside a part is hidden by it. Its aim says which way it shines, so it slides out
 * that way until it clears every part: a headlight put in the middle of the car ends up on its front face. Only
 * a light the reply aimed moves, and never into the ground; the rest are left to the model (lightingProblems),
 * as is a point light, which shines every way and so has no side it plainly belongs on.
 */
function unburyAimed(doc: SceneDoc, aimed: ReadonlySet<string>): string[] {
  const lights = lightsAt(doc).filter(l => aimed.has(l.id) && l.kind !== 'point');
  const solids = solidsOf(doc);
  const inside = (p: THREE.Vector3) => solids.find(s => s.box.containsPoint(p));
  const buried = lights.filter(l => inside(l.position));
  if (!buried.length) return [];
  const { c, world } = restMatrices(doc);
  const byId = new Map(doc.objects.map(o => [o.id, o]));
  const fixes: string[] = [];
  for (const l of buried) {
    const first = inside(l.position)!;
    const at = l.position.clone();
    let part: Part | undefined = first;
    for (let i = 0; part && i < 8; i++) {
      const exit = new THREE.Ray(at.clone(), l.aim).intersectBox(part.box, new THREE.Vector3());
      if (!exit) break;
      at.copy(exit).addScaledVector(l.aim, 0.05);
      part = inside(at);
    }
    if (part || at.y < 0) continue;
    const o = byId.get(l.id)!;
    const parent = o.parent && c.parents[o.id] ? world(o.parent) : new THREE.Matrix4();
    o.position = rounded(at.applyMatrix4(parent.clone().invert()));
    fixes.push(`moved "${l.id}" out of "${first.id}" along its aim: inside the part, the part hid it`);
  }
  return fixes;
}

const LIGHTING_CHECKLIST = 'The model and its motion are fixed, so judge only the light: whether it reads as the request asks (direction, color, mood), the model stays readable in every frame, no light is buried in a part or aimed at nothing (see the LIGHTS rows), nothing clips to white, and each change of light happens at the moment it should. Keep writing positions and aims in world units.';

/** What makes a lighting reply worth another turn. `before` is the scene's lighting before the step ran. */
export function lightingProblems(doc: SceneDoc, before: string): string[] {
  const lit = lightingOf(doc);
  const lights = lit.objects.filter(o => o.type === 'light');
  const out: string[] = [];
  if (JSON.stringify(lightingReply(doc)) === before) out.push('The lighting is exactly as it was. Change it as the request asks.');
  if (lights.length > 8) out.push(`${lights.length} lights wash each other out and slow every frame. Use at most 6: a key, a fill, a rim and the sources the scene shows.`);
  const shadows = lights.filter(o => o.castShadow === true).length;
  if (shadows > 2) out.push(`${shadows} lights cast shadows, and each costs a shadow pass. Keep "castShadow" on the one or two lights that shape the scene.`);
  const animated = new Set(lit.timeline.flatMap(targetsOf));
  const dark = lights.filter(o => o.intensity === 0 && !animated.has(o.id)).map(o => o.id);
  if (dark.length) out.push(`${dark.map(id => `"${id}"`).join(', ')} stay${dark.length === 1 ? 's' : ''} at intensity 0 and nothing turns ${dark.length === 1 ? 'it' : 'them'} up. Give ${dark.length === 1 ? 'it' : 'each'} an intensity, or a step that raises it.`);
  const stage = stageOf(doc);
  if (stage.ambient + stage.keyLight < 0.2 && !lights.some(o => o.intensity !== 0)) out.push('Nothing lights the model: the stage is turned down and none of your lights is on. Add a light, or raise stage.ambient or stage.keyLight.');
  // Aiming is what sets a spot or directional light's rotation here, so one without a rotation was never aimed.
  const unaimed = lights.filter(o => (o.kind ?? 'point') !== 'point' && o.rotation === undefined).map(o => `"${o.id}"`);
  if (unaimed.length) out.push(`${unaimed.join(', ')} ${unaimed.length === 1 ? 'is a spot or directional light' : 'are spot or directional lights'} with no "aim", so ${unaimed.length === 1 ? 'it points' : 'they point'} straight down. Give each the world point it shines at.`);
  if (lights.length) {
    const solids = solidsOf(doc);
    // Closer than this, a spot is not lighting the part it points at so much as sitting on it.
    const touching = Math.max(0.05, 0.08 * restBounds(withoutLighting(doc)).getBoundingSphere(new THREE.Sphere()).radius);
    for (const l of lightsAt(doc)) {
      const part = solids.find(s => s.box.containsPoint(l.position));
      if (part) {
        out.push(`"${l.id}" sits inside "${part.id}" (${boxText(part.box)}), which hides it. Move it just outside that part, on the side its light comes from: below a hanging lamp or a bulb, above a fire or a candle, in front of a screen.`);
        continue;
      }
      if (l.kind !== 'spot') continue;
      const ray = new THREE.Ray(l.position, l.aim);
      const hit = new THREE.Vector3();
      const near = solids.find(s => ray.intersectBox(s.box, hit) && hit.distanceTo(l.position) < touching);
      if (near) out.push(`"${l.id}" shines straight into "${near.id}" from ${n(ray.intersectBox(near.box, hit)!.distanceTo(l.position))} away, so it lights only that patch. Aim it away from the part it is mounted on, at what it should light: a headlight at the ground ahead, a lamp at the floor or the table below it.`);
    }
  }
  return out;
}

export function lightingTask(input: { current: SceneDoc; prompt: string; images?: string[] }): GenerationTask {
  const { current } = input;
  const lighting = lightingOf(current);
  const before = JSON.stringify(lightingReply(current));
  const locked = current.objects.filter(o => !lighting.ids.has(o.id));
  const lockedIds = new Set(locked.map(o => o.id));
  const motion = modelView(current).timeline.filter(s => !isLightingStep(s, lighting.ids));
  const kept = Object.fromEntries(Object.entries(current.stage ?? {}).filter(([k]) => !(STAGE_LIGHTING as readonly string[]).includes(k)));
  return {
    messages: lightingMessages(current, input.prompt, input.images),
    schema: LIGHTING_SCHEMA,
    prepare(raw) {
      const reply: Raw = isObj(raw) ? raw : {};
      const fixes: string[] = [];

      // Only new lights and light groups: anything else in the reply would be a change to the model.
      const written = (Array.isArray(reply.lights) ? reply.lights : Array.isArray(reply.objects) ? reply.objects : []).filter(isObj);
      const aims = new Map<string, Vec3>();
      const own: Raw[] = [];
      for (const item of written) {
        const type = String(item.type ?? '').toLowerCase();
        const id = typeof item.id === 'number' ? String(item.id) : item.id;
        if ((type !== 'light' && type !== 'group') || typeof id !== 'string' || lockedIds.has(id)) continue;
        const { aim, ...rest } = item;
        if (isVec3(aim)) aims.set(id, aim);
        own.push({ ...rest, id, type });
      }
      if (own.length < written.length) fixes.push(`kept the model as it is: ignored ${written.length - own.length} object(s) in the reply that were not new lights`);
      // A group of the reply's that ended up holding no light would belong to the model from then on.
      const ids = lightingIds([...locked, ...own]);
      const lights = own.filter(o => ids.has(o.id as string));
      if (lights.length < own.length) fixes.push(`dropped ${own.length - lights.length} light group(s) with no light in them`);

      const draft = normalizeScene({ title: current.title, objects: [...structuredClone(locked), ...lights], timeline: Array.isArray(reply.timeline) ? reply.timeline : [] }, { together: false });
      fixes.push(...draft.fixes);
      const doc = draft.doc;
      const lit = lightingIds(doc.objects);
      placeInParents(doc, lit);
      aimLights(doc, aims);
      fixes.push(...unburyAimed(doc, new Set(aims.keys())));

      // Read the reply's steps with its own timing, then pin each lighting step to the second it starts, so it
      // runs alongside the model's motion however the reply sequenced it.
      const starts = new Map(compile(doc).steps.map(s => [s.index, s.start]));
      const timeline = doc.timeline.flatMap((s, i) => isLightingStep(s, lit) ? [{ ...s, at: round(starts.get(i) ?? 0, 3) }] : []);
      const moved = doc.timeline.filter(s => !isLightingStep(s, lit) && s.do !== 'wait').length;
      if (moved) fixes.push(`dropped ${moved} step(s) that did not animate a light: the model's motion stays as it was`);

      const stage = { ...kept, ...(isObj(reply.stage) ? Object.fromEntries(Object.entries(reply.stage).filter(([k]) => (STAGE_LIGHTING as readonly string[]).includes(k))) : {}) };
      return { raw: { title: current.title, stage, objects: doc.objects, timeline: [...structuredClone(motion), ...timeline] }, fixes };
    },
    // The motion was timed on purpose, and every lighting step is pinned to its second.
    together: false,
    output: lightingReply,
    quality: doc => lightingProblems(doc, before),
    checklist: LIGHTING_CHECKLIST,
  };
}
