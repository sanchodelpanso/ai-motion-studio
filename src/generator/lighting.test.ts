import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateScene, type SceneDoc } from '../engine/index.ts';
import { LIGHTING_SYSTEM_PROMPT, lightingTask } from './lighting.ts';
import { geometryTable } from './inspect.ts';
import { lightingOf } from './lights.ts';
import { normalizeScene } from './normalize.ts';
import type { ChatClient, ChatRequest } from './ollama.ts';
import { lightsAt } from './parts.ts';
import { generateScene } from './pipeline.ts';
import { GENERATION_SCHEMA, SCENE_SCHEMA, SCENE_SYSTEM_PROMPT, SYSTEM_PROMPT } from './prompt.ts';
import { sceneTask } from './scene.ts';
import { sequenceTask } from './sequence.ts';
import { isAnimated, meshStepDoc } from './steps.ts';
import type { MeshFile } from './trellis.ts';

/** Replies in turn, repeating the last one, and records every request. */
function fake(...replies: object[]) {
  const requests: ChatRequest[] = [];
  const client: ChatClient = {
    async chat(req) {
      requests.push(req);
      const content = JSON.stringify(replies[Math.min(requests.length, replies.length) - 1]);
      req.onToken?.(content, content);
      return { content, evalCount: 20, evalSeconds: 0.1, loadSeconds: 0, totalSeconds: 0.1 };
    },
  };
  return { client, requests };
}
const run = (reply: object, task: Parameters<typeof generateScene>[0]['task']) => {
  const f = fake(reply);
  return generateScene({ client: f.client, model: 'fake', prompt: 'ignored', repairs: 0, task }).then(result => ({ ...result, requests: f.requests }));
};

const CAR: SceneDoc = {
  version: 1, title: 'Car',
  objects: [
    { id: 'car', type: 'group', position: [0, 0, 0] },
    { id: 'body', type: 'shape', parent: 'car', shape: 'box', size: [3, 1, 1.6], position: [0, 0.9, 0], color: '#c62f2a' },
    { id: 'cabin', type: 'shape', parent: 'car', shape: 'box', size: [1.6, 0.7, 1.4], position: [-0.3, 1.75, 0], color: '#ece6d6' },
    { id: 'wheel_f', type: 'group', parent: 'car', position: [1, 0.4, 0] },
    { id: 'tyre_f', type: 'shape', parent: 'wheel_f', shape: 'cylinder', size: [0.8, 1.7, 0.8], rotation: [90, 0, 0], position: [0, 0, 0], color: '#23272e' },
    { id: 'wheel_r', type: 'group', parent: 'car', position: [-1, 0.4, 0] },
    { id: 'tyre_r', type: 'shape', parent: 'wheel_r', shape: 'cylinder', size: [0.8, 1.7, 0.8], rotation: [90, 0, 0], position: [0, 0, 0], color: '#23272e' },
  ],
  timeline: [
    { do: 'appear', target: 'car', style: 'rise' },
    { do: 'by', target: ['wheel_f', 'wheel_r'], props: { rotation: [0, 0, -360] }, duration: 1, ease: 'linear', repeat: 4 },
  ],
};

/** The car as the lighting step leaves it: a moon fixed in the world, a headlight riding on the car, a light on a wheel. */
const LIT: SceneDoc = {
  ...CAR,
  stage: { lighting: 'dramatic', ambient: 0.3, background: '#101522', floor: true, floorY: -0.002 },
  objects: [
    ...CAR.objects,
    { id: 'moon', type: 'light', kind: 'directional', position: [-4, 6, 3], rotation: [-30, 0, 40], color: '#cfe4ff', intensity: 1 },
    { id: 'headlight', type: 'light', parent: 'car', kind: 'spot', position: [1.6, 0.9, 0], rotation: [0, 0, 110], color: '#fff2cc', intensity: 0 },
    { id: 'hub_light', type: 'light', parent: 'wheel_f', kind: 'point', position: [0, 0, 1], color: '#ff3030', intensity: 4 },
  ],
  timeline: [
    ...CAR.timeline,
    { do: 'to', target: 'headlight', props: { intensity: 30 }, at: 1.5, duration: 0.4 },
    { do: 'to', target: 'cabin', props: { glow: 0.5 }, at: 1.5, duration: 0.4 },
  ],
};

const noCamera = (doc: SceneDoc) => doc.timeline.filter(s => s.do !== 'camera' && s.target !== 'camera');
const byId = (doc: SceneDoc, id: string) => doc.objects.find(o => o.id === id);

test('the lighting step adds lights, stage lighting and light steps, and leaves the model and its motion alone', async () => {
  const result = await run({
    stage: { lighting: 'dramatic', ambient: 0.3, keyLight: 0.2, background: '#101522', floor: false },
    lights: [
      { id: 'moon', type: 'light', parent: '', kind: 'directional', position: [-4, 6, 3], aim: [0, 0, 0], color: '#cfe4ff', intensity: 1 },
      { id: 'headlight', type: 'light', parent: 'car', kind: 'spot', position: [1.6, 0.9, 0], aim: [4, 0, 0], color: '#fff2cc', intensity: 0 },
      { id: 'body', type: 'group', parent: '', position: [0, 0, 0] },
      { id: 'lamp_post', type: 'shape', parent: '', shape: 'cylinder', size: [0.2, 3, 0.2], position: [3, 1.5, 0], color: '#333333' },
    ],
    timeline: [
      { do: 'to', target: 'headlight', props: { intensity: 30 }, at: 1.5, duration: 0.4 },
      { do: 'to', target: 'cabin', props: { glow: 0.4 }, at: 1.5, duration: 0.4 },
      { do: 'by', target: 'car', props: { position: [2, 0, 0] }, duration: 2 },
      // No "at": it follows the reply's own previous step, the car's, which ends at 3.9 s.
      { do: 'to', target: 'moon', props: { intensity: 0.4 }, duration: 2 },
    ],
  }, lightingTask({ current: CAR, prompt: 'night, and the headlights come on' }));

  const attempt = result.attempts[0];
  assert.equal(attempt.ok, true, [...attempt.errors.map(e => e.message), ...attempt.problems].join('\n'));
  const doc = result.doc!;
  assert.equal(validateScene(doc).ok, true);

  const request = result.requests[0];
  assert.equal(request.messages[0].content, LIGHTING_SYSTEM_PROMPT);
  assert.deepEqual(Object.keys((request.format as any).properties), ['stage', 'lights', 'timeline']);
  assert.match(request.messages[1].content, /wheel_f in car: pivot \[1, 0\.4, 0\]/);
  assert.match(request.messages[1].content, /body \(box in car, #c62f2a\): x \[-1\.5, 1\.5\] y \[0\.4, 1\.4\] z \[-0\.8, 0\.8\]/);
  assert.match(request.messages[1].content, /The whole model spans x \[-1\.5, 1\.5\] y \[0, 2\.1\]/);
  assert.match(request.messages[1].content, /MOTION \(read-only.*\n.*\n.*appear rise car/s);
  assert.match(request.messages[1].content, /only the default stage lighting\.\n\nLight it: night, and the headlights come on$/);

  // The model is untouched: every part and group, and the motion in front of the light steps.
  assert.deepEqual(doc.objects.filter(o => o.type !== 'light'), CAR.objects);
  assert.deepEqual(noCamera(doc).slice(0, 2), CAR.timeline);
  assert.ok(attempt.fixes.includes('kept the model as it is: ignored 2 object(s) in the reply that were not new lights'));
  assert.ok(attempt.fixes.includes('dropped 1 step(s) that did not animate a light: the model\'s motion stays as it was'));

  // A spot stays a spot, and a light left at the top stays in the world rather than riding on the car.
  assert.equal(byId(doc, 'headlight')?.kind, 'spot');
  assert.equal(byId(doc, 'headlight')?.parent, 'car');
  assert.equal(byId(doc, 'moon')?.parent, undefined);
  // Aimed lights point where they were aimed.
  const aims = new Map(lightsAt(doc).map(l => [l.id, l.aim]));
  const headlight = aims.get('headlight')!, moon = aims.get('moon')!;
  const h = Math.hypot(2.4, 0.9), m = Math.hypot(4, 6, 3);
  for (const [got, want] of [[headlight.x, 2.4 / h], [headlight.y, -0.9 / h], [headlight.z, 0], [moon.x, 4 / m], [moon.y, -6 / m], [moon.z, -3 / m]]) assert.ok(Math.abs(got - want) < 1e-2, `${got} vs ${want}`);

  // Light steps are pinned to the second they start, so they run alongside the motion.
  // A part may glow with its light: that changes how it shines, not the part.
  assert.deepEqual(noCamera(doc).slice(2), [
    { do: 'to', target: 'headlight', props: { intensity: 30 }, at: 1.5, duration: 0.4 },
    { do: 'to', target: 'cabin', props: { glow: 0.4 }, at: 1.5, duration: 0.4 },
    { do: 'to', target: 'moon', props: { intensity: 0.4 }, duration: 2, at: 3.9 },
  ]);
  // The lighting keys come from the reply; the floor stays with framing.
  assert.deepEqual({ ...doc.stage, floorY: undefined }, { lighting: 'dramatic', ambient: 0.3, keyLight: 0.2, background: '#101522', floor: true, floorY: undefined });
});

test('relighting replaces the whole lighting and keeps the motion', async () => {
  const result = await run({
    stage: { lighting: 'studio', ambient: 1, keyLight: 1, background: '#dfe7ef' },
    lights: [{ id: 'sun', type: 'light', parent: '', kind: 'directional', position: [5, 8, 5], aim: [0, 1, 0], color: '#fff4e0', intensity: 2 }],
    timeline: [],
  }, lightingTask({ current: LIT, prompt: 'bright daylight instead' }));

  const doc = result.doc!;
  assert.equal(result.attempts[0].ok, true, result.attempts[0].problems.join('\n'));
  assert.match(result.requests[0].messages[1].content, /Current lighting:\n\{"stage":\{"lighting":"dramatic".*"id":"hub_light".*\n\nChange the lighting: bright daylight instead$/s);
  assert.doesNotMatch(result.requests[0].messages[1].content, /Read-only objects[^\n]*\n[^\n]*"moon"/);
  assert.deepEqual(lightingOf(doc).objects.map(o => o.id), ['sun']);
  assert.deepEqual(noCamera(doc), CAR.timeline);
  assert.equal(doc.stage?.background, '#dfe7ef');
});

test('lights are written in world units, and one buried in a part is moved out or sent back', async () => {
  const street: SceneDoc = {
    version: 1, title: 'Street',
    objects: [
      { id: 'street', type: 'group', position: [0, 0, 0] },
      ...CAR.objects.map(o => o.id === 'car' ? { ...o, parent: 'street' } : o),
      { id: 'lamp_post', type: 'group', parent: 'street', position: [-2.6, 0, -1.2] },
      { id: 'pole', type: 'shape', parent: 'lamp_post', shape: 'cylinder', size: [0.14, 3.6, 0.14], position: [0, 1.8, 0], color: '#3a3f47' },
      { id: 'lamp_head', type: 'shape', parent: 'lamp_post', shape: 'cone', size: [0.5, 0.3, 0.5], position: [0.8, 3.4, 0], rotation: [180, 0, 0], color: '#f2ead0' },
    ],
    timeline: [],
  };
  const headlight = { id: 'headlight', type: 'light', parent: 'car', kind: 'spot', position: [0, 0.9, 0], aim: [6, 0.5, 0], color: '#fff2cc', intensity: 30 };
  const lamp = { id: 'street_lamp', type: 'light', parent: 'lamp_post', kind: 'point', position: [-1.8, 3.4, -1.2], color: '#ffd9a8', intensity: 20 };
  const f = fake(
    { stage: { lighting: 'studio', ambient: 0.3, keyLight: 0.2, background: '#101522' }, lights: [headlight, lamp], timeline: [] },
    { stage: { lighting: 'studio', ambient: 0.3, keyLight: 0.2, background: '#101522' }, lights: [headlight, { ...lamp, position: [-1.8, 3.1, -1.2] }], timeline: [] },
  );
  const result = await generateScene({ client: f.client, model: 'fake', prompt: 'ignored', repairs: 1, task: lightingTask({ current: street, prompt: 'night' }) });

  assert.match(f.requests[0].messages[1].content, /lamp_post in street: pivot \[-2\.6, 0, -1\.2\]/);
  assert.match(f.requests[0].messages[1].content, /lamp_head \(cone in lamp_post, #f2ead0\): x \[-2\.05, -1\.55\]/);
  // A point light has no aim to say which way out it belongs, so the model is asked.
  assert.equal(result.attempts[0].ok, false);
  assert.match(result.attempts[0].problems.join('\n'), /"street_lamp" sits inside "lamp_head" \(x \[-2\.05, -1\.55\] y \[3\.25, 3\.55\]/);
  assert.equal(result.attempts[1].ok, true, result.attempts[1].problems.join('\n'));
  // A spot slides out along its aim, to just past the car's front face.
  assert.ok(result.attempts[0].fixes.includes('moved "headlight" out of "body" along its aim: inside the part, the part hid it'));
  const doc = result.doc!;
  const [x, y, z] = byId(doc, 'headlight')!.position as number[];
  assert.ok(Math.abs(x - 1.55) < 0.01 && Math.abs(y - 0.797) < 0.01 && z === 0, String([x, y, z]));
  // Stored relative to the group each rides in.
  assert.deepEqual(byId(doc, 'street_lamp'), { id: 'street_lamp', type: 'light', parent: 'lamp_post', kind: 'point', position: [0.8, 3.1, 0], color: '#ffd9a8', intensity: 20 });
});

test('a spot with no aim, or aimed into the part it sits on, is sent back; one aimed at the ground lights the floor', async () => {
  const unaimed = await run({
    stage: { lighting: 'studio', ambient: 1, keyLight: 1, background: '#2a2e35' },
    lights: [{ id: 'lamp', type: 'light', parent: '', kind: 'spot', position: [3, 4, 3], color: '#ffffff', intensity: 20 }],
    timeline: [],
  }, lightingTask({ current: CAR, prompt: 'a lamp' }));
  assert.match(unaimed.attempts[0].problems.join('\n'), /"lamp" is a spot or directional light with no "aim", so it points straight down/);

  const backwards = await run({
    stage: { lighting: 'studio', ambient: 1, keyLight: 1, background: '#2a2e35' },
    lights: [{ id: 'headlight', type: 'light', parent: 'car', kind: 'spot', position: [1.56, 0.9, 0], aim: [0, 0.9, 0], color: '#ffffff', intensity: 20 }],
    timeline: [],
  }, lightingTask({ current: CAR, prompt: 'headlights' }));
  assert.match(backwards.attempts[0].problems.join('\n'), /"headlight" shines straight into "body" from 0\.06 away/);

  const down = { ...LIT, objects: [...LIT.objects, { id: 'pool', type: 'light', kind: 'spot', position: [3, 4, 3], rotation: [0, 0, 0], color: '#ffffff', intensity: 20 }] };
  const row = geometryTable(down).split('\n').find(line => line.startsWith('pool'))!;
  assert.match(row, /-> lights the floor at \[3, 3\], 4 away$/);
});

test('a lighting reply that changes nothing is sent back', async () => {
  const f = fake({ stage: {}, lights: [], timeline: [] });
  const result = await generateScene({ client: f.client, model: 'fake', prompt: 'ignored', repairs: 1, task: lightingTask({ current: CAR, prompt: 'light it' }) });
  assert.deepEqual(result.attempts[0].problems, ['The lighting is exactly as it was. Change it as the request asks.']);
  assert.equal(f.requests.length, 2);
});

test('a lighting review sees only the lighting, in world units with an aim rather than a rotation', async () => {
  const f = fake({
    stage: { lighting: 'soft', ambient: 0.8, keyLight: 1, background: '#2a2e35' },
    lights: [{ id: 'key', type: 'light', parent: '', kind: 'spot', position: [0, 4, 4], aim: [0, 0, 0], color: '#ffffff', intensity: 30 }],
    timeline: [],
  });
  await generateScene({ client: f.client, model: 'fake', prompt: 'ignored', reviews: 1, review: async () => ({ text: 'Looks fine.' }), task: lightingTask({ current: CAR, prompt: 'a key light' }) });
  const turn = f.requests[1].messages;
  const draft = JSON.parse(turn.at(-2)!.content);
  assert.deepEqual(Object.keys(draft), ['stage', 'lights', 'timeline']);
  const [{ aim, ...key }] = draft.lights;
  assert.deepEqual(key, { id: 'key', type: 'light', parent: '', kind: 'spot', position: [0, 4, 4], color: '#ffffff', intensity: 30 });
  // Still on the line through [0, 0, 0] it was aimed at.
  assert.equal(aim[0], 0);
  assert.ok(Math.abs(aim[1] - aim[2]) < 0.02 && aim[1] < 4, String(aim));
  assert.match(turn.at(-1)!.content, /judge only the light/);
});

test('animating a lit scene keeps its lights and light steps, and does not let the animator touch them', async () => {
  const result = await run({
    timeline: [
      { do: 'by', target: 'car', props: { rotation: [0, 360, 0] }, duration: 2, ease: 'linear', repeat: 3 },
      { do: 'to', target: 'headlight', props: { intensity: 5 }, duration: 1 },
      { do: 'to', target: 'cabin', props: { glow: 1 }, duration: 1 },
    ],
  }, sequenceTask({ current: LIT, prompt: 'turn around slowly' }));

  const doc = result.doc!;
  assert.equal(result.attempts[0].ok, true, result.attempts[0].problems.join('\n'));
  assert.doesNotMatch(result.requests[0].messages[1].content, /headlight|moon|hub_light|glow/);
  assert.deepEqual(doc.objects, LIT.objects);
  assert.deepEqual(noCamera(doc), [
    { do: 'by', target: 'car', props: { rotation: [0, 360, 0] }, duration: 2, ease: 'linear', repeat: 3 },
    ...LIT.timeline.slice(2),
  ]);
  assert.ok(result.attempts[0].fixes.includes('dropped 2 step(s) that animated the lighting: lights and glow belong to the lighting step'));
  assert.equal(doc.stage?.lighting, 'dramatic');
});

test('a light switching on is not motion: the animator still has to move something', async () => {
  const result = await run({ timeline: [{ do: 'wait', duration: 1 }] }, sequenceTask({ current: { ...LIT, timeline: [LIT.timeline[2]] }, prompt: 'spin' }));
  assert.deepEqual(result.attempts[0].problems, ['Nothing is animated. Add steps that move, turn or reveal parts of the model.']);
  assert.equal(isAnimated({ ...LIT, timeline: [LIT.timeline[2]] }), false);
  assert.equal(isAnimated(LIT), true);
});

test('changing a lit scene keeps its lights, except those whose group the change removed', async () => {
  const changed = CAR.objects.filter(o => o.id !== 'wheel_f' && o.id !== 'tyre_f').map(o => o.id === 'body' ? { ...o, color: '#2e5a8a' } : o);
  const result = await run({
    title: 'Car',
    objects: [...changed.map(o => ({ parent: '', ...o })), { id: 'extra', type: 'light', parent: 'car', kind: 'point', position: [0, 3, 0], color: '#ffffff', intensity: 10 }],
  }, sceneTask({ prompt: 'remove the front wheel and paint it blue', current: LIT }));

  const doc = result.doc!;
  assert.equal(result.attempts[0].ok, true, result.attempts[0].problems.join('\n'));
  assert.doesNotMatch(result.requests[0].messages[1].content, /headlight|moon|hub_light/);
  assert.deepEqual(lightingOf(doc).objects, LIT.objects.filter(o => o.id === 'moon' || o.id === 'headlight'));
  assert.equal(byId(doc, 'body')?.color, '#2e5a8a');
  const fixes = result.attempts[0].fixes;
  assert.ok(fixes.includes('ignored 1 light(s) in the reply: the scene is lit in its own step'));
  assert.ok(fixes.includes('kept the scene\'s 2 light(s) as they are'));
  assert.ok(fixes.includes('dropped 1 light(s) whose group the change removed'));
  assert.deepEqual(noCamera(doc).slice(-2), LIT.timeline.slice(2));
  assert.equal(doc.stage?.background, '#101522');
});

test('the still scene step builds no lights: they are its own step', () => {
  const types = (schema: any) => schema.properties.objects.items.anyOf.map((b: any) => b.properties.type.const);
  assert.ok(!types(SCENE_SCHEMA).includes('light'));
  assert.ok(types(GENERATION_SCHEMA).includes('light'));
  assert.doesNotMatch(SCENE_SYSTEM_PROMPT, /- light: /);
  assert.match(SCENE_SYSTEM_PROMPT, /Do not add lights: the scene is lit in a separate step/);
  assert.match(SYSTEM_PROMPT, /- light: /);
});

test('the normalizer keeps a light\'s kind, leaves top-level lights in the world, and reads the stage', () => {
  const { doc, fixes } = normalizeScene({
    title: 'Lamp',
    stage: { lighting: 'noir', ambient: 9, background: 'navy', exposure: '1.5', floorY: 'low', fog: true },
    objects: [
      { id: 'root', type: 'group', parent: '', position: [0, 0, 0] },
      { id: 'post', type: 'shape', parent: 'root', shape: 'cylinder', size: [0.2, 3, 0.2], position: [0, 1.5, 0], color: '#333333' },
      { id: 'rig', type: 'group', parent: '', position: [0, 1, 0] },
      { id: 'lamp', type: 'light', parent: 'rig', kind: 'spot', position: [0, 3, 0], color: '#ffd9a8', intensity: 20 },
      { id: 'loose', type: 'shape', parent: '', shape: 'box', size: [1, 1, 1], position: [2, 0.5, 0], color: '#ff0000' },
    ],
    timeline: [],
  });
  assert.equal(doc.objects.find(o => o.id === 'lamp')?.kind, 'spot');
  assert.equal(doc.objects.find(o => o.id === 'rig')?.parent, undefined);
  assert.equal(doc.objects.find(o => o.id === 'loose')?.parent, 'root');
  assert.deepEqual(doc.stage, { ambient: 4, background: '#23395d', exposure: 1.5 });
  for (const f of ['stage: ignored lighting "noir"', 'stage.ambient 9 → 4 (it runs from 0 to 4)', 'stage: dropped floorY', 'stage: removed unsupported "fog"']) assert.ok(fixes.includes(f), f);
});

test('a Blender step keeps the lighting around a kept model, and says when a new model file loses its lights', () => {
  const file = (name: string): MeshFile => ({ name, src: `models/${name}.glb`, label: 'lamp', size: [1, 2, 1], triangles: 100, bytes: 1000, created: 0, clips: [], source: 'blender' });
  const asset = { id: 'lamp', src: 'models/old.glb', label: 'lamp', size: [1, 2, 1] as [number, number, number] };
  const modelScene: SceneDoc = {
    version: 1, title: 'Lamp', stage: { lighting: 'dramatic', background: '#101522' },
    objects: [
      { id: 'stage', type: 'group', position: [0, 0, 0] },
      { id: 'base', type: 'group', parent: 'stage', position: [0, 0, 0] },
      { id: 'body', type: 'group', parent: 'base', position: [0, 1, 0] },
      { id: 'lamp', type: 'model', parent: 'body', src: asset.src, size: asset.size, position: [0, 0, 0] },
      { id: 'bulb', type: 'light', parent: 'body', kind: 'point', position: [0, 1.2, 0.3], color: '#ffd9a8', intensity: 12 },
    ],
    timeline: [{ do: 'to', target: 'bulb', props: { intensity: 40 }, at: 1, duration: 1 }],
  };
  const edited = meshStepDoc({ mesh: file('new'), step: 'edit', previous: { doc: modelScene, asset }, previousFile: file('old') });
  assert.deepEqual(lightingOf(edited.doc).objects, [modelScene.objects[4]]);
  assert.deepEqual(noCamera(edited.doc), modelScene.timeline);
  assert.equal(edited.doc.stage?.background, '#101522');

  const fromShapes = meshStepDoc({ mesh: file('new'), step: 'edit', previous: { doc: LIT } });
  assert.deepEqual(lightingOf(fromShapes.doc).objects, []);
  assert.equal(fromShapes.doc.stage?.lighting, 'dramatic');
  assert.ok(fromShapes.notes.includes('The scene is one model now, so its lights were not carried over. Light it again.'));
});
