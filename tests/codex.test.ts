// The Codex engine against a fake CLI, so tests never consume the user's plan or API credits.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODEX_DEFAULT_MODEL, toCodexTurn } from '../src/generator/codex.ts';
import { generateScene } from '../src/generator/pipeline.ts';
import { NodeCodexClient, codexStatus, runCodex } from '../tools/codex-cli.ts';

const FAKE = fileURLToPath(new URL('./fixtures/fake-codex.mjs', import.meta.url));
let dir = '', log = '';
const calls = async () => (await readFile(log, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
const turn = { prompt: 'SYSTEM and USER prompt', images: [{ mediaType: 'image/png', data: 'iVBORw0KGgo=' }] };

before(async () => { dir = await mkdtemp(path.join(os.tmpdir(), 'fake-codex-')); });
after(async () => { await rm(dir, { recursive: true, force: true }); });
beforeEach(() => {
  log = path.join(dir, `${Date.now()}-${Math.random()}.ndjson`);
  Object.assign(process.env, {
    CODEX_BIN: FAKE, FAKE_CODEX_LOG: log, FAKE_CODEX_MODE: 'ok', CODEX_THREAD_ID: 'parent-thread', OPENAI_API_KEY: 'kept',
  });
  delete process.env.FAKE_CODEX_REPLY;
  delete process.env.FAKE_CODEX_LOGIN;
});

test('flattens chat history and keeps reference images', () => {
  const result = toCodexTurn([
    { role: 'system', content: 'Build valid scenes.' },
    { role: 'user', content: 'Build a boat', images: ['iVBORw0KGgo='] },
    { role: 'assistant', content: '{"title":"Boat"}' },
    { role: 'user', content: 'Fix the animation' },
  ]);
  assert.match(result.prompt, /<system>\nBuild valid scenes/);
  assert.match(result.prompt, /USER:\nBuild a boat/);
  assert.match(result.prompt, /ASSISTANT:\n\{"title":"Boat"\}/);
  assert.match(result.prompt, /USER:\nFix the animation/);
  assert.equal(result.images[0].mediaType, 'image/png');
});

test('reports installation and login status, and the models the sign-in can use', async () => {
  assert.deepEqual(await codexStatus(), {
    available: true, version: '9.9.9', login: 'Logged in using ChatGPT',
    models: [{ id: 'gpt-6-astra', label: 'GPT-6-Astra', note: 'Frontier intelligence.' }],
  });
  process.env.FAKE_CODEX_MODELS = 'none';
  assert.deepEqual(await codexStatus(), { available: true, version: '9.9.9', login: 'Logged in using ChatGPT' }, 'an older CLI just lists no models');
  delete process.env.FAKE_CODEX_MODELS;
  process.env.FAKE_CODEX_LOGIN = 'missing';
  assert.match((await codexStatus()).error ?? '', /Not logged in/);
});

test('runs Codex with structured output in an isolated read-only ephemeral session', async () => {
  const events: string[] = [];
  const done = await runCodex(turn, {
    model: CODEX_DEFAULT_MODEL, effort: 'high', format: { type: 'object', properties: { ok: { type: 'boolean' } } },
    onEvent: event => events.push(event.type),
  });
  const [call] = await calls();
  const value = (name: string) => call.argv[call.argv.indexOf(name) + 1];
  for (const flag of ['exec', '--json', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules']) assert.ok(call.argv.includes(flag), flag);
  assert.equal(value('--sandbox'), 'read-only');
  assert.equal(value('-c'), 'model_reasoning_effort="high"');
  assert.ok(!call.argv.includes('--model'), 'default lets the Codex CLI choose its configured model');
  assert.ok(call.argv.includes('--output-schema'));
  assert.ok(call.argv.includes('--image'));
  assert.equal(call.threadId, null, 'enclosing Codex session variables are removed');
  assert.equal(call.apiKey, 'kept', 'authentication variables are retained');
  assert.equal(call.input, turn.prompt);
  assert.equal(call.schema.additionalProperties, false);
  assert.deepEqual(call.schema.required, ['ok']);
  assert.equal(call.schema.properties.ok.anyOf[1].type, 'null');
  await assert.rejects(access(call.cwd), /ENOENT/, 'per-request directory is removed');
  assert.deepEqual(events, ['thinking', 'text', 'done']);
  assert.equal(done.content, '{"ok":true}');
  assert.equal(done.outputTokens, 432);
});

test('reports Codex errors, bad model names and cancellation', async () => {
  process.env.FAKE_CODEX_MODE = 'error';
  await assert.rejects(runCodex(turn, { model: 'gpt-5.3-codex', effort: 'low' }), /Usage limit reached/);
  process.env.FAKE_CODEX_MODE = 'crash';
  await assert.rejects(runCodex(turn, { model: 'gpt-5.3-codex', effort: 'low' }), /exited \(1\).*codex login/);
  await assert.rejects(runCodex(turn, { model: 'gpt-5.3-codex; rm -rf', effort: 'low' }), /Invalid Codex model/);
  process.env.FAKE_CODEX_MODE = 'hang';
  const controller = new AbortController();
  const running = runCodex(turn, { model: CODEX_DEFAULT_MODEL, effort: 'low', signal: controller.signal });
  setTimeout(() => controller.abort(), 200);
  await assert.rejects(running, { name: 'AbortError' });
});

test('the generator pipeline works end to end on the Codex engine', async () => {
  process.env.FAKE_CODEX_REPLY = JSON.stringify({
    title: 'Top', objects: [
      { id: 'top', type: 'group', position: [0, 0, 0] },
      { id: 'body', type: 'shape', parent: 'top', shape: 'cone', size: [1, 1, 1], position: [0, 0.5, 0], color: '#e8603c' },
      { id: 'rim', type: 'shape', parent: 'top', shape: 'torus', size: [1, 1, 1], position: [0, 1, 0], color: '#f2c94c' },
      { id: 'tip', type: 'shape', parent: 'top', shape: 'sphere', size: [0.2, 0.2, 0.2], position: [0, 0.05, 0], color: '#333333' },
    ],
    timeline: [{ do: 'appear', target: 'top' }, { do: 'by', target: 'top', props: { rotation: [0, 360, 0] }, duration: 1, ease: 'linear', repeat: 5 }],
  });
  const statuses: string[] = [];
  const result = await generateScene({
    client: new NodeCodexClient('medium'), model: CODEX_DEFAULT_MODEL, prompt: 'a spinning top',
    onProgress: p => { if (p.type === 'status') statuses.push(p.status); },
  });
  assert.equal(result.attempts[0].ok, true);
  assert.equal(result.attempts[0].stats?.evalCount, 432);
  assert.equal(result.doc?.objects.length, 4);
  assert.deepEqual(statuses, ['thinking', 'writing']);
  const [call] = await calls();
  assert.match(call.input, /3D modeler/);
  assert.ok(call.argv.includes('--output-schema'));
});
