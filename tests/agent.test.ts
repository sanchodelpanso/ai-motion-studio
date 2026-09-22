// The authoring agent against the real MCP server, driven by a scripted model instead of a real one.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatRequest, ToolCall } from '../src/generator/ollama.ts';
import { AGENT_SYSTEM, pruneHistory, runAuthoringAgent } from '../tools/mcp-agent.ts';
import { HISTORY_DIR, SCENES_DIR } from '../tools/scene-store.ts';

const NAME = 'zz-agent-test';
const scene = {
  version: 1, title: 'Agent test',
  objects: [{ id: 'a', type: 'block', text: '1', position: [-1, 0, 0] }, { id: 'b', type: 'block', text: '2', position: [1, 0, 0] }],
  timeline: [{ do: 'appear', target: ['a', 'b'], stagger: 0.1 }, { do: 'swap', target: ['a', 'b'] }],
};

const clean = async () => {
  await rm(path.join(SCENES_DIR, `${NAME}.json`), { force: true });
  for (const f of await readdir(HISTORY_DIR).catch(() => [])) if (f.startsWith(`${NAME}.`)) await rm(path.join(HISTORY_DIR, f));
};

before(clean);
after(clean);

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

test('offers the MCP tools, feeds results back, writes the scene, and stops when the model answers', async () => {
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'scene_reference', arguments: {} }] },
    { toolCalls: [{ name: 'write_scene', arguments: { name: NAME, scene, preview: false } }] },
    { content: `Wrote "${NAME}": two blocks swap.` },
  ]);
  const events: string[] = [];
  const result = await runAuthoringAgent({ model: 'fake', prompt: 'swap two blocks', client, maxSteps: 6, onEvent: e => events.push(e.type) });

  assert.equal(result.reason, 'answered');
  assert.equal(result.steps, 3);
  assert.deepEqual(result.scenes, [NAME]);
  assert.deepEqual(result.calls, [{ name: 'scene_reference', ok: true }, { name: 'write_scene', ok: true }]);
  assert.match(result.text, /two blocks swap/);
  assert.ok(events.includes('tool') && events.includes('result') && events.at(-1) === 'done');

  // The tools come from the MCP server itself, with their schemas.
  const names = seen[0].tools!.map(t => t.function.name);
  assert.ok(names.includes('write_scene') && names.includes('render_scene') && names.includes('list_meshes'));
  assert.equal(typeof seen[0].tools!.find(t => t.function.name === 'write_scene')!.function.parameters, 'object');
  assert.equal(seen[0].messages[0].content, AGENT_SYSTEM);
  assert.equal(seen[0].messages[1].content, 'swap two blocks');

  // Each result returns as a tool message the model can read.
  assert.equal(lastMessage(seen[1]).role, 'tool');
  assert.equal(lastMessage(seen[1]).tool_name, 'scene_reference');
  assert.match(lastMessage(seen[1]).content, /### `block`/);
  assert.match(lastMessage(seen[2]).content, /\[1\] swap a, b/, 'write_scene answers with the timing outline');
  assert.ok((await readdir(SCENES_DIR)).includes(`${NAME}.json`));
});

test('a rejected scene comes back as a fixable error, and the retry is what lands on disk', async () => {
  const broken = { ...scene, timeline: [{ do: 'swap', target: ['a', 'c'] }] };
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'write_scene', arguments: { name: NAME, scene: broken, preview: false } }] },
    { toolCalls: [{ name: 'write_scene', arguments: { name: NAME, scene, preview: false } }] },
    { content: 'Fixed the unknown target.' },
  ]);
  const result = await runAuthoringAgent({ model: 'fake', prompt: 'swap two blocks', client, maxSteps: 6 });
  assert.deepEqual(result.calls.map(c => c.ok), [false, true]);
  assert.match(lastMessage(seen[1]).content, /unknown object "c"/);
  assert.equal(result.reason, 'answered');
});

test('stops at the step limit instead of looping forever', async () => {
  const { client } = scripted([{ toolCalls: [{ name: 'list_scenes', arguments: {} }] }]);
  const result = await runAuthoringAgent({ model: 'fake', prompt: 'go forever', client, maxSteps: 3 });
  assert.equal(result.reason, 'out-of-steps');
  assert.equal(result.steps, 3);
  assert.equal(result.calls.length, 3);
});

test('a stop signal ends the run', async () => {
  const controller = new AbortController();
  const { client } = scripted([{ toolCalls: [{ name: 'list_scenes', arguments: {} }] }]);
  const result = await runAuthoringAgent({ model: 'fake', prompt: 'stop me', client, maxSteps: 5, signal: controller.signal, onEvent: e => { if (e.type === 'result') controller.abort(); } });
  assert.equal(result.reason, 'stopped');
  assert.equal(result.calls.length, 1);
});

test('unknown tools and bad arguments are reported back, not thrown', async () => {
  const { client, seen } = scripted([
    { toolCalls: [{ name: 'make_it_pretty', arguments: {} }] },
    { toolCalls: [{ name: 'read_scene', arguments: { name: 'no-such-scene' } }] },
    { content: 'Giving up.' },
  ]);
  const result = await runAuthoringAgent({ model: 'fake', prompt: 'x', client, maxSteps: 4 });
  assert.deepEqual(result.calls.map(c => c.ok), [false, false]);
  assert.match(lastMessage(seen[1]).content, /make_it_pretty|failed|not found/i);
  assert.deepEqual(result.scenes, []);
});

test('storyboards are shown to a model that can see, and described to one that cannot', { skip: process.env.CS_MOTION_SKIP_RENDER === '1' ? 'CS_MOTION_SKIP_RENDER=1' : false }, async () => {
  const turns = [
    { toolCalls: [{ name: 'write_scene', arguments: { name: NAME, scene, preview: true } }] },
    { content: 'Looks right.' },
  ];
  const blind = scripted(turns);
  await runAuthoringAgent({ model: 'fake', prompt: 'x', client: blind.client, maxSteps: 4 });
  const blindLast = lastMessage(blind.seen[1]);
  assert.equal(blindLast.role, 'user');
  assert.match(blindLast.content, /cannot see images/);
  assert.equal(blindLast.images, undefined);

  const seeing = scripted(turns);
  await runAuthoringAgent({ model: 'fake', prompt: 'x', client: seeing.client, maxSteps: 4, vision: true });
  const seeingLast = lastMessage(seeing.seen[1]);
  assert.equal(seeingLast.images?.length, 1);
  assert.match(seeingLast.content, /Check it/);
});

test('superseded attempts are elided so a long repair loop cannot crowd out the guide', () => {
  const big = { name: 'x', scene: { objects: Array.from({ length: 60 }, (_, i) => ({ id: `o${i}`, type: 'block' })) } };
  const call = (args: Record<string, unknown>) => ({ role: 'assistant' as const, content: '', tool_calls: [{ function: { name: 'write_scene', arguments: args } }] });
  const messages = [
    { role: 'system' as const, content: AGENT_SYSTEM },
    call(big), { role: 'tool' as const, content: 'Not valid.' },
    call(big), { role: 'tool' as const, content: 'Not valid.' },
    { role: 'assistant' as const, content: '', tool_calls: [{ function: { name: 'list_scenes', arguments: {} } }] },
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
