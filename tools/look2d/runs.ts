// The 2D look runs going, and the record a run keeps on disk while it goes and after it ends with work left, so a
// paused, stopped or cut-off run can be carried on. Stopping, pausing and forgetting runs, and how they stand.
import { readFileSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Look2DDone, Look2DJob, Look2DPaused } from '../../src/storyboard/api.ts';
import { mergeSpend, type Spend } from '../../src/agents/spend.ts';
import { clashText, clashingRun } from '../../src/storyboard/look-claims.ts';
import { DATA_ROOT } from '../paths.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { fail } from '../http.ts';
import type { Look2DJobInput } from '../look2d-job.ts';

/** Lines of a run's log kept. */
export const LOG_LINES = 60;
/** Thrown at a checkpoint (between phases, between scenes) once a pause was asked for: the run ends there, kept to carry on. */
export const PAUSE = Symbol('paused');

/** `cost` is this run's own; `before` what the runs it carries on from spent. */
/** `spent` likewise: this run's tokens; `usage` (what the page sees) has the earlier runs' with them. */
export interface Live extends Look2DJob { controller: AbortController; cost: number; before: number; limit?: string; spent?: Spend; spentBefore?: Spend }

/**
 * The runs going, by their id. Tries, and drawing more scenes in a look, run side by side on a storyboard (another
 * started while one goes, on the engine chosen then), each on a look of its own; producing, fixing and connecting have
 * the storyboard to themselves. Only a run started alone keeps a record to carry it on:
 * the record is the storyboard's, one at a time.
 */
export const jobs = new Map<string, Live>();
export const onBoard = (board: string) => [...jobs.values()].filter(j => j.board === board).sort((a, b) => a.started - b.started);
export const lasts = new Map<string, Look2DDone>();

export const publicJob = ({ controller: _, before, limit: __, spent, spentBefore, ...j }: Live): Look2DJob => ({
  ...j, drawing: [...j.drawing], done: [...j.done], failed: [...j.failed], plan: [...j.plan], log: [...j.log],
  live: Object.fromEntries(Object.entries(j.live).map(([k, v]) => [k, { ...v }])), ...(before + j.cost > 0 ? { cost: before + j.cost } : { cost: undefined }), usage: mergeSpend(spentBefore, spent),
});

// A run's record, on disk while it goes and after it ends with work left: what it was asked (its request, in a file
// of its own: the mock's frames can be megabytes) and how far it got. A paused or stopped run is carried on from it,
// and so is one cut off when the API process was killed: its record still says it is running, and nothing runs it.
const RUNS_DIR = path.join(DATA_ROOT, 'renders', 'look2d-runs');
export type RunRequest = Omit<Look2DJobInput, 'doc' | 'client' | 'resume' | 'agentRunner'>;
export interface RunRecord extends Look2DPaused { status: 'running' | 'ended'; pid: number }
const records = new Map<string, RunRecord | null>(), writes = new Map<string, Promise<unknown>>();
export const runFile = (board: string, part: 'state' | 'request') => path.join(RUNS_DIR, `${encodeURIComponent(board)}.${part}.json`);
export const readJson = <T,>(file: string): T | null => { try { return JSON.parse(readFileSync(file, 'utf8')) as T; } catch { return null; } };
export const recordOf = (board: string) => {
  if (!records.has(board)) records.set(board, readJson<RunRecord>(runFile(board, 'state')));
  return records.get(board) ?? null;
};
/** One write at a time for a board, in order, and none of them fails the run. */
export const queued = (board: string, work: () => Promise<unknown>) => {
  const next = (writes.get(board) ?? Promise.resolve()).then(work).catch(e => console.warn(`The 2D look run on "${board}" could not be saved: ${(e as Error).message}`));
  writes.set(board, next);
  return next;
};
export const writeWhole = async (file: string, value: unknown) => {
  await mkdir(RUNS_DIR, { recursive: true });
  await writeFile(`${file}.${process.pid}.tmp`, JSON.stringify(value));
  await rename(`${file}.${process.pid}.tmp`, file);
};
export const keepRecord = (r: RunRecord) => { records.set(r.board, r); return queued(r.board, () => writeWhole(runFile(r.board, 'state'), r)); };
export const dropRecord = (board: string) => {
  records.set(board, null);
  return queued(board, () => Promise.all((['state', 'request'] as const).map(part => rm(runFile(board, part), { force: true }))));
};
/** The run on `board` that ended with work left, as the page shows it; none while one is going. */
function pausedOf(board: string): Look2DPaused | null {
  const r = recordOf(board);
  if (!r || onBoard(board).length) return null;
  const { status, pid: _, ...rest } = r;
  return status === 'running' ? { ...rest, why: 'interrupted', reason: 'The API process stopped while it ran (it was killed or crashed). What it had saved is kept.' } : rest;
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** A change to these scenes of a look waits for a run drawing any of them; runs on its other scenes go on. */
export async function sceneFree(board: string, look: string, scenes: string[]) {
  const claim = { look, whole: false, scenes }, clashing = clashingRun(onBoard(board), claim);
  if (clashing) throw fail(409, clashText(await readStoryboard(board), clashing, claim));
}

/** Stop one run on the storyboard by its id, or every run on it. */
export function cancelLook2DJob(board: string, id?: string) {
  const stopping = onBoard(board).filter(j => !id || j.id === id);
  for (const job of stopping) job.controller.abort();
  return stopping.length > 0;
}

/** Pause the run: the calls in hand finish and are saved, nothing new starts, and it can be carried on. */
export function pauseLook2DJob(board: string) {
  // Only the run started alone keeps a record to carry it on: the others beside it are stopped instead.
  const going = onBoard(board), job = going.find(j => j.resumable) ?? going[0];
  if (!job) return false;
  if (!job.resumable) throw fail(400, going.length > 1 ? 'Runs started beside another cannot be paused: stop one, or wait for it.' : 'This run is short and cannot be paused: stop it, and run it again.');
  if (!job.pausing) {
    job.pausing = true;
    job.log.push({ at: Date.now(), text: job.drawing.length ? `Pause asked for: finishing the ${job.drawing.length} scene${job.drawing.length === 1 ? '' : 's'} in hand, then stopping.` : 'Pause asked for: stopping when the call in hand ends.', tone: 'warn' });
  }
  return true;
}

/** Forget the run that ended with work left: what it drew stays on the storyboard. */
export async function discardLook2DRun(board: string) {
  if (onBoard(board).length) throw fail(409, 'That run is going: pause or stop it first.');
  await dropRecord(board);
  return true;
}

/** `job` is the run started first (the one that can be paused); `jobs` every run going, tries side by side. */
export const look2DJobStatus = (board: string) => {
  const going = onBoard(board).map(publicJob);
  return { job: going[0] ?? null, jobs: going, last: lasts.get(board) ?? null, paused: pausedOf(board) };
};
