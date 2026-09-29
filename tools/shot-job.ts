// One shot build at a time, held in the dev server so it survives the page being closed or reloaded, the
// same shape as a Blender build. When it ends, the run is recorded in the storyboard: which scene file the
// shot is, what the agent said, and the renderer features it reported missing.
import { stat } from 'node:fs/promises';
import type { AgentEvent, AgentProgress } from '../src/generator/agent-events.ts';
import type { ShotDone, ShotJob, ShotStatus } from '../src/storyboard/api.ts';
import { shotName, type ShotRun } from '../src/storyboard/types.ts';
import { runShotBuild, type ShotOptions } from './shot-agent.ts';
import { scenePath } from './scene-store.ts';
import { updateStoryboard } from './storyboard-store.ts';

/** Enough log for a long run without letting one runaway agent eat the server's memory. */
const MAX_EVENTS = 2000;
/** Runs kept per shot. */
const KEEP_RUNS = 12;

interface Live extends ShotJob { controller: AbortController }

let job: Live | null = null;
let last: ShotDone | null = null;

const publicJob = (j: Live, since: number): ShotJob => ({
  id: j.id, board: j.board, scene: j.scene, name: j.name, engine: j.engine, model: j.model, direction: j.direction, started: j.started,
  events: j.events.slice(Math.max(0, since)), ...(j.activity && { activity: j.activity }),
});

/** A run's tool calls as one line each ("patch_scene · 148 changes", "write_scene refused: …"), the newest last. */
export function stepsOf(events: AgentEvent[], max = 40): string[] {
  const lines: string[] = [];
  const open: number[] = [];
  for (const e of events) {
    if (e.type === 'tool') {
      const a = e.arguments;
      const detail = Array.isArray(a.changes) ? `${a.changes.length} change${a.changes.length === 1 ? '' : 's'}`
        : Array.isArray(a.ids) ? `${a.ids.length} objects` : a.scene !== undefined ? 'the whole scene' : '';
      open.push(lines.push(`${e.name}${detail ? ` · ${detail}` : ''}`) - 1);
    } else if (e.type === 'result') {
      const i = open.findLastIndex(k => lines[k].startsWith(e.name));
      if (i < 0) continue;
      const k = open.splice(i, 1)[0];
      if (!e.ok) lines[k] += ` · refused: ${(e.detail.split('\n').find(l => l.startsWith('- '))?.slice(2) ?? e.summary).slice(0, 120)}`;
    }
  }
  // A call with no result is the one the run stopped in.
  for (const k of open) lines[k] += ' · unfinished';
  return lines.length > max ? [`… ${lines.length - max} earlier steps`, ...lines.slice(-max)] : lines;
}

/** Whether the run tried to save the scene and every attempt was refused (by validation, the lock or its CLI). */
export function refusedWrites(events: AgentEvent[]) {
  const writes = events.filter(e => e.type === 'result' && (e.name === 'write_scene' || e.name === 'patch_scene')) as Extract<AgentEvent, { type: 'result' }>[];
  return writes.length > 0 && writes.every(e => !e.ok);
}

export interface ShotJobInput extends Omit<ShotOptions, 'signal' | 'onEvent' | 'onProgress'> {
  /** The stopped run this one continues, recorded with the new run. */
  continues?: number;
  /** Told when the storyboard file has recorded the run. */
  onRecorded?(board: string): void;
}

export function startShotJob(input: ShotJobInput): ShotJob {
  // `last` is set exactly when the current job ends, so an unfinished job is the only thing in the way.
  if (job && !last) throw Object.assign(new Error('A shot is already being built. Wait for it or stop it.'), { status: 409 });
  const { doc, index } = input, scene = doc.scenes[index];
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    board: doc.id, scene: scene.id, name: shotName(doc, index), engine: input.engine, model: input.model, direction: input.direction,
    started: Date.now(), events: [], controller: new AbortController(),
  };
  job = current;
  last = null;
  // A finished message is an event; what came before it was the progress towards it.
  const push = (e: AgentEvent) => { current.activity = undefined; if (current.events.length < MAX_EVENTS) current.events.push(e); };
  const progress = (p: AgentProgress) => {
    const same = current.activity && current.activity.phase === p.phase && current.activity.tool === p.tool && p.chars >= current.activity.chars;
    current.activity = { ...p, since: same ? current.activity!.since : Date.now() };
  };

  const record = async (done: ShotDone) => {
    const steps = stepsOf(current.events);
    const run: ShotRun = {
      // A continuation carries on its stopped run's ask, so continuing it again still knows what was wanted.
      at: current.started, engine: current.engine, model: current.model, fresh: input.fresh,
      direction: input.continuing ? [input.continuing.direction.trim(), current.direction.trim()].filter(Boolean).join('\n\n') : current.direction,
      ok: done.ok, summary: done.summary, ...(done.error && { error: done.error }), seconds: Math.round(done.seconds), ...(done.cost !== undefined && { cost: done.cost }),
      ...(steps.length && { steps }), ...(input.continues !== undefined && { continues: input.continues }),
    };
    await updateStoryboard(doc.id, board => {
      if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
      return {
        ...board,
        scenes: board.scenes.map(s => s.id !== scene.id ? s : {
          ...s,
          shot: {
            ...s.shot,
            // The shot is its scene file once one has been written; a failed first run leaves it unbuilt.
            ...(done.written && { scene: done.name }),
            // Only an answered run knows what was missing; a stopped or failed one keeps the last list.
            ...(done.ok && { gaps: done.gaps }),
            runs: [run, ...(s.shot?.runs ?? [])].slice(0, KEEP_RUNS),
          },
        }),
      };
    }).then(() => input.onRecorded?.(doc.id), e => push({ type: 'text', text: `Could not record the run in the storyboard: ${(e as Error).message}` }));
  };

  runShotBuild({ ...input, signal: current.controller.signal, onEvent: push, onProgress: progress }).then(
    async r => {
      // An answer is not a finished shot when every save was refused: the agent gave up on writing, or was not
      // allowed to. That run stopped short, so it can be continued.
      const refused = !r.written && refusedWrites(current.events);
      const done: ShotDone = {
        id: current.id, board: doc.id, scene: scene.id, name: r.name, finished: Date.now(), ok: !refused, written: r.written, summary: r.summary, gaps: r.gaps, seconds: r.seconds,
        ...(refused && { error: 'It could not save the scene: every write it tried was refused.' }), ...(r.cost !== undefined && { cost: r.cost }),
      };
      await record(done);
      last = done;
    },
    async e => {
      const stopped = current.controller.signal.aborted;
      push({ type: 'done', reason: stopped ? 'stopped' : 'answered', text: '' });
      // A run stopped or failed after a write still leaves a shot behind.
      const written = await stat(scenePath(current.name)).then(s => s.mtimeMs > current.started, () => false);
      const done: ShotDone = {
        id: current.id, board: doc.id, scene: scene.id, name: current.name, finished: Date.now(), ok: false, written, summary: '', gaps: [],
        error: stopped ? 'Stopped.' : (e as Error).message, seconds: (Date.now() - current.started) / 1000,
      };
      await record(done);
      last = done;
    },
  );
  return publicJob(current, 0);
}

export function cancelShotJob() {
  if (!job || last) return false;
  job.controller.abort();
  return true;
}

export function shotJobStatus(since = 0): ShotStatus {
  return { job: job && publicJob(job, since), last };
}
