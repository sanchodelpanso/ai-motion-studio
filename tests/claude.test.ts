// The Claude engine against a fake CLI (tests/fixtures/fake-claude.mjs), so no real usage is spent.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toClaudeTurn } from '../src/agents/claude.ts';
import { NodeClaudeClient, claudeCommand, joinedReply, runClaude } from '../tools/claude-cli.ts';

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
  let thinking = '';
  const done = await runClaude(turn, { model: 'sonnet', effort: 'low', onEvent: e => events.push(e.type), onThinking: delta => { thinking += delta; } });
  const [call] = await calls();
  const flag = (name: string) => call.argv[call.argv.indexOf(name) + 1];
  assert.equal(flag('--tools'), '');
  assert.equal(flag('--model'), 'sonnet');
  assert.equal(flag('--effort'), 'low');
  assert.equal(flag('--system-prompt'), 'SYSTEM');
  for (const f of ['-p', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--include-partial-messages', '--thinking-display']) assert.ok(call.argv.includes(f), f);
  assert.equal(call.argv.includes('--max-budget-usd'), false, 'no budget limit by default');
  assert.equal(call.claudecode, null, 'enclosing session variables are removed');
  assert.equal(call.apiKey, 'kept', 'auth variables are kept');
  assert.ok(!call.cwd.startsWith(process.cwd()), 'runs outside the project so its CLAUDE.md, skills and .mcp.json are not loaded');
  assert.deepEqual(call.input, { type: 'user', message: { role: 'user', content: turn.content } });
  assert.equal(events[0], 'thinking');
  assert.equal(thinking, 'Planning parts…');
  assert.ok(events.filter(e => e === 'text').length > 1, 'text streams in pieces');
  assert.equal(done.cost, 0.0123);
  assert.equal(done.outputTokens, 321);
});

test('passes --max-budget-usd only when CLAUDE_MAX_BUDGET_USD is explicitly set', async () => {
  process.env.CLAUDE_MAX_BUDGET_USD = '10';
  try {
    await runClaude(turn, { model: 'sonnet', effort: 'low' });
    const [call] = await calls();
    assert.equal(call.argv[call.argv.indexOf('--max-budget-usd') + 1], '10');
  } finally {
    delete process.env.CLAUDE_MAX_BUDGET_USD;
  }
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

test('a reply cut at the output limit and carried on comes back whole, not as its last message', async () => {
  process.env.FAKE_CLAUDE_MODE = 'cut';
  const done = await runClaude(turn, { model: 'sonnet', effort: 'low' });
  assert.equal(done.content, "```js\nconst a = 'b';\n```");
  assert.equal(joinedReply([{ text: 'whole', continues: false }]), undefined);
  assert.equal(joinedReply([{ text: '```js\na', continues: false }, { text: 'b\n```', continues: true }]), '```js\nab\n```');
});

test('stopping kills the CLI', async () => {
  process.env.FAKE_CLAUDE_MODE = 'hang';
  const controller = new AbortController();
  const run = runClaude(turn, { model: 'sonnet', effort: 'low', signal: controller.signal });
  setTimeout(() => controller.abort(), 300);
  await assert.rejects(run, { name: 'AbortError' });
});

test('logs tokens per request and enforces the daily and job limits', async () => {
  const usage = path.join(dir, `usage-${Date.now()}.jsonl`);
  Object.assign(process.env, { CLAUDE_USAGE_LOG: usage, CLAUDE_JOB: 'storyboard-a' });
  try {
    await runClaude(turn, { model: 'sonnet', effort: 'low' });
    const [row] = (await readFile(usage, 'utf8')).trim().split('\n').map(l => JSON.parse(l));
    assert.deepEqual([row.input, row.output, row.cacheWrite, row.cacheRead, row.job, row.ok], [10, 321, 100, 5, 'storyboard-a', true]);
    assert.ok(row.hour >= 0 && row.hour < 24 && row.dow >= 0 && row.dow < 7);

    process.env.CLAUDE_JOB_TOKEN_LIMIT = '400';
    await assert.rejects(runClaude(turn, { model: 'sonnet', effort: 'low' }), /job "storyboard-a" reached its token limit/);
    await runClaude(turn, { model: 'sonnet', effort: 'low', job: 'other' });
    delete process.env.CLAUDE_JOB_TOKEN_LIMIT;
    process.env.CLAUDE_DAILY_TOKEN_LIMIT = '800';
    await assert.rejects(runClaude(turn, { model: 'sonnet', effort: 'low' }), /daily token limit/);
  } finally {
    for (const k of ['CLAUDE_USAGE_LOG', 'CLAUDE_JOB', 'CLAUDE_JOB_TOKEN_LIMIT', 'CLAUDE_DAILY_TOKEN_LIMIT']) delete process.env[k];
  }
});

test('claudeCommand returns the resolved CLI binary', () => {
  assert.equal(claudeCommand().bin, process.env.CLAUDE_BIN);
  assert.equal(claudeCommand().prefix.length, 0);
});

test('a turn whose prompts ask for code carries no JSON instruction in its system prompt', async () => {
  const { toClaudeTurn } = await import('../src/agents/claude.ts');
  const messages = [{ role: 'system' as const, content: 'Write code.' }, { role: 'user' as const, content: 'A scene, in one js block.' }];
  assert.match(toClaudeTurn(messages).system, /Reply with the JSON object only/, 'by default, as every generator asks');
  assert.equal(toClaudeTurn(messages, false).system, 'Write code.');
});
