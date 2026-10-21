// The machine authoring run (docs/machine-plan.md, M-08), as the page sees it: its state, and the API that starts and
// steers it. The run itself is tools/machine/run.ts, a process of its own so it carries on through the API's restarts.
// Two stages, with the creator between them: invent (the model of what happens, and three machines to choose from)
// and build (the one picked, checked by the audit and by eye until it passes).
import type { Machine, MachineVersion } from './types.ts';
import { serverError } from '../api-fetch.ts';

export type RunStage = 'invent' | 'truth' | 'build';
export type RunPhase = 'starting' | 'truth' | 'invent' | 'choosing' | 'parts' | 'audit' | 'look' | 'skins' | 'done' | 'failed' | 'stopped';

/** A model call of the run: what it was for, its cost and what the checks found after it. */
export interface RunRound { kind: string; cost: number; seconds: number; findings: number }

export interface MachineRun {
  machine: string;
  version: string;
  stage: RunStage;
  phase: RunPhase;
  started: number;
  finished?: number;
  pid?: number;
  engine: string;
  model: string;
  cost: number;
  /** Its cap in USD: it stops calling the model past it. */
  cap: number;
  rounds: RunRound[];
  /** The audit's findings left, by check. */
  left?: Record<string, number>;
  error?: string;
  /** Its last lines of log. */
  tail: string[];
}

export interface MachineSummary { id: string; name: string; at: number; current?: string; versions: number; built: boolean; request?: string; sheet?: string; run?: MachineRun | null }

/** What a new machine is made from: a line saying the idea, and (optionally) the storyboard scenes it is for. */
export interface MachineRequest { request: string; board?: string; scenes?: string[]; engine?: string; model?: string; effort?: string; cap?: number }

export const MAX_REQUEST = 600;
export const MAX_NOTE = 1200;
/** What a run may spend, by default, in USD. */
export const RUN_CAP = 8;

const json = async <T>(r: Response): Promise<T> => {
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error ?? serverError(r));
  return body as T;
};
const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const base = (id: string) => `/api/library/machines/${encodeURIComponent(id)}`;

export const machineApi = {
  list: () => fetch('/api/library/machines').then(r => json<MachineSummary[]>(r)),
  get: (id: string) => fetch(base(id)).then(r => json<{ machine: Machine; run: MachineRun | null }>(r)),
  /** A new machine for an idea: its draft made at once, its model and three proposals written by a run. */
  create: (b: MachineRequest) => fetch('/api/library/machines', post(b)).then(r => json<{ machine: Machine; run: MachineRun }>(r)),
  /** Build the proposal picked into the draft's parts, checked until it passes. */
  pick: (id: string, b: { proposal: string; engine?: string; model?: string; effort?: string; cap?: number }) => fetch(`${base(id)}/pick`, post(b)).then(r => json<MachineRun>(r)),
  /** Write a draft's model again (its tests failed), the proposals as they stand. */
  truth: (id: string, b: { engine?: string; model?: string; effort?: string; cap?: number } = {}) => fetch(`${base(id)}/truth`, post(b)).then(r => json<MachineRun>(r)),
  /** The next version of a built machine, made from it for a note. */
  revise: (id: string, b: { note: string; engine?: string; model?: string; effort?: string; cap?: number }) => fetch(`${base(id)}/revise`, post(b)).then(r => json<MachineRun>(r)),
  stop: (id: string) => fetch(`${base(id)}/stop`, post({})).then(r => json<{ ok: boolean }>(r)),
  remove: (id: string) => fetch(`${base(id)}/delete`, post({})).then(r => json<{ ok: boolean }>(r)),
};

/** The version a page shows: the current one, else the newest. */
export const shownVersion = (m: Machine): MachineVersion | undefined => m.versions.find(v => v.id === m.current) ?? m.versions[m.versions.length - 1];
