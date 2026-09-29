#!/usr/bin/env node
// Stands in for Codex CLI: records exec arguments and emits the documented JSONL event shape.
import { appendFileSync, readFileSync } from 'node:fs';

const argv = process.argv.slice(2);
if (argv.includes('--version')) { process.stdout.write('codex-cli 9.9.9\n'); process.exit(0); }
if (argv[0] === 'login' && argv[1] === 'status') {
  if (process.env.FAKE_CODEX_LOGIN === 'missing') { process.stderr.write('Not logged in\n'); process.exit(1); }
  process.stdout.write('Logged in using ChatGPT\n'); process.exit(0);
}
// The model catalog a sign-in gets; an older CLI has no such command.
if (argv[0] === 'debug' && argv[1] === 'models') {
  if (process.env.FAKE_CODEX_MODELS === 'none') { process.stderr.write("error: unrecognized subcommand 'debug'\n"); process.exit(2); }
  process.stdout.write(JSON.stringify({ models: [
    { slug: 'gpt-6-astra', display_name: 'GPT-6-Astra', description: 'Frontier intelligence.', visibility: 'list' },
    { slug: 'codex-auto-review', display_name: 'Codex Auto Review', description: 'Internal.', visibility: 'hide' },
  ] }));
  process.exit(0);
}

const input = await new Promise(resolve => { let s = ''; process.stdin.on('data', d => { s += d; }); process.stdin.on('end', () => resolve(s)); });
if (process.env.FAKE_CODEX_LOG) {
  const schemaAt = argv.indexOf('--output-schema');
  appendFileSync(process.env.FAKE_CODEX_LOG, `${JSON.stringify({
    argv, cwd: process.cwd(), threadId: process.env.CODEX_THREAD_ID ?? null,
    apiKey: process.env.OPENAI_API_KEY ?? null, input,
    schema: schemaAt >= 0 ? JSON.parse(readFileSync(argv[schemaAt + 1], 'utf8')) : null,
  })}\n`);
}
const out = event => process.stdout.write(`${JSON.stringify(event)}\n`);
const mode = process.env.FAKE_CODEX_MODE ?? 'ok';
if (mode === 'hang') setInterval(() => {}, 1000);
else if (mode === 'crash') { process.stderr.write('Authentication required; run codex login\n'); process.exit(1); }
else if (mode === 'error') out({ type: 'turn.failed', error: { message: 'Usage limit reached' } });
else {
  out({ type: 'thread.started', thread_id: 'fake-thread' });
  out({ type: 'turn.started' });
  out({ type: 'item.completed', item: { id: 'reasoning', type: 'reasoning', text: 'Planning geometry' } });
  const reply = process.env.FAKE_CODEX_REPLY ?? '{"ok":true}';
  out({ type: 'item.completed', item: { id: 'answer', type: 'agent_message', text: reply } });
  out({ type: 'turn.completed', usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 432 } });
}
