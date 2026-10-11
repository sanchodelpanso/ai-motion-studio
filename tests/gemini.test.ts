// The Gemini engine against a fake CLI (tests/fixtures/fake-gemini.mjs), so no real usage is spent.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toGeminiTurn } from '../src/agents/gemini.ts';
import { runGeminiAgent } from '../tools/cli-agent.ts';
import { NodeGeminiClient, runGemini } from '../tools/gemini-cli.ts';
import { SCENE_MCP } from '../tools/shot-agent.ts';

const FAKE = fileURLToPath(new URL('./fixtures/fake-gemini.mjs', import.meta.url));
let dir = '', log = '', usage = '';
const calls = async () => (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l));
const turn = toGeminiTurn([{ role: 'system', content: 'SYSTEM' }, { role: 'user', content: 'a spinning top' }]);

before(async () => { dir = await mkdtemp(path.join(os.tmpdir(), 'fake-gemini-')); });
after(async () => { await rm(dir, { recursive: true, force: true }); });
beforeEach(() => {
  const id = `${Date.now()}-${Math.random()}`;
  log = path.join(dir, `${id}.ndjson`); usage = path.join(dir, `${id}.usage.jsonl`);
  Object.assign(process.env, { GEMINI_BIN: FAKE, FAKE_GEMINI_LOG: log, FAKE_GEMINI_MODE: 'ok', CLAUDE_USAGE_LOG: usage });
  for (const k of ['CLAUDE_DAILY_TOKEN_LIMIT', 'CLAUDE_JOB_TOKEN_LIMIT', 'CLAUDE_JOB']) delete process.env[k];
});

test('a text turn runs with no built-in tools, the prompt on stdin, and its tokens logged as Gemini', async () => {
  const events: string[] = [];
  const done = await runGemini(turn, { model: 'gemini-2.5-pro', onEvent: e => events.push(e.type) });
  assert.equal(done.content, 'Done now.');
  assert.deepEqual(events, ['thinking', 'text', 'text', 'done']);
  const [call] = await calls();
  assert.ok(call.argv.includes('stream-json') && call.argv.includes('--skip-trust'));
  assert.equal(call.argv[call.argv.indexOf('--model') + 1], 'gemini-2.5-pro');
  assert.deepEqual(call.settings.tools, { core: [] });
  assert.deepEqual(call.settings.mcpServers, {});
  assert.equal(call.trust, 'true');
  assert.match(call.input, /<system>\nSYSTEM\n<\/system>/);
  const [row] = (await readFile(usage, 'utf8')).trim().split('\n').map(l => JSON.parse(l));
  assert.deepEqual([row.engine, row.input, row.output, row.cacheRead, row.ok], ['gemini', 60, 30, 40, true]);
});

test('the default model passes no --model flag, and a CLI error is reported', async () => {
  await runGemini(turn, { model: 'default' });
  assert.ok(!(await calls())[0].argv.includes('--model'));
  process.env.FAKE_GEMINI_MODE = 'error';
  await assert.rejects(new NodeGeminiClient().chat({ model: 'default', messages: [{ role: 'user', content: 'x' }] }), /quota exceeded/);
  process.env.FAKE_GEMINI_MODE = 'crash';
  await assert.rejects(runGemini(turn, { model: 'default' }), /exited \(41\).*Auth method/);
  process.env.GEMINI_BIN = path.join(dir, 'no-such-gemini');
  await assert.rejects(runGemini(turn, { model: 'default' }), /was not found/);
});

test('limits count Gemini tokens apart from Claude, per job', async () => {
  process.env.CLAUDE_JOB = 'j';
  await runGemini(turn, { model: 'default' });
  process.env.CLAUDE_JOB_TOKEN_LIMIT = '100';
  await assert.rejects(runGemini(turn, { model: 'default' }), /job "j" reached its token limit/);
  delete process.env.CLAUDE_JOB; delete process.env.CLAUDE_JOB_TOKEN_LIMIT;
  process.env.CLAUDE_DAILY_TOKEN_LIMIT = '1';
  await assert.rejects(runGemini(turn, { model: 'default' }), /daily token limit/);
});

test('the agent gets only its server, trusted and narrowed to its tools, and its calls are reported', async () => {
  process.env.FAKE_GEMINI_MODE = 'tool';
  const events: { type: string; name?: string; summary?: string }[] = [];
  const result = await runGeminiAgent({ server: SCENE_MCP, system: 'SYS', prompt: 'PROMPT', model: 'default', effort: 'low', onEvent: e => events.push(e as never) });
  const [call] = await calls();
  assert.deepEqual(Object.keys(call.settings.mcpServers), [SCENE_MCP.name]);
  assert.equal(call.settings.mcpServers[SCENE_MCP.name].trust, true);
  assert.deepEqual(call.settings.mcpServers[SCENE_MCP.name].includeTools, SCENE_MCP.tools);
  assert.equal(call.argv[call.argv.indexOf('--allowed-mcp-server-names') + 1], SCENE_MCP.name);
  assert.match(call.input, /^SYS[\s\S]*TOOL NAMES[\s\S]*---\n\nPROMPT$/);
  assert.deepEqual(events.map(e => e.type), ['text', 'tool', 'result', 'done']);
  assert.equal(events[1].name, 'write_scene', 'the tool is named without its mcp_<server>_ prefix');
  assert.equal(events[2].summary, 'Saved scenes/shot.json.');
  assert.equal(result.text, 'Done now.');
  assert.deepEqual(result.calls, [{ name: 'write_scene', ok: true }]);
  assert.deepEqual(result.usage, { input: 60, cached: 40, output: 30 });
});
