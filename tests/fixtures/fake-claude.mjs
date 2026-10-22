#!/usr/bin/env node
// Stands in for the Claude Code CLI in tests: records how it was called and replays stream-json events.
import { appendFileSync } from 'node:fs';

const input = await new Promise(resolve => { let s = ''; process.stdin.on('data', d => { s += d; }); process.stdin.on('end', () => resolve(s)); });
if (process.env.FAKE_CLAUDE_LOG) {
  appendFileSync(process.env.FAKE_CLAUDE_LOG, `${JSON.stringify({ argv: process.argv.slice(2), cwd: process.cwd(), claudecode: process.env.CLAUDECODE ?? null, apiKey: process.env.ANTHROPIC_API_KEY ?? null, input: JSON.parse(input) })}\n`);
}
const out = e => process.stdout.write(`${JSON.stringify(e)}\n`);
const mode = process.env.FAKE_CLAUDE_MODE ?? 'ok';
if (mode === 'hang') { setInterval(() => {}, 1000); }
else if (mode === 'crash') { process.stderr.write('Invalid API key · Please run /login\n'); process.exit(1); }
else if (mode === 'cut') {
  // A reply cut at the output limit mid-line, carried on in a second message that opens its fence again.
  const message = (text, stop) => {
    out({ type: 'stream_event', event: { type: 'message_start' } });
    out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text } } });
    out({ type: 'stream_event', event: { type: 'message_delta', delta: { stop_reason: stop } } });
  };
  message('```js\nconst a = ', 'max_tokens');
  message("```js\n'b';\n```", 'end_turn');
  out({ type: 'result', subtype: 'success', is_error: false, result: "```js\n'b';\n```", usage: { output_tokens: 9 } });
}
else {
  out({ type: 'system', subtype: 'init', tools: [] });
  out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: 'Planning parts…' } } });
  const reply = process.env.FAKE_CLAUDE_REPLY ?? '{"ok":true}';
  const text = `\`\`\`json\n${reply}\n\`\`\``;
  for (let i = 0; i < text.length; i += 8) out({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: text.slice(i, i + 8) } } });
  out(mode === 'error'
    ? { type: 'result', subtype: 'error_max_budget_usd', is_error: true, result: 'Budget exceeded' }
    : { type: 'result', subtype: 'success', is_error: false, result: text, usage: { input_tokens: 10, output_tokens: 321, cache_creation_input_tokens: 100, cache_read_input_tokens: 5 }, duration_api_ms: 1500, total_cost_usd: 0.0123 });
}
