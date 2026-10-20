// The agent loop for local models (tools/mcp-agent.ts) against an MCP server of the test's own
// (tests/fixtures/notes-mcp-server.ts), driven by a scripted model instead of a real one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import type { ChatClient, ChatRequest, ToolCall } from '../src/agents/ollama.ts';
import { pruneHistory, runToolAgent, type AgentOptions } from '../tools/mcp-agent.ts';

const SYSTEM = 'You keep notes, by calling tools.';

/** A fresh server for each run, as a run's own server is. */
function connect() {
  const client = new Client({ name: 'agent-test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', fileURLToPath(new URL('./fixtures/notes-mcp-server.ts', import.meta.url))],
    cwd: fileURLToPath(new URL('..', import.meta.url)), stderr: 'ignore',
  });
  return { client, connected: client.connect(transport) };
}
const run = (o: Omit<AgentOptions, 'system' | 'connect' | 'model'>) => runToolAgent({ system: SYSTEM, connect, model: 'fake', ...o });

/** A model that replays the given turns: each is either tool calls or a final answer. */
function scripted(turns: { content?: string; toolCalls?: ToolCall[] }[]) {
  const seen: ChatRequest[] = [];
  const client: ChatClient = {
    async chat(req) {
      seen.push(req);
      const turn = turns[Math.min(seen.length - 1, turns.length - 1)];
      return { content: turn.content ?? '', ...(turn.toolCalls && { toolCalls: turn.toolCalls }), evalCount: 0, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0 };
    },
  };
  return { client, seen };
}
const lastMessage = (req: ChatRequest) => req.messages[req.messages.length - 1];

test('offers the MCP tools, feeds results back, and stops when the model answers', async () => {
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'guide', arguments: {} }] },
    { toolCalls: [{ name: 'write_note', arguments: { name: 'shelf', text: 'Two clay cells.' } }] },
    { content: 'Wrote the note "shelf".' },
  ]);
  const events: string[] = [];
  const result = await run({ prompt: 'note the shelf', client, maxSteps: 6, onEvent: e => events.push(e.type) });

  assert.equal(result.reason, 'answered');
  assert.equal(result.steps, 3);
  assert.deepEqual(result.calls, [{ name: 'guide', ok: true }, { name: 'write_note', ok: true }]);
  assert.match(result.text, /Wrote the note/);
  assert.ok(events.includes('tool') && events.includes('result') && events.at(-1) === 'done');

  // The tools come from the MCP server itself, with their schemas.
  const names = seen[0].tools!.map(t => t.function.name);
  assert.deepEqual(names.sort(), ['guide', 'look', 'read_note', 'write_note']);
  assert.equal(typeof seen[0].tools!.find(t => t.function.name === 'write_note')!.function.parameters, 'object');
  assert.equal(seen[0].messages[0].content, SYSTEM);
  assert.equal(seen[0].messages[1].content, 'note the shelf');

  // Each result returns as a tool message the model can read.
  assert.equal(lastMessage(seen[1]).role, 'tool');
  assert.equal(lastMessage(seen[1]).tool_name, 'guide');
  assert.match(lastMessage(seen[1]).content, /### Notes/);
  assert.match(lastMessage(seen[2]).content, /Saved the note "shelf"/);
});

test('a refused call comes back as a fixable error, and the retry goes through', async () => {
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'write_note', arguments: { name: 'The Shelf', text: 'x' } }] },
    { toolCalls: [{ name: 'write_note', arguments: { name: 'shelf', text: 'x' } }] },
    { content: 'Fixed the name.' },
  ]);
  const result = await run({ prompt: 'note the shelf', client, maxSteps: 6 });
  assert.deepEqual(result.calls.map(c => c.ok), [false, true]);
  assert.match(lastMessage(seen[1]).content, /not a lowercase name/);
  assert.equal(result.reason, 'answered');
});

test('stops at the step limit instead of looping forever', async () => {
  const { client } = scripted([{ toolCalls: [{ name: 'guide', arguments: {} }] }]);
  const result = await run({ prompt: 'go forever', client, maxSteps: 3 });
  assert.equal(result.reason, 'out-of-steps');
  assert.equal(result.steps, 3);
  assert.equal(result.calls.length, 3);
});

test('a stop signal ends the run', async () => {
  const controller = new AbortController();
  const { client } = scripted([{ toolCalls: [{ name: 'guide', arguments: {} }] }]);
  const result = await run({ prompt: 'stop me', client, maxSteps: 5, signal: controller.signal, onEvent: e => { if (e.type === 'result') controller.abort(); } });
  assert.equal(result.reason, 'stopped');
  assert.equal(result.calls.length, 1);
});

test('unknown tools and bad arguments are reported back, not thrown', async () => {
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'make_it_pretty', arguments: {} }] },
    { toolCalls: [{ name: 'read_note', arguments: { name: 'no-such-note' } }] },
    { content: 'Giving up.' },
  ]);
  const result = await run({ prompt: 'x', client, maxSteps: 4 });
  assert.deepEqual(result.calls.map(c => c.ok), [false, false]);
  assert.match(lastMessage(seen[1]).content, /make_it_pretty|failed|not found/i);
  assert.match(lastMessage(seen[2]).content, /No note "no-such-note"/);
});

test('pictures are shown to a model that can see, and described to one that cannot', async () => {
  const turns = [{ toolCalls: [{ name: 'look', arguments: {} }] }, { content: 'Looks right.' }];
  const blind = scripted(turns);
  await run({ prompt: 'x', client: blind.client, maxSteps: 4 });
  const blindLast = lastMessage(blind.seen[1]);
  assert.equal(blindLast.role, 'user');
  assert.match(blindLast.content, /cannot see images/);
  assert.equal(blindLast.images, undefined);

  const seeing = scripted(turns);
  await run({ prompt: 'x', client: seeing.client, maxSteps: 4, vision: true });
  const seeingLast = lastMessage(seeing.seen[1]);
  assert.equal(seeingLast.images?.length, 1);
  assert.match(seeingLast.content, /Check it/);
});

test('superseded attempts are elided so a long repair loop cannot crowd out the guide', () => {
  const big = { file: 'shots/01-shelf.py', code: Array.from({ length: 120 }, (_, i) => `shelf_part(${i})`).join('\n') };
  const call = (args: Record<string, unknown>) => ({ role: 'assistant' as const, content: '', tool_calls: [{ function: { name: 'source_write', arguments: args } }] });
  const messages = [
    { role: 'system' as const, content: SYSTEM },
    call(big), { role: 'tool' as const, content: 'Not valid.' },
    call(big), { role: 'tool' as const, content: 'Not valid.' },
    { role: 'assistant' as const, content: '', tool_calls: [{ function: { name: 'guide', arguments: {} } }] },
    call(big), { role: 'tool' as const, content: 'Saved.' },
  ];
  const pruned = pruneHistory(messages, 2);
  const args = pruned.filter(m => m.tool_calls?.length).map(m => JSON.stringify(m.tool_calls![0].function.arguments));
  assert.match(args[0], /superseded/, 'the oldest attempt is elided');
  assert.equal(args[1], JSON.stringify(big), 'the newest two bulky attempts are kept whole');
  assert.equal(args[2], '{}', 'a cheap call in between is untouched, and does not use up the window');
  assert.equal(args[3], JSON.stringify(big), 'the newest attempt is kept whole');
  assert.equal(pruned[0], messages[0], 'the system prompt and tool results are untouched');
  assert.ok(JSON.stringify(pruned).length < JSON.stringify(messages).length * 0.8);
});
