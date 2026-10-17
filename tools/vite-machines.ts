// The machine library's API (docs/machine-plan.md, M-08), in the API process. A run is a process of its own
// (tools/machine/run.ts), started here and read from its state file, so it carries on through the API's restarts.
//   GET  /api/library/machines                  every machine, newest first, with its run
//   POST /api/library/machines                  {request, board?, scenes?, engine?, model?, effort?, cap?}: a new
//                                                machine's draft, and a run writing its model and three proposals
//   GET  /api/library/machines/<id>             the machine with every version, and its run
//   POST /api/library/machines/<id>/truth       {engine?, model?, effort?, cap?}: a draft's model written again
//   POST /api/library/machines/<id>/pick        {proposal, engine?, model?, effort?, cap?}: build the one picked
//   POST /api/library/machines/<id>/revise      {note, engine?, model?, effort?, cap?}: the next version, for a note
//   POST /api/library/machines/<id>/stop        stop its run (what it saved stays)
//   POST /api/library/machines/<id>/delete      the machine and its pictures (not while a run goes)
import { spawn } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import { MAX_NOTE, MAX_REQUEST, RUN_CAP, type MachineRequest, type MachineRun, type MachineSummary } from '../src/machine/run.ts';
import type { Machine, MachineVersion } from '../src/machine/types.ts';
import { MACHINES, RUNS, machineFile, readMachine, runFile, writeMachine } from './machine/run.ts';
import { ROOT } from './scene-store.ts';
import { readBody, sameOrigin } from './vite-claude.ts';

const reply = (res: ServerResponse, status: number, body: unknown) => {
  res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body));
};
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const ID = /^[a-z0-9][a-z0-9-]{1,63}$/, ENGINES = ['claude', 'codex', 'gemini', 'ollama'];
const ENDED = new Set(['choosing', 'done', 'failed', 'stopped']);
const alive = (pid?: number) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch { return false; } };
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').split('-').slice(0, 5).join('-').slice(0, 48) || 'machine';

/** A run's state; one whose process is gone before it ended is stopped. */
async function runOf(id: string): Promise<MachineRun | null> {
  const run = JSON.parse(await readFile(runFile(id), 'utf8').catch(() => 'null')) as MachineRun | null;
  if (run && !ENDED.has(run.phase) && !alive(run.pid)) return { ...run, phase: 'stopped' };
  return run;
}
const running = async (id: string) => { const r = await runOf(id); return !!r && !ENDED.has(r.phase); };

/** Start the run as a process of its own; its state appears as soon as it starts. */
async function start(id: string, stage: 'invent' | 'truth' | 'build', o: { note?: string; engine?: string; model?: string; effort?: string; cap?: number }): Promise<MachineRun> {
  if (await running(id)) throw fail(409, 'A run is going on this machine already.');
  const engine = ENGINES.includes(o.engine ?? '') ? o.engine! : 'claude', model = o.model?.trim() || 'claude-opus-5-5', cap = Math.min(30, Math.max(1, Number(o.cap) || RUN_CAP));
  await mkdir(path.join(RUNS, id), { recursive: true });
  const out = openSync(path.join(RUNS, id, 'run.log'), 'a');
  const args = [path.join(ROOT, 'tools', 'machine', 'run.ts'), id, stage, '--engine', engine, '--model', model, '--cap', String(cap), ...(o.effort ? ['--effort', o.effort] : []), ...(o.note ? ['--note', o.note] : [])];
  const child = spawn(process.execPath, ['--import', 'tsx', ...args], { cwd: ROOT, detached: true, stdio: ['ignore', out, out] });
  child.unref();
  const run: MachineRun = { machine: id, version: '', stage, phase: 'starting', started: Date.now(), pid: child.pid, engine, model, cost: 0, cap, rounds: [], tail: [] };
  await writeFile(runFile(id), JSON.stringify(run, null, 1) + '\n');
  return run;
}

async function list(): Promise<MachineSummary[]> {
  if (!existsSync(MACHINES)) return [];
  const out: MachineSummary[] = [];
  for (const f of (await readdir(MACHINES)).filter(f => f.endsWith('.json'))) {
    const m = JSON.parse(await readFile(path.join(MACHINES, f), 'utf8')) as Machine, v = m.versions.find(x => x.id === m.current) ?? m.versions[m.versions.length - 1];
    out.push({ id: m.id, name: m.name, at: m.at, ...(m.current && { current: m.current }), versions: m.versions.length, built: m.versions.some(x => x.parts.length > 0), ...(v?.request && { request: v.request }), ...(v?.sheets?.skins && { sheet: v.sheets.skins }), run: await runOf(m.id) });
  }
  return out.sort((a, b) => b.at - a.at);
}

export function machinesApi(): Plugin {
  return {
    name: 'cs-motion-machines',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/api/library/machines')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/library/machines' && req.method === 'GET') return reply(res, 200, await list());
          if (url === '/api/library/machines' && req.method === 'POST') {
            const b = JSON.parse((await readBody(req)) || '{}') as MachineRequest;
            const request = String(b.request ?? '').trim().slice(0, MAX_REQUEST);
            if (!request) throw fail(400, 'Say in a line what the machine is to explain.');
            await mkdir(MACHINES, { recursive: true });
            let id = slug(request);
            for (let k = 2; existsSync(machineFile(id)); k++) id = `${slug(request).slice(0, 44)}-${k}`;
            const at = Date.now();
            const draft: MachineVersion = {
              id: 'v1', at, explains: request, request, maps: [], params: {}, ports: {}, parts: [],
              truth: { model: { init: {}, step: '' }, sources: {}, tests: [] },
              ...(b.board && { board: String(b.board) }), ...(Array.isArray(b.scenes) && b.scenes.length && { scenes: b.scenes.map(String).slice(0, 12) }),
            };
            const machine: Machine = { id, name: request.split(/[.:;,—–-]/)[0].trim().slice(0, 60) || id, at, versions: [draft] };
            await writeMachine(machine);
            return reply(res, 200, { machine, run: await start(id, 'invent', b) });
          }
          const m = /^\/api\/library\/machines\/([^/]+)(?:\/([a-z-]+))?$/.exec(url);
          if (!m || !ID.test(m[1])) return next();
          const id = m[1], action = m[2];
          if (!existsSync(machineFile(id))) throw fail(404, 'No such machine.');
          if (!action && req.method === 'GET') return reply(res, 200, { machine: await readMachine(id), run: await runOf(id) });
          if (req.method !== 'POST') return next();
          const b = JSON.parse((await readBody(req)) || '{}') as { proposal?: string; note?: string; engine?: string; model?: string; effort?: string; cap?: number };
          if (action === 'pick') {
            const machine = await readMachine(id), draft = machine.versions[machine.versions.length - 1];
            if (!draft.proposals?.some(p => p.id === b.proposal)) throw fail(400, 'Pick one of the proposals.');
            if (draft.parts.length) throw fail(409, 'This version is built already: ask for a change with a note.');
            if (await running(id)) throw fail(409, 'A run is going on this machine already.');
            draft.picked = b.proposal;
            await writeMachine(machine);
            return reply(res, 200, await start(id, 'build', b));
          }
          if (action === 'truth') {
            const draft = (await readMachine(id)).versions.slice(-1)[0];
            if (draft.parts.length || !draft.proposals?.length) throw fail(409, 'Only a draft with proposals has its model written again.');
            return reply(res, 200, await start(id, 'truth', b));
          }
          if (action === 'revise') {
            const note = String(b.note ?? '').trim().slice(0, MAX_NOTE);
            if (!note) throw fail(400, 'Say what to change.');
            if (!(await readMachine(id)).versions.some(v => v.parts.length)) throw fail(409, 'Build the machine first.');
            return reply(res, 200, await start(id, 'build', { ...b, note }));
          }
          if (action === 'stop') {
            const run = await runOf(id);
            if (run && !ENDED.has(run.phase) && run.pid) { try { process.kill(run.pid, 'SIGTERM'); } catch { /* gone already */ } }
            if (run) await writeFile(runFile(id), JSON.stringify({ ...run, phase: 'stopped', finished: Date.now() }, null, 1) + '\n');
            return reply(res, 200, { ok: true });
          }
          if (action === 'delete') {
            if (await running(id)) throw fail(409, 'Stop its run first.');
            await rm(machineFile(id));
            await rm(path.join(RUNS, id), { recursive: true, force: true });
            return reply(res, 200, { ok: true });
          }
          return next();
        } catch (e) {
          const err = e as Error & { status?: number };
          return reply(res, err.status ?? 500, { error: err.message });
        }
      });
    },
  };
}
