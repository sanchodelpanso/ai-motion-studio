// A machine's model run ahead of time (docs/machine-plan.md, M-05): its step function from t = 0 at a fixed rate
// over the scene, with the events an instance is driven with, every state kept. A frame reads the state at its time,
// numbers gliding between steps and held vars jumping, so seeking equals playing. Runs are cached by model, inputs,
// length, start and seed.
import { hash } from './expr.ts';
import type { Drive, PrefabModel } from './types.ts';

export type ModelState = Record<string, unknown>;
type Step = (s: ModelState, ev: { name: string; args: Record<string, unknown> }[], t: number, dt: number, facts: Record<string, unknown>, rand: () => number) => ModelState | void;

/** Every state of one run, one per step, and what went wrong if the step function did. */
export interface ModelRun { rate: number; states: ModelState[]; error?: string }

const steps = new WeakMap<PrefabModel, Step | Error>();
const runs = new WeakMap<PrefabModel, Map<string, ModelRun>>();

function stepOf(model: PrefabModel): Step | Error {
  let f = steps.get(model);
  if (!f) {
    try { f = new Function(`"use strict"; return (${model.step});`)() as Step; if (typeof f !== 'function') throw new Error('step is not a function.'); }
    catch (e) { f = e as Error; }
    steps.set(model, f);
  }
  return f;
}

/** A seed for a run: the same for the same scene and instance. */
export function seedOf(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The model run over [0, duration] with these inputs: cached, so every frame of a scene reads the same run. */
export function runModel(model: PrefabModel, drive: Drive, duration: number, seed: number, start?: string): ModelRun {
  const key = JSON.stringify([drive, Math.round(duration * 100), seed, start ?? '']);
  let cache = runs.get(model);
  if (!cache) runs.set(model, cache = new Map());
  const hit = cache.get(key);
  if (hit) return hit;
  const rate = model.rate ?? 60, dt = 1 / rate, n = Math.max(1, Math.ceil(duration * rate)) + 1;
  const facts = model.facts ?? {}, step = stepOf(model), events = drive.map(([at, name, args]) => ({ at: Number(at) || 0, name, args: args ?? {} })).sort((a, b) => a.at - b.at);
  let k = 0;
  const rand = () => hash(seed & 0x7fffffff, k++);
  const first = structuredClone({ ...model.init, ...(start ? model.states?.[start] ?? {} : {}) });
  const states: ModelState[] = [first];
  let error: string | undefined, e = 0;
  // Events at or before 0 fire on the first step; each later one on the step whose span (t − dt, t] holds it.
  for (let i = 1; i < n; i++) {
    const t = i * dt, fired: { name: string; args: Record<string, unknown> }[] = [];
    while (e < events.length && events[e].at <= t + 1e-9) fired.push(events[e++]);
    let next = structuredClone(states[i - 1]);
    if (!error && typeof step === 'function') {
      try { const r = step(next, fired, t, dt, facts, rand); if (r && typeof r === 'object') next = r; }
      catch (err) { error = `step at ${t.toFixed(2)} s: ${(err as Error).message}`; }
    }
    states.push(next);
  }
  if (step instanceof Error) error = `step does not compile: ${step.message}`;
  const run: ModelRun = { rate, states, ...(error && { error }) };
  if (cache.size > 48) cache.clear();
  cache.set(key, run);
  return run;
}

const glide = (a: unknown, b: unknown, p: number): unknown => {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * p;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((x, i) => glide(x, b[i], p));
  return p < 1 ? a : b;
};

/** The state at time t: numbers (and lists of them) between the two steps either side, held vars and text as the earlier. */
export function stateAt(run: ModelRun, t: number, held: string[] = []): ModelState {
  const x = Math.max(0, t) * run.rate, i = Math.min(run.states.length - 1, Math.floor(x)), p = x - i;
  const a = run.states[i], b = run.states[Math.min(run.states.length - 1, i + 1)];
  if (p <= 1e-9 || a === b) return a;
  const out: ModelState = {};
  for (const k of Object.keys(a)) out[k] = held.includes(k) ? a[k] : glide(a[k], b[k], p);
  return out;
}
