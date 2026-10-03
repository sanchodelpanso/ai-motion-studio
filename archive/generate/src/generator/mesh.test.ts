import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, validateScene, type SceneDoc } from '../engine/index.ts';
import { fitSize, glbInfo, isGlb } from './glb.ts';
import { MESH_SYSTEM_PROMPT, meshAsset, meshPreview, meshQuality, meshSchema, meshSystemPrompt, meshTask, placeMesh, type MeshAsset } from './mesh.ts';
import { normalizeScene } from './normalize.ts';
import type { ChatClient, ChatRequest } from './ollama.ts';
import { generateScene } from './pipeline.ts';

/** A GLB container holding only its JSON chunk: enough for bounds, which come from accessor min/max. */
function glb(json: object) {
  let text = JSON.stringify(json);
  while (text.length % 4) text += ' ';
  const body = new TextEncoder().encode(text);
  const out = new Uint8Array(20 + body.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true); view.setUint32(4, 2, true); view.setUint32(8, out.length, true);
  view.setUint32(12, body.length, true); view.setUint32(16, 0x4e4f534a, true);
  out.set(body, 20);
  return out;
}

const asset: MeshAsset = { id: 'robot', src: 'models/robot-abc.glb', label: 'a toy robot', size: [1, 2, 0.5] };
const byId = (doc: SceneDoc) => Object.fromEntries(doc.objects.map(o => [o.id, o]));

function fakeClient(replies: string[]) {
  const requests: ChatRequest[] = [];
  const client: ChatClient = {
    async chat(req) {
      requests.push(req);
      const content = replies[Math.min(requests.length - 1, replies.length - 1)];
      req.onToken?.(content, content);
      return { content, evalCount: 10, evalSeconds: 0.1, loadSeconds: 0, totalSeconds: 0.1 };
    },
  };
  return { client, requests };
}

test('GLB bounds follow nested node transforms; sizes keep the proportions', () => {
  const bytes = glb({
    scene: 0, scenes: [{ nodes: [0] }],
    nodes: [
      { translation: [0, 1, 0], mesh: 0, children: [1] },
      // Twice as large and turned 90° around y: x runs along -z.
      { mesh: 1, scale: [2, 2, 2], rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2] },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 2 }] }, { primitives: [{ attributes: { POSITION: 1 } }] }],
    accessors: [{ count: 8, min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] }, { count: 3, min: [0, 0, 0], max: [1, 0.5, 0.25] }, { count: 36 }],
  });
  assert.equal(isGlb(bytes), true);
  const info = glbInfo(bytes);
  assert.deepEqual({ min: info.min, max: info.max }, { min: [-0.5, 0.5, -2], max: [0.5, 2, 0.5] });
  assert.deepEqual(info.size, [1, 1.5, 2.5]);
  assert.equal(info.meshes, 2);
  assert.equal(info.triangles, 13);
  assert.deepEqual(fitSize([1.16, 1.9, 0.55], 2), [1.221, 2, 0.579]);
  assert.throws(() => glbInfo(new TextEncoder().encode('{"asset":{}} is not binary glTF')), /Not a GLB/);
});

test('library files become assets with safe ids that do not clash with the rig', () => {
  const file = { name: 'stage-x', src: 'models/stage-x.glb', label: 'Stage', size: [2, 1, 1] as [number, number, number], triangles: 1, bytes: 1, created: 0, clips: [], source: 'import' as const };
  assert.deepEqual(meshAsset(file, 4, 90), { id: 'stage_model', src: 'models/stage-x.glb', label: 'Stage', size: [4, 2, 2], yaw: 90 });
  assert.equal(meshAsset({ ...file, label: '3D printer' }).id, 'm_3d_printer');
  const preview = meshPreview(meshAsset(file));
  assert.equal(validateScene(preview).ok, true, JSON.stringify(validateScene(preview).errors));
  assert.ok(preview.camera?.position, 'the turntable is framed');
});

test('the model keeps its file and size, whatever the reply calls it; missing rig groups come back', () => {
  const { raw, fixes } = placeMesh({
    title: 'Robot',
    objects: [
      { id: 'stage', type: 'group', parent: '', position: [0, 0, 0] },
      { id: 'robot_model', type: 'mesh', parent: 'body', position: [0, 0, 0], color: 'red', rotation: [0, 45, 0] },
      { id: 'robot2', type: 'model', parent: 'stage', src: 'other.glb' },
    ],
    timeline: [
      { do: 'by', target: 'robot_model', props: { position: [0, 0.5, 0] } },
      { do: 'by', target: 'base', props: { rotation: [0, 0, 10] }, repeat: 4, yoyo: true },
      { do: 'appear', target: ['robot2', 'robot_model'] },
      { do: 'pulse', target: 'robot2' },
    ],
  }, asset);
  const { doc } = normalizeScene(raw, { together: false });
  assert.equal(validateScene(doc).ok, true, JSON.stringify(validateScene(doc).errors));
  const o = byId(doc);
  assert.deepEqual({ type: o.robot.type, src: o.robot.src, size: o.robot.size, parent: o.robot.parent, color: o.robot.color, rotation: o.robot.rotation },
    { type: 'model', src: asset.src, size: asset.size, parent: 'body', color: undefined, rotation: [0, 0, 0] });
  assert.equal(o.robot2, undefined, 'a scene has one mesh');
  assert.deepEqual([o.body.parent, o.base.parent], ['base', 'stage'], 'the rig groups the reply relied on are restored');
  assert.deepEqual(doc.timeline.map(s => [s.do, s.target]), [['by', 'robot'], ['by', 'base'], ['appear', 'robot']]);
  assert.ok(fixes.some(f => f.includes('renamed the model "robot_model"')));
  assert.ok(fixes.some(f => f.includes('removed a second model "robot2"')));
  assert.ok(fixes.some(f => f.includes('rig groups "base", "body"')));
});

test('a reply without the model gets the whole rig, resting on the ground', () => {
  const { raw, fixes } = placeMesh({ title: 'x', objects: [], timeline: [{ do: 'appear', target: 'robot' }] }, { ...asset, yaw: 180 });
  const { doc } = normalizeScene(raw, { together: false });
  assert.equal(validateScene(doc).ok, true, JSON.stringify(validateScene(doc).errors));
  assert.deepEqual(doc.objects.map(o => o.id), ['stage', 'base', 'body', 'robot']);
  assert.deepEqual(byId(doc).body.position, [0, 1, 0]);
  assert.deepEqual(byId(doc).robot.rotation, [0, 180, 0], 'the facing fix is applied to the model itself');
  assert.ok(fixes.some(f => f.includes('added the model')));
  assert.deepEqual(meshQuality(doc, asset), ['Nothing moves. Animate the model through its groups: travel, hop, turn, tilt, sway, squash and stretch.']);
});

test('quality checks catch a sunk model and actions that all start at once', () => {
  const doc: SceneDoc = {
    version: 1, title: 'x',
    objects: [
      { id: 'stage', type: 'group', position: [0, 0, 0] },
      { id: 'body', type: 'group', parent: 'stage', position: [0, 0, 0] },
      { id: 'robot', type: 'model', parent: 'body', src: asset.src, size: asset.size, position: [0, 0, 0] },
    ],
    timeline: [
      { do: 'by', target: 'stage', props: { position: [4, 0, 0] }, duration: 4 },
      { do: 'by', target: 'body', props: { rotation: [0, 360, 0] }, duration: 4, at: '<' },
      { do: 'by', target: 'body', props: { position: [0, 1, 0] }, duration: 0.5, repeat: 8, yoyo: true, at: '<' },
      { do: 'pulse', target: 'robot', at: '<' },
    ],
  };
  const problems = meshQuality(doc, asset);
  assert.equal(problems.length, 2, problems.join('\n'));
  assert.match(problems[0], /1 units under the ground.*height 1/);
  assert.match(problems[1], /4 motions start at the same moment/);
  // Turning the rig around y keeps heights, so the check still applies; a tilt makes it give up.
  const tilted = { ...doc, objects: doc.objects.map(o => o.id === 'body' ? { ...o, rotation: [20, 0, 0] } : o) };
  assert.ok(!meshQuality(tilted, asset).some(p => p.includes('under the ground')));
});

test('the constrained-output schema knows the model and squash-and-stretch scales', () => {
  const schema = meshSchema(asset);
  const model = schema.properties.objects.items.anyOf.find((b: { properties: { type: { const?: string } } }) => b.properties.type.const === 'model');
  assert.deepEqual(model.properties.id, { const: 'robot' });
  const by = schema.properties.timeline.items.anyOf.find((b: { properties: { do: { const: string } } }) => b.properties.do.const === 'by');
  assert.equal(by.properties.props.properties.scale.anyOf.length, 2);
});

test('the mesh task runs through the shared pipeline, repairs timing, and keeps the file fixed', async () => {
  const reply = (together: boolean) => JSON.stringify({
    title: 'Robot',
    objects: [
      { id: 'stage', type: 'group', parent: '', position: [-3, 0, 0] },
      { id: 'base', type: 'group', parent: 'stage', position: [0, 0, 0] },
      { id: 'body', type: 'group', parent: 'base', position: [0, 1, 0] },
      { id: 'robot', type: 'model', parent: 'body', position: [0, 0, 0], src: 'models/hallucinated.glb', size: [5, 5, 5] },
    ],
    timeline: [
      { do: 'appear', target: 'robot', style: 'drop' },
      { do: 'by', target: 'stage', props: { position: [3, 0, 0] }, duration: 2.4, ease: 'inOutSine' },
      { do: 'by', target: 'body', props: { position: [0, 0.8, 0] }, duration: 0.3, repeat: 8, yoyo: true, at: '<' },
      { do: 'by', target: 'base', props: { rotation: [0, 35, 0] }, duration: 0.8, repeat: 4, yoyo: true, ...(together && { at: '<' }) },
      { do: 'by', target: 'base', props: { rotation: [0, 360, 0] }, duration: 1.2, ...(together && { at: '<' }) },
    ],
  });
  const { client, requests } = fakeClient([reply(true), reply(false)]);
  const result = await generateScene({ client, model: 'fake', prompt: 'ignored', task: meshTask({ asset, prompt: 'hops in, looks around, spins', image: 'iVBORw0KGgo=' }) });

  assert.equal(result.attempts.length, 2);
  assert.match(result.attempts[0].problems.join(' '), /start at the same moment/);
  assert.ok(result.attempts[0].fixes.includes("kept the model's file and size as given"));
  assert.equal(result.attempts[1].ok, true);
  const doc = result.doc!;
  assert.equal(validateScene(doc).ok, true);
  assert.deepEqual([byId(doc).robot.src, byId(doc).robot.size], [asset.src, asset.size]);
  const starts = compile(doc).steps.filter(s => s.targets.length).map(s => +s.start.toFixed(2));
  assert.deepEqual(starts, [0, 0.9, 0.9, 3.3, 6.5], 'the explicit timing is kept: no queued motions were merged');
  assert.ok(doc.timeline.some(s => s.target === 'camera'), 'the camera follows the traveling stage');

  const [first] = requests;
  assert.equal(first.messages[0].content, MESH_SYSTEM_PROMPT);
  assert.match(first.messages[1].content, /a toy robot.*"robot".*\[1, 2, 0\.5\].*Start from this rig.*Animate it: hops in, looks around, spins/s);
  assert.deepEqual(first.messages[1].images, ['iVBORw0KGgo=']);
  assert.deepEqual(first.format, meshSchema(asset));
});

test('a model built with its own clips is animated as a model with moving parts, not a rigid lump', () => {
  const rigged: MeshAsset = { ...asset, clips: [{ name: 'Walk', duration: 1.5 }, { name: 'Wave', duration: 0.8 }] };
  const prompt = meshSystemPrompt(rigged);
  assert.ok(!prompt.includes('ONE rigid piece'), 'the rigid-lump rule is dropped for a model that animates itself');
  assert.match(prompt, /BUILT WITH ITS OWN ANIMATION: "Walk" \(1\.5 s\), "Wave" \(0\.8 s\)/);
  assert.match(prompt, /"do": "play"/);
  // A file with no clips keeps the original instructions exactly.
  assert.equal(meshSystemPrompt(asset), MESH_SYSTEM_PROMPT);

  // Constrained decoding can only ask for a clip the file actually has.
  const play = meshSchema(rigged).properties.timeline.items.anyOf
    .find((b: { properties: { do: { const: string } } }) => b.properties.do.const === 'play');
  assert.deepEqual(play.properties.clip, { enum: ['Walk', 'Wave'] });
  assert.deepEqual(play.properties.target, { const: 'robot' });
  assert.ok(!meshSchema(asset).properties.timeline.items.anyOf.some((b: { properties: { do: { const: string } } }) => b.properties.do.const === 'play'));

  // Leaving the clips unplayed is a quality problem worth another turn.
  const staged = meshPreview({ ...rigged, clips: undefined });
  assert.match(meshQuality(staged, rigged).join(' '), /carries its own animation.*nothing plays it/);
  assert.ok(!meshQuality(meshPreview(rigged), rigged).some(p => p.includes('nothing plays it')));
});

test('the turntable preview runs a clipped model\'s own animation so a dead clip is obvious', () => {
  const rigged: MeshAsset = { ...asset, clips: [{ name: 'Walk', duration: 1.5 }] };
  const preview = meshPreview(rigged);
  assert.equal(validateScene(preview).ok, true, JSON.stringify(validateScene(preview).errors));
  const play = preview.timeline.find(s => s.do === 'play');
  assert.equal(play?.clip, 'Walk');
  assert.equal(play?.at, 0, 'it runs under the turntable rather than after it');
  assert.ok(!meshPreview(asset).timeline.some(s => s.do === 'play'));
});

test('changing a mesh scene sends the current scene and keeps the same mesh', () => {
  const current = meshPreview(asset);
  const [, user] = meshTask({ asset, prompt: 'spin faster', current }).messages;
  assert.match(user.content, /Here is the current scene:.*"src":"models\/robot-abc\.glb".*Change it: spin faster/s);
  assert.ok(!user.content.includes('"target":"camera"'), 'computed camera steps are left out');
  assert.equal(user.images, undefined);
});
