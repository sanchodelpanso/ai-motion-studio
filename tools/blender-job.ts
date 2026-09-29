// One Blender build at a time, held in the dev server so it survives the page being closed or reloaded.
// The page follows it by polling for events it has not seen, the same shape as a TRELLIS.2 mesh build.
import type { AgentEvent } from '../src/generator/agent-events.ts';
import type { BuildDone, BuildJob, BuildRequest, BuildStatus, BuildTransport } from '../src/generator/blender.ts';
import { blenderStatus, liveBlenderStatus } from './blender.ts';
import { runBlenderBuild } from './blender-agent.ts';

/** Enough log for a long build without letting one runaway agent eat the server's memory. */
const MAX_EVENTS = 2000;

interface Live extends BuildJob { controller: AbortController }

let job: Live | null = null;
let last: BuildDone | null = null;

const publicJob = (j: Live, since: number): BuildJob => ({
  id: j.id, prompt: j.prompt, engine: j.engine, transport: j.transport, mode: j.mode, ...(j.base && { base: j.base }), model: j.model, started: j.started,
  events: j.events.slice(Math.max(0, since)),
});

export function startBuildJob(input: BuildRequest): BuildJob {
  // `last` is set exactly when the current job ends, so an unfinished job is the only thing in the way.
  if (job && !last) throw Object.assign(new Error('A model is already being built. Wait for it or cancel it.'), { status: 409 });
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    prompt: input.prompt, engine: input.engine, transport: input.transport ?? 'headless', mode: input.mode ?? 'build', ...(input.base && { base: input.base }), model: input.model,
    started: Date.now(), events: [], controller: new AbortController(),
  };
  job = current;
  last = null;
  const push = (e: AgentEvent) => { if (current.events.length < MAX_EVENTS) current.events.push(e); };

  runBlenderBuild({
    engine: input.engine, transport: input.transport, mode: input.mode, base: input.base, images: input.images, model: input.model, prompt: input.prompt, effort: input.effort,
    vision: input.vision, numCtx: input.numCtx, maxSteps: input.maxSteps,
    signal: current.controller.signal, onEvent: push,
  }).then(
    r => { last = { id: current.id, finished: Date.now(), text: r.text, ...(r.mesh && { mesh: r.mesh }), seconds: r.seconds, ...(r.cost !== undefined && { cost: r.cost }) }; },
    e => {
      const stopped = current.controller.signal.aborted;
      push({ type: 'done', reason: stopped ? 'stopped' : 'answered', text: '' });
      last = {
        id: current.id, finished: Date.now(), text: '',
        error: stopped ? 'Cancelled.' : (e as Error).message,
        seconds: (Date.now() - current.started) / 1000,
      };
    },
  );
  return publicJob(current, 0);
}

export function cancelBuildJob() {
  if (!job || last) return false;
  job.controller.abort();
  return true;
}

/**
 * `transport` says which Blender to check. The live one is checked by probing its socket, so it is only
 * asked for when a page is showing setup, never on every poll while a build streams its events.
 */
export async function buildJobStatus(since = 0, transport: BuildTransport = 'headless'): Promise<BuildStatus> {
  const blender = transport === 'live' ? await liveBlenderStatus() : await blenderStatus();
  return {
    ready: blender.ready,
    transport,
    ...(blender.version && { version: blender.version }),
    problems: blender.problems,
    job: job && publicJob(job, since),
    last,
  };
}
