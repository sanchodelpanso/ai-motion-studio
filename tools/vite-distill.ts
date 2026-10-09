import { spawn } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import { extractCode, styleUseWarnings, type Transition } from '../src/storyboard/animatic.ts';
import type { DistillProbe, DistillRun, DistillStatus } from '../src/storyboard/distill.ts';
import { checkAnimaticCode, probeTimes } from './animatic-check.ts';
import { API_LOG } from './api-process.ts';
import { DATA_ROOT, ROOT } from './scene-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const DISTILL = path.join(DATA_ROOT, 'renders', 'distill');

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const exports = async () => (await readdir(DISTILL).catch(() => [])).filter(d => /^\d{4}-/.test(d)).sort();

interface Held { id: string; title: string; claude: string; check: { style: string; transition: Transition; d: number; probes: number[] } }
/** A probe's check, kept while its file is unchanged: checking draws the scene many times. */
const checked = new Map<string, { mtime: number; probe: DistillProbe }>();

async function probeOf(file: string, held: Held): Promise<DistillProbe> {
  const mtime = (await stat(file)).mtimeMs, hit = checked.get(file);
  if (hit?.mtime === mtime) return hit.probe;
  const r = JSON.parse(await readFile(file, 'utf8')) as { iter: number; at: number; seconds: number; tokens?: number; text?: string; error?: string };
  const code = r.text ? extractCode(r.text) : '';
  const { style, transition, d, probes } = held.check;
  const check = code ? checkAnimaticCode(style, code, transition, d, probeTimes(d, probes)) : { errors: [r.error ?? 'No reply.'], warnings: [] };
  const probe: DistillProbe = {
    iter: r.iter, at: r.at, seconds: r.seconds, tokens: r.tokens ?? 0, code,
    errors: check.errors, warnings: [...check.warnings, ...(code ? styleUseWarnings(style, code) : [])],
  };
  checked.set(file, { mtime, probe });
  return probe;
}

async function runOf(dir: string): Promise<DistillRun | null> {
  const state = JSON.parse(await readFile(path.join(dir, 'run.json'), 'utf8').catch(() => 'null')) as Omit<DistillRun, 'id' | 'losses' | 'iters' | 'probes'> | null;
  if (!state) return null;
  if ((state.phase === 'waiting' || state.phase === 'training') && !alive(state.pid)) state.phase = 'stopped';
  const log = await readFile(path.join(dir, 'train.log'), 'utf8').catch(() => '');
  const strip = log.replace(/\x1b\[[0-9;]*m/g, '');
  const losses = [...strip.matchAll(/Iter (\d+): Train loss ([\d.]+)/g)].map(m => ({ iter: Number(m[1]), loss: Number(m[2]) }));
  const iters = Number(/iterations: (\d+)/.exec(strip)?.[1] ?? 0);
  const held = JSON.parse(await readFile(path.join(dir, 'probe.json'), 'utf8')) as Held;
  const files = (await readdir(path.join(dir, 'probes')).catch(() => [])).filter(f => f.endsWith('.json')).sort();
  const probes = await Promise.all(files.map(f => probeOf(path.join(dir, 'probes', f), held)));
  return {
    ...state, id: path.relative(DISTILL, dir), losses, iters, probes,
    sceneTitle: held.title, style: held.check.style, transition: held.check.transition, d: held.check.d, claude: extractCode(held.claude),
  };
}

async function status(): Promise<DistillStatus> {
  const runs: DistillRun[] = [];
  for (const e of (await exports()).reverse()) {
    for (const a of (await readdir(path.join(DISTILL, e))).filter(a => a.startsWith('adapters-')).sort().reverse()) {
      const run = await runOf(path.join(DISTILL, e, a)).catch(() => null);
      if (run) runs.push(run);
    }
  }
  return { exports: await exports(), runs };
}

/**
 * Overnight distillation runs (tools/distill/overnight.sh), for the Dev page.
 *   GET  /api/dev/distill            the runs started from here: state, loss, probes (checked as the app checks a scene)
 *   POST /api/dev/distill/train      {start: "HH:MM" | "now", epochs} train the newest export, waiting until start
 *   POST /api/dev/distill/stop       {id} stop a waiting or training run
 */
export function distillApi(): Plugin {
  return {
    name: 'cs-motion-distill',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/api/dev/distill')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        if (url === '/api/dev/distill' && req.method === 'GET') return reply(res, 200, await status());
        if (req.method !== 'POST') return next();
        const body = JSON.parse((await readBody(req)) || '{}') as { start?: string; epochs?: number; id?: string };
        if (url === '/api/dev/distill/train') {
          const going = (await status()).runs.find(r => r.phase === 'waiting' || r.phase === 'training');
          if (going) return reply(res, 409, { error: `Run ${going.id} is ${going.phase}: stop it first.` });
          const start = body.start === 'now' || /^([01]\d|2[0-3]):[0-5]\d$/.test(body.start ?? '') ? body.start! : null;
          const epochs = Math.round(Number(body.epochs ?? 2));
          if (!start || !(epochs >= 1 && epochs <= 5)) return reply(res, 400, { error: 'Give start as HH:MM or "now" and 1–5 epochs.' });
          const latest = (await exports()).at(-1);
          if (!latest || !existsSync(path.join(DISTILL, latest, 'heldout.jsonl'))) return reply(res, 400, { error: 'No distill export: run tools/distill/export.ts first.' });
          // Detached, its own process group: it outlives this process, and stopping it stops the trainer too.
          const out = openSync(API_LOG, 'a');
          const child = spawn('bash', [path.join(ROOT, 'tools/distill/overnight.sh'), path.join(DISTILL, latest), start, String(epochs)], { detached: true, stdio: ['ignore', out, out] });
          child.unref();
          return reply(res, 200, { pid: child.pid });
        }
        if (url === '/api/dev/distill/stop') {
          const run = (await status()).runs.find(r => r.id === body.id);
          if (!run || (run.phase !== 'waiting' && run.phase !== 'training')) return reply(res, 404, { error: 'No such run going.' });
          try { process.kill(-run.pid, 'SIGTERM'); } catch { process.kill(run.pid, 'SIGTERM'); }
          return reply(res, 200, { ok: true });
        }
        return next();
      });
    },
  };
}
