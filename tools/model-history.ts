// Durable model-call history for the Dev page. New calls are stored directly; older CLI sessions are read from
// their existing agent traces, so the history is useful immediately after this feature is installed.
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ModelRun, ModelRunSummary } from '../src/agents/telemetry.ts';
import { TRACE_DIR } from './agent-trace.ts';
import { DATA_ROOT } from './scene-store.ts';

export const MODEL_HISTORY_DIR = path.join(DATA_ROOT, 'renders', 'model-runs');
const KEEP = 100;
/** Calls made for the look library, which every storyboard's history shows too. */
const LIBRARY_WORK = /^Scene graph rewrite/;
const LIMIT = 64_000;
const bounded = (text: string) => text.length > LIMIT ? `[… earlier text trimmed …]\n${text.slice(-LIMIT)}` : text;
const append = (before: string, next: unknown) => typeof next === 'string' && next ? bounded(before + next) : before;
const json = async (file: string) => JSON.parse(await readFile(file, 'utf8')) as Record<string, unknown>;
const safeName = (value: string) => /^[a-zA-Z0-9._-]+$/.test(value);

export async function persistModelRun(run: ModelRun) {
  try {
    await mkdir(MODEL_HISTORY_DIR, { recursive: true });
    const name = `${String(run.started).padStart(13, '0')}-${run.id}.json`;
    const temp = path.join(MODEL_HISTORY_DIR, `${name}.${process.pid}.tmp`), target = path.join(MODEL_HISTORY_DIR, name);
    await writeFile(temp, JSON.stringify({ ...run, historical: true }));
    await rename(temp, target);
    const files = (await readdir(MODEL_HISTORY_DIR)).filter(f => /^\d{13}-[a-f0-9-]+\.json$/.test(f)).sort();
    await Promise.all(files.slice(0, Math.max(0, files.length - KEEP)).map(file => rm(path.join(MODEL_HISTORY_DIR, file), { force: true })));
  } catch { /* Monitoring must never make the model call fail. */ }
}

const summary = (run: ModelRun, historyId: string): ModelRunSummary => {
  const { input: _, thinking: __, output: ___, logs: ____, ...rest } = run;
  return { ...rest, historyId };
};

async function storedRuns(board?: string | null): Promise<ModelRunSummary[]> {
  const files = (await readdir(MODEL_HISTORY_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json')).sort().reverse();
  const rows = await Promise.all(files.slice(0, KEEP).map(async file => {
    try {
      const run = await json(path.join(MODEL_HISTORY_DIR, file)) as unknown as ModelRun;
      return (!board || run.board === board || (!run.board && LIBRARY_WORK.test(run.source ?? ''))) ? summary({ ...run, historical: true }, `model:${file}`) : null;
    } catch { return null; }
  }));
  return rows.filter((row): row is ModelRunSummary => !!row);
}

interface TraceRef { folder: string; session: string; run: Record<string, unknown>; meta: Record<string, unknown> }
async function traceRefs(board?: string | null): Promise<TraceRef[]> {
  const folders = (await readdir(TRACE_DIR).catch(() => [] as string[])).filter(safeName).sort().reverse();
  const rows: TraceRef[] = [];
  for (const folder of folders.slice(0, 40)) {
    try {
      const dir = path.join(TRACE_DIR, folder), run = await json(path.join(dir, 'run.json'));
      if (board && run.board !== board && run.label !== board) continue;
      const files = (await readdir(dir)).filter(f => f.endsWith('.meta.json')).sort();
      for (const file of files) rows.push({ folder, session: file.slice(0, -10), run, meta: await json(path.join(dir, file)) });
    } catch { /* An incomplete trace is simply absent from history. */ }
  }
  return rows;
}

const traceSummary = ({ folder, session, run, meta }: TraceRef): ModelRunSummary => {
  const started = Number(meta.started ?? run.started ?? 0), seconds = Number(meta.seconds ?? 0);
  const state = meta.ok === false ? 'failed' as const : meta.ok === true ? 'completed' as const : 'stopped' as const;
  return {
    id: `trace-${folder}-${session}`, historyId: `trace:${folder}:${session}`, revision: 0,
    ...(typeof run.board === 'string' && { board: run.board }), engine: String(meta.engine ?? run.engine ?? 'agent'),
    model: String(meta.model ?? run.model ?? 'unknown'), source: `Agent trace · ${String(run.label ?? folder)} / ${session}`,
    started, updated: started + seconds * 1000, finished: started + seconds * 1000,
    state, phase: state, ...(typeof meta.error === 'string' && { error: meta.error }), historical: true,
  };
};

export async function listModelHistory(board?: string | null): Promise<ModelRunSummary[]> {
  const [stored, traces] = await Promise.all([storedRuns(board), traceRefs(board)]);
  // CLI calls write both formats now. Prefer the richer direct model-call record; traces still backfill old runs.
  const traceRows = traces.map(traceSummary).filter(trace => !stored.some(run => run.model === trace.model && Math.abs(run.started - trace.started) < 2000));
  return [...stored, ...traceRows].sort((a, b) => b.started - a.started).slice(0, KEEP);
}

async function readStored(file: string): Promise<ModelRun | null> {
  if (!/^\d{13}-[a-f0-9-]+\.json$/.test(file)) return null;
  try { return { ...(await json(path.join(MODEL_HISTORY_DIR, file)) as unknown as ModelRun), historical: true }; }
  catch { return null; }
}

function traceEvent(run: { thinking: string; output: string; logs: string }, value: unknown) {
  const ev = value && typeof value === 'object' && 'ev' in value ? (value as { ev: unknown }).ev : value;
  if (!ev || typeof ev !== 'object') return;
  const event = ev as Record<string, any>, delta = event.event?.delta, item = event.item;
  run.thinking = append(run.thinking, delta?.thinking ?? (item?.type === 'reasoning' ? `${item.text ?? ''}\n` : ''));
  run.output = append(run.output, delta?.text ?? (['agent_message', 'assistant_message'].includes(item?.type) ? `${item.text ?? ''}\n` : ''));
  if (event.type === 'result' && !run.output) run.output = append(run.output, event.result);
  if (!delta) run.logs = append(run.logs, `${JSON.stringify(ev, null, 2)}\n`);
}

async function readTrace(folder: string, session: string): Promise<ModelRun | null> {
  if (!safeName(folder) || !safeName(session)) return null;
  try {
    const dir = path.join(TRACE_DIR, folder), ref: TraceRef = {
      folder, session, run: await json(path.join(dir, 'run.json')), meta: await json(path.join(dir, `${session}.meta.json`)),
    };
    const base = traceSummary(ref), detail: ModelRun = { ...base, input: '', thinking: '', output: '', logs: '' };
    detail.input = bounded(await readFile(path.join(dir, `${session}.prompt.md`), 'utf8').catch(() => ''));
    const lines = (await readFile(path.join(dir, `${session}.stream.jsonl`), 'utf8').catch(() => '')).split('\n');
    for (const line of lines) if (line.trim()) { try { traceEvent(detail, JSON.parse(line)); } catch { detail.logs = append(detail.logs, `${line}\n`); } }
    return detail;
  } catch { return null; }
}

export function readModelHistory(historyId: string): Promise<ModelRun | null> {
  if (historyId.startsWith('model:')) return readStored(historyId.slice(6));
  if (historyId.startsWith('trace:')) {
    const [folder, session, ...rest] = historyId.slice(6).split(':');
    if (rest.length) return Promise.resolve(null);
    return readTrace(folder, session);
  }
  return Promise.resolve(null);
}
