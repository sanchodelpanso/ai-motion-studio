// Every model call the app makes, kept whole for training: one JSON line per call in renders/training/<YYYY-MM>.jsonl,
// never trimmed and never pruned (the Dev page's history keeps the last 100 calls, cut to fit the screen). The pictures
// a request carried are written once each to images/<hash>.<ext>, and the saved request names them by that path.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ModelObserver } from '../src/agents/telemetry.ts';
import { RENDERS_DIR } from './scene-store.ts';

export const TRAINING_DIR = process.env.CS_MOTION_TRAINING ? path.resolve(process.env.CS_MOTION_TRAINING) : path.join(RENDERS_DIR, 'training');
export const trainingFile = (at: number) => path.join(TRAINING_DIR, `${new Date(at).toISOString().slice(0, 7)}.jsonl`);

export interface TrainingRecord {
  v: 1; id: string; engine: string; model: string; source: string; board?: string;
  started: number; finished: number; state: 'completed' | 'failed' | 'stopped'; error?: string;
  /** The request as the engine got it (messages, tools, format… or an agent's system and prompt). */
  input: unknown;
  thinking: string; output: string;
  /** An agent's tool calls and events, in order. */
  logs: string;
  /** Tokens, cost, timings: what the call reported besides its text. */
  result?: unknown;
  /** Copied from the Dev page's history after the fact; `trimmed` when that copy had already lost text. */
  backfilled?: boolean; trimmed?: boolean;
}

const EXT: [string, string][] = [['iVBOR', 'png'], ['/9j/', 'jpg'], ['R0lG', 'gif'], ['UklG', 'webp']];

async function saveImage(value: string) {
  const data = value.replace(/^data:[^;]+;base64,/, '');
  const ext = EXT.find(([prefix]) => data.startsWith(prefix))?.[1] ?? 'bin';
  const name = `images/${createHash('sha256').update(data).digest('hex').slice(0, 24)}.${ext}`;
  const file = path.join(TRAINING_DIR, name);
  if (!existsSync(file)) { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, Buffer.from(data, 'base64')); }
  return name;
}

async function withImageFiles(value: unknown): Promise<unknown> {
  if (Array.isArray(value)) return Promise.all(value.map(withImageFiles));
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    out[key] = key === 'images' && Array.isArray(v) ? await Promise.all(v.map(i => typeof i === 'string' ? saveImage(i) : i)) : await withImageFiles(v);
  }
  return out;
}

export async function appendTraining(record: TrainingRecord) {
  await mkdir(TRAINING_DIR, { recursive: true });
  await appendFile(trainingFile(record.started), `${JSON.stringify(record)}\n`);
}

/** Follows one call as the Dev page's monitor does, keeping all of it, and writes it out when the call ends. */
export function recordTraining(id: string, engine: string, model: string, input: unknown, context: { source: string; board?: string }): ModelObserver {
  const started = Date.now(), text = { thinking: '', output: '', logs: '' };
  // Copied now: a caller may go on to change the messages it sent (a tool loop adds to them).
  let request: Promise<unknown>;
  try { request = withImageFiles(JSON.parse(JSON.stringify(input ?? null))).catch(() => '<request could not be saved>'); }
  catch { request = Promise.resolve('<request could not be saved>'); }
  let done = false;
  return {
    phase: () => undefined,
    append: (field, delta) => { if (!done) text[field] += delta; },
    finish: (result, error) => {
      if (done) return;
      done = true;
      const finished = Date.now();
      const state = error ? (error instanceof Error && error.name === 'AbortError' ? 'stopped' as const : 'failed' as const) : 'completed' as const;
      void request.then(saved => appendTraining({
        v: 1, id, engine, model, ...context, started, finished, state,
        ...(error !== undefined && { error: error instanceof Error ? error.message : String(error) }),
        input: saved, ...text, ...(result !== undefined && { result }),
      })).catch(() => { /* Recording must never make the model call fail. */ });
    },
  };
}
