// Every CLI agent session leaves a trace, so a run can be profiled after the fact: what it was sent (system
// prompt and brief), every line its CLI streamed (pictures kept as their size, not their bytes), and how it
// ended. A job's sessions share one run folder: renders/agent-runs/<stamp>-<label>/. scripts/profile.ts reads them.
import { createWriteStream, type WriteStream } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DATA_ROOT } from './scene-store.ts';

export const TRACE_DIR = path.join(DATA_ROOT, 'renders', 'agent-runs');
/** Runs kept: older ones go when a new one starts. */
const KEEP = 40;

/** Where one session writes: its run folder and its name in it ("s2-shot-01-05"). */
export interface TraceTarget { dir: string; name: string }

const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'run';

/** A new run folder for a job, the oldest beyond KEEP removed. */
export async function newTraceRun(label: string, info: Record<string, unknown> = {}): Promise<string> {
  const dir = path.join(TRACE_DIR, `${stamp()}-${slug(label)}`);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'run.json'), JSON.stringify({ label, started: Date.now(), ...info }, null, 2));
  const runs = (await readdir(TRACE_DIR).catch(() => [] as string[])).filter(f => /^\d{8}-\d{6}-/.test(f)).sort();
  await Promise.all(runs.slice(0, Math.max(0, runs.length - KEEP)).map(f => rm(path.join(TRACE_DIR, f), { recursive: true, force: true })));
  return dir;
}

/** Keep the pictures a run was sent (its animatic frames and references), so a test run can replay them. */
export async function keepReferences(dir: string, references: string, blocking: Record<string, { at: number }[]>) {
  await cp(references, path.join(dir, 'refs'), { recursive: true }).catch(() => undefined);
  await writeFile(path.join(dir, 'refs', 'blocking.json'), JSON.stringify(Object.fromEntries(Object.entries(blocking).map(([k, v]) => [k, v.map(b => b.at)])))).catch(() => undefined);
}

const BASE64 = /[A-Za-z0-9+/]{2000,}={0,2}/g;

/** A streamed line with its pictures and other long base64 replaced by their size. */
function scrub(value: unknown): unknown {
  if (typeof value === 'string') return value.length > 2000 ? value.replace(BASE64, m => `<base64 ${m.length} chars>`) : value;
  if (Array.isArray(value)) return value.map(scrub);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrub(v)]));
  return value;
}

/** One session's trace: the prompt it was sent, then each streamed line as {t, bytes, ev}. */
export class SessionTrace {
  private out: WriteStream;
  private started = Date.now();
  private constructor(readonly target: TraceTarget) {
    this.out = createWriteStream(path.join(target.dir, `${target.name}.stream.jsonl`));
  }

  static async open(target: TraceTarget | undefined, sent: { system: string; prompt: string; meta: Record<string, unknown> }): Promise<SessionTrace | null> {
    try {
      const t = target ?? { dir: await newTraceRun(String(sent.meta.engine ?? 'agent')), name: 'session' };
      await mkdir(t.dir, { recursive: true });
      await writeFile(path.join(t.dir, `${t.name}.prompt.md`),
        `# System prompt (${sent.system.length} chars)\n\n${sent.system}\n\n# Brief (${sent.prompt.length} chars)\n\n${sent.prompt}\n`);
      await writeFile(path.join(t.dir, `${t.name}.meta.json`), JSON.stringify({ ...sent.meta, started: Date.now() }, null, 2));
      return new SessionTrace(t);
    } catch {
      return null;
    }
  }

  line(raw: string) {
    let ev: unknown;
    try { ev = JSON.parse(raw); } catch { ev = { unparsed: raw.slice(0, 2000) }; }
    this.out.write(`${JSON.stringify({ t: Date.now() - this.started, bytes: raw.length, ev: scrub(ev) })}\n`);
  }

  async close(end: Record<string, unknown>) {
    await new Promise<void>(resolve => this.out.end(resolve));
    const file = path.join(this.target.dir, `${this.target.name}.meta.json`);
    const meta = JSON.parse(await readFile(file, 'utf8').catch(() => '{}'));
    await writeFile(file, JSON.stringify({ ...meta, seconds: (Date.now() - this.started) / 1000, ...end }, null, 2)).catch(() => undefined);
  }
}
