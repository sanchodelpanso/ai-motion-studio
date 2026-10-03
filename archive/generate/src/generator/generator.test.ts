import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, round, sample, validateScene } from '../engine/index.ts';
import { frameScene } from './frame.ts';
import { normalizeScene, toColor } from './normalize.ts';
import { OllamaClient, type ChatClient, type ChatRequest } from './ollama.ts';
import { parsePartial, parseReply } from './partial.ts';
import { generateScene, salvage } from './pipeline.ts';
import { GENERATION_SCHEMA } from './prompt.ts';

test('generation schema exposes the editor\'s advanced modeling primitives', () => {
  const types = (GENERATION_SCHEMA.properties.objects.items.anyOf as { properties: { type: { const: string } } }[]).map(x => x.properties.type.const);
  assert.deepEqual(types, ['group', 'shape', 'extrude', 'lathe', 'tube', 'mesh', 'bone', 'light']);
});

test('normalizer repairs common local-model mistakes and reports them', () => {
  const { doc, fixes } = normalizeScene({
    scene: {
      title: 'Car',
      objects: [
        { id: 'car', type: 'group', position: [0, 0, 0], parent: '' },
        { id: 'body', type: 'cube', size: '2, 1, 1', position: { x: 0, y: 0.5, z: 0 }, colour: 'red', parent: 'car' },
        { id: 'wheel fl', type: 'group', parent: 'car', position: [-0.9, 0.4, 0.6] },
        { id: 'wheel_fl_tire', type: 'shape', shape: 'tube', size: [0.4, 0.2], position: [0, 0, 0], rotation: [0, 0, 90], color: 'rgb(20, 20, 20)' },
        { id: 'body', type: 'shape', shape: 'sphere', size: 0.2, position: [0, 1, 0], color: '#FF0' },
        { id: 'spoiler', type: 'mesh', position: [0, 1.2, -0.6], texture: 'metal' },
      ],
      timeline: [
        { do: 'fadeIn', target: ['body', 'ghost'] },
        { do: 'rotate', target: 'wheel fl', degrees: 360, axis: 'x', duration: '1', repeat: 4 },
        { do: 'orbit', degrees: 90, duration: 4, target: 'car' },
        { do: 'move', target: 'car', to: [3, 0, 0], duration: 4 },
        { do: 'explode', target: 'car' },
      ],
    },
  });
  assert.equal(validateScene(doc).ok, true, JSON.stringify(validateScene(doc).errors));
  const byId = Object.fromEntries(doc.objects.map(o => [o.id, o]));
  assert.equal(byId.body.shape, 'box');
  assert.equal(byId.body.color, '#d64541');
  assert.deepEqual(byId.body.position, [0, 0.5, 0]);
  assert.equal(byId.wheel_fl_tire.shape, 'cylinder');
  assert.deepEqual(byId.wheel_fl_tire.size, [0.4, 0.2, 0.4]);
  assert.equal(byId.wheel_fl_tire.color, '#141414');
  assert.equal(byId.wheel_fl_tire.parent, 'wheel_fl', 'orphan re-attached to the group its id extends');
  assert.equal(byId.body_2.parent, 'car', 'loose part moved into the identity root');
  assert.equal(byId.spoiler.texture, undefined);
  assert.deepEqual(doc.timeline.map(s => s.do), ['appear', 'by', 'orbit', 'move']);
  assert.deepEqual(doc.timeline[1], { do: 'by', target: 'wheel_fl', duration: 1, repeat: 4, props: { rotation: [360, 0, 0] } });
  assert.equal(doc.timeline[2].at, '<', 'orbit joins the continuous spin');
  assert.equal(doc.timeline[3].at, '<', 'moving the ancestor starts with its spinning wheels');
  for (const expected of ['type "cube" → shape "box"', 'renamed "wheel fl" → "wheel_fl"', 'dropped step 4: unknown "explode"', 'removed unsupported "texture" from shapes']) {
    assert.ok(fixes.some(f => f.includes(expected)), `missing fix: ${expected}\n${fixes.join('\n')}`);
  }
});

test('colors accept names, short hex and rgb()', () => {
  assert.equal(toColor('#ABC'), '#abc');
  assert.equal(toColor('ff8800'), '#ff8800');
  assert.equal(toColor('Sky Blue'), '#87c7ec');
  assert.equal(toColor('rgba(255, 0, 0, 0.5)'), '#ff0000');
  assert.equal(toColor('sparkly'), undefined);
});

test('partial JSON yields every complete object while streaming', () => {
  const text = '{"title":"T","objects":[{"id":"a","type":"shape"},{"id":"b","type":"sha';
  assert.deepEqual(parsePartial(text), { title: 'T', objects: [{ id: 'a', type: 'shape' }] });
  assert.equal(parsePartial('{"tit'), undefined);
  assert.deepEqual(parseReply('Sure!\n```json\n{"a": 1}\n```'), { a: 1 });
});

test('auto-framing keeps the model and its motion in view', () => {
  const doc = frameScene({
    version: 1, title: 'Tall', objects: [{ id: 'tower', type: 'shape', size: [1, 20, 1], position: [5, 10, 0] }, { id: 'ball', type: 'shape', shape: 'sphere', position: [5, 1, 0] }],
    timeline: [{ do: 'by', target: 'ball', props: { position: [0, 30, 0] }, duration: 1 }],
  });
  const [cx, cy] = doc.camera!.lookAt!;
  assert.ok(Math.abs(cx - 5) < 0.01 && cy > 10, `looks at the whole extent, got ${doc.camera!.lookAt}`);
  assert.equal(doc.stage!.floorY, -0.002);
  const c = compile(doc);
  const distance = Math.hypot(...c.cameraBase.position.map((v, i) => v - c.cameraBase.lookAt[i]));
  assert.ok(distance > 30, 'backs off far enough for a 31-unit tall motion');
  assert.equal(sample(c, 1).objects.ball.visible, true);
});

test('the camera follows a model that travels instead of shrinking it to fit the path', () => {
  const doc = frameScene({
    version: 1, title: 'Car', objects: [{ id: 'car', type: 'group' }, { id: 'body', type: 'shape', parent: 'car', size: [2, 1, 1], position: [0, 0.5, 0] }],
    timeline: [{ do: 'move', target: 'car', to: [0, 0, -30], duration: 4 }],
  });
  assert.ok(Math.hypot(...doc.camera!.position!) < 16, 'framed on the car and a little drift, not the 30-unit path');
  const follow = doc.timeline[1];
  assert.deepEqual({ ...follow, props: undefined }, { do: 'by', target: 'camera', props: undefined, at: '<', duration: 4, ease: 'inOutCubic' });
  const moved = (follow.props as { position: number[] }).position[2];
  assert.ok(moved < -27 && moved > -30, `camera follows most of the way but lags a little: ${moved}`);
  const c = compile(doc);
  const end = sample(c, c.contentEnd);
  assert.equal(round(end.camera.lookAt[2] - c.cameraBase.lookAt[2], 3), moved);
  assert.equal(validateScene(doc).ok, true);
});

test('a road under the model does not shrink it, and following beats orbiting the start', () => {
  const doc = frameScene({
    version: 1, title: 'Car on a road', objects: [
      { id: 'road', type: 'shape', size: [60, 0.02, 4], position: [0, 0.01, 0] },
      { id: 'car', type: 'group' },
      { id: 'body', type: 'shape', parent: 'car', size: [2, 1, 1], position: [0, 0.5, 0] },
    ],
    timeline: [{ do: 'move', target: 'car', to: [20, 0, 0], duration: 4 }, { do: 'orbit', degrees: 90, duration: 4, at: '<' }],
  });
  assert.ok(Math.hypot(...doc.camera!.position!.map((v, i) => v - doc.camera!.lookAt![i])) < 12, 'framed on the car, not the 60-unit road');
  assert.deepEqual(doc.timeline.map(s => s.do), ['move', 'by', 'wait']);
  assert.deepEqual(doc.timeline[2], { do: 'wait', duration: 4, at: '<' });
});

test('salvage drops only the broken pieces', () => {
  const { doc, removed } = salvage({ version: 1, title: 'x', objects: [{ id: 'a', type: 'shape' }], timeline: [{ do: 'pulse', target: 'a' }, { do: 'swap', target: ['a'] }] });
  assert.deepEqual(doc?.timeline, [{ do: 'pulse', target: 'a' }]);
  assert.deepEqual(removed, ['step 1 (swap)']);
});

test('the pipeline sends problems back to the model and returns the repaired, framed scene', async () => {
  const replies = [
    '{"title": "Box", "objects": [{"id": "a", "type": "shape", "shape": "box", "size": [1,1,1], "position": [0,0.5,0], "color": "#fff"}], "timeline": [{"do": "pulse", "target": "a"}, {"do": "wait", "duration": 1}]}',
    JSON.stringify({
      title: 'Stack', objects: ['a', 'b', 'c'].map((id, i) => ({ id, type: 'shape', shape: 'box', size: [1, 1, 1], position: [0, 0.5 + i, 0], color: '#e8603c' })),
      timeline: [{ do: 'appear', target: ['a', 'b', 'c'], stagger: 0.2 }, { do: 'by', target: 'c', props: { rotation: [0, 360, 0] }, duration: 2, ease: 'linear', repeat: 3 }],
    }),
  ];
  const seen: ChatRequest[] = [];
  const client: ChatClient = {
    async chat(req) {
      seen.push(req);
      const content = replies[seen.length - 1];
      for (let i = 0; i < content.length; i += 40) req.onToken?.(content.slice(i, i + 40), content.slice(0, i + 40));
      return { content, evalCount: 10, evalSeconds: 0.1, loadSeconds: 0, totalSeconds: 0.1 };
    },
  };
  const result = await generateScene({ client, model: 'fake', prompt: 'a stack of boxes', repairs: 2 });
  assert.equal(seen.length, 2);
  assert.match(seen[1].messages.at(-1)!.content, /only 1 shape/);
  assert.equal(seen[1].messages.at(-2)!.role, 'assistant');
  assert.equal(result.attempts[1].ok, true);
  assert.equal(result.doc?.objects.length, 3);
  assert.ok(result.doc?.camera?.position, 'framed');
  assert.ok(seen[0].format, 'constrained by the schema');
});

test('the pipeline gives every engine a storyboard review turn and keeps its revised draft', async () => {
  const base = {
    title: 'First draft',
    objects: [
      { id: 'top', type: 'group', parent: '', position: [0, 0, 0] },
      ...['body', 'rim', 'tip'].map((id, i) => ({ id, type: 'shape', parent: 'top', shape: 'box', size: [1, 1, 1], position: [0, i + 0.5, 0], color: i ? '#eeeeee' : '#e8603c' })),
    ],
    timeline: [{ do: 'appear', target: 'top' }, { do: 'by', target: 'top', props: { rotation: [0, 360, 0] }, duration: 2, ease: 'linear', repeat: 3 }],
  };
  const replies = [JSON.stringify(base), JSON.stringify({ ...base, title: 'Reviewed draft' })];
  const seen: ChatRequest[] = [];
  const modes: string[] = [];
  const client: ChatClient = { async chat(req) {
    seen.push(req);
    return { content: replies[seen.length - 1], evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 };
  } };
  const result = await generateScene({
    client, model: 'fake', prompt: 'a top', reviews: 1, numCtx: 65536,
    review: async () => ({ text: 'Storyboard moments show a weak end pose.', images: ['abc'] }),
    onProgress: p => { if (p.type === 'attempt') modes.push(p.mode); },
  });
  assert.deepEqual(modes, ['initial', 'review']);
  assert.equal(seen[0].numCtx, 65536);
  assert.match(seen[1].messages.at(-1)!.content, /weak end pose/);
  assert.deepEqual(seen[1].messages.at(-1)!.images, ['abc']);
  assert.equal(result.doc?.title, 'Reviewed draft');
});

/** A stubbed /api/chat that streams Ollama's NDJSON, one object per line. */
function streamingOllama(chunks: object[]) {
  return async (url: string) => {
    if (!String(url).endsWith('/api/chat')) throw new Error(`unexpected ${url}`);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const c of chunks) controller.enqueue(new TextEncoder().encode(`${JSON.stringify(c)}\n`));
        controller.close();
      },
    });
    return new Response(body, { status: 200 });
  };
}

test('a model that answers inside its thinking block is reported, not lost', async () => {
  const reply = '{"title": "Top", "objects": [{"id": "a", "type": "shape"}], "timeline": []}';
  const original = globalThis.fetch;
  globalThis.fetch = streamingOllama([
    ...[...reply.matchAll(/.{1,20}/g)].map(m => ({ message: { role: 'assistant', thinking: m[0] }, done: false })),
    { message: { role: 'assistant', content: '' }, done: true, eval_count: 40, eval_duration: 1e9 },
  ]) as typeof globalThis.fetch;
  try {
    const statuses: string[] = [];
    let reasoning = '', tokens = 0;
    const result = await new OllamaClient('http://stub').chat({
      model: 'fake', messages: [{ role: 'user', content: 'a top' }],
      onStatus: s => statuses.push(s),
      onThinking: (_, text) => { reasoning = text; },
      onToken: () => { tokens++; },
    });
    assert.deepEqual(statuses, ['thinking'], 'the caller is told the model is reasoning');
    assert.equal(reasoning, reply, 'reasoning streams to the caller');
    assert.equal(tokens, 0, 'nothing reached content');
    assert.equal(result.thinking, reply);
    assert.equal(result.content, reply, 'the answer stuck in the thinking block is still used');
  } finally {
    globalThis.fetch = original;
  }
});

test('reasoning drives progress and the live preview while content is still empty', async () => {
  const reply = JSON.stringify({
    title: 'Stack',
    objects: ['a', 'b', 'c'].map((id, i) => ({ id, type: 'shape', shape: 'box', size: [1, 1, 1], position: [0, 0.5 + i, 0], color: '#e8603c' })),
    timeline: [{ do: 'appear', target: ['a', 'b', 'c'] }, { do: 'by', target: 'c', props: { rotation: [0, 360, 0] }, duration: 3, repeat: 3 }],
  });
  const client: ChatClient = {
    async chat(req) {
      // Everything arrives as reasoning; content stays empty, as qwen3-vl does under a JSON schema.
      for (let i = 0; i < reply.length; i += 30) {
        req.onThinking?.(reply.slice(i, i + 30), reply.slice(0, i + 30));
        await new Promise(r => setTimeout(r, 40));
      }
      req.onStatus?.('thinking');
      return { content: reply, thinking: reply, evalCount: 10, evalSeconds: 0.1, loadSeconds: 0, totalSeconds: 0.1 };
    },
  };
  let reasoned = 0, partials = 0;
  const result = await generateScene({
    client, model: 'fake', prompt: 'a stack of boxes', repairs: 0,
    onProgress: p => { if (p.type === 'reasoning') reasoned = p.count; if (p.type === 'partial') partials++; },
  });
  assert.ok(reasoned > 4, `reasoning is counted for the caller: ${reasoned}`);
  assert.ok(partials > 0, 'the scene previews from the reasoning while content is empty');
  assert.equal(result.doc?.objects.length, 3);
});
