import { modelContext } from './model-context.ts';
import type { Activity } from '../src/storyboard/api.ts';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { setModelObserver, type ModelObserver, type ModelRun, type ModelRunSummary } from '../src/agents/telemetry.ts';
import { listModelHistory, persistModelRun } from './model-history.ts';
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
    const prune = () => {
      const finished = [...this.runs.values()].filter(r => r.state !== 'running');
      for (const old of finished.slice(0, Math.max(0, finished.length - KEEP))) this.runs.delete(old.id);
    };
    const append = (field: 'thinking' | 'output' | 'logs', text: string) => {
      if (run.finished) return;
      run[field] = bounded(run[field] + text); run.updated = Date.now(); run.revision++;
    };
    prune();
    return {
      phase: value => { if (!run.finished && run.phase !== value) { run.phase = value; run.updated = Date.now(); run.revision++; } },
      append,
      finish: (result, error) => {
        if (run.finished) return;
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
export const enableModelMonitor = () => {
  modelMonitor.enablePersistence();
  setModelObserver((engine, model, input) => modelMonitor.start(engine, model, input));
};

/** A reconnect sends a fresh bounded snapshot, including work started before the tab opened. */
export function streamModels(req: IncomingMessage, res: ServerResponse, getJobs: () => Promise<Activity[]>) {
  if (!sameOrigin(req)) { res.writeHead(403); res.end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  const board = new URL(req.url!, 'http://localhost').searchParams.get('board');
  let jobs: Activity[] = [], history: ModelRunSummary[] = [], historyAt = 0, loading = false;
  let previous = '', blocked = false;
  let versions = new Map<string, number>();
  const send = () => {
    if (blocked || res.destroyed) return;
    const runs = modelMonitor.snapshot().filter(r => !board || r.board === board);
    const scopedJobs = jobs.filter(j => !board || j.board === board);
    const signature = JSON.stringify([runs.map(r => [r.id, r.revision]), scopedJobs, history.map(r => [r.historyId, r.updated])]);
    if (signature === previous) return;
    previous = signature;
    const payload = JSON.stringify({ runs: runs.filter(r => versions.get(r.id) !== r.revision), ids: runs.map(r => r.id), jobs: scopedJobs, history });
    versions = new Map(runs.map(r => [r.id, r.revision]));
    blocked = !res.write(`data: ${payload}\n\n`);
  };
  res.on('drain', () => { blocked = false; send(); });
  const refreshJobs = async () => {
    if (loading || res.destroyed) return;
    loading = true;
    try {
      jobs = await getJobs();
      if (!historyAt || Date.now() - historyAt > 5000) { history = await listModelHistory(board); historyAt = Date.now(); }
      send();
    } catch { /* retry on the next tick */ }
    finally { loading = false; }
  };
  void refreshJobs();
  send();
  const jobUpdates = setInterval(() => void refreshJobs(), 1500);
  const updates = setInterval(send, 250);
  const heartbeat = setInterval(() => { if (!blocked && !res.destroyed) blocked = !res.write(': heartbeat\n\n'); }, 15_000);
  res.once('close', () => { clearInterval(updates); clearInterval(jobUpdates); clearInterval(heartbeat); });
}
