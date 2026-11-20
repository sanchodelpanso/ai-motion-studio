// Jobs the page draws, run by the app's hidden jobs window (runner.ts) rather than the page that asks for them, so a
// video export goes on when the creator opens another storyboard or reloads (tools/storyboard-api/page-jobs.ts).
// A page queues a job and follows it here: one poll per board, shared by every panel showing that board's jobs.
import { useEffect, useState } from 'react';
import { apiFetch } from '../api-fetch.ts';

export type PageJobState = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
export interface PageJob<R = unknown> {
  id: string; board: string; kind: string; label: string; meta: Record<string, unknown>; state: PageJobState; created: number; finished?: number;
  /** How far it has got, as the job's own code says it (an export's ExportProgress, the sheets' SheetsProgress). */
  progress?: Record<string, unknown> & { frame: number; frames: number };
  result?: R; error?: string;
}
export const isActive = (j: PageJob | undefined) => !!j && (j.state === 'queued' || j.state === 'running');

async function json<T>(r: Response): Promise<T> {
  const body = await r.json().catch(() => ({})) as T & { error?: string };
  if (!r.ok) throw new Error(body.error ?? `The server said ${r.status}.`);
  return body;
}

export const pageJobs = {
  queue: (spec: { board: string; kind: string; label: string; meta: Record<string, unknown>; request: unknown }) =>
    apiFetch('/api/page-jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(spec) }).then(r => json<PageJob>(r)).then(j => { poke(spec.board); return j; }),
  cancel: (job: PageJob) => apiFetch(`/api/page-jobs/${job.id}/cancel`, { method: 'POST' }).then(r => json<PageJob>(r)).then(j => { poke(job.board); return j; }),
  list: (board: string) => apiFetch(`/api/page-jobs?board=${encodeURIComponent(board)}`).then(r => json<{ jobs: PageJob[] }>(r)).then(x => x.jobs),
};

// one poll per board while anything shows its jobs: every 1.5 s while one is going, every 5 s otherwise
const boards = new Map<string, { jobs: PageJob[]; subs: Set<(jobs: PageJob[]) => void>; timer?: ReturnType<typeof setTimeout> }>();
function poke(board: string) {
  const b = boards.get(board);
  if (!b) return;
  clearTimeout(b.timer);
  void pageJobs.list(board).then(jobs => { b.jobs = jobs; b.subs.forEach(f => f(jobs)); }, () => undefined).finally(() => {
    if (boards.get(board) === b && b.subs.size) b.timer = setTimeout(() => poke(board), b.jobs.some(isActive) ? 1500 : 5000);
  });
}

/** The board's page jobs, newest first, kept current. */
export function usePageJobs(board: string): PageJob[] {
  const [jobs, setJobs] = useState<PageJob[]>(() => boards.get(board)?.jobs ?? []);
  useEffect(() => {
    let b = boards.get(board);
    if (!b) boards.set(board, b = { jobs: [], subs: new Set() });
    b.subs.add(setJobs);
    setJobs(b.jobs);
    if (b.subs.size === 1) poke(board);
    return () => { b!.subs.delete(setJobs); if (!b!.subs.size) { clearTimeout(b!.timer); boards.delete(board); } };
  }, [board]);
  return jobs;
}

/** Calls `then` once with each of these jobs that ends while the page shows it (not with the ones already ended). */
export function useJobEnds(jobs: PageJob[], then: (job: PageJob) => void) {
  const [seen] = useState(() => new Map<string, PageJobState>());
  useEffect(() => {
    for (const j of jobs) {
      const was = seen.get(j.id);
      seen.set(j.id, j.state);
      if (was && was !== j.state && !isActive(j)) then(j);
    }
  }, [jobs]);
}

/** Waits for a job to end (its progress said as it comes); the job's result, or its error thrown. Stopping the wait leaves the job running. */
export async function waitForJob<R>(job: PageJob, onProgress: (p: PageJob['progress']) => void, signal?: AbortSignal): Promise<R> {
  for (;;) {
    if (signal?.aborted) throw new DOMException('No longer waited for.', 'AbortError');
    const j = await apiFetch(`/api/page-jobs/${job.id}`).then(r => json<PageJob<R>>(r));
    if (j.progress) onProgress(j.progress);
    if (j.state === 'done') return j.result as R;
    if (j.state === 'cancelled') throw new DOMException('Export cancelled.', 'AbortError');
    if (j.state === 'failed') throw new Error(j.error ?? 'The job failed.');
    await new Promise(r => setTimeout(r, 1000));
  }
}
