// The app's hidden jobs window (jobs.html, opened by electron/main.ts): it runs the jobs pages queue
// (tools/storyboard-api/page-jobs.ts), one at a time, apart from whatever page the creator has open. Each job runs on
// a freshly loaded page (the code as it is now, the memory of the last job gone): the window reloads before it claims
// one and after it ends. jobs.html keeps Vite's live reload away, so an edit elsewhere never ends a job half done.
import { apiFetch } from '../api-fetch.ts';
import { runSheets, runVideo, type SheetsJob, type VideoJob } from './kinds.ts';

interface Claimed { id: string; kind: string; label: string; request: unknown }
const post = (url: string, body: unknown = {}) => apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const fresh = () => location.replace(`/jobs.html?t=${Date.now()}`);

async function run(job: Claimed) {
  const abort = new AbortController();
  const tell = async (body: unknown) => {
    try { const r = await post(`/api/page-jobs/${job.id}`, body) as { cancel?: boolean }; if (r.cancel) abort.abort(); } catch { /* the API restarting: said again on the next word */ }
  };
  // said at most once a second, and at least every 15 s (the API takes a job it has not heard of for 90 s as lost)
  let last = 0, pending: unknown = null;
  const say = (progress: Record<string, unknown> & { frame: number; frames: number }, phase?: string) => {
    pending = { progress, ...(phase && { phase }) };
    if (Date.now() - last > 1000) { last = Date.now(); const b = pending; pending = null; void tell(b); }
  };
  const beat = setInterval(() => { last = Date.now(); const b = pending ?? {}; pending = null; void tell(b); }, 15_000);
  document.title = `Jobs · ${job.label}`;
  try {
    const result = job.kind === 'video' ? await runVideo(job.request as VideoJob, abort.signal, say)
      : job.kind === 'sheets' ? await runSheets(job.request as SheetsJob, abort.signal, say)
        : (() => { throw new Error(`The jobs window does not know the job kind "${job.kind}".`); })();
    await post(`/api/page-jobs/${job.id}`, { done: result });
  } catch (e) {
    await post(`/api/page-jobs/${job.id}`, (e as Error).name === 'AbortError' ? { cancelled: true } : { failed: (e as Error).message || String(e) }).catch(() => undefined);
  } finally { clearInterval(beat); }
}

async function main() {
  const { job } = await post('/api/page-jobs/next').catch(() => ({ job: null })) as { job: Claimed | null };
  if (job) { await run(job); fresh(); return; }
  document.title = 'Jobs · idle';
  // idle: a job waiting is claimed on a fresh load
  for (;;) {
    await sleep(1500);
    const w = await apiFetch('/api/page-jobs/waiting').then(r => r.json() as Promise<{ waiting: boolean }>).catch(() => ({ waiting: false }));
    if (w.waiting) { fresh(); return; }
  }
}
void main();
