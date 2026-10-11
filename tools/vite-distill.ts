import { spawn } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import { extractCode, styleUseWarnings, type Transition } from '../src/storyboard/animatic.ts';
import type { DistillProbe, DistillRun, DistillStatus, EvalCompare } from '../src/storyboard/distill.ts';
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
  // A run taken up again after a crash counts its steps from 1: "Resumed at iter N" says what to add.
  let base = 0;
  let saved = 0;
  const losses = [...strip.matchAll(/Resumed at iter (\d+)|Iter (\d+): (?:Train loss ([\d.]+)|Saved adapter weights)/g)].flatMap(m => {
    if (m[1]) { base = Number(m[1]); return []; }
    if (!m[3]) { saved = base + Number(m[2]); return []; }
    return [{ iter: base + Number(m[2]), loss: Number(m[3]) }];
  });
  // Continued to a new length, the run's folder says its total.
  const iters = Number((await readFile(path.join(dir, 'total'), 'utf8').catch(() => '')).trim() || (/iterations: (\d+)/.exec(strip)?.[1] ?? 0));
  const valLosses = [...strip.matchAll(/Val loss at iter (\d+): ([\d.]+)/g)].map(m => ({ iter: Number(m[1]), loss: Number(m[2]) }));
  const held = JSON.parse(await readFile(path.join(dir, 'probe.json'), 'utf8')) as Held;
  const files = (await readdir(path.join(dir, 'probes')).catch(() => [])).filter(f => f.endsWith('.json')).sort();
  const probes = await Promise.all(files.map(f => probeOf(path.join(dir, 'probes', f), held)));
  return {
    ...state, id: path.relative(DISTILL, dir), losses, valLosses, iters, probes, saved, from: base, pausing: existsSync(path.join(dir, 'pause')),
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

/** Every eval-<label>.jsonl of the newest export that has any, with the scenes they drew. */
async function evals(): Promise<EvalCompare> {
  for (const e of (await exports()).reverse()) {
    const dir = path.join(DISTILL, e), files = (await readdir(dir)).filter(f => /^eval-.+\.jsonl$/.test(f)).sort();
    if (!files.length) continue;
    const models: EvalCompare['models'] = [];
    for (const f of files) {
      const rows = (await readFile(path.join(dir, f), 'utf8')).trim().split('\n').filter(Boolean).map(l => JSON.parse(l) as EvalCompare['models'][0]['results'][string] & { id: string; model?: string });
      models.push({ label: f.slice(5, -6), model: f.startsWith('eval-wf-') ? f.slice(8, -6) : rows[0]?.model ?? f.slice(5, -6).replace(/^cloud-/, ''), results: Object.fromEntries(rows.map(({ id, ok, errors, warnings, code, tokens, seconds, rounds }) => [id, { ok, errors, warnings, code, tokens, seconds, ...(rounds !== undefined && { rounds }) }])) });
    }
    const drawn = new Set(models.flatMap(m => Object.keys(m.results)));
    const held = (await readFile(path.join(dir, 'heldout.jsonl'), 'utf8')).trim().split('\n').map(l => JSON.parse(l) as Held).filter(h => drawn.has(h.id));
    return { models, scenes: held.map(h => ({ id: h.id, title: h.title, look: h.id.split('/')[0], style: h.check.style, transition: h.check.transition, d: h.check.d, claude: extractCode(h.claude) })) };
  }
  return { scenes: [], models: [] };
}

/**
 * Overnight distillation runs (tools/distill/overnight.sh), for the Dev page.
 *   GET  /api/dev/distill            the runs started from here: state, loss, probes (checked as the app checks a scene)
 *   GET  /api/dev/distill/evals      held-out scenes as each evaluated model drew them (eval-<label>.jsonl), with Claude's
 *   POST /api/dev/distill/train      {start: "HH:MM" | "now", epochs} train the newest export, waiting until start
 *   POST /api/dev/distill/stop       {id, pause?} stop a waiting or training run, or (pause) training one after its next save
 *   POST /api/dev/distill/continue   {id, start, epochs?} a stopped, paused, failed or finished run from its last save, to epochs in all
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
        if (url === '/api/dev/distill/evals' && req.method === 'GET') return reply(res, 200, await evals());
        if (req.method !== 'POST') return next();
        const body = JSON.parse((await readBody(req)) || '{}') as { start?: string; epochs?: number; id?: string; pause?: boolean };
        const start = body.start === 'now' || /^([01]\d|2[0-3]):[0-5]\d$/.test(body.start ?? '') ? body.start! : null;
        // Detached, its own process group: it outlives this process, and stopping it stops the trainer too.
        const launch = (args: string[]) => {
          const out = openSync(API_LOG, 'a');
          const child = spawn('bash', [path.join(ROOT, 'tools/distill/overnight.sh'), ...args], { detached: true, stdio: ['ignore', out, out] });
          child.unref();
          return reply(res, 200, { pid: child.pid });
        };
        const going = async () => (await status()).runs.find(r => r.phase === 'waiting' || r.phase === 'training');
        if (url === '/api/dev/distill/train' || url === '/api/dev/distill/continue') {
          const busy = await going();
          if (busy) return reply(res, 409, { error: `Run ${busy.id} is ${busy.phase}: stop it first.` });
        }
        if (url === '/api/dev/distill/continue') {
          const run = (await status()).runs.find(r => r.id === body.id);
          if (!run || !start) return reply(res, 400, { error: 'Give a run and start as HH:MM or "now".' });
          const epochs = body.epochs === undefined ? run.epochs : Math.round(Number(body.epochs));
          if (!(epochs >= 1 && epochs <= 8)) return reply(res, 400, { error: 'Give 1–8 epochs.' });
          const total = epochs === run.epochs ? run.iters : epochs * Math.round(run.iters / run.epochs);
          if (!run.saved || run.saved >= total) return reply(res, 400, { error: `That run has nothing left to continue: saved at step ${run.saved} of ${total}.` });
          return launch(['--continue', path.join(DISTILL, run.id), start, ...(epochs === run.epochs ? [] : [String(epochs)])]);
        }
        if (url === '/api/dev/distill/train') {
          const epochs = Math.round(Number(body.epochs ?? 2));
          if (!start || !(epochs >= 1 && epochs <= 5)) return reply(res, 400, { error: 'Give start as HH:MM or "now" and 1–5 epochs.' });
          const latest = (await exports()).at(-1);
          if (!latest || !existsSync(path.join(DISTILL, latest, 'heldout.jsonl'))) return reply(res, 400, { error: 'No distill export: run tools/distill/export.ts first.' });
          return launch([path.join(DISTILL, latest), start, String(epochs)]);
        }
        if (url === '/api/dev/distill/stop') {
          const run = (await status()).runs.find(r => r.id === body.id);
          if (!run || (run.phase !== 'waiting' && run.phase !== 'training')) return reply(res, 404, { error: 'No such run going.' });
          if (body.pause && run.phase === 'training') {
            await writeFile(path.join(DISTILL, run.id, 'pause'), `${new Date().toISOString()}\n`);
            return reply(res, 200, { ok: true });
          }
          try { process.kill(-run.pid, 'SIGTERM'); } catch { process.kill(run.pid, 'SIGTERM'); }
          return reply(res, 200, { ok: true });
        }
        return next();
      });
    },
  };
}
