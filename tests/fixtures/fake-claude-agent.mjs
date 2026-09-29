#!/usr/bin/env node
// Stands in for Claude Code driving an MCP server: records its arguments, then replays one turn of thinking
// and a streamed write_scene call as partial messages, the finished messages, and the result.
import { writeFileSync } from 'node:fs';

await new Promise(resolve => { process.stdin.on('data', () => undefined); process.stdin.on('end', resolve); });
if (process.env.FAKE_CLAUDE_LOG) writeFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify(process.argv.slice(2)));
const say = event => process.stdout.write(`${JSON.stringify(event)}\n`);
const partial = event => say({ type: 'stream_event', event });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

partial({ type: 'message_start' });
partial({ type: 'content_block_start', index: 0, content_block: { type: 'thinking' } });
partial({ type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'Plan the shelf.' } });
partial({ type: 'content_block_start', index: 1, content_block: { type: 'tool_use', name: 'mcp__cs-motion__write_scene' } });
for (let i = 0; i < 3; i++) {
  await pause(450);
  partial({ type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: 'x'.repeat(1000) } });
}
say({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't1', name: 'mcp__cs-motion__write_scene', input: { name: 'shot' } }] } });
say({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't1', content: 'Saved scenes/shot.json.' }] } });
say({ type: 'assistant', message: { content: [{ type: 'text', text: 'Built it.\n\nMissing: none' }] } });
say({ type: 'result', subtype: 'success', result: 'Built it.\n\nMissing: none', total_cost_usd: 0.01 });
