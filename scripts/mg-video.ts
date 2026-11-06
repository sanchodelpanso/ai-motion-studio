// A whole video written in the motion graph by the agents (docs/motion-graph-plan.md, MG-17 phase 4): every chapter's
// scenes in order, carrying on from one another, the chapters side by side (each act opens on a cut); then each kind of
// thing made one type of the board's for each dimension it is drawn in (a 3D world's own "rack" and another's become
// one, a 2D type and a 3D one of the same name are told apart as "rack" and "rack-3d"); then every type's code written,
// several at once, each seeing every node that uses it; then each scene's take chosen to play. Takes and code already
// written are kept, so it can be run again after a stop.
//   npm run mg:video -- <board> [--take agent-1] [--chapters 8] [--workers 6] [--only graphs|unify|code|play] [--chapter <id>]
// --chapter writes only that chapter's scenes (a pilot); unify, code and play then cover the takes written so far.
import { existsSync } from 'node:fs';
import { mergeSpend, type Spend } from '../src/agents/spend.ts';
import { KIT_DEFS } from '../src/mg/kit.ts';
import type { ComponentDef, MotionDoc } from '../src/mg/types.ts';
import { resolveDefs, sequenceDefs, validate } from '../src/mg/validate.ts';
import { checkComponent, writeComponent } from '../tools/motion/component-agent.ts';
import { closeMgPage } from '../tools/motion/page.ts';
import { writeSequence } from '../tools/motion/sequence-agent.ts';
import { shareTypes } from '../tools/motion/share.ts';
import { componentsOf, readMotion, sheetFile, updateMotion } from '../tools/motion/store.ts';
import { readStoryboard } from '../tools/storyboard-store.ts';

const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const take = flag('--take') ?? 'agent-1', only = flag('--only'), chapters = Number(flag('--chapters') ?? 8), workers = Number(flag('--workers') ?? 6), oneChapter = flag('--chapter');
const [board] = args;
if (!board) throw new Error('Usage: npm run mg:video -- <board> [--take agent-1] [--chapters 8] [--workers 6] [--only graphs|unify|code|play] [--chapter <id>]');
const stamp = () => new Date().toLocaleTimeString('en-GB');
const say = (line: string) => console.log(`${stamp()} ${line}`);
let cost = 0, spend: Spend | undefined;

/** Runs fn over items, at most n at a time. */
async function pool<T>(items: T[], n: number, fn: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (next < items.length) await fn(items[next++]); }));
}

async function graphs() {
  const doc = await readStoryboard(board);
  const order = [...new Set(doc.scenes.map(s => s.chapter))].filter(c => !oneChapter || c === oneChapter);
  if (!order.length) throw new Error(`No chapter "${oneChapter}" in ${board}.`);
  say(`Graphs: ${doc.scenes.filter(s => order.includes(s.chapter)).length} scenes in ${order.length} chapter${order.length === 1 ? '' : 's'}, ${chapters} side by side.`);
  await pool(order, chapters, async chapter => {
    for (const scene of doc.scenes.filter(s => s.chapter === chapter)) {
      const key = `${scene.id}@${take}`;
      if ((await readMotion(board))?.sequences[key]) { say(`${key}: kept.`); continue; }
      say(`${key}: writing (${scene.draft?.dim === '3d' ? '3D world' : '2D board'})…`);
      try {
        const r = await writeSequence({ board, scene: scene.id, take, alongside: true }, line => say(`  ${key}: ${line}`));
        cost += r.cost; spend = mergeSpend(spend, r.spend);
        const errors = r.problems.filter(p => p.level === 'error');
        say(`${key}: saved ($${r.cost.toFixed(2)})${errors.length ? `, ${errors.length} errors left: ${errors.slice(0, 3).map(p => `${p.where}: ${p.message}`).join(' | ')}` : ''}.`);
        const s = await shareTypes(board, key);
        if (s.shared.length) say(`  ${key}: now the board's: ${s.shared.join(', ')}`);
      } catch (e) { say(`${key}: FAILED: ${(e as Error).message}`); }
    }
  });
}

/** The dimensions each board type is placed in, by the takes that place it without a type of their own of that name. */
function boardDims(motion: MotionDoc) {
  const dims = new Map<string, Set<'2d' | '3d'>>();
  for (const seq of Object.values(motion.sequences)) for (const n of seq.instances) {
    if (!(n.type in motion.components) || (seq.components && n.type in seq.components)) continue;
    dims.set(n.type, (dims.get(n.type) ?? new Set()).add(seq.dim === '3d' ? '3d' : '2d'));
  }
  return dims;
}
const merged = (a: Omit<ComponentDef, 'type'>, b: Omit<ComponentDef, 'type'>): Omit<ComponentDef, 'type'> => ({
  ...a, params: { ...b.params, ...a.params }, channels: { ...b.channels, ...a.channels },
  ...((a.refs || b.refs) && { refs: [...new Set([...(a.refs ?? []), ...(b.refs ?? [])])] }),
});

async function unify() {
  await updateMotion(board, motion => {
    if (!motion) throw new Error('No motion graph.');
    const keys = Object.keys(motion.sequences).filter(k => k.endsWith(`@${take}`));
    const local = (k: string, t: string) => { const d = motion.sequences[k].components?.[t]; return !!d && !d.extends && !d.parts; };
    // 1. a name drawn in both dimensions: its 3D uses become "<name>-3d"
    const usedIn = new Map<string, Set<'2d' | '3d'>>();
    for (const k of keys) { const seq = motion.sequences[k]; for (const n of seq.instances) if (!(n.type in KIT_DEFS)) usedIn.set(n.type, (usedIn.get(n.type) ?? new Set()).add(seq.dim === '3d' ? '3d' : '2d')); }
    const bd = boardDims(motion);
    for (const [t, dims] of usedIn) {
      if (dims.size < 2) continue;
      const t3 = `${t}-3d`;
      for (const k of keys) {
        const seq = motion.sequences[k];
        if (seq.dim !== '3d') continue;
        for (const n of seq.instances) if (n.type === t) n.type = t3;
        if (seq.components?.[t]) { seq.components[t3] = seq.components[t]; delete seq.components[t]; }
      }
      // the board's own definition was the 3D one: it moves with its uses
      if (motion.components[t] && bd.get(t)?.has('3d') && !bd.get(t)?.has('2d') && !motion.components[t3]) { motion.components[t3] = motion.components[t]; delete motion.components[t]; }
      say(`Unify: "${t}" is drawn in 2D and in 3D: its 3D uses are "${t3}".`);
    }
    // 2. every take's own type of a kind the board has (or another take has) made the board's, one definition each
    let n = 0;
    for (const k of keys) {
      const seq = motion.sequences[k];
      for (const t of Object.keys(seq.components ?? {})) {
        if (!local(k, t)) continue;
        const { code: _, made: __, ...def } = seq.components![t];
        motion.components[t] = motion.components[t] ? merged(motion.components[t], def) : def;
        delete seq.components![t]; n++;
      }
      if (seq.components && !Object.keys(seq.components).length) delete seq.components;
    }
    say(`Unify: ${n} types of the takes' own made the board's; the board has ${Object.keys(motion.components).length} types.`);
    // what is wrong now, if anything
    for (const k of keys) {
      const errs = validate(motion.sequences[k], { ...KIT_DEFS, ...Object.fromEntries(Object.entries(motion.components).map(([t, d]) => [t, { type: t, ...d }])) } as Record<string, ComponentDef>).filter(p => p.level === 'error');
      if (errs.length) say(`Unify: ${k} has ${errs.length} errors: ${errs.slice(0, 2).map(p => `${p.where}: ${p.message}`).join(' | ')}`);
    }
    return undefined;
  });
}

async function code() {
  const motion = (await readMotion(board))!, { defs, codes } = await componentsOf(board, motion);
  const keys = Object.keys(motion.sequences).filter(k => k.endsWith(`@${take}`));
  const coded = new Set(codes.map(k => k.type).filter(t => t in KIT_DEFS || existsSync(sheetFile(board, t))));
  const all = resolveDefs(defs), jobs: { type: string; key?: string }[] = [];
  const add = (t: string) => {
    if (t in KIT_DEFS || coded.has(t) || jobs.some(j => j.type === t && !j.key) || !all[t] || all[t].parts) return;
    if (all[t].extends) add(all[t].extends!);
    jobs.push({ type: t });
  };
  for (const k of keys) for (const n of motion.sequences[k].instances) if (n.type in motion.components) add(n.type);
  for (const k of keys) for (const [t, d] of Object.entries(motion.sequences[k].components ?? {}))
    if (!d.code && !resolveDefs(sequenceDefs(defs, motion.sequences[k]))[t]?.parts) jobs.push({ type: t, key: k });
  say(`Code: ${jobs.length} types to write, ${workers} at once: ${jobs.map(j => j.key ? `${j.type} (${j.key})` : j.type).join(', ')}.`);
  // a base is written before what extends it: those wait for the bases' round
  const bases = new Set(jobs.filter(j => !j.key && Object.values(all).some(d => d.extends === j.type)).map(j => j.type));
  const rounds = [jobs.filter(j => bases.has(j.type)), jobs.filter(j => !bases.has(j.type))];
  for (const round of rounds) await pool(round, workers, async j => {
    const id = j.key ? `${j.type} (${j.key})` : j.type;
    try {
      if (!j.key && codes.some(k => k.type === j.type)) {
        const c = await checkComponent({ board, type: j.type });
        if (!c.problems.some(p => p.level === 'error')) { say(`${id}: its saved code passes.`); return; }
      }
      say(`${id}: writing…`);
      const r = await writeComponent({ board, type: j.type, key: j.key, alongside: true }, line => say(`  ${id}: ${line}`));
      cost += r.cost; spend = mergeSpend(spend, r.spend);
      const errs = r.problems.filter(p => p.level === 'error');
      say(`${id}: saved ${r.file} ($${r.cost.toFixed(2)})${errs.length ? `, ${errs.length} errors left: ${errs[0].message}` : ''}.`);
    } catch (e) { say(`${id}: FAILED: ${(e as Error).message}`); }
  });
}

async function play() {
  await updateMotion(board, motion => {
    if (!motion) throw new Error('No motion graph.');
    motion.play = { ...motion.play };
    for (const [k, seq] of Object.entries(motion.sequences)) if (k.endsWith(`@${take}`)) motion.play[seq.scene] = k;
    say(`Play: ${Object.keys(motion.play).length} scenes play their takes.`);
    return undefined;
  });
}

const started = Date.now();
try {
  if (!only || only === 'graphs') await graphs();
  if (!only || only === 'unify') await unify();
  if (!only || only === 'code') await code();
  if (!only || only === 'play') await play();
} finally {
  await closeMgPage();
  say(`Done in ${Math.round((Date.now() - started) / 60000)} min. This run: ${spend ? `${spend.calls} calls, ${spend.tokens.toLocaleString('en')} tokens` : 'no model calls'} · ≈ $${cost.toFixed(2)} at API prices.`);
}
process.exit(0);
