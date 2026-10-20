import { modelContext } from './model-context.ts';
import type { Activity } from '../src/storyboard/api.ts';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { setModelObserver, type ModelObserver, type ModelRun, type ModelRunSummary } from '../src/agents/telemetry.ts';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { listModelHistory, MODEL_HISTORY_DIR, persistModelRun } from './model-history.ts';
import { recordTraining } from './training-log.ts';
import { sameOrigin } from './vite-claude.ts';

const LIMIT = 64_000, KEEP = 30;
const bounded = (s: string) => s.length > LIMIT ? `[… earlier text trimmed …]\n${s.slice(-LIMIT)}` : s;
/** Pictures are useful as metadata here, never as megabytes of base64 in the UI. */
export function monitorText(value: unknown): string {
  return JSON.stringify(value, (key, v: unknown) => {
    if (key === 'images' && Array.isArray(v)) return `<${v.length} images>`;
    if (key === 'data' && typeof v === 'string') return `<data: ${v.length} chars>`;
    if (typeof v === 'string') return bounded(v.replace(/[A-Za-z0-9+/]{2000,}={0,2}/g, m => `<base64: ${m.length} chars>`));
    return v;
  }, 2) ?? '';
}

export class ModelMonitor {
  private runs = new Map<string, ModelRun>();
  private durable = false;
  enablePersistence() { this.durable = true; }
  snapshot(): ModelRun[] { return [...this.runs.values()].reverse().map(run => ({ ...run })); }
  start(engine: string, model: string, input: unknown, context = modelContext.getStore() ?? { source: 'Agent session' }): ModelObserver {
    const at = Date.now();
    const run: ModelRun = { id: randomUUID(), revision: 0, engine, model, ...context, started: at, updated: at, state: 'running', phase: 'starting', input: bounded(monitorText(input)), thinking: '', output: '', logs: '' };
    this.runs.set(run.id, run);
    // A durable monitor also keeps every call whole, for training (tools/training-log.ts).
    const record = this.durable ? recordTraining(run.id, engine, model, input, context) : undefined;
    const prune = () => {
      const finished = [...this.runs.values()].filter(r => r.state !== 'running');
      for (const old of finished.slice(0, Math.max(0, finished.length - KEEP))) this.runs.delete(old.id);
    };
    const append = (field: 'thinking' | 'output' | 'logs', text: string) => {
      if (run.finished) return;
      record?.append(field, text);
      run[field] = bounded(run[field] + text); run.updated = Date.now(); run.revision++;
    };
    prune();
    return {
      phase: value => { if (!run.finished && run.phase !== value) { run.phase = value; run.updated = Date.now(); run.revision++; } },
      append,
      event: value => { if (!run.finished) record?.event?.(value); },
      finish: (result, error) => {
        if (run.finished) return;
        record?.finish(result, error);
        if (result !== undefined) append('logs', `Result\n${monitorText(result)}\n`);
        run.state = error ? (error instanceof Error && error.name === 'AbortError' ? 'stopped' : 'failed') : 'completed';
        run.phase = run.state;
        if (error) run.error = error instanceof Error ? error.message : String(error);
        run.finished = run.updated = Date.now(); run.revision++; prune();
        if (this.durable) void persistModelRun({ ...run });
      },
    };
  }
}
export const modelMonitor = new ModelMonitor();

// Model calls made outside the API process (a look rewritten as a scene graph runs detached, to outlive it) are
// mirrored to files while they go, so the Dev page shows them live like any other; ended, they join the history.
const LIVE_DIR = path.join(MODEL_HISTORY_DIR, 'live');
const liveFile = (id: string) => path.join(LIVE_DIR, `${id}.json`);
const pidAlive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

/** In a process of its own: watch its model calls, mirror the ones going to disk, and keep the ended ones. */
export function enableDetachedMonitor(context: { source: string; board?: string }) {
  const monitor = new ModelMonitor();
  monitor.enablePersistence();
  const written = new Map<string, number>();
  const mirror = () => {
    try {
      const runs = monitor.snapshot();
      for (const run of runs) {
        if (run.state === 'running' && written.get(run.id) !== run.revision) {
          mkdirSync(LIVE_DIR, { recursive: true });
          writeFileSync(liveFile(run.id), JSON.stringify({ ...run, pid: process.pid }));
          written.set(run.id, run.revision);
        } else if (run.state !== 'running' && written.has(run.id)) { rmSync(liveFile(run.id), { force: true }); written.delete(run.id); }
      }
    } catch { /* Monitoring must never make the model call fail. */ }
  };
  setInterval(mirror, 400).unref();
  process.on('exit', () => { for (const id of written.keys()) try { rmSync(liveFile(id), { force: true }); } catch { /* left for the reader to clear */ } });
  setModelObserver((engine, model, input) => {
    const observer = monitor.start(engine, model, input, context);
    mirror();
    return { ...observer, finish: (result, error) => { observer.finish(result, error); mirror(); } };
  });
}

/** The calls going in other processes, as they last wrote them; one whose process is gone is cleared away. */
async function detachedRuns(): Promise<ModelRun[]> {
  if (!existsSync(LIVE_DIR)) return [];
  const out: ModelRun[] = [];
  for (const file of (await readdir(LIVE_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json'))) {
    try {
      const { pid, ...run } = JSON.parse(await readFile(path.join(LIVE_DIR, file), 'utf8')) as ModelRun & { pid: number };
      if (pid === process.pid) continue;
      if (pidAlive(pid)) out.push(run); else await rm(path.join(LIVE_DIR, file), { force: true });
    } catch { /* being written: read on the next look */ }
  }
  return out;
}
export const enableModelMonitor = () => {
  modelMonitor.enablePersistence();
  setModelObserver((engine, model, input) => modelMonitor.start(engine, model, input));
};

/** A reconnect sends a fresh bounded snapshot, including work started before the tab opened. */
export function streamModels(req: IncomingMessage, res: ServerResponse, getJobs: () => Promise<Activity[]>, getPast: () => Promise<Activity[]> = async () => []) {
  if (!sameOrigin(req)) { res.writeHead(403); res.end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  const board = new URL(req.url!, 'http://localhost').searchParams.get('board');
  let jobs: Activity[] = [], past: Activity[] = [], history: ModelRunSummary[] = [], historyAt = 0, loading = false;
  let previous = '', blocked = false, detached: ModelRun[] = [], reading = false;
  let versions = new Map<string, number>();
  const send = () => {
    if (blocked || res.destroyed) return;
    // A storyboard's view also shows the work that belongs to no storyboard (a look rewritten for the library) and its calls.
    const scopedJobs = jobs.filter(j => !board || !j.board || j.board === board);
    const runs = [...modelMonitor.snapshot(), ...detached].filter(r => !board || r.board === board || (!r.board && scopedJobs.some(j => j.calls && r.source.includes(j.calls))));
    const signature = JSON.stringify([runs.map(r => [r.id, r.revision]), scopedJobs, history.map(r => [r.historyId, r.updated]), past.map(j => [j.id, j.finished])]);
    if (signature === previous) return;
    previous = signature;
    const payload = JSON.stringify({ runs: runs.filter(r => versions.get(r.id) !== r.revision), ids: runs.map(r => r.id), jobs: scopedJobs, history, past });
    versions = new Map(runs.map(r => [r.id, r.revision]));
    blocked = !res.write(`data: ${payload}\n\n`);
  };
  res.on('drain', () => { blocked = false; send(); });
  const refreshJobs = async () => {
    if (loading || res.destroyed) return;
    loading = true;
    try {
      jobs = await getJobs();
      if (!historyAt || Date.now() - historyAt > 5000) { [history, past] = await Promise.all([listModelHistory(board), getPast()]); historyAt = Date.now(); }
      send();
    } catch { /* retry on the next tick */ }
    finally { loading = false; }
  };
  void refreshJobs();
  send();
  const jobUpdates = setInterval(() => void refreshJobs(), 1500);
  const updates = setInterval(() => {
    send();
    if (reading) return;
    reading = true;
    detachedRuns().then(runs => { detached = runs; }, () => undefined).finally(() => { reading = false; });
  }, 250);
  const heartbeat = setInterval(() => { if (!blocked && !res.destroyed) blocked = !res.write(': heartbeat\n\n'); }, 15_000);
  res.once('close', () => { clearInterval(updates); clearInterval(jobUpdates); clearInterval(heartbeat); });
}
