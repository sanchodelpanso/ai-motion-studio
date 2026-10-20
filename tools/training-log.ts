// Every model call the app makes, kept whole for training: one JSON line per call in renders/training/<YYYY-MM>.jsonl,
// never trimmed and never pruned (the Dev page's history keeps the last 100 calls, cut to fit the screen). Every
// picture in a call (one a request carried, one a tool answered an agent with) is written once to images/<hash>.<ext>,
// and the record names it by that path. What the creator made of the work (a sketch used as a scene, a change taken
// back) goes to outcomes.jsonl, matched to the calls by a hash of the code (codeHash).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ModelObserver } from '../src/agents/telemetry.ts';
import { RENDERS_DIR } from './scene-store.ts';

export const TRAINING_DIR = process.env.CS_MOTION_TRAINING ? path.resolve(process.env.CS_MOTION_TRAINING) : path.join(RENDERS_DIR, 'training');
export const trainingFile = (at: number) => path.join(TRAINING_DIR, `${new Date(at).toISOString().slice(0, 7)}.jsonl`);
export const OUTCOMES_FILE = () => path.join(TRAINING_DIR, 'outcomes.jsonl');

export interface TrainingRecord {
  v: 1; id: string; engine: string; model: string; source: string; board?: string;
  started: number; finished: number; state: 'completed' | 'failed' | 'stopped'; error?: string;
  /** The request as the engine got it (messages, tools, format… or an agent's system and prompt). */
  input: unknown;
  thinking: string; output: string;
  /** An agent's events as its CLI sent them, in order: its messages, tool calls and what each tool answered. */
  events?: unknown[];
  /** The same as text, for a call recorded before events were (and for backfilled ones). */
  logs?: string;
  /** Tokens, cost, timings: what the call reported besides its text. */
  result?: unknown;
  /** Copied from the Dev page's history after the fact; `trimmed` when that copy had already lost text. */
  backfilled?: boolean; trimmed?: boolean;
}

export interface TrainingOutcome {
  at: number; kind: 'sketch';
  /** approved: made a scene's drawing as it is; undone: that taken back. */
  verdict: 'approved' | 'undone';
  board: string; code: string; asset?: string; scene?: string; look?: string;
}

/** The same code, however its file was headed or ended. */
export const codeHash = (code: string) => createHash('sha256').update(code.trim()).digest('hex').slice(0, 16);

const EXT: [string, string][] = [['iVBOR', 'png'], ['/9j/', 'jpg'], ['R0lG', 'gif'], ['UklG', 'webp']];
const BASE64 = /^[A-Za-z0-9+/\r\n]+={0,2}$/;

/** A picture as base64 (or a data URL): its extension, or none for any other string. */
function imageExt(value: string) {
  if (value.length < 40) return null;
  const data = value.replace(/^data:image\/[\w+.-]+;base64,/, '');
  const ext = EXT.find(([prefix]) => data.startsWith(prefix))?.[1];
  return ext && BASE64.test(data) ? { ext, data } : null;
}

async function saveImage(data: string, ext: string) {
  const name = `images/${createHash('sha256').update(data).digest('hex').slice(0, 24)}.${ext}`;
  const file = path.join(TRAINING_DIR, name);
  if (!existsSync(file)) { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, Buffer.from(data, 'base64')); }
  return name;
}

/** The value with each picture in it swapped for the file it was saved to. */
async function withImageFiles(value: unknown): Promise<unknown> {
  if (typeof value === 'string') { const image = imageExt(value); return image ? saveImage(image.data, image.ext) : value; }
  if (Array.isArray(value)) return Promise.all(value.map(withImageFiles));
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) out[key] = await withImageFiles(v);
  return out;
}

export async function appendTraining(record: TrainingRecord) {
  await mkdir(TRAINING_DIR, { recursive: true });
  await appendFile(trainingFile(record.started), `${JSON.stringify(await withImageFiles(record))}\n`);
}

/** `code` is the code itself: the outcome keeps its hash. */
export async function recordOutcome(outcome: Omit<TrainingOutcome, 'at'>) {
  try {
    await mkdir(TRAINING_DIR, { recursive: true });
    await appendFile(OUTCOMES_FILE(), `${JSON.stringify({ at: Date.now(), ...outcome, code: codeHash(outcome.code) })}\n`);
  } catch { /* Recording must never make the change fail. */ }
}

/** Follows one call as the Dev page's monitor does, keeping all of it, and writes it out when the call ends. */
export function recordTraining(id: string, engine: string, model: string, input: unknown, context: { source: string; board?: string }): ModelObserver {
  const started = Date.now(), text = { thinking: '', output: '', logs: '' }, events: unknown[] = [];
  // Copied now: a caller may go on to change the messages it sent (a tool loop adds to them).
  let request: unknown;
  try { request = JSON.parse(JSON.stringify(input ?? null)); } catch { request = '<request could not be saved>'; }
  let done = false;
  return {
    phase: () => undefined,
    append: (field, delta) => { if (!done) text[field] += delta; },
    event: value => { if (!done) events.push(value); },
    finish: (result, error) => {
      if (done) return;
      done = true;
      const finished = Date.now();
      const state = error ? (error instanceof Error && error.name === 'AbortError' ? 'stopped' as const : 'failed' as const) : 'completed' as const;
      // An agent's events hold everything its text log does, and the pictures that log leaves out.
      void appendTraining({
        v: 1, id, engine, model, ...context, started, finished, state,
        ...(error !== undefined && { error: error instanceof Error ? error.message : String(error) }),
        input: request, thinking: text.thinking, output: text.output, ...(events.length ? { events } : { logs: text.logs }), ...(result !== undefined && { result }),
      }).catch(() => { /* Recording must never make the model call fail. */ });
    },
  };
}
