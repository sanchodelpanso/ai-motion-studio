// Rewrites the whole looks library, look by look: its theme (tools/sg/theme.ts), then its scenes
// (tools/sg/convert.ts). What is done is skipped, so a run picks up where the last stopped. When Claude's session
// limit stops a step, it reads the reset time from the message, waits until then and goes on. It stops at a budget.
// Its state is renders/sg/batch.json (the Rewrite workspace shows it).
//   npx tsx tools/sg/batch.ts [--looks look/v1,look/v2…] [--budget 100] [--week-cap 80] [--model …] [--effort …]
// --week-cap: stop once the subscription's 7-day window is this many percent used; without it, a full week is waited out.
// Before each step it reads the meters; a session window nearly used is waited out until its reset.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { LibraryLook } from '../../src/looks/library.ts';
import { API_LOG } from '../api-process.ts';
import { probeLimits } from '../claude-cli.ts';
import { ROOT } from '../scene-store.ts';

const args = process.argv.slice(2), opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const BUDGET = Number(opt('budget') ?? Infinity), WEEK_CAP = Number(opt('week-cap') ?? 100) / 100, pass = ['model', 'effort'].flatMap(k => (opt(k) ? [`--${k}`, opt(k)!] : []));
const LIB = path.join(ROOT, 'library'), SG = path.join(LIB, 'sg', 'looks'), RENDERS = path.join(ROOT, 'renders', 'sg'), STATE = path.join(RENDERS, 'batch.json');
const log = (text: string) => { console.log(text); return appendFile(API_LOG, `${new Date().toLocaleTimeString()} [sg] batch: ${text}\n`).catch(() => undefined); };

interface Look { look: string; version: string; name: string; scenes: string[] }
export interface BatchState { pid: number; started: string; updated: string; budget: number | null; weekCap: number | null; meters?: { session: number; week: number; at: string }; spent: number; looks: { key: string; name: string; scenes: number; written: number; theme: boolean; status: 'waiting' | 'running' | 'done' | 'failed' | 'skipped'; error?: string }[]; current?: string; waitingUntil?: string; finished?: string; stopped?: string }

async function libraryLooks(): Promise<Look[]> {
  const out: Look[] = [];
  for (const f of (await readdir(path.join(LIB, 'looks'))).filter(f => f.endsWith('.json')).sort()) {
    const l = JSON.parse(await readFile(path.join(LIB, 'looks', f), 'utf8')) as LibraryLook;
    for (const v of l.versions ?? []) if (v.sketch?.style && Object.keys(v.sketch.scenes ?? {}).length) out.push({ look: f.slice(0, -5), version: v.id, name: `${l.name} ${v.id}`, scenes: Object.keys(v.sketch.scenes) });
  }
  return out;
}
const written = async (l: Look) => { const d = path.join(SG, `${l.look}-${l.version}`, 'scenes'); return existsSync(d) ? new Set((await readdir(d)).map(f => f.replace(/(@\d+)?\.json$/, ''))) : new Set<string>(); };
/** What the rewrite has cost so far: every theme and scene round recorded. */
async function spent(): Promise<number> {
  let sum = 0;
  if (!existsSync(RENDERS)) return 0;
  for (const d of await readdir(RENDERS)) {
    const dir = path.join(RENDERS, d);
    if (!d.includes('-') || !existsSync(dir)) continue;
    for (const f of (await readdir(dir).catch(() => [])).filter(f => f.endsWith('.written.json'))) {
      const w = JSON.parse(await readFile(path.join(dir, f), 'utf8')) as { cost?: number; rounds?: { cost: number }[] };
      sum += w.cost ?? (w.rounds ?? []).reduce((a, r) => a + r.cost, 0);
    }
  }
  return sum;
}

/** When a session limit resets, from its message ("resets 1:50am", "resets 9pm"): the next such time, or an hour. */
function resetOf(text: string): Date {
  const m = /resets\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(text), now = new Date();
  if (!m) return new Date(now.getTime() + 60 * 60_000);
  let h = Number(m[1]) % 12; if (m[3].toLowerCase() === 'pm') h += 12;
  const at = new Date(now); at.setHours(h, Number(m[2] ?? 0), 0, 0);
  if (at <= now) at.setDate(at.getDate() + 1);
  return new Date(at.getTime() + 2 * 60_000);
}

/** A step as a child process, its output passed through; what it said, and whether it stopped on a session limit. */
function step(script: string, a: string[]): Promise<{ code: number; text: string; limited: boolean }> {
  return new Promise(ok => {
    const child = spawn(process.execPath, ['--import', 'tsx', path.join(ROOT, 'tools', 'sg', script), ...a, ...pass], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    let text = '';
    const take = (b: Buffer) => { const s = b.toString(); text += s; process.stdout.write(s); };
    child.stdout.on('data', take); child.stderr.on('data', take);
    child.on('close', code => ok({ code: code ?? 1, text, limited: /session limit|usage limit|rate limit/i.test(text) }));
  });
}

const looks = (await libraryLooks()).filter(l => !opt('looks') || opt('looks')!.split(',').includes(`${l.look}/${l.version}`));
const state: BatchState = { pid: process.pid, started: new Date().toISOString(), updated: '', budget: Number.isFinite(BUDGET) ? BUDGET : null, weekCap: WEEK_CAP < 1 ? Math.round(WEEK_CAP * 100) : null, spent: await spent(), looks: [] };
const save = async () => { state.updated = new Date().toISOString(); await mkdir(RENDERS, { recursive: true }); await writeFile(STATE, JSON.stringify(state, null, 2) + '\n'); };
for (const l of looks) {
  const w = await written(l);
  state.looks.push({ key: `${l.look}/${l.version}`, name: l.name, scenes: l.scenes.length, written: l.scenes.filter(s => w.has(s)).length, theme: existsSync(path.join(SG, `${l.look}-${l.version}`, 'theme.json')), status: 'waiting' });
}
await save();
await log(`${looks.length} looks, ${looks.reduce((a, l) => a + l.scenes.length, 0)} scenes; $${state.spent.toFixed(2)} spent before this run${Number.isFinite(BUDGET) ? `, budget $${BUDGET}` : ''}.`);

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Waits until a window resets, looking at the meters every five minutes: room found sooner (another account signed
 *  in, a reset that came early) ends the wait. */
async function waitUntil(until: Date) {
  while (Date.now() < until.getTime()) {
    await sleep(Math.min(5 * 60_000, Math.max(30_000, until.getTime() - Date.now())));
    const m = await probeLimits();
    if (m) { state.meters = { session: Math.round(m.session * 100), week: Math.round(m.week * 100), at: new Date().toISOString() }; await save(); }
    if (m && m.status === 'allowed' && m.session < 0.9 && m.week < 0.97) { await log(`room again (session ${Math.round(m.session * 100)}%, week ${Math.round(m.week * 100)}%): going on.`); return; }
  }
}
outer: for (const [i, l] of looks.entries()) {
  const row = state.looks[i], key = `${l.look}/${l.version}`;
  if (row.theme && row.written === row.scenes) { row.status = 'done'; continue; }
  state.current = key; row.status = 'running'; await save();
  for (const kind of ['theme', 'scenes'] as const) {
    for (;;) {
      if ((state.spent = await spent()) >= BUDGET) { state.stopped = `the budget ($${BUDGET}) is spent`; row.status = 'waiting'; await save(); await log(`stopping: ${state.stopped}.`); break outer; }
      if (kind === 'theme' && existsSync(path.join(SG, `${l.look}-${l.version}`, 'theme.json'))) break;
      // The meters first: stop at the weekly cap; wait out a session window that is nearly used.
      const m = await probeLimits();
      if (m) {
        state.meters = { session: Math.round(m.session * 100), week: Math.round(m.week * 100), at: new Date().toISOString() }; await save();
        if (WEEK_CAP < 1 && m.week >= WEEK_CAP) { state.stopped = `the week is ${Math.round(m.week * 100)}% used (cap ${Math.round(WEEK_CAP * 100)}%)`; row.status = 'waiting'; await save(); await log(`stopping: ${state.stopped}.`); break outer; }
        // A window nearly used up (the week with no cap, or the session) is waited out until it resets.
        const full = m.week >= 0.98 && m.weekResets ? m.weekResets : m.session >= 0.97 && m.sessionResets ? m.sessionResets : 0;
        if (full) {
          const until = new Date(full * 1000 + 2 * 60_000);
          state.waitingUntil = until.toISOString(); await save();
          await log(`${key}: ${full === m.weekResets ? 'the week' : 'the session'} is ${Math.round((full === m.weekResets ? m.week : m.session) * 100)}% used; waiting until ${until.toLocaleString()}.`);
          await waitUntil(until);
          delete state.waitingUntil; await save();
          continue;
        }
      }
      await log(`${key}: ${kind}.`);
      const r = await step(kind === 'theme' ? 'theme.ts' : 'convert.ts', [l.look, l.version]);
      row.theme = existsSync(path.join(SG, `${l.look}-${l.version}`, 'theme.json'));
      const now = await written(l); row.written = l.scenes.filter(sc => now.has(sc)).length;
      state.spent = await spent(); await save();
      if (r.limited) {
        const until = resetOf(r.text);
        state.waitingUntil = until.toISOString(); await save();
        await log(`${key}: session limit; waiting until ${until.toLocaleTimeString()}.`);
        await waitUntil(until);
        delete state.waitingUntil; await save();
        continue;
      }
      if (kind === 'theme' && !row.theme) { row.status = 'failed'; row.error = 'the theme was not written'; await save(); continue outer; }
      break;
    }
  }
  row.status = row.written === row.scenes ? 'done' : 'failed';
  if (row.status === 'failed') row.error = `${row.scenes - row.written} scenes not written`;
  await save();
  await log(`${key}: ${row.status} (${row.written}/${row.scenes} scenes), $${state.spent.toFixed(2)} spent in all.`);
}
delete state.current; state.finished = new Date().toISOString(); await save();
await log(`finished: ${state.looks.filter(l => l.status === 'done').length} of ${state.looks.length} looks done, $${state.spent.toFixed(2)} spent.`);
