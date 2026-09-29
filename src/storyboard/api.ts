// The storyboard page's side of /api/storyboards and /api/shots. A shot is built by an agent in the dev
// server, so it keeps going if the page is closed; the page follows it by polling for new events.
import type { AgentEvent, AgentProgress } from '../generator/agent-events.ts';
import type { StoryboardDoc, StoryboardPatch } from './types.ts';

export type ShotEngine = 'ollama' | 'claude' | 'codex';

export interface StoryboardSummary { name: string; title: string; scenes: number; shots: number; error?: string }

/** Fractions of a scene at which its blocking frames are drawn for the agent. */
export const BLOCKING_AT = [0.1, 0.38, 0.66, 0.94];
/** Each blocking frame is a PNG data URL of about 960 × 540. */
export const MAX_BLOCKING_CHARS = 4_000_000;

export interface ShotRequest {
  board: string;
  /** The storyboard scene's id. */
  scene: string;
  engine: ShotEngine;
  model: string;
  effort?: string;
  direction: string;
  /** Build it again from scratch instead of revising the existing shot. */
  fresh: boolean;
  /** The animatic at BLOCKING_AT, as PNG data URLs. */
  blocking: string[];
  /** Continue the stopped run with this `at`: its direction, and a brief that says where it got to. */
  continues?: number;
  /** A local model that can see pictures. */
  vision?: boolean;
  numCtx?: number;
}

export interface ShotJob {
  id: string;
  board: string;
  scene: string;
  /** The scene file it writes. */
  name: string;
  engine: ShotEngine;
  model: string;
  direction: string;
  started: number;
  events: AgentEvent[];
  /** What the model is producing right now, and since when (epoch ms); none between turns or for a local model. */
  activity?: AgentProgress & { since: number };
}

export interface ShotDone {
  id: string;
  board: string;
  scene: string;
  name: string;
  finished: number;
  ok: boolean;
  /** Whether the scene file changed. */
  written: boolean;
  summary: string;
  gaps: string[];
  error?: string;
  seconds: number;
  cost?: number;
}

export interface ShotStatus { job: ShotJob | null; last: ShotDone | null }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})) as { error?: string }).error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}
const send = (method: string, body: unknown) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const boardApi = {
  list: () => fetch('/api/storyboards').then(r => json<StoryboardSummary[]>(r)),
  read: (name: string) => fetch(`/api/storyboards/${encodeURIComponent(name)}`).then(r => json<StoryboardDoc>(r)),
  /** Replace a storyboard with a newer cut; the look and each surviving scene's shot carry over. */
  import: (doc: StoryboardDoc) => fetch(`/api/storyboards/${encodeURIComponent(doc.id)}`, send('PUT', doc)).then(r => json<StoryboardDoc>(r)),
  patch: (name: string, patch: StoryboardPatch) => fetch(`/api/storyboards/${encodeURIComponent(name)}`, send('PATCH', patch)).then(r => json<StoryboardDoc>(r)),
};

export const shotApi = {
  status: (since = 0) => fetch(`/api/shots/status?since=${since}`).then(r => json<ShotStatus>(r)),
  build: (request: ShotRequest) => fetch('/api/shots/build', send('POST', request)).then(r => json<ShotJob>(r)),
  cancel: () => fetch('/api/shots/cancel', { method: 'POST' }).then(r => json<{ ok: boolean }>(r)),
};
