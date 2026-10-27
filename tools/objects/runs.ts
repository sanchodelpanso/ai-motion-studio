// Runs that lift objects, one at a time on a storyboard, in the API process: the look one is for, what it is given,
// how it starts and ends, and how it stands.
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { topLevel, type ExtractRequest, type ObjectsDone, type ObjectsJob, type ObjectsRequest } from '../../src/storyboard/canvas-objects.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { during } from '../activity.ts';
import { hold } from '../busy.ts';
import { explainFailure } from '../limits.ts';
import { look2DJobStatus } from '../look2d-job.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { fail } from '../http.ts';
import { engineClient } from '../engine-client.ts';

/** Replies sent back with what failed before a piece is given up on. */
export const REPAIRS = 2;
/** Scene code read in one call, in characters: about 40k tokens. */
export const FIND_BATCH = 150_000;

const LOG_LINES = 60;

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function clientFor(engine: ObjectsRequest['engine'], effort?: string): ChatClient { return engineClient(engine, { effort, json: false }); }

/**
 * What every board drawn in a library look has in its style: the top-level names of that look version's style. The
 * rest of a board's style was written for its video. Empty when the version has no style to read.
 */
export async function baseNames(library: { look: string; version: string }): Promise<Set<string>> {
  try {
    const v = versionOf(await readLibraryLook(library.look), library.version) as { sketch?: { style?: string } };
    return new Set(topLevel(v.sketch?.style ?? '').map(t => t.name));
  } catch { return new Set(); }
}

interface Live extends ObjectsJob { controller: AbortController }
const jobs = new Map<string, Live>();
const lasts = new Map<string, ObjectsDone>();
const publicJob = ({ controller: _, ...j }: Live): ObjectsJob => ({ ...j, scenes: [...j.scenes], found: [...j.found], done: [...j.done], failed: [...j.failed], log: [...j.log] });

export const objectsJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};
export function cancelObjectsJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}
/** Whether objects are being lifted out of this look: a 2D run waits for it. */
export const objectsBusy = (board: string, look: string) => jobs.get(board)?.look === look;

type LookOf = NonNullable<StoryboardDoc['looks2d']>[number];
/** What a run is given: the board as it was read, its look, and the means to log, ask the model and stop. */
interface Run { doc: StoryboardDoc; look: LookOf; libraryLook: string; current: Live; signal: AbortSignal; say(text: string, tone?: 'ok' | 'warn' | 'error'): void; chat(messages: ChatMessage[], numPredict: number, step?: 'think' | 'edit'): Promise<string> }

/** The look a run is for, checked: a canvas look drawn from a library look, not being drawn right now. */
export async function lookFor(board: string, lookId: string) {
  if (jobs.has(board)) throw fail(409, 'Objects are already being lifted out of this storyboard. Wait for it or stop it.');
  const doc = await readStoryboard(board), look = doc.looks2d?.find(l => l.id === lookId);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (look.graph) throw fail(409, 'A scene graph look keeps its objects already: see them in Objects.');
  if (!look.library) throw fail(409, 'Objects go to the look library under the library look this one came from; this look did not come from one.');
  if (look2DJobStatus(board).jobs.some(j => j.look === look.id)) throw fail(409, 'That look is being drawn. Wait for it, or stop it, first.');
  return { doc, look, libraryLook: look.library.look };
}

/** Start a run: it is the board's one until it ends, and its outcome is kept as the last. */
export function launch(kind: 'analyze' | 'extract' | 'helpers' | 'suggest', board: string, { doc, look, libraryLook }: Awaited<ReturnType<typeof lookFor>>, scenes: string[], input: { model: string }, client: ChatClient, what: string, work: (r: Run) => Promise<void>, rewriter: ChatClient = client): ObjectsJob {
  const current: Live = { id: newId(), board, look: look.id, started: Date.now(), kind, phase: kind === 'analyze' || kind === 'suggest' ? 'analyze' : 'write', scenes, found: [], done: [], failed: [], log: [], controller: new AbortController() };
  jobs.set(board, current);
  lasts.delete(board);
  const signal = current.controller.signal;
  const say = (text: string, tone?: 'ok' | 'warn' | 'error') => { current.log = [...current.log, { at: Date.now(), text, ...(tone && { tone }) }].slice(-LOG_LINES); };
  const chat = async (messages: ChatMessage[], numPredict: number, step: 'think' | 'edit' = 'think') => {
    const reply = await (step === 'edit' ? rewriter : client).chat({ model: input.model, messages, signal, temperature: 0.2, numCtx: 131_072, numPredict });
    current.cost = (current.cost ?? 0) + (reply.cost ?? 0);
    return reply.content;
  };
  const finish = (done: Pick<ObjectsDone, 'ok' | 'error'>) => {
    lasts.set(board, { id: current.id, board, kind, found: current.found, done: current.done, failed: current.failed, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(board);
  };
  hold(during(board, what, () => work({ doc, look, libraryLook, current, signal, say, chat }))
    .then(() => finish({ ok: true }))
    .catch(e => finish({ ok: false, error: signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}
