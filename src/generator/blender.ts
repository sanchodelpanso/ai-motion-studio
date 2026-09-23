// Blender builds: the browser side of /api/blender. A build runs in the dev server, so it keeps going if
// the page is closed, and the page follows it by polling for new events.
import type { AgentEvent } from './agent-events.ts';
import type { MeshFile } from './trellis.ts';

export type BuildEngine = 'ollama' | 'claude' | 'codex';

/** Which Blender the model talks to: one this server starts in the background, or the user's own, open. */
export type BuildTransport = 'headless' | 'live';

export interface BuildProblem { message: string; fix?: string; link?: string }

export interface BuildJob {
  id: string;
  prompt: string;
  engine: BuildEngine;
  transport: BuildTransport;
  model: string;
  started: number;
  /** Everything the agent has done so far, oldest first. */
  events: AgentEvent[];
}

export interface BuildDone {
  id: string;
  finished: number;
  text: string;
  mesh?: MeshFile;
  error?: string;
  seconds: number;
  cost?: number;
}

export interface BuildStatus {
  ready: boolean;
  version?: string;
  /** Which transport this answer is about. */
  transport: BuildTransport;
  problems: BuildProblem[];
  job: BuildJob | null;
  last: BuildDone | null;
}

export interface BuildRequest {
  prompt: string;
  engine: BuildEngine;
  transport?: BuildTransport;
  model: string;
  effort?: string;
  vision?: boolean;
  numCtx?: number;
  maxSteps?: number;
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const buildApi = {
  /**
   * `since` returns only events after that index, so following a long build stays cheap. `transport`
   * asks whether that Blender is usable, which for the live one means probing its socket: pass it when
   * checking setup, leave it out while following a build.
   */
  status: (since = 0, transport?: BuildTransport) =>
    fetch(`/api/blender/status?since=${since}${transport ? `&transport=${transport}` : ''}`).then(r => json<BuildStatus>(r)),
  start: (input: BuildRequest) => fetch('/api/blender/build', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }).then(r => json<BuildJob>(r)),
  cancel: () => fetch('/api/blender/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
};

/** Follow build `id` until it finishes, reporting each new event once. */
export async function waitForBuild(id: string, opts: {
  signal?: AbortSignal; onEvent?(e: AgentEvent): void; interval?: number;
} = {}): Promise<BuildDone> {
  let seen = 0;
  for (;;) {
    if (opts.signal?.aborted) throw Object.assign(new Error('Stopped following the build.'), { name: 'AbortError' });
    const status = await buildApi.status(seen);
    // A finished build stays readable until the next one starts, so its last events are never lost.
    const mine = status.job?.id === id;
    if (mine) {
      for (const e of status.job!.events) opts.onEvent?.(e);
      seen += status.job!.events.length;
    }
    if (status.last?.id === id) return status.last;
    if (!mine) throw new Error('The build is no longer running (the dev server may have restarted).');
    await new Promise(resolve => setTimeout(resolve, opts.interval ?? 1200));
  }
}
