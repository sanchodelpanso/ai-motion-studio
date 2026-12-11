// Kimodo (NVIDIA's text-to-motion model) kept loaded for the character editor: scripts/bean/kimodo_server.py, started
// detached so it outlives API restarts (and the take it is making with them). It loads the model and its Llama text
// encoder (~20 GB) on its first take and exits by itself after 15 idle minutes.
// Its Python is Kimodo's own venv: KIMODO_PYTHON, or ~/.local/kimodo/.venv/bin/python.
import { spawn } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DATA_ROOT, ROOT } from './paths.ts';

const url = new URL(process.env.KIMODO_URL ?? 'http://127.0.0.1:5878');
const python = process.env.KIMODO_PYTHON ?? path.join(os.homedir(), '.local', 'kimodo', '.venv', 'bin', 'python');
const script = path.join(ROOT, 'scripts', 'bean', 'kimodo_server.py');
export const KIMODO_LOG = path.join(DATA_ROOT, 'renders', 'kimodo-server.log');

export interface KimodoJob {
  id: string;
  shot?: string;
  actor?: string;
  state: 'queued' | 'loading' | 'generating' | 'done' | 'error' | 'cancelled';
  progress: number;
  step: string;
  started: number;
  ended?: number;
  takes?: { id: string; score: number; best: boolean }[];
  error?: string;
}
export interface KimodoStatus {
  /** off: not running (it starts on the first take); starting: launched, not answering yet */
  server: 'off' | 'starting' | 'up';
  installed: boolean;
  loaded?: boolean;
  job: KimodoJob | null;
}

let starting: Promise<boolean> | null = null;

async function ask<T>(route: string, body?: unknown, timeout = 2000): Promise<T> {
  const r = await fetch(new URL(route, url), {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  const data = await r.json() as T & { error?: string };
  if (!r.ok) throw Object.assign(new Error(data.error ?? `Kimodo server: ${r.status}`), { status: r.status });
  return data;
}
const health = () => ask<{ loaded: boolean; busy: boolean }>('/health', undefined, 1000).catch(() => null);

/** Start the server unless it is running; resolves once it answers (false: it did not within a minute). */
export function ensureKimodo(): Promise<boolean> {
  starting ??= (async () => {
    if (await health()) return true;
    if (!existsSync(python)) throw Object.assign(new Error(`Kimodo is not installed (no ${python}).`), { status: 503 });
    const log = openSync(KIMODO_LOG, 'a');
    const child = spawn(python, ['-I', script, '--port', url.port || '5878'], { detached: true, stdio: ['ignore', log, log], cwd: ROOT });
    child.unref();
    for (const until = Date.now() + 60_000; Date.now() < until && child.exitCode === null;) {
      if (await health()) return true;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    return false;
  })().finally(() => { starting = null; });
  return starting;
}

export async function kimodoStatus(): Promise<KimodoStatus> {
  const h = await health();
  if (!h) return { server: starting ? 'starting' : 'off', installed: existsSync(python), job: null };
  const { job } = await ask<{ job: KimodoJob | null }>('/job').catch(() => ({ job: null }));
  return { server: 'up', installed: true, loaded: h.loaded, job };
}

/** Make a shot's takes: the shot doc, and the folder its takes go in (earlier takes there are what locks read). */
export async function startTakes(shot: unknown, dir: string, opts: { samples?: number; steps?: number; actor?: string } = {}): Promise<KimodoJob> {
  if (!await ensureKimodo()) throw Object.assign(new Error(`The Kimodo server did not start (log: ${KIMODO_LOG}).`), { status: 503 });
  const { job } = await ask<{ job: KimodoJob }>('/generate', { shot, dir, ...opts }, 10_000);
  return job;
}

export async function cancelTakes(): Promise<KimodoJob | null> {
  if (!await health()) return null;
  return (await ask<{ job: KimodoJob | null }>('/cancel', {})).job;
}
