// Jobs the page draws (a video export, key-frame sheets, a Short's MP4) run in the app's hidden jobs window
// (jobs.html, src/jobs/runner.ts), not in the page that asked for them: the creator can go to another storyboard, or
// reload, and the job goes on. A page queues a job here with everything it needs (the board as it plays, the
// settings); the jobs window claims it, says how far it has got, and says when it ends. Each job shows in the board's
// Activity while it runs, with a Stop that cancels it (2026-11-20).
import { readBody, reply, type Routes } from '../http.ts';
import { during } from '../activity.ts';

type State = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';
interface PageJob {
  id: string; board: string; kind: string; label: string;
  /** What the page shows the job by (the export section, the Short), handed back with it. */
  meta: Record<string, unknown>;
  request: unknown;
  state: State; created: number; claimed?: number; beat?: number; finished?: number;
  progress?: { frame: number; frames: number; fps?: number; phase?: string };
  result?: unknown; error?: string;
  /** Stop asked for while it runs: the jobs window hears it on its next word. */
  stopAsked?: boolean;
  /** Ends the Activity entry. */
  end?: (error?: string) => void;
  say?: (line: string) => void;
}

const jobs = new Map<string, PageJob>();
/** A running job the jobs window has not spoken of for this long is taken as lost (the window closed or crashed). */
const LOST_MS = 90_000;
/** Ended jobs are kept this long, so a page opened later still sees how they ended. */
const KEEP_MS = 6 * 3600_000;

const view = (j: PageJob) => ({ id: j.id, board: j.board, kind: j.kind, label: j.label, meta: j.meta, state: j.state, created: j.created, ...(j.finished && { finished: j.finished }),
  ...(j.progress && { progress: j.progress }), ...(j.result !== undefined && { result: j.result }), ...(j.error && { error: j.error }) });

function finish(j: PageJob, state: Exclude<State, 'queued' | 'running'>, error?: string) {
  if (j.state === 'done' || j.state === 'failed' || j.state === 'cancelled') return;
  j.state = state; j.finished = Date.now(); j.request = undefined;
  if (error) j.error = error;
  j.end?.(state === 'done' ? undefined : error ?? (state === 'cancelled' ? 'Stopped.' : 'Failed.'));
}

function sweep() {
  const now = Date.now();
  for (const j of jobs.values()) {
    if (j.state === 'running' && now - (j.beat ?? j.claimed ?? now) > LOST_MS) finish(j, 'failed', 'The jobs window stopped answering (the app closed, or the window crashed).');
    if (j.finished && now - j.finished > KEEP_MS) jobs.delete(j.id);
  }
}

export const pageJobRoutes: Routes = async (req, res, url, query) => {
  if (!url.startsWith('/api/page-jobs')) return false;
  sweep();
  const q = new URLSearchParams(query ?? '');

  if (url === '/api/page-jobs' && req.method === 'GET') {
    const board = q.get('board');
    return reply(res, 200, { jobs: [...jobs.values()].filter(j => !board || j.board === board).sort((a, b) => b.created - a.created).map(view) });
  }
  if (url === '/api/page-jobs' && req.method === 'POST') {
    const b = JSON.parse((await readBody(req)) || '{}') as { board?: unknown; kind?: unknown; label?: unknown; meta?: unknown; request?: unknown };
    if (typeof b.board !== 'string' || typeof b.kind !== 'string' || b.request === undefined) return reply(res, 400, { error: 'Send {board, kind, label, meta, request}.' });
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const j: PageJob = { id, board: b.board, kind: b.kind, label: typeof b.label === 'string' ? b.label : b.kind, meta: (b.meta && typeof b.meta === 'object' ? b.meta : {}) as Record<string, unknown>,
      request: b.request, state: 'queued', created: Date.now() };
    jobs.set(id, j);
    // in the board's Activity until it ends, its Stop cancelling it
    void during(j.board, j.label, (say, act) => new Promise<void>((ok, bad) => {
      j.say = line => { say(line); if (j.progress) act.progress = { done: Math.floor(j.progress.frame), of: j.progress.frames, unit: 'frames' }; };
      j.end = error => error ? bad(new Error(error)) : ok();
      say('Waiting for the jobs window');
    }), { stop: { path: `/api/page-jobs/${id}/cancel`, body: {} } }).catch(() => undefined);
    return reply(res, 200, view(j));
  }
  // the jobs window: whether a job waits (to load fresh code before claiming it), and the oldest one claimed
  if (url === '/api/page-jobs/waiting' && req.method === 'GET') return reply(res, 200, { waiting: [...jobs.values()].some(j => j.state === 'queued') });
  if (url === '/api/page-jobs/next' && req.method === 'POST') {
    const j = [...jobs.values()].filter(x => x.state === 'queued').sort((a, b) => a.created - b.created)[0];
    if (!j) return reply(res, 200, { job: null });
    j.state = 'running'; j.claimed = j.beat = Date.now(); j.say?.('Starting');
    return reply(res, 200, { job: { ...view(j), request: j.request } });
  }

  const m = /^\/api\/page-jobs\/([a-z0-9]+)(\/cancel)?$/.exec(url);
  if (!m) return reply(res, 404, { error: 'No such page-jobs route.' });
  const j = jobs.get(m[1]);
  if (!j) return reply(res, 404, { error: 'No such job (the API restarted since, or it ended long ago).' });
  if (req.method === 'GET') return reply(res, 200, view(j));
  if (req.method !== 'POST') return reply(res, 405, { error: 'GET or POST.' });
  if (m[2]) {
    if (j.state === 'queued') finish(j, 'cancelled');
    else if (j.state === 'running') j.stopAsked = true;
    return reply(res, 200, view(j));
  }
  // the jobs window's word: {progress}, {phase}, {done: result}, {failed: message}, {cancelled: true}; it hears back whether to stop
  const b = JSON.parse((await readBody(req)) || '{}') as { progress?: PageJob['progress']; phase?: string; done?: unknown; failed?: string; cancelled?: boolean };
  j.beat = Date.now();
  if (b.progress) j.progress = b.progress;
  if (b.phase || b.progress) j.say?.(b.phase ?? `Frame ${b.progress!.frame} of ${b.progress!.frames}`);
  if (b.done !== undefined) { j.result = b.done; finish(j, 'done'); }
  else if (b.failed !== undefined) finish(j, 'failed', b.failed);
  else if (b.cancelled) finish(j, 'cancelled');
  return reply(res, 200, { cancel: j.state === 'running' && !!j.stopAsked });
};
