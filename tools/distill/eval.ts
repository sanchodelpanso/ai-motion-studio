// Draw the held-out scenes of a distillation export with one model (and a trained adapter), and check its code the
// way the app does: does it run, does it use its style. Thinking is off: the student is meant to answer directly.
//
//   node --import tsx tools/distill/eval.ts <export dir> --model <hf repo> [--adapter <dir>] [--label base] [--limit 12] [--split test]
//
// Writes <export dir>/eval-<label>.jsonl (each scene's code, check and timing) and prints a summary. Needs the MLX
// server (tools/mlx-server.ts) and nothing else of the app. Its progress also goes to the API log, which `npm run dev`
// prints, tagged [distill].
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { extractCode, styleUseWarnings, type Transition } from '../../src/storyboard/animatic.ts';
import { checkAnimaticCode } from '../animatic-check.ts';
import { API_LOG } from '../api-process.ts';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const dir = args[0], model = opt('model');
if (!dir || !model) throw new Error('Usage: eval.ts <export dir> --model <hf repo> [--adapter <dir>] [--label name] [--limit n] [--split test]');
const adapter = opt('adapter'), label = opt('label') ?? (adapter ? path.basename(adapter) : model.split('/').at(-1)!);
const limit = Number(opt('limit') ?? 0), split = opt('split') ?? 'test';
const base = process.env.MLX_URL ?? 'http://127.0.0.1:8090';
/** A line here and in the dev server's terminal. */
const log = (text: string) => {
  console.log(text);
  return appendFile(API_LOG, `${new Date().toLocaleTimeString()} [distill] ${text}\n`).catch(() => undefined);
};
/** Progress lines while a reply streams. */
const EVERY_MS = 15_000;

interface Held { split: string; id: string; title: string; system: string; prompt: string; claude: string; check: { style: string; transition: Transition; d: number; probes: number[] } }
const held = (await readFile(path.join(dir, 'heldout.jsonl'), 'utf8')).trim().split('\n').map(l => JSON.parse(l) as Held).filter(h => h.split === split);
const todo = limit ? held.slice(0, limit) : held;

interface Result { id: string; title: string; ok: boolean; errors: string[]; warnings: string[]; chars: number; claudeChars: number; tokens: number; seconds: number; code: string }
const results: Result[] = [];
await log(`${label}: ${todo.length} ${split} scene${todo.length === 1 ? '' : 's'} with ${model}${adapter ? ` + ${adapter}` : ''}, thinking off`);
for (const [i, h] of todo.entries()) {
  const started = performance.now();
  await log(`${i + 1}/${todo.length} ${h.title}: sent (${Math.round((h.system.length + h.prompt.length) / 3.4)} tokens of prompt, reading it first)`);
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model, ...(adapter && { adapter_path: path.resolve(adapter) }), stream: true, stream_options: { include_usage: true },
      enable_thinking: false, temperature: 0.3, max_tokens: 8000,
      // An export without the system prompt is drawn without it, as its student was trained.
      messages: [...(h.system ? [{ role: 'system', content: h.system }] : []), { role: 'user', content: h.prompt }],
    }),
  });
  if (!res.ok || !res.body) throw new Error(`MLX ${res.status}: ${await res.text()}`);
  let content = '', tokens = 0, first = 0, said = performance.now(), buffer = '';
  const reader = res.body.getReader(), decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith('data:') || line === 'data: [DONE]') continue;
      const chunk = JSON.parse(line.slice(5));
      const delta: string = chunk.choices?.[0]?.delta?.content ?? '';
      if (delta) {
        if (!first) { first = said = performance.now(); await log(`${i + 1}/${todo.length} writing (prompt read in ${((first - started) / 1000).toFixed(0)} s)`); }
        content += delta;
        tokens++;
      }
      if (chunk.usage?.completion_tokens) tokens = chunk.usage.completion_tokens;
    }
    if (first && performance.now() - said > EVERY_MS) {
      said = performance.now();
      await log(`${i + 1}/${todo.length} ${tokens} tokens, ${(tokens / ((said - first) / 1000)).toFixed(1)} tok/s`);
    }
  }
  const seconds = (performance.now() - started) / 1000;
  const code = extractCode(content);
  const run = code ? checkAnimaticCode(h.check.style, code, h.check.transition, h.check.d, h.check.probes) : { errors: ['No code in the reply.'], warnings: [] };
  const lint = code ? styleUseWarnings(h.check.style, code) : [];
  const r: Result = { id: h.id, title: h.title, ok: !run.errors.length, errors: run.errors.slice(0, 3), warnings: [...run.warnings, ...lint].slice(0, 5),
    chars: code.length, claudeChars: h.claude.length, tokens, seconds, code };
  results.push(r);
  await log(`${i + 1}/${todo.length} ${r.ok ? 'runs' : 'FAILS'}${r.warnings.length ? `, ${r.warnings.length} warning${r.warnings.length === 1 ? '' : 's'}` : ', clean'} · ${r.chars} chars (Claude ${r.claudeChars}) · ${tokens} tokens in ${seconds.toFixed(0)} s · ${h.title}${r.errors.length ? ` · ${r.errors[0]}` : r.warnings.length ? ` · ${r.warnings[0]}` : ''}`);
}

await writeFile(path.join(dir, `eval-${label}.jsonl`), results.map(r => JSON.stringify(r)).join('\n') + '\n');
const n = results.length, sum = (f: (r: Result) => number) => results.reduce((a, r) => a + f(r), 0);
const summary = JSON.stringify({
  label, model, adapter: adapter ?? null, scenes: n,
  runs: `${results.filter(r => r.ok).length}/${n}`,
  clean: `${results.filter(r => r.ok && !r.warnings.length).length}/${n}`,
  lengthVsClaude: +(sum(r => r.chars) / Math.max(1, sum(r => r.claudeChars))).toFixed(2),
  secondsPerScene: +(sum(r => r.seconds) / Math.max(1, n)).toFixed(1),
  tokensPerSecond: +(sum(r => r.tokens) / Math.max(1, sum(r => r.seconds))).toFixed(1),
});
await log(`done: ${summary} · ${path.join(dir, `eval-${label}.jsonl`)}`);
