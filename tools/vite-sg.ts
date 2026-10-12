// The Rewrite workspace's API, in the API process: each rewritten scene's review (accept, or a note), what each
// conversion recorded (cost, rounds, the model's note), revision jobs (tools/sg/convert.ts --note, detached), and
// the batch run's state (renders/sg/batch.json).
//   GET  /api/dev/sg               reviews, records, jobs, batch
//   POST /api/dev/sg/review        {theme, scene, decision: accepted | pending}: a scene version's review
//   POST /api/dev/sg/revise        {theme, app, note}: a job revising the scene's latest rewrite for the note
//   GET  /api/dev/sg/looks         the library looks that have a graph version, and the jobs rewriting looks
//   POST /api/dev/sg/rewrite-look  {look, version}: a job rewriting a library look as a graph (its theme, then one
//                                  of its showcase scenes as the look's worked example); saved globally
//   POST /api/dev/sg/stop          {theme, app?}: stop the job rewriting or revising it; what it wrote is kept, and
//                                  rewriting the look again carries on from there (a theme written is not written again)
//   POST /api/dev/sg/promote       {board, look, name}: a board's object (a prefab made for its video) moved to the
//                                  global graph look it was drawn in, with the board objects and materials it uses
import { spawn } from 'node:child_process';
import { existsSync, openSync, readdirSync } from 'node:fs';
import { mkdir, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { Activity } from '../src/storyboard/api.ts';
import type { BatchState } from './sg/batch.ts';
import { graphLooks } from './sg/produce.ts';
import { readLibraryLook, versionOf } from './look-library-store.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import type { Entity, Material, Prefab, Theme } from '../src/sg/types.ts';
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
export interface SgJob {
  kind?: 'revise' | 'look'; pid: number; theme: string; app: string; note: string; started: string; alive: boolean; tail: string[];
  /** A look being rewritten: its theme first, then one scene as its worked example. Which it is on, and whether it was stopped. */
  stage?: 'theme' | 'scene'; stopped?: boolean;
  /** Once it has ended: when (its log's last line). */
  ended?: number;
}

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
    out.push({ ...job, alive: going, ...(!going && { ended: (await stat(logFile).catch(() => null))?.mtimeMs ?? Date.parse(job.started) }), ...(job.kind === 'look' && { stage: existsSync(path.join(SG, job.theme, 'theme.json')) ? 'scene' as const : 'theme' as const }), tail: (await readFile(logFile, 'utf8').catch(() => '')).split('\n').map(l => l.trimEnd()).filter(Boolean).slice(-6) });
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
        if (url === '/api/dev/sg/looks' && req.method === 'GET') {
          const graph = await graphLooks(), about: Record<string, { objects: string[]; scenes: string[]; sheets: string[] }> = {};
          // What each graph look holds, to show: its objects, the scenes drawn in it, and the sheets comparing each object with the original.
          for (const id of graph) {
            const theme = await json<Theme | null>(path.join(SG, id, 'theme.json'), null);
            about[id] = {
              objects: Object.keys(theme?.prefabs ?? {}), scenes: (await readdir(path.join(SG, id, 'scenes')).catch(() => [] as string[])).filter(f => f.endsWith('.json') && !f.includes('@')).map(f => f.slice(0, -5)),
              sheets: (await readdir(path.join(RENDERS, id)).catch(() => [] as string[])).filter(f => /^theme(-\d+)?\.jpg$/.test(f)).sort().map(f => `/renders/sg/${id}/${f}`),
            };
          }
          return reply(res, 200, { graph, about, jobs: (await jobs()).filter(j => j.kind === 'look') });
        }
        if (req.method !== 'POST') return next();
        const body = JSON.parse((await readBody(req)) || '{}') as { theme?: string; scene?: string; app?: string; decision?: string; note?: string; look?: string; version?: string; board?: string; name?: string };
        if (url === '/api/dev/sg/rewrite-look') return rewriteLook(res, String(body.look ?? ''), String(body.version ?? ''));
        if (url === '/api/dev/sg/stop') {
          // The job is its own process group (it was started detached): the shell and the step it is on both go.
          const file = (await readdir(JOBS).catch(() => [] as string[])).filter(f => f.endsWith('.json')).map(f => path.join(JOBS, f));
          for (const f of file) {
            const job = await json<Omit<SgJob, 'alive' | 'tail'> | null>(f, null);
            if (!job || job.theme !== body.theme || (body.app && job.app !== body.app) || !alive(job.pid)) continue;
            try { process.kill(-job.pid, 'SIGTERM'); } catch { try { process.kill(job.pid, 'SIGTERM'); } catch { /* it ended meanwhile */ } }
            await writeFile(f, JSON.stringify({ ...job, stopped: true }));
            return reply(res, 200, { ok: true });
          }
          return reply(res, 404, { error: 'No rewrite of that look is running.' });
        }
        if (url === '/api/dev/sg/promote') return promote(res, String(body.board ?? ''), String(body.look ?? ''), String(body.name ?? ''));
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
          const job = { kind: 'revise' as const, pid: child.pid!, theme, app, note, started };
          await writeFile(path.join(JOBS, `${stamp}.json`), JSON.stringify(job));
          return reply(res, 200, { ...job, alive: true, tail: [] });
        }
        return next();
      });
    },
  };
}

/** Whether a library look's graph version is whole: its theme, and a scene drawn in it as the worked example. */
const hasGraph = (theme: string) => existsSync(path.join(SG, theme, 'theme.json')) && existsSync(path.join(SG, theme, 'scenes')) && readdirSync(path.join(SG, theme, 'scenes')).some(f => f.endsWith('.json'));

/** A detached job, recorded so the pages can show it and refuse a second one on the same thing. */
async function spawnJob(job: Omit<SgJob, 'pid' | 'started' | 'alive' | 'tail'>, command: string, args: string[]): Promise<SgJob> {
  await mkdir(JOBS, { recursive: true });
  const started = new Date().toISOString(), stamp = started.replace(/[:.]/g, '-'), out = openSync(path.join(JOBS, `${stamp}.log`), 'a');
  const child = spawn(command, args, { cwd: ROOT, detached: true, stdio: ['ignore', out, out] });
  child.unref();
  const made = { ...job, pid: child.pid!, started };
  await writeFile(path.join(JOBS, `${stamp}.json`), JSON.stringify(made));
  return { ...made, alive: true, tail: [] };
}

/** Rewrite a library look as a graph, globally: its theme (unless it has one), then one showcase scene as its worked example. */
async function rewriteLook(res: ServerResponse, look: string, version: string) {
  if (!/^[\w-]+$/.test(look) || !/^[\w-]+$/.test(version)) return reply(res, 400, { error: 'Name a library look and its version.' });
  let app: string | undefined;
  try { app = Object.keys(versionOf(await readLibraryLook(look), version).sketch?.scenes ?? {})[0]; } catch { return reply(res, 404, { error: `No library look "${look}" ${version}.` }); }
  if (!app) return reply(res, 400, { error: `"${look}" ${version} has no showcase drawn in 2D to rewrite from.` });
  const theme = `${look}-${version}`, dir = path.join(SG, theme);
  if ((await jobs()).some(j => j.alive && j.kind === 'look' && j.theme === theme)) return reply(res, 409, { error: 'That look is being rewritten already.' });
  const hasScene = existsSync(path.join(dir, 'scenes')) && (await readdir(path.join(dir, 'scenes'))).length > 0;
  if (existsSync(path.join(dir, 'theme.json')) && hasScene) return reply(res, 409, { error: 'That look has a scene graph version already.' });
  const node = (script: string, a: string[]) => [process.execPath, '--import', 'tsx', path.join(ROOT, 'tools', 'sg', script), ...a].map(x => `'${x.replace(/'/g, `'\\''`)}'`).join(' ');
  const steps = [...(existsSync(path.join(dir, 'theme.json')) ? [] : [node('theme.ts', [look, version])]), node('convert.ts', [look, version, app, '--effort', 'medium'])];
  return reply(res, 200, await spawnJob({ kind: 'look', theme, app, note: `Rewrite ${look} ${version} as a scene graph` }, '/bin/sh', ['-c', steps.join(' && ')]));
}

/** Move a board's object to the global look it was drawn in, with what it needs that only the board has. */
async function promote(res: ServerResponse, board: string, lookId: string, name: string) {
  try {
    const doc = await readStoryboard(board).catch(() => null), l = doc?.looks2d?.find(x => x.id === lookId), g = l?.graph;
    if (!doc || !l || !g) return reply(res, 404, { error: 'That scene graph look is gone from the storyboard. Reload the page.' });
    if (!g.objects[name]) return reply(res, 404, { error: `The storyboard has no object "${name}".` });
    if (!existsSync(path.join(SG, g.from, 'theme.json'))) return reply(res, 404, { error: `The global look ${g.from} is gone.` });
    const file = path.join(SG, g.from, 'theme.json'), theme = JSON.parse(await readFile(file, 'utf8')) as Theme;
    // The object and the board objects it uses, each once; and the board's materials any of them name.
    const want = new Map<string, Prefab>(), mats: Record<string, Material> = {};
    const visit = (n: string) => {
      if (want.has(n) || !g.objects[n]) return;
      want.set(n, g.objects[n]);
      const walk = (e: Entity) => { if (e.use) visit(e.use); if (e.material && g.materials?.[e.material] && !theme.materials[e.material]) mats[e.material] = g.materials[e.material]; e.children?.forEach(walk); };
      g.objects[n].children.forEach(walk);
    };
    visit(name);
    for (const [n, p] of want) if (theme.prefabs[n] && JSON.stringify(theme.prefabs[n]) !== JSON.stringify(p)) return reply(res, 409, { error: `The global look has a different object called "${n}" already.` });
    await writeFile(file, JSON.stringify({ ...theme, prefabs: { ...theme.prefabs, ...Object.fromEntries(want) }, materials: { ...theme.materials, ...mats } }, null, 2) + '\n');
    const at = Date.now();
    const { doc: next } = await updateStoryboard(board, d => ({ ...d!, looks2d: d!.looks2d!.map(x => x.id === lookId && x.graph ? { ...x, graph: { ...x.graph, promoted: { ...x.graph.promoted, ...Object.fromEntries([...want.keys()].map(n => [n, at])) } } } : x) }));
    return reply(res, 200, { moved: [...want.keys()], doc: next });
  } catch (e) { return reply(res, (e as { status?: number }).status ?? 500, { error: (e as Error).message }); }
}

/** The rewrite jobs that have ended (kept a day), for the Dev page's history: how each ended is read from its log. */
export async function sgEnded(): Promise<Activity[]> {
  const out: Activity[] = [];
  for (const j of (await jobs()).filter(j => !j.alive)) {
    const last = j.tail.at(-1) ?? '', log = path.join(JOBS, `${j.started.replace(/[:.]/g, '-')}.log`);
    const finished = (await stat(log).catch(() => null))?.mtimeMs ?? Date.parse(j.started);
    const made = j.kind === 'look' ? hasGraph(j.theme) : !/error|failed|limit|not written|could not/i.test(last);
    out.push({ id: `sg-${j.kind ?? 'revise'}-${j.pid}-${j.started}`, kind: 'rewrite', title: j.kind === 'look' ? `Rewriting ${j.theme} as a scene graph` : `Revising ${j.theme} / ${j.app}`,
      finished, ok: made, seconds: (finished - Date.parse(j.started)) / 1000, ...(made ? { summary: last.slice(0, 200) } : { error: last.slice(0, 300) || 'It stopped before it was done.' }) });
  }
  return out;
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
  for (const j of (await jobs()).filter(j => j.alive)) out.push({ id: `sg-revise-${j.pid}`, kind: 'rewrite', title: j.kind === 'look' ? `Rewriting ${j.theme} as a scene graph` : `Revising ${j.theme} / ${j.app}`, started: Date.parse(j.started),
    phase: j.kind === 'look' ? (j.stage === 'scene' ? 'step 2 of 2: one showcase scene redrawn as the look\'s worked example' : 'step 1 of 2: the style rewritten as a theme') : j.note.slice(0, 80),
    ...(j.kind === 'look' && { progress: { done: j.stage === 'scene' ? 1 : 0, of: 2, unit: 'steps' } }), log: j.tail, calls: j.theme });
  return out;
}
