import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateScene, type SceneDoc } from '../engine/index.ts';
import type { ChatClient, ChatRequest } from './ollama.ts';
import { generateScene } from './pipeline.ts';
import { SCENE_SYSTEM_PROMPT } from './prompt.ts';
import { sceneTask } from './scene.ts';
import { SEQUENCE_SYSTEM_PROMPT, sequenceTask } from './sequence.ts';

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

const OBJECTS = [
  { id: 'mill', type: 'group', parent: '', position: [0, 0, 0] },
  { id: 'tower', type: 'shape', parent: 'mill', shape: 'cylinder', size: [1, 3, 1], position: [0, 1.5, 0], color: '#c9b79c' },
  { id: 'roof', type: 'shape', parent: 'mill', shape: 'cone', size: [1.3, 0.8, 1.3], position: [0, 3.4, 0], color: '#8a3b2e' },
  { id: 'hub', type: 'group', parent: 'mill', position: [0, 2.6, 0.55] },
  { id: 'blade_a', type: 'shape', parent: 'hub', shape: 'box', size: [0.25, 1.6, 0.05], position: [0, 0.8, 0], color: '#f2efe8' },
  { id: 'blade_b', type: 'shape', parent: 'hub', shape: 'box', size: [0.25, 1.6, 0.05], position: [0, -0.8, 0], color: '#f2efe8' },
];
// As the normalizer leaves it: the root group has no parent at all.
const STILL: SceneDoc = { version: 1, title: 'Windmill', objects: OBJECTS.map(({ parent, ...o }) => parent ? { ...o, parent } : o) as SceneDoc['objects'], timeline: [] };
const SPIN = { do: 'by', target: 'hub', props: { rotation: [0, 0, -360] }, duration: 2, ease: 'linear', repeat: 5 };

test('step 1 builds a still scene: only title and objects are asked for, and any animation is dropped', async () => {
  const run = fake({ title: 'Windmill', objects: OBJECTS, timeline: [SPIN, SPIN] });
  const result = await generateScene({ client: run.client, model: 'fake', prompt: 'ignored', task: sceneTask({ prompt: 'a windmill with four sails' }) });

  assert.equal(result.attempts[0].ok, true, result.attempts[0].problems.join('\n'));
  assert.deepEqual(result.doc?.timeline, []);
  assert.ok(result.attempts[0].fixes.some(f => f.includes('stays still until you animate it')));
  const request = run.requests[0];
  assert.deepEqual(Object.keys((request.format as any).properties), ['title', 'objects']);
  assert.equal(request.messages[0].content, SCENE_SYSTEM_PROMPT);
  assert.match(request.messages[1].content, /Build this still 3D scene: a windmill with four sails/);
  assert.equal(validateScene(result.doc!).ok, true);
});

test('a still scene is not asked to move', async () => {
  const run = fake({ title: 'Windmill', objects: OBJECTS });
  const result = await generateScene({ client: run.client, model: 'fake', prompt: 'ignored', repairs: 2, task: sceneTask({ prompt: 'a windmill' }) });
  assert.equal(run.requests.length, 1, 'no repair turn for a missing animation');
  assert.ok(!result.attempts[0].problems.some(p => /animat/i.test(p)));
});

test('step 2 changes an animated scene but keeps its timeline, minus steps for removed objects', async () => {
  const animated: SceneDoc = {
    ...STILL,
    timeline: [
      { do: 'appear', target: ['tower', 'roof', 'blade_b'], style: 'rise' },
      { do: 'pulse', target: 'blade_b' },
      SPIN as SceneDoc['timeline'][number],
    ],
  };
  const changed = OBJECTS.filter(o => o.id !== 'blade_b').map(o => o.id === 'roof' ? { ...o, color: '#2e5a8a' } : o);
  const run = fake({ title: 'Windmill', objects: changed, timeline: [{ do: 'wait', duration: 1 }] });
  const result = await generateScene({ client: run.client, model: 'fake', prompt: 'ignored', task: sceneTask({ prompt: 'make the roof blue and remove a blade', current: animated }) });

  assert.deepEqual(result.doc?.timeline, [
    { do: 'appear', target: ['tower', 'roof'], style: 'rise' },
    SPIN,
  ]);
  assert.equal(result.doc?.objects.find(o => o.id === 'roof')?.color, '#2e5a8a');
  assert.ok(result.attempts[0].fixes.includes('dropped 1 animation step(s) whose objects the change removed'));
  const user = run.requests[0].messages[1].content;
  assert.match(user, /^Here is the current scene/);
  assert.match(user, /which you cannot change/);
  assert.match(user, /Change it: make the roof blue/);
});

test('step 3 animates a still scene without touching its objects', async () => {
  const run = fake({ title: 'Changed', objects: [], timeline: [{ do: 'appear', target: 'mill', style: 'rise' }, SPIN] });
  const result = await generateScene({ client: run.client, model: 'fake', prompt: 'ignored', task: sequenceTask({ current: STILL, prompt: 'the sails turn slowly' }) });

  assert.equal(result.attempts[0].ok, true, result.attempts[0].problems.join('\n'));
  assert.deepEqual(result.doc?.objects, STILL.objects);
  assert.equal(result.doc?.timeline.length, 2);
  const user = run.requests[0].messages[1].content;
  assert.equal(run.requests[0].messages[0].content, SEQUENCE_SYSTEM_PROMPT);
  assert.match(user, /The scene has no animation yet\.\n\nAnimate it: the sails turn slowly/);
  assert.doesNotMatch(user, /Current sequence/);
});

test('step 3 only sends motion problems back: the objects are locked', async () => {
  const run = fake({ timeline: [{ do: 'wait', duration: 1 }, { do: 'wait', duration: 1 }] }, { timeline: [SPIN, SPIN] });
  const result = await generateScene({ client: run.client, model: 'fake', prompt: 'ignored', task: sequenceTask({ current: STILL, prompt: 'spin' }) });
  assert.deepEqual(result.attempts[0].problems, ['Nothing is animated. Add steps that move, turn or reveal parts of the model.']);
  assert.equal(result.attempts[1].ok, true);
});

test('each step reviews what it is allowed to change', async () => {
  const still = fake({ title: 'Windmill', objects: OBJECTS });
  await generateScene({ client: still.client, model: 'fake', prompt: 'ignored', reviews: 1, review: async () => ({ text: 'Looks fine.' }), task: sceneTask({ prompt: 'a windmill' }) });
  const stillReview = still.requests[1].messages.at(-1)!.content;
  assert.match(stillReview, /sits in its own group at its pivot/);
  assert.doesNotMatch(stillReview, /requested motion/);
  assert.deepEqual(JSON.parse(still.requests[1].messages.at(-2)!.content).timeline, undefined);

  const motion = fake({ timeline: [SPIN, SPIN] });
  await generateScene({ client: motion.client, model: 'fake', prompt: 'ignored', reviews: 1, review: async () => ({ text: 'Looks fine.' }), task: sequenceTask({ current: STILL, prompt: 'spin' }) });
  assert.match(motion.requests[1].messages.at(-1)!.content, /The objects are fixed, so judge only the motion/);
});
