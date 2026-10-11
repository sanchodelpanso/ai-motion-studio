// Jobs that have ended, kept on disk for the Dev page: each job's own status forgets its last run when the API
// process restarts (it does on every code change and after half an hour idle), so what ended is written down as it
// is seen. The API process looks every couple of seconds and once more before it stops (tools/api-server.ts).
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Activity } from '../src/storyboard/api.ts';
import { DATA_ROOT } from './scene-store.ts';

export const JOB_HISTORY = path.join(DATA_ROOT, 'renders', 'job-history.json');
/** Ended jobs kept: older ones go as new ones end. */
const KEEP = 300;

let known: Activity[] | null = null, saving: Promise<void> = Promise.resolve();
// A paused run that is continued and paused again keeps its id: it is one entry, as it last ended.
const sameRun = (a: Activity, b: Activity) => a.id === b.id && a.kind === b.kind;

async function load(): Promise<Activity[]> {
  if (!known) {
    try { const read = JSON.parse(await readFile(JOB_HISTORY, 'utf8')) as unknown; known = Array.isArray(read) ? read as Activity[] : []; }
    catch { known = []; }
  }
  return known;
}

/** Write down the ended jobs in `list` not seen before; a job seen again with a later end replaces its entry. */
export function noteFinished(list: Activity[]): Promise<void> {
  saving = saving.then(async () => {
    const all = await load();
    const fresh = list.filter(a => a.finished && !all.some(k => sameRun(k, a) && k.finished === a.finished));
    if (!fresh.length) return;
    known = [...fresh, ...all.filter(k => !fresh.some(f => sameRun(f, k)))].sort((a, b) => b.finished! - a.finished!).slice(0, KEEP);
    await mkdir(path.dirname(JOB_HISTORY), { recursive: true });
    const temp = `${JOB_HISTORY}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(known));
    await rename(temp, JOB_HISTORY);
  }).catch(() => undefined); // History must never make the work it records fail.
  return saving;
}

/** Ended jobs, newest first: every one, or a storyboard's (with those that belong to no storyboard). */
export async function listJobHistory(board?: string | null, limit = 60): Promise<Activity[]> {
  return (await load()).filter(a => !board || !a.board || a.board === board).slice(0, limit);
}
