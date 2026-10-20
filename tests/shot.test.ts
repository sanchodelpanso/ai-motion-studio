// Agents building shots: Claude and Codex driving the Blender MCP server, against fake CLIs so no real usage is
// spent, and how a run is written down step by step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AgentProgress } from '../src/agents/agent-events.ts';
import { BLENDER_MCP, runClaudeAgent, runCodexAgent } from '../tools/cli-agent.ts';
import { stepsOf } from '../tools/shot-job.ts';

test('Claude streams what it is thinking and writing between tool calls', async () => {
  const log = path.join(os.tmpdir(), `fake-claude-agent-${process.pid}.json`);
  const bin = process.env.CLAUDE_BIN;
  Object.assign(process.env, { CLAUDE_BIN: fileURLToPath(new URL('./fixtures/fake-claude-agent.mjs', import.meta.url)), FAKE_CLAUDE_LOG: log });
  try {
    const progress: AgentProgress[] = [], events: string[] = [];
    const result = await runClaudeAgent({ server: BLENDER_MCP, system: 's', prompt: 'p', model: 'sonnet', effort: 'low', onEvent: e => events.push(e.type), onProgress: p => progress.push(p) });
    assert.ok(JSON.parse(await readFile(log, 'utf8')).includes('--include-partial-messages'));
    assert.deepEqual(progress[0], { phase: 'thinking', chars: 0 });
    const writing = progress.filter(p => p.phase === 'writing');
    assert.equal(writing[0].tool, 'blender_script', 'the tool is named without its server prefix');
    assert.ok(writing.length >= 2 && writing.at(-1)!.chars >= 2000, 'a long tool call reports as it grows');
    assert.deepEqual(events, ['tool', 'result', 'text', 'done']);
    assert.match(result.text, /Built it/);
  } finally {
    if (bin === undefined) delete process.env.CLAUDE_BIN; else process.env.CLAUDE_BIN = bin;
    delete process.env.FAKE_CLAUDE_LOG;
    await rm(log, { force: true });
  }
});

test('a run is recorded as one line per tool call, marking refusals and the call it stopped in', () => {
  const steps = stepsOf([
    { type: 'tool', name: 'blender_scene', arguments: {} },
    { type: 'result', name: 'blender_scene', ok: true, summary: '', detail: '', images: 0 },
    { type: 'tool', name: 'blender_script', arguments: { code: '# Lay out the shelf\nshelf()' } },
    { type: 'result', name: 'blender_script', ok: false, summary: 'The script failed.', detail: 'Traceback (most recent call last):\n- NameError: name \'shelf\' is not defined', images: 0 },
    { type: 'text', text: 'fixing' },
    { type: 'tool', name: 'blender_render', arguments: { times: [2.5, 8] } },
  ]);
  assert.deepEqual(steps, ['blender_scene', 'blender_script · Lay out the shelf · refused: NameError: name \'shelf\' is not defined', 'blender_render · at 2.5, 8 s · unfinished']);
  assert.equal(stepsOf(Array.from({ length: 50 }, () => ({ type: 'tool' as const, name: 'blender_render', arguments: {} })), 40)[0], '… 10 earlier steps');
});

test('Codex runs with the server\'s tools approved up front and its own sandbox still read-only', async () => {
  const log = path.join(os.tmpdir(), `fake-codex-agent-${process.pid}.jsonl`);
  const saved = { bin: process.env.CODEX_BIN, log: process.env.FAKE_CODEX_LOG };
  Object.assign(process.env, { CODEX_BIN: fileURLToPath(new URL('./fixtures/fake-codex.mjs', import.meta.url)), FAKE_CODEX_LOG: log });
  try {
    await runCodexAgent({ server: { ...BLENDER_MCP, env: { CS_MOTION_REFERENCES: 'x' } }, system: 's', prompt: 'p', model: 'gpt-6-astra', effort: 'low' });
    const { argv } = JSON.parse((await readFile(log, 'utf8')).trim().split('\n').at(-1)!) as { argv: string[] };
    const settings = argv.filter((_, i) => argv[i - 1] === '-c');
    assert.ok(settings.includes(`mcp_servers.${BLENDER_MCP.name}.default_tools_approval_mode="approve"`), 'blender_script and source_write are not refused');
    assert.ok(settings.includes(`mcp_servers.${BLENDER_MCP.name}.env.CS_MOTION_REFERENCES="x"`));
    assert.ok(settings.includes('approval_policy="never"'));
    assert.equal(argv[argv.indexOf('--sandbox') + 1], 'read-only');
  } finally {
    for (const [k, v] of [['CODEX_BIN', saved.bin], ['FAKE_CODEX_LOG', saved.log]] as const) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    await rm(log, { force: true });
  }
});
