// Runs on the look library, one per look at a time, in the API process: how one begins and ends, the last one kept on
// disk, and how they stand.
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ChatClient } from '../../src/agents/ollama.ts';
import type { LibraryLook, LookApplication, LookJob, LookJobDone, LookJobStatus, LookRunRequest } from '../../src/looks/library.ts';
import { readRef } from '../image-store.ts';
import type { Activity, ActivityStatus } from '../../src/storyboard/api.ts';
import { RENDERS_DIR } from '../paths.ts';
import { fail } from '../http.ts';
import { engineClient } from '../engine-client.ts';

/** Replies sent back with what failed before an application is given up on. */
export const REPAIRS = 2;
/** Look references an application being drawn sees; the style sees them all. */
export const APP_REFS = 2;

interface Live extends LookJob { controller: AbortController; cost: number }

const jobs = new Map<string, Live>();
const lasts = new Map<string, LookJobDone>();
const LAST_DIR = path.join(RENDERS_DIR, 'look-jobs');

const lastPath = (look: string) => path.join(LAST_DIR, `${encodeURIComponent(look)}.json`);
const readLast = (look: string): LookJobDone | null => {
  try {
    const done = JSON.parse(readFileSync(lastPath(look), 'utf8')) as LookJobDone;
    return done.look === look && typeof done.id === 'string' && typeof done.finished === 'number' ? done : null;
  } catch { return null; }
};
const persistLast = (done: LookJobDone) => {
  try {
    mkdirSync(LAST_DIR, { recursive: true });
    const target = lastPath(done.look), temp = `${target}.${process.pid}.tmp`;
    writeFileSync(temp, JSON.stringify(done));
    renameSync(temp, target);
  } catch { /* Losing monitoring state must never make a completed look job fail. */ }
};
const clearLast = (look: string) => {
  lasts.delete(look);
  try { rmSync(lastPath(look), { force: true }); } catch { /* The next run can still begin. */ }
};

export const publicJob = ({ controller: _, cost: __, ...j }: Live): LookJob => ({ ...j, todo: [...j.todo], drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });

/** The chat client for an engine; Codex answers JSON when asked to, and code in a fenced block otherwise. */
export function clientFor(r: LookRunRequest, json: boolean): ChatClient { return engineClient(r.engine, { effort: r.effort, json }); }

export function begin(look: LibraryLook, version: string, kind: LookJob['kind'], r: LookRunRequest): Live {
  if (jobs.has(look.id)) throw fail(409, `"${look.name}" is already being worked on. Wait for it or stop it.`);
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, look: look.id, version, kind, engine: r.engine, model: r.model,
    started: Date.now(), phase: kind === 'sketch' || kind === 'teach' ? 'style' : 'thinking', todo: [], drawing: [], done: [], failed: [], controller: new AbortController(), cost: 0,
  };
  jobs.set(look.id, current);
  clearLast(look.id);
  return current;
}

export function end(current: Live, done: { ok: boolean; error?: string; suggestion?: LookApplication }) {
  const result: LookJobDone = {
    id: current.id, look: current.look, version: current.version, kind: current.kind, finished: Date.now(), seconds: (Date.now() - current.started) / 1000,
    ...(current.cost && { cost: current.cost }), ...done,
  };
  lasts.set(current.look, result);
  persistLast(result);
  jobs.delete(current.look);
}

export const pictures = async (refs: string[]) => (await Promise.all(refs.map(readRef))).filter(r => r !== null);

export async function cancelLookJob(look: string) {
  const job = jobs.get(look);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export function lookJobStatus(look: string): LookJobStatus {
  const job = jobs.get(look);
  const last = lasts.get(look) ?? readLast(look);
  if (last) lasts.set(look, last);
  return { job: job ? publicJob(job) : null, last };
}

const KIND_TITLE: Record<LookJob['kind'], string> = { mix: 'Mixing a look', deck: 'Reading a look from a presentation', board: 'Writing a look for a storyboard', propose: 'Planning the showcase', add: 'Adding an application', sketch: 'Drawing the showcase in 2D', teach: 'Teaching the style', palettes: 'Proposing palettes' };

/** Every run going now across looks, and how each look's last one ended, in the storyboard page's activity shape. */
export function lookActivity(names: Map<string, string>): ActivityStatus {
  // Completed look work remains visible after the API worker reloads.
  for (const look of names.keys()) if (!lasts.has(look)) {
    const last = readLast(look);
    if (last) lasts.set(look, last);
  }
  const title = (kind: LookJob['kind'], look: string, version: string) => `${KIND_TITLE[kind]} · ${names.get(look) ?? look} ${version}`;
  const running: Activity[] = [...jobs.values()].map(j => ({
    id: j.id, kind: 'look2d', title: title(j.kind, j.look, j.version), started: j.started,
    phase: j.kind === 'sketch' ? (j.phase === 'style' ? 'writing the style' : 'drawing') : j.phase,
    ...(j.kind === 'sketch' && j.phase !== 'style' && { progress: { done: j.done.length + j.failed.length, of: j.todo.length, unit: 'applications' } }),
    ...(j.failed.length && { failed: [...j.failed] }),
    stop: { path: `/api/library/looks/${encodeURIComponent(j.look)}/cancel` },
  }));
  const finished: Activity[] = [...lasts.values()].sort((a, b) => b.finished - a.finished).map(l => ({
    id: l.id, kind: 'look2d', title: title(l.kind, l.look, l.version), finished: l.finished, ok: l.ok, seconds: l.seconds,
    ...(l.error && { error: l.error }), ...(l.cost && { cost: l.cost }),
  }));
  return { running, finished };
}

export const lookBusy = (look: string) => jobs.has(look);
