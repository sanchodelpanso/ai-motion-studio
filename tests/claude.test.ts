// The Claude engine against a fake CLI (tests/fixtures/fake-claude.mjs), so no real usage is spent.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toClaudeTurn } from '../src/generator/claude.ts';
import { generateScene } from '../src/generator/pipeline.ts';
import { NodeClaudeClient, runClaude } from '../tools/claude-cli.ts';

const FAKE = fileURLToPath(new URL('./fixtures/fake-claude.mjs', import.meta.url));
let dir = '', log = '';
const calls = async () => (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l));
const turn = { system: 'SYSTEM', content: [{ type: 'text' as const, text: 'a spinning top' }] };

before(async () => { dir = await mkdtemp(path.join(os.tmpdir(), 'fake-claude-')); });
after(async () => { await rm(dir, { recursive: true, force: true }); });
beforeEach(() => {
  log = path.join(dir, `${Date.now()}-${Math.random()}.ndjson`);
  Object.assign(process.env, { CLAUDE_BIN: FAKE, FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_MODE: 'ok', CLAUDECODE: '1', ANTHROPIC_API_KEY: 'kept' });
  delete process.env.FAKE_CLAUDE_REPLY;
});

test('a repair conversation becomes one CLI turn, with images as content blocks', () => {
  const t = toClaudeTurn([
    { role: 'system', content: 'Rules' },
    { role: 'user', content: 'Build a boat', images: ['iVBORw0KGgo=', '/9j/4AAQ'] },
    { role: 'assistant', content: '{"title":"Boat"}' },
    { role: 'user', content: 'Fix: no shapes' },
  ]);
  assert.match(t.system, /^Rules\n\nReply with the JSON object only/);
  assert.deepEqual(t.content.slice(0, 2).map(b => b.type === 'image' && b.source.media_type), ['image/png', 'image/jpeg']);
  const text = t.content.at(-1)!;
  assert.equal(text.type === 'text' && text.text, 'Build a boat\n\nYour previous reply was:\n{"title":"Boat"}\n\nFix: no shapes');
});

test('runs the CLI isolated: no tools, no MCP, no skills, no saved session, no inherited session', async () => {
  const events: string[] = [];
  const done = await runClaude(turn, { model: 'sonnet', effort: 'low', onEvent: e => events.push(e.type) });
  const [call] = await calls();
  const flag = (name: string) => call.argv[call.argv.indexOf(name) + 1];
  assert.equal(flag('--tools'), '');
  assert.equal(flag('--model'), 'sonnet');
  assert.equal(flag('--effort'), 'low');
  assert.equal(flag('--system-prompt'), 'SYSTEM');
  for (const f of ['-p', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--include-partial-messages']) assert.ok(call.argv.includes(f), f);
  assert.equal(call.claudecode, null, 'enclosing session variables are removed');
  assert.equal(call.apiKey, 'kept', 'auth variables are kept');
  assert.ok(!call.cwd.startsWith(process.cwd()), 'runs outside the project so its CLAUDE.md, skills and .mcp.json are not loaded');
  assert.deepEqual(call.input, { type: 'user', message: { role: 'user', content: turn.content } });
  assert.equal(events[0], 'thinking');
  assert.ok(events.filter(e => e === 'text').length > 1, 'text streams in pieces');
  assert.equal(done.cost, 0.0123);
  assert.equal(done.outputTokens, 321);
});

test('reports CLI errors and missing installs clearly', async () => {
  process.env.FAKE_CLAUDE_MODE = 'error';
  await assert.rejects(runClaude(turn, { model: 'sonnet', effort: 'low' }), /Budget exceeded/);
  process.env.FAKE_CLAUDE_MODE = 'crash';
  await assert.rejects(runClaude(turn, { model: 'sonnet', effort: 'low' }), /exited \(1\).*Please run \/login/);
  process.env.CLAUDE_BIN = path.join(dir, 'no-such-claude');
  await assert.rejects(runClaude(turn, { model: 'sonnet', effort: 'low' }), /was not found/);
  await assert.rejects(runClaude(turn, { model: 'sonnet; rm -rf /', effort: 'low' }), /Invalid Claude model/);
});

test('stopping kills the CLI', async () => {
  process.env.FAKE_CLAUDE_MODE = 'hang';
  const controller = new AbortController();
  const run = runClaude(turn, { model: 'sonnet', effort: 'low', signal: controller.signal });
  setTimeout(() => controller.abort(), 300);
  await assert.rejects(run, { name: 'AbortError' });
});

test('the generator pipeline works end to end on the Claude engine', async () => {
  process.env.FAKE_CLAUDE_REPLY = JSON.stringify({
    title: 'Top', objects: [
      { id: 'top', type: 'group', position: [0, 0, 0] },
      { id: 'body', type: 'shape', parent: 'top', shape: 'cone', size: [1, 1, 1], position: [0, 0.5, 0], color: '#e8603c' },
      { id: 'rim', type: 'shape', parent: 'top', shape: 'torus', size: [1, 1, 1], position: [0, 1, 0], color: '#f2c94c' },
      { id: 'tip', type: 'shape', parent: 'top', shape: 'sphere', size: [0.2, 0.2, 0.2], position: [0, 0.05, 0], color: '#333333' },
    ],
    timeline: [{ do: 'appear', target: 'top' }, { do: 'by', target: 'top', props: { rotation: [0, 360, 0] }, duration: 1, ease: 'linear', repeat: 5 }],
  });
  const statuses: string[] = [];
  const result = await generateScene({ client: new NodeClaudeClient('low'), model: 'haiku', prompt: 'a spinning top', onProgress: p => { if (p.type === 'status') statuses.push(p.status); } });
  assert.equal(result.attempts[0].ok, true);
  assert.equal(result.attempts[0].stats?.cost, 0.0123);
  assert.equal(result.doc?.objects.length, 4);
  assert.deepEqual(statuses, ['thinking', 'writing']);
  const [call] = await calls();
  assert.match(call.argv[call.argv.indexOf('--system-prompt') + 1], /3D modeler/);
});
