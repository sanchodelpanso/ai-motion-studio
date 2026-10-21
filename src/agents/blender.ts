// Blender builds: the browser side of /api/blender. A build runs in the dev server, so it keeps going if
// the page is closed, and the page follows it by polling for new events.
import type { AgentEvent } from './agent-events.ts';
import type { MeshFile } from '../mesh/mesh-file.ts';
import { apiFetch, serverError } from '../api-fetch.ts';

export type BuildEngine = 'ollama' | 'claude' | 'codex';

/** Which Blender the model talks to: one this server starts in the background, or the user's own, open. */
export type BuildTransport = 'headless' | 'live';

/**
 * What a build is for. "build" is the one-shot model-and-motion build (`npm run model`); the Generate page's
 * steps use the rest: "scene" builds a still model, "edit" changes `base`, "animate" adds clips to `base`.
 */
export type BuildMode = 'build' | 'scene' | 'edit' | 'animate';
export const BUILD_MODES: BuildMode[] = ['build', 'scene', 'edit', 'animate'];

/** A library file a build may start from: "models/<name>.glb". */
export const BASE_SRC = /^models\/[a-z0-9][a-z0-9_-]{0,79}\.glb$/;

/** How many reference pictures one build takes, and how large each may be (base64 characters). */
export const MAX_REFERENCES = 6;
export const MAX_REFERENCE_CHARS = 8_000_000;

export interface BuildProblem { message: string; fix?: string; link?: string }

export interface BuildJob {
  id: string;
  prompt: string;
  engine: BuildEngine;
  transport: BuildTransport;
  mode: BuildMode;
  base?: string;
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
  mode?: BuildMode;
  /** The library file an "edit" or "animate" build opens. */
  base?: string;
  /** Reference pictures (base64 PNG, JPEG, WebP or GIF), which the model looks at through blender_references. */
  images?: string[];
  model: string;
  effort?: string;
  vision?: boolean;
  numCtx?: number;
  maxSteps?: number;
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? serverError(res));
  return res.json() as Promise<T>;
}

export const buildApi = {
  /**
   * `since` returns only events after that index, so following a long build stays cheap. `transport`
   * asks whether that Blender is usable, which for the live one means probing its socket: pass it when
   * checking setup, leave it out while following a build.
   */
  status: (since = 0, transport?: BuildTransport) =>
    apiFetch(`/api/blender/status?since=${since}${transport ? `&transport=${transport}` : ''}`).then(r => json<BuildStatus>(r)),
  start: (input: BuildRequest) => apiFetch('/api/blender/build', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }).then(r => json<BuildJob>(r)),
  cancel: () => apiFetch('/api/blender/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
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
