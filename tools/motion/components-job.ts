// Every type a take places that has no code yet, written one after another in the background (the chat's "write the
// code", POST …/motion/components): a base before what extends it, a take's own types under it. Its state is asked for
// while it runs, and how it ended is kept until the next.
import { mergeSpend, type Spend } from '../../src/agents/spend.ts';
import { KIT_DEFS } from '../../src/mg/kit.ts';
import { resolveDefs, sequenceDefs } from '../../src/mg/validate.ts';
import { componentRunning, writeComponent } from './component-agent.ts';
import { componentsOf, readMotion } from './store.ts';
import { readLibraryLook, versionOf } from '../look-library-store.ts';
import { lookJobStatus } from '../look-library/runs.ts';

/** How long the job waits for its library look's style to be drawn before it writes anything. */
const STYLE_WAIT_MS = 30 * 60_000;

/**
 * Its library look's style, waited for while a run of that look draws it (a look being made for the video): the
 * parts are written on the style, so starting them first only fails them all. Ends at once when nothing draws it.
 */
async function styleReady(board: string, job: ComponentsJob): Promise<string | null> {
  const motion = await readMotion(board), look = motion?.look;
  if (!look || typeof look === 'string' || look.dim === '3d') return null;
  const until = Date.now() + STYLE_WAIT_MS;
  for (;;) {
    const v = await readLibraryLook(look.library).then(l => versionOf(l, look.version), () => null);
    if (v?.sketch?.style) return null;
    const drawing = lookJobStatus(look.library).job;
    if (!drawing) return `The library look ${look.library} ${look.version} has no style drawn, and nothing is drawing it: draw its style first (POST /api/library/looks/${look.library}/sketch {"version": "${look.version}", "styleOnly": true, …}), or write it by hand (POST /api/library/looks/${look.library}/style {"version", "code"}).`;
    if (Date.now() > until) return `The style of ${look.library} ${look.version} was not drawn within ${STYLE_WAIT_MS / 60_000} minutes.`;
    job.current = `waiting for the style of ${look.library}`;
    await new Promise(r => setTimeout(r, 5000));
  }
}

export interface ComponentsJob {
  key: string; started: number; types: { type: string; own: boolean }[];
  done: number; current?: string; written: string[]; failed: { type: string; error: string }[];
  ended?: number; spend?: Spend; cost: number;
}
const running = new Map<string, ComponentsJob>(), last = new Map<string, ComponentsJob>();
export const componentsJobStatus = (board: string) => ({ running: running.get(board) ?? null, last: last.get(board) ?? null });

/** The types of a take with no code: the board's (bases first) and its own. */
export async function missingTypes(board: string, key: string) {
  const motion = await readMotion(board), seq = motion?.sequences[key];
  if (!motion || !seq) throw Object.assign(new Error(`No motion graph "${key}".`), { status: 404 });
  const { defs, codes } = await componentsOf(board, motion), coded = new Set(codes.map(k => k.type)), own = seq.components ?? {};
  const all = resolveDefs(sequenceDefs(defs, seq)), out: { type: string; own: boolean }[] = [];
  const add = (t: string) => {
    if (t in KIT_DEFS || out.some(o => o.type === t) || !all[t] || all[t].parts) return;
    if (t in own ? own[t].code : coded.has(t)) return;
    if (all[t].extends) add(all[t].extends!);
    out.push({ type: t, own: t in own });
  };
  for (const n of seq.instances) add(n.type);
  return out;
}

export async function startComponentsJob(board: string, key: string, o: { engine?: string; model?: string; effort?: string } = {}) {
  if (running.has(board) || componentRunning(board)) throw Object.assign(new Error('Component code is being written for this storyboard already: wait for it to end.'), { status: 409 });
  const types = await missingTypes(board, key);
  if (!types.length) return { started: false, types: [], note: `Every type ${key} places has code already.` };
  const job: ComponentsJob = { key, started: Date.now(), types, done: 0, written: [], failed: [], cost: 0 };
  running.set(board, job);
  void (async () => {
    const waited = await styleReady(board, job).catch(e => (e as Error).message);
    if (waited) for (const t of types) { job.failed.push({ type: t.type, error: waited }); job.done++; }
    for (const t of waited ? [] : types) {
      job.current = t.type;
      try {
        const r = await writeComponent({ board, type: t.type, key: t.own ? key : undefined, ...o });
        job.cost += r.cost; job.spend = mergeSpend(job.spend, r.spend);
        const errs = r.problems.filter(p => p.level === 'error');
        if (errs.length) job.failed.push({ type: t.type, error: `saved with ${errs.length} errors left: ${errs[0].message}` }); else job.written.push(t.type);
      } catch (e) { job.failed.push({ type: t.type, error: (e as Error).message }); }
      job.done++;
    }
    job.current = undefined; job.ended = Date.now();
    running.delete(board); last.set(board, job);
  })();
  return { started: true, types: types.map(t => t.type) };
}
