#!/usr/bin/env node
// Stands in for the Gemini CLI: records argv, the workspace settings it would read and its trust env, then
// replays a `-o stream-json` run (init, streamed answer, optionally one tool call, result).
import { appendFileSync, readFileSync } from 'node:fs';

const input = await new Promise(resolve => { let s = ''; process.stdin.on('data', d => { s += d; }); process.stdin.on('end', () => resolve(s)); });
if (process.env.FAKE_GEMINI_LOG) {
  let settings = null;
  try { settings = JSON.parse(readFileSync('.gemini/settings.json', 'utf8')); } catch { /* none */ }
  appendFileSync(process.env.FAKE_GEMINI_LOG, `${JSON.stringify({ argv: process.argv.slice(2), settings, trust: process.env.GEMINI_CLI_TRUST_WORKSPACE ?? null, input })}\n`);
}
const out = e => process.stdout.write(`${JSON.stringify({ timestamp: 'now', ...e })}\n`);
const mode = process.env.FAKE_GEMINI_MODE ?? 'ok';
if (mode === 'crash') { process.stderr.write('Please set an Auth method\n'); process.exit(41); }
out({ type: 'init', session_id: 's', model: 'auto' });
out({ type: 'message', role: 'user', content: input });
if (mode === 'tool') {
  out({ type: 'message', role: 'assistant', content: 'Building.', delta: true });
  out({ type: 'tool_use', tool_name: 'mcp_cs-motion_write_scene', tool_id: 't1', parameters: { name: 'shot' } });
  out({ type: 'tool_result', tool_id: 't1', status: 'success', output: 'Saved scenes/shot.json.\nWarnings: none' });
}
for (const part of ['Done', ' now.']) out({ type: 'message', role: 'assistant', content: part, delta: true });
out(mode === 'error'
  ? { type: 'result', status: 'error', error: { type: 'x', message: 'quota exceeded' }, stats: {} }
  : { type: 'result', status: 'success', stats: { total_tokens: 130, input_tokens: 100, output_tokens: 30, cached: 40, input: 60, duration_ms: 900, tool_calls: mode === 'tool' ? 1 : 0 } });
