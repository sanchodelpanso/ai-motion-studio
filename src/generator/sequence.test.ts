import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateScene, type SceneDoc } from '../engine/index.ts';
import { meshTask, type MeshAsset } from './mesh.ts';
import type { ChatClient, ChatRequest } from './ollama.ts';
import { generateScene } from './pipeline.ts';
import { sequenceSchema, sequenceTask } from './sequence.ts';

function fake(reply: object) {
  let request: ChatRequest | undefined;
  const client: ChatClient = {
    async chat(req) {
      request = req;
      const content = JSON.stringify(reply);
      req.onToken?.(content, content);
      return { content, evalCount: 20, evalSeconds: 0.1, loadSeconds: 0, totalSeconds: 0.1 };
    },
  };
  return { client, request: () => request! };
}

const current: SceneDoc = {
  version: 1,
  title: 'Locked robot',
  objects: [
    { id: 'robot', type: 'group', position: [0, 0, 0] },
    { id: 'body', type: 'shape', parent: 'robot', shape: 'box', size: [1, 1.5, 0.7], position: [0, 0.75, 0], color: '#3b7dd8' },
    { id: 'head', type: 'shape', parent: 'robot', shape: 'sphere', size: [0.7, 0.7, 0.7], position: [0, 1.8, 0], color: '#f2c94c' },
    { id: 'eye', type: 'shape', parent: 'robot', shape: 'sphere', size: [0.15, 0.15, 0.15], position: [0, 1.85, 0.35], color: '#1f2328' },
  ],
  timeline: [{ do: 'appear', target: 'robot' }, { do: 'pulse', target: 'robot' }],
};

test('sequence mode requests only a timeline and locks title and objects', async () => {
  const replacement = [
    { do: 'appear', target: 'robot', style: 'rise' },
    { do: 'by', target: 'robot', props: { rotation: [0, 360, 0] }, duration: 2, ease: 'linear', repeat: 4 },
  ];
  const run = fake({ title: 'Changed title', objects: [{ id: 'hacked', type: 'shape' }], timeline: replacement });
  const result = await generateScene({
    client: run.client, model: 'fake', prompt: 'ignored',
    task: sequenceTask({ current, prompt: 'keep the entrance, then spin faster' }),
  });

  assert.equal(result.attempts[0].ok, true, result.attempts[0].problems.join('\n'));
  assert.equal(result.doc?.title, current.title);
  assert.deepEqual(result.doc?.objects, current.objects);
  assert.deepEqual(result.doc?.timeline.slice(0, 2), replacement);
  assert.ok(result.attempts[0].fixes.includes('kept the model fixed; changed only its sequence'));
  assert.deepEqual(Object.keys((run.request().format as any).properties), ['timeline']);
  assert.match(run.request().messages[1].content, /Read-only objects:.*Current sequence:.*Modify the sequence: keep the entrance, then spin faster/s);
  assert.equal(validateScene(result.doc!).ok, true);
});

test('sequence mode reuses the mesh task while keeping the GLB asset fixed', async () => {
  const asset: MeshAsset = { id: 'lamp', src: 'models/lamp.glb', label: 'a desk lamp', size: [1, 2, 1] };
  const meshCurrent: SceneDoc = {
    version: 1, title: 'Lamp',
    objects: [
      { id: 'stage', type: 'group', position: [0, 0, 0] },
      { id: 'base', type: 'group', parent: 'stage', position: [0, 0, 0] },
      { id: 'body', type: 'group', parent: 'base', position: [0, 1, 0] },
      { id: 'lamp', type: 'model', parent: 'body', src: asset.src, size: asset.size, position: [0, 0, 0] },
    ],
    timeline: [{ do: 'appear', target: 'lamp' }, { do: 'pulse', target: 'lamp' }],
  };
  const replacement = [
    { do: 'appear', target: 'lamp', style: 'fade' },
    { do: 'by', target: 'base', props: { rotation: [0, 360, 0] }, duration: 3, ease: 'linear', repeat: 3 },
  ];
  const run = fake({ timeline: replacement });
  const base = meshTask({ asset, current: meshCurrent, prompt: 'turn slowly' });
  const result = await generateScene({ client: run.client, model: 'fake', prompt: 'ignored', task: sequenceTask({ current: meshCurrent, prompt: 'turn slowly', base }) });

  const model = result.doc?.objects.find(object => object.id === 'lamp');
  assert.deepEqual({ src: model?.src, size: model?.size }, { src: asset.src, size: asset.size });
  assert.deepEqual(result.doc?.timeline.slice(0, 2), replacement);
  assert.deepEqual(Object.keys((run.request().format as any).properties), ['timeline']);
});

test('sequence schema can be built from the shapes schema without mutating it', () => {
  const schema = sequenceSchema() as any;
  assert.deepEqual(Object.keys(schema.properties), ['timeline']);
  assert.deepEqual(schema.required, ['timeline']);
});
