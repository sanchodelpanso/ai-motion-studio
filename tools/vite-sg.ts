// The Rewrite workspace's API, in the API process: each rewritten scene's review (accept, or a note), what each
// conversion recorded (cost, rounds, the model's note), revision jobs (tools/sg/convert.ts --note, detached), and
// the batch run's state (renders/sg/batch.json).
//   GET  /api/dev/sg               reviews, records, jobs, batch
//   POST /api/dev/sg/review        {theme, scene, decision: accepted | pending}: a scene version's review
//   POST /api/dev/sg/revise        {theme, app, note}: a job revising the scene's latest rewrite for the note
import { spawn } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import { mkdir, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { Activity } from '../src/storyboard/api.ts';
import type { BatchState } from './sg/batch.ts';
import { DATA_ROOT, ROOT } from './scene-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const SG = path.join(ROOT, 'library', 'sg', 'looks'), RENDERS = path.join(ROOT, 'renders', 'sg'), JOBS = path.join(DATA_ROOT, 'renders', 'sg-jobs');
const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body));
};
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const json = async <T>(file: string, fallback: T): Promise<T> => JSON.parse(await readFile(file, 'utf8').catch(() => 'null')) ?? fallback;

/** A scene version's review: its decision and every note asked of it. Keyed by the scene's file (`app` or `app@stamp`). */
export interface SgReview { status: 'accepted' | 'pending' | 'changes'; decided?: string; notes: { at: string; text: string }[] }
/** A turn of a conversion: what it cost, and the tokens it read (those of them from the cache) and wrote. */
export interface SgTurn { kind: string; cost: number; seconds: number; read?: number; cached?: number; wrote?: number; problems: number }
export interface SgRecord { cost: number; rounds: number; problems: number; note: string; reviewerNote?: string; usage?: { session: number; week: number }; effort?: string; turns: SgTurn[]; scene?: { tokens: number; canvas: number } }
export interface SgJob { pid: number; theme: string; app: string; note: string; started: string; alive: boolean; tail: string[] }

async function records(): Promise<Record<string, SgRecord>> {
  const out: Record<string, SgRecord> = {};
  for (const theme of await readdir(RENDERS).catch(() => [] as string[])) {
    for (const f of (await readdir(path.join(RENDERS, theme)).catch(() => [] as string[])).filter(f => f.endsWith('.written.json'))) {
      const w = await json<{ cost?: number; effort?: string; scene?: { tokens: number; canvas: number } | null; rounds?: { kind: string; cost: number; seconds: number; read?: number; cached?: number; wrote?: number; problems?: unknown[] }[]; problems?: unknown[]; note?: string; reviewerNote?: string; usage?: { session: number; week: number } }>(path.join(RENDERS, theme, f), {});
      const turns = (w.rounds ?? []).filter(r => r && typeof r === 'object' && r.kind).map(r => ({ kind: r.kind, cost: r.cost ?? 0, seconds: r.seconds ?? 0, ...(r.read && { read: r.read, cached: r.cached ?? 0, wrote: r.wrote ?? 0 }), problems: r.problems?.length ?? 0 }));
      out[`${theme}/${f.replace(/\.written\.json$/, '')}`] = { turns, ...(w.effort && { effort: w.effort }), ...(w.scene && { scene: w.scene }), cost: w.cost ?? turns.reduce((a, t) => a + t.cost, 0), rounds: w.rounds?.length ?? 0, problems: w.problems?.length ?? 0, note: w.note ?? '', ...(w.reviewerNote && { reviewerNote: w.reviewerNote }), ...(w.usage && { usage: { session: w.usage.session, week: w.usage.week } }) };
    }
  }
  return out;
}
async function reviews(): Promise<Record<string, Record<string, SgReview>>> {
  const out: Record<string, Record<string, SgReview>> = {};
  for (const theme of await readdir(SG).catch(() => [] as string[])) out[theme] = await json(path.join(SG, theme, 'review.json'), {});
  return out;
}
async function jobs(): Promise<SgJob[]> {
  const out: SgJob[] = [];
  for (const f of (await readdir(JOBS).catch(() => [] as string[])).filter(f => f.endsWith('.json'))) {
    const file = path.join(JOBS, f), job = await json<Omit<SgJob, 'alive' | 'tail'> | null>(file, null), logFile = file.replace(/\.json$/, '.log');
    if (!job) continue;
    const going = alive(job.pid);
    if (!going && Date.now() - (await stat(file)).mtimeMs > 86_400_000) { await unlink(file).catch(() => undefined); await unlink(logFile).catch(() => undefined); continue; }
    out.push({ ...job, alive: going, tail: (await readFile(logFile, 'utf8').catch(() => '')).split('\n').map(l => l.trimEnd()).filter(Boolean).slice(-6) });
  }
  return out.sort((a, b) => b.started.localeCompare(a.started));
}

export function sgApi(): Plugin {
  return {
    name: 'cs-motion-sg',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/api/dev/sg')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        if (url === '/api/dev/sg' && req.method === 'GET') {
          return reply(res, 200, { reviews: await reviews(), records: await records(), jobs: await jobs(), batch: await json(path.join(RENDERS, 'batch.json'), null) });
        }
        if (req.method !== 'POST') return next();
        const body = JSON.parse((await readBody(req)) || '{}') as { theme?: string; scene?: string; app?: string; decision?: string; note?: string };
        const theme = String(body.theme ?? ''), dir = path.join(SG, theme);
        if (!/^[\w-]+$/.test(theme) || !existsSync(path.join(dir, 'theme.json'))) return reply(res, 404, { error: `No rewritten look "${theme}".` });
        const file = path.join(dir, 'review.json'), all = await json<Record<string, SgReview>>(file, {});
        if (url === '/api/dev/sg/review') {
          const scene = String(body.scene ?? '');
          if (!existsSync(path.join(dir, 'scenes', `${scene}.json`))) return reply(res, 404, { error: `${theme} has no scene "${scene}".` });
          if (!['accepted', 'pending'].includes(body.decision ?? '')) return reply(res, 400, { error: 'decision is accepted or pending.' });
          all[scene] = { ...(all[scene] ?? { notes: [] }), status: body.decision as SgReview['status'], decided: new Date().toISOString() };
          await writeFile(file, JSON.stringify(all, null, 1) + '\n');
          return reply(res, 200, all[scene]);
        }
        if (url === '/api/dev/sg/revise') {
          const app = String(body.app ?? ''), note = (body.note ?? '').trim();
          if (!note) return reply(res, 400, { error: 'Say what to change.' });
          if (!existsSync(path.join(dir, 'scenes', `${app}.json`))) return reply(res, 404, { error: `${theme} has no scene "${app}".` });
          if ((await jobs()).some(j => j.alive && j.theme === theme && j.app === app)) return reply(res, 409, { error: `A revision of ${app} is running already.` });
          const source = (await json<{ source?: { look: string; version: string } }>(path.join(dir, 'theme.json'), {})).source;
          if (!source) return reply(res, 400, { error: `${theme} does not say which look it was rewritten from.` });
          all[app] = { ...(all[app] ?? { notes: [] }), status: 'changes', notes: [...(all[app]?.notes ?? []), { at: new Date().toISOString(), text: note }] };
          await writeFile(file, JSON.stringify(all, null, 1) + '\n');
          await mkdir(JOBS, { recursive: true });
          const started = new Date().toISOString(), stamp = started.replace(/[:.]/g, '-'), out = openSync(path.join(JOBS, `${stamp}.log`), 'a');
          const child = spawn(process.execPath, ['--import', 'tsx', path.join(ROOT, 'tools', 'sg', 'convert.ts'), source.look, source.version, app, '--note', note], { cwd: ROOT, detached: true, stdio: ['ignore', out, out] });
          child.unref();
          const job = { pid: child.pid!, theme, app, note, started };
          await writeFile(path.join(JOBS, `${stamp}.json`), JSON.stringify(job));
          return reply(res, 200, { ...job, alive: true, tail: [] });
        }
        return next();
      });
    },
  };
}

/** The rewrite's work as the Dev page's live jobs: the batch run (while its process lives) and each revision running. */
export async function sgActivity(): Promise<Activity[]> {
  const out: Activity[] = [], b = await json<BatchState | null>(path.join(RENDERS, 'batch.json'), null);
  if (b && !b.finished && !b.stopped && alive(b.pid)) {
    const of = b.looks.reduce((a, l) => a + l.scenes, 0), done = b.looks.reduce((a, l) => a + l.written, 0);
    out.push({
      id: `sg-batch-${b.pid}`, kind: 'rewrite', title: `Rewriting the looks library (${b.looks.length} looks)`, started: Date.parse(b.started),
      phase: b.waitingUntil ? `session limit: resumes at ${new Date(b.waitingUntil).toLocaleTimeString()}` : b.current ? `${b.current}${b.meters ? ` · session ${b.meters.session}%, week ${b.meters.week}%` : ''}` : 'starting',
      progress: { done, of, unit: 'scenes' }, cost: b.spent,
    });
  }
  for (const j of (await jobs()).filter(j => j.alive)) out.push({ id: `sg-revise-${j.pid}`, kind: 'rewrite', title: `Revising ${j.theme} / ${j.app}`, started: Date.parse(j.started), phase: j.note.slice(0, 80) });
  return out;
}
