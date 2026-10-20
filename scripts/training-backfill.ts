// Copies the model calls made before the training log existed (tools/training-log.ts) into it: the Dev page's
// history (renders/model-runs, the last 100 calls) and the agent traces (renders/agent-runs, the last 40 runs).
// A call already in the log is skipped, so running it again adds nothing. Traces left by the tests' fake CLIs are
// not calls the app made, and are left out.
//   npm run training:backfill
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ModelRun } from '../src/agents/telemetry.ts';
import { TRACE_DIR } from '../tools/agent-trace.ts';
import { MODEL_HISTORY_DIR, readModelHistory } from '../tools/model-history.ts';
import { appendTraining, TRAINING_DIR, type TrainingRecord } from '../tools/training-log.ts';

const TRIMMED = '[… earlier text trimmed …]';
const json = async (file: string) => JSON.parse(await readFile(file, 'utf8')) as Record<string, any>;
const stateOf = (s: ModelRun['state']) => s === 'running' ? 'stopped' as const : s;

const logged = new Set<string>();
for (const file of existsSync(TRAINING_DIR) ? (await readdir(TRAINING_DIR)).filter(f => f.endsWith('.jsonl')) : []) {
  for (const line of (await readFile(path.join(TRAINING_DIR, file), 'utf8')).split('\n')) {
    const id = /^\{"v":1,"id":"([^"]+)"/.exec(line)?.[1];
    if (id) logged.add(id);
  }
}

const records: TrainingRecord[] = [];
for (const file of (await readdir(MODEL_HISTORY_DIR).catch(() => [] as string[])).filter(f => /^\d{13}-[a-f0-9-]+\.json$/.test(f))) {
  try {
    const run = await json(path.join(MODEL_HISTORY_DIR, file)) as ModelRun;
    let input: unknown = run.input;
    try { input = JSON.parse(run.input); } catch { /* kept as the text it was stored as */ }
    records.push({
      v: 1, id: run.id, engine: run.engine, model: run.model, source: run.source, ...(run.board && { board: run.board }),
      started: run.started, finished: run.finished ?? run.updated, state: stateOf(run.state), ...(run.error && { error: run.error }),
      input, thinking: run.thinking, output: run.output, logs: run.logs, backfilled: true,
      ...([run.input, run.thinking, run.output, run.logs].some(t => t.includes(TRIMMED)) && { trimmed: true }),
    });
  } catch { /* an unreadable entry is skipped */ }
}

// A CLI call is in both places: the trace's own files are whole, so they replace the history's trimmed copy.
let fakes = 0;
for (const folder of (await readdir(TRACE_DIR).catch(() => [] as string[])).filter(f => /^\d{8}-\d{6}-/.test(f))) {
  const dir = path.join(TRACE_DIR, folder);
  for (const file of (await readdir(dir).catch(() => [] as string[])).filter(f => f.endsWith('.meta.json'))) {
    try {
      const session = file.slice(0, -10), meta = await json(path.join(dir, file)), run = await json(path.join(dir, 'run.json'));
      if (String(meta.bin ?? '').includes(`${path.sep}tests${path.sep}fixtures${path.sep}`)) { fakes++; continue; }
      const detail = await readModelHistory(`trace:${folder}:${session}`);
      if (!detail) continue;
      const prompt = await readFile(path.join(dir, `${session}.prompt.md`), 'utf8').catch(() => '');
      const logs = await readFile(path.join(dir, `${session}.stream.jsonl`), 'utf8').catch(() => '');
      const sent = /^# System prompt \(\d+ chars\)\n\n([\s\S]*)\n\n# Brief \(\d+ chars\)\n\n([\s\S]*)\n$/.exec(prompt);
      const input = sent ? { system: sent[1], prompt: sent[2], session } : prompt;
      const result = { ...(meta.cost !== undefined && { cost: meta.cost }), ...(meta.usage && { usage: meta.usage }), ...(meta.calls !== undefined && { calls: meta.calls }), effort: meta.effort };
      const twin = records.find(r => r.model === detail.model && Math.abs(r.started - detail.started) < 2000);
      if (twin) { Object.assign(twin, { input, logs, result }); twin.trimmed = [twin.thinking, twin.output].some(t => t.includes(TRIMMED)) || undefined; continue; }
      records.push({
        v: 1, id: detail.id, engine: detail.engine, model: detail.model, source: detail.source, ...(typeof run.board === 'string' && { board: run.board }),
        started: detail.started, finished: detail.finished ?? detail.updated, state: stateOf(detail.state), ...(detail.error && { error: detail.error }),
        input, thinking: detail.thinking, output: detail.output, logs, result, backfilled: true,
        ...([detail.thinking, detail.output].some(t => t.includes(TRIMMED)) && { trimmed: true }),
      });
    } catch { /* an incomplete trace is skipped */ }
  }
}

const fresh = records.filter(r => !logged.has(r.id)).sort((a, b) => a.started - b.started);
for (const r of fresh) await appendTraining(r);
console.log(`${fresh.length} calls added to ${TRAINING_DIR} (${records.length - fresh.length} already there, ${fakes} test traces left out, ${fresh.filter(r => r.trimmed).length} had already lost text).`);
