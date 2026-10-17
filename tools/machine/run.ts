// The machine authoring run (docs/machine-plan.md, M-08), a process of its own so it carries on through the API's
// restarts (tools/vite-machines.ts starts it and reads its state):
//   invent  the model of what happens (facts, state, step, tests: checked by running them) and three machines to
//           choose from; then it waits for the creator to pick one
//   truth   the model alone, written again for the proposals as they stand (when its tests failed)
//   build   the machine picked, or (--note) the next version of a built one: written by the model, then checked by
//           the audit (src/machine/audit.ts) and by the scene graph, repaired with patches, and looked at, drawn
//           plainly from several cameras, until it passes or the rounds or the cap run out; then drawn in a few looks
// Every call is one system prompt (the guide and a finished machine, cached by the CLI) and one message: the machine
// as it is now and what to do, with only this round's picture.
//   node --import tsx tools/machine/run.ts <machine> invent|build [--note "…"] [--engine claude] [--model …] [--effort …] [--cap 8]
// State: renders/machines/<machine>/run.json; pictures: renders/machines/<machine>/<version>/; log: its stdout.
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { OllamaClient } from '../../src/agents/ollama.ts';
import type { ClaudeEffort } from '../../src/agents/claude.ts';
import type { CodexEffort } from '../../src/agents/codex.ts';
import { auditMachine, type AuditReport } from '../../src/machine/audit.ts';
import { compileMachine } from '../../src/machine/compile.ts';
import type { MachineRun, RunPhase, RunStage } from '../../src/machine/run.ts';
import { RUN_CAP } from '../../src/machine/run.ts';
import type { Machine, MachineProposal, MachineVersion, Part, TruthTest } from '../../src/machine/types.ts';
import { boundsOf, evaluate, type V3 } from '../../src/sg/evaluate.ts';
import { runModel, stateAt } from '../../src/sg/model.ts';
import type { Drive, Kit, PrefabModel, SceneDoc, Theme } from '../../src/sg/types.ts';
import { ROOT } from '../scene-store.ts';
import { applyPatch, blocksOf, buildPrompt, exampleMachine, inventPrompt, lookPrompt, MACHINE_GUIDE, repairPrompt, revisePrompt, scenesContext, truthOnlyPrompt, truthRepairPrompt } from './prompts.ts';

// Where machines and their runs are kept (tests point these elsewhere).
export const MACHINES = process.env.CS_MOTION_MACHINES ?? path.join(ROOT, 'library', 'machines');
export const RUNS = process.env.CS_MOTION_MACHINE_RUNS ?? path.join(ROOT, 'renders', 'machines');
export const machineFile = (id: string) => path.join(MACHINES, `${id}.json`);
export const runFile = (id: string) => path.join(RUNS, id, 'run.json');
/** Repair rounds after the first build, looks at it, and repairs of a model that fails its tests. */
const REPAIRS = 4, LOOKS = 2, TRUTH_REPAIRS = 2;
/** The looks a built machine is drawn in for the creator to judge. */
const SKINS = ['two-ink-riso-v1', 'white-blue-isomentrics-v1', 'penil-drawing-v1'];

export const readMachine = async (id: string) => JSON.parse(await readFile(machineFile(id), 'utf8')) as Machine;
export const writeMachine = (m: Machine) => writeFile(machineFile(m.id), JSON.stringify(m, null, 1) + '\n');

export function clientFor(engine: string, effort?: string): Promise<ChatClient> {
  if (engine === 'codex') return import('../codex-cli.ts').then(m => new m.NodeCodexClient((effort ?? 'high') as CodexEffort, false));
  if (engine === 'gemini') return import('../gemini-cli.ts').then(m => new m.NodeGeminiClient(false));
  if (engine === 'ollama') return Promise.resolve(new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434'));
  return import('../claude-cli.ts').then(m => new m.NodeClaudeClient((effort ?? 'high') as ClaudeEffort, false));
}

// ── Checks ────────────────────────────────────────────────────────────────────────────────────────────────────

/** A model as a reply gives it, made whole, and what is wrong with it: it must compile, and pass its tests. */
export function truthOf(given: Record<string, unknown>): { model: PrefabModel; tests: TruthTest[]; problems: string[] } {
  const problems: string[] = [];
  // A reply may nest it a level down: {truth:{…}} or {model:{init, step, …}, tests}.
  const inner = (given.truth ?? given) as Record<string, unknown>, m = (inner.model ?? {}) as Record<string, unknown>;
  const raw: Record<string, unknown> = { ...m, ...inner, ...(inner.model ? { tests: inner.tests ?? m.tests } : {}) };
  const model: PrefabModel = {
    init: (raw.init ?? {}) as Record<string, unknown>, step: String(raw.step ?? ''), facts: (raw.facts ?? {}) as Record<string, unknown>,
    held: Array.isArray(raw.held) ? raw.held.map(String) : [], states: (raw.states ?? {}) as Record<string, Record<string, unknown>>, rate: 60,
  };
  const tests = (Array.isArray(raw.tests) ? raw.tests : []) as TruthTest[];
  if (!/function|=>/.test(model.step)) problems.push('step must be a function: "function step(s, ev, t, dt, f, rand) { … return s; }".');
  if (!tests.length) problems.push('Write tests: drives the model must answer with values.');
  for (const tc of tests) {
    const run = runModel(model, tc.drive ?? [], Number(tc.duration) || 5, 1, tc.start);
    if (run.error) { problems.push(`${tc.name}: ${run.error}`); continue; }
    for (const ex of tc.expect ?? []) {
      // A var, or an item of a list: "queue.2", "queue[2]" or "m.queue[2]".
      const path = String(ex.v).replace(/^m\./, '').replace(/\[(\d+)\]/g, '.$1').split('.');
      const got = Number(path.reduce<unknown>((x, k) => (x as Record<string, unknown>)?.[k], stateAt(run, ex.t, model.held)));
      if (!(Math.abs(got - ex.value) <= (ex.tol ?? 1e-9))) problems.push(`${tc.name}: ${ex.v} at ${ex.t} s is ${Number.isFinite(got) ? got : 'not a number'}, not ${ex.value}.`);
    }
  }
  return { model, tests, problems };
}

const THEME: Theme = {
  id: 'machine-review', name: 'Machine review', palette: { bg: '#F3F2EE', bg2: '#FFFFFF', ink: '#26282B', ind: '#FFFFFF', muted: '#8A8F96', dim: '#D5D7DA', shadow: '#C9CBCE', deep: '#26282B', accent: '#E0573A', warn: '#B9452D' },
  fonts: { display: "'Archivo Variable', 'DM Sans Variable', sans-serif", mono: "'DM Mono', 'JetBrains Mono', monospace", weight: 700 }, camera: { projection: 'orbit' }, materials: {}, shadows: {},
  tones: Object.fromEntries(Object.entries({ lo: ['#B9BDC2', '#A2A7AE', '#8C929A'], mid: ['#DCDEE1', '#C6CAD0', '#AEB3BA'], hi: ['#FFFFFF', '#EEF0F2', '#D8DBDF'], lit: ['#F4A48C', '#E0573A', '#B9452D'], faint: ['#ECEDEF', '#E2E4E6', '#D2D5D8'], cavity: ['#3A3D41', '#2E3134', '#26282B'] })
    .map(([k, [top, left, right]]) => [k, { top, left, right, front: left, side: left, outline: { stroke: 'ink', width: 1.6 }, topStroke: 'ink', topWidth: 1.6 }])),
  background: [{ shape: { kind: 'rect', w: 1600, h: 900, align: 'top-left' }, style: { fill: 'bg' } }], prefabs: {},
};
const docOf = (prefab: string, props: Record<string, unknown>, view: { yaw: number; pitch: number }, scale: number, moment: { drive: Drive; t: number; start?: string }): SceneDoc => ({
  sg: 1, id: 'review', look: 'review', duration: Math.max(1, moment.t + 0.1), root: { children: [
    { id: 'camera', camera: { projection: 'orbit', yaw: view.yaw, pitch: view.pitch, target: [800, 470, 120 * scale] } },
    { id: 'm', use: prefab, ground: [800, 470], scale, props, ...(moment.drive.length && { drive: moment.drive }), ...(moment.start && { start: moment.start }) },
  ] },
});
const moments = (v: MachineVersion) => [{ name: 'at rest', drive: [] as Drive, t: 0 }, ...v.truth.tests.map(tc => ({ name: tc.name, drive: tc.drive, t: Math.max(...tc.expect.map(e => e.t)), start: tc.start }))];

/** What the scene graph says of the machine at rest and at the end of each test (expressions that fail, names that are not there). */
export function warningsOf(v: MachineVersion, kit: Kit): string[] {
  const theme = { ...THEME, prefabs: { machine: compileMachine(v) } }, out = new Set<string>();
  const ids = new Map<string, number>();
  const count = (list: Part[] = []) => list.forEach(p => { ids.set(p.id, (ids.get(p.id) ?? 0) + 1); count(p.pieces); });
  count(v.parts); count(v.enclosure);
  for (const [id, n] of ids) if (n > 1) out.add(`${n} parts or pieces are called "${id}": ids are unique.`);
  for (const mo of moments(v)) {
    try { for (const w of evaluate(docOf('machine', { ...v.params, open: 1 }, { yaw: 45, pitch: 35.264 }, 1, mo), theme, mo.t, kit).warnings) out.add(`${w} (${mo.name})`); }
    catch (e) { out.add(`${mo.name}: ${(e as Error).message}`); }
  }
  return [...out].slice(0, 24);
}

/** The scale that fits the machine to the frame, from where its solids are at rest. */
function fit(v: MachineVersion, kit: Kit): number {
  const theme = { ...THEME, prefabs: { machine: compileMachine(v) } };
  const items = evaluate(docOf('machine', { ...v.params, open: 1 }, { yaw: 45, pitch: 35.264 }, 1, { drive: [], t: 0 }), theme, 0, kit).scene.flatMap(b => b.items);
  const boxes = items.map(boundsOf).filter((b): b is [V3, V3] => !!b);
  if (!boxes.length) return 0.8;
  const lo = [0, 1, 2].map(i => Math.min(...boxes.map(b => b[0][i]))), hi = [0, 1, 2].map(i => Math.max(...boxes.map(b => b[1][i])));
  const dx = hi[0] - lo[0], dy = hi[1] - lo[1], dz = hi[2] - lo[2];
  return Math.min(1.1, 1150 / Math.max(1, (dx + dy) * 0.866), 660 / Math.max(1, (dx + dy) * 0.5 + dz));
}

/** The machine drawn plainly from several cameras at rest and in iso at the end of two tests: one picture (base64 JPEG). */
async function reviewSheet(v: MachineVersion, kit: Kit, file: string): Promise<{ image: string; views: string[] }> {
  const { renderRewrite, sheet } = await import('../sg/frames.ts');
  const theme = { ...THEME, prefabs: { machine: compileMachine(v) } }, scale = fit(v, kit), props = { ...v.params, open: 1 };
  const shots: { label: string; view: { yaw: number; pitch: number }; mo: { name: string; drive: Drive; t: number; start?: string } }[] = [
    { label: 'at rest, isometric', view: { yaw: 45, pitch: 35.264 }, mo: moments(v)[0] },
    { label: 'at rest, front-on', view: { yaw: 0, pitch: 6 }, mo: moments(v)[0] },
    { label: 'at rest, from behind', view: { yaw: 215, pitch: 28 }, mo: moments(v)[0] },
    { label: 'at rest, from above', view: { yaw: 45, pitch: 75 }, mo: moments(v)[0] },
    ...moments(v).slice(1, 3).map(mo => ({ label: `isometric, at the end of "${mo.name}"`, view: { yaw: 45, pitch: 35.264 }, mo })),
  ];
  const frames: string[] = [];
  for (const s of shots) frames.push((await renderRewrite(docOf('machine', props, s.view, scale, s.mo), theme, kit, [s.mo.t], 640)).frames[0]);
  const rows = [0, 3].map(i => ({ label: shots.slice(i, i + 3).map(s => s.label).join('  ·  '), frames: frames.slice(i, i + 3) })).filter(r => r.frames.length);
  const image = await sheet(rows, [], 640);
  await writeFile(file, Buffer.from(image, 'base64'));
  return { image, views: shots.map((s, i) => `${i + 1}: ${s.label}`) };
}

/** The machine in a few looks, at rest and at the end of its last test: what the creator judges it by. */
async function skinsSheet(v: MachineVersion, kit: Kit, file: string) {
  const { renderRewrite, sheet } = await import('../sg/frames.ts');
  const scale = fit(v, kit), prefab = compileMachine(v), ms = moments(v), last = ms[ms.length - 1];
  const rows: { label: string; frames: string[] }[] = [];
  for (const look of SKINS) {
    const tf = path.join(ROOT, 'library', 'sg', 'looks', look, 'theme.json');
    if (!existsSync(tf)) continue;
    const theme = JSON.parse(await readFile(tf, 'utf8')) as Theme;
    theme.prefabs = { ...theme.prefabs, machine: prefab };
    const shots = [{ view: { yaw: 45, pitch: 35.264 }, mo: ms[0] }, { view: { yaw: 20, pitch: 18 }, mo: ms[0] }, { view: { yaw: 45, pitch: 35.264 }, mo: last }];
    const frames: string[] = [];
    for (const s of shots) frames.push((await renderRewrite(docOf('machine', { ...v.params, open: 1 }, s.view, scale, s.mo), theme, kit, [s.mo.t], 640)).frames[0]);
    rows.push({ label: theme.name, frames });
  }
  await writeFile(file, Buffer.from(await sheet(rows, ['isometric, at rest', 'turned, at rest', `isometric, ${last.name}`], 640), 'base64'));
}

// ── The run ──────────────────────────────────────────────────────────────────────────────────────────────────

export interface RunOptions {
  id: string; stage: RunStage; note?: string; engine: string; model: string; effort?: string; cap: number;
  client: ChatClient;
  /** Draw the pictures and look at them (off in tests: no dev server). */
  visual?: boolean;
  /** How the pictures are drawn (the dev server's scene graph page, unless a test draws them). */
  draw?: { review(v: MachineVersion, kit: Kit, file: string): Promise<{ image: string; views: string[] }>; skins(v: MachineVersion, kit: Kit, file: string): Promise<void> };
  log?: (line: string) => void;
}

export async function runMachine(o: RunOptions): Promise<MachineRun> {
  const kit = JSON.parse(await readFile(path.join(ROOT, 'library', 'sg', 'kit.json'), 'utf8')) as Kit;
  const draw = o.draw ?? { review: reviewSheet, skins: skinsSheet };
  let machine = await readMachine(o.id);
  const draft = machine.versions[machine.versions.length - 1];
  const run: MachineRun = { machine: o.id, version: draft.id, stage: o.stage, phase: 'starting', started: Date.now(), pid: process.pid, engine: o.engine, model: o.model, cost: 0, cap: o.cap, rounds: [], tail: [] };
  const dir = path.join(RUNS, o.id);
  await mkdir(dir, { recursive: true });
  const save = () => writeFile(runFile(o.id), JSON.stringify(run, null, 1) + '\n');
  const log = (line: string) => { run.tail = [...run.tail, line].slice(-40); o.log?.(line); return save(); };
  const phase = (p: RunPhase) => { run.phase = p; return save(); };
  const example = exampleMachine(JSON.parse(await readFile(path.join(ROOT, 'library', 'machines', 'token-engine.json'), 'utf8').catch(() => JSON.stringify(machine))) as Machine);
  const system: ChatMessage = { role: 'system', content: `${MACHINE_GUIDE}\n\n${example}` };
  /** One call: the system prompt and one message; its cost counted, its reply returned. */
  const call = async (kind: string, content: string, images?: string[]) => {
    if (run.cost >= run.cap) throw new Error(`The run has spent its cap ($${run.cap.toFixed(2)}).`);
    const t0 = Date.now(), r = await o.client.chat({ model: o.model, messages: [system, { role: 'user', content, ...(images && { images }) }] });
    const round = { kind, cost: r.cost ?? 0, seconds: (Date.now() - t0) / 1000, findings: -1 };
    run.cost += round.cost; run.rounds.push(round);
    await log(`${kind}: $${round.cost.toFixed(2)}, ${Math.round(round.seconds)} s, ${r.content.length} characters`);
    return { text: r.content, round };
  };
  const store = async (v: MachineVersion) => { machine = { ...machine, versions: machine.versions.map(x => (x.id === v.id ? v : x)), ...(v.parts.length && { current: v.id }) }; await writeMachine(machine); };

  try {
    if (o.stage === 'truth') {
      // The model alone, written again for the proposals as they stand (its tests failed).
      await phase('truth');
      const context = draft.board ? scenesContext(await (await import('../storyboard-store.ts')).readStoryboard(draft.board), draft.scenes ?? []) : '';
      let { text } = await call('truth', truthOnlyPrompt(draft.request ?? '', context, draft.proposals ?? []));
      let found = blocksOf(text), raw = found.blocks.find(b => b.truth) as { truth?: Record<string, unknown>; inputs?: unknown } | undefined;
      if (!raw?.truth) throw new Error(`The reply has no truth. ${found.problems.join(' ')}`);
      let truth = truthOf(raw.truth);
      for (let i = 0; truth.problems.length && i < TRUTH_REPAIRS; i++) {
        await log(`the model fails ${truth.problems.length}: ${truth.problems.slice(0, 4).join(' · ')}`);
        ({ text } = await call('truth repair', `The model as it is:\n\`\`\`json\n${JSON.stringify(raw.truth)}\n\`\`\`\n${truthRepairPrompt(truth.problems)}`));
        found = blocksOf(text);
        const again = found.blocks.find(b => b.truth) as { truth?: Record<string, unknown> } | undefined;
        if (!again?.truth) continue;
        const next = truthOf(again.truth);
        if (next.problems.length > truth.problems.length) { await log(`truth repair: it fails ${next.problems.length}, more than before; keeping the one before`); continue; }
        raw.truth = again.truth; truth = next;
      }
      await store({ ...draft, truth: { model: truth.model, sources: {}, tests: truth.tests, ...((raw.inputs ?? draft.truth.inputs) !== undefined && { inputs: (raw.inputs ?? draft.truth.inputs) as MachineVersion['truth']['inputs'] }) }, problems: truth.problems, cost: (draft.cost ?? 0) + run.cost });
      await log(truth.problems.length ? `the model still fails ${truth.problems.length}: ${truth.problems.slice(0, 3).join(' · ')}` : 'the model passes its tests');
      await phase('choosing');
    } else if (o.stage === 'invent') {
      // The model of what happens, and three machines for it.
      await phase('truth');
      let context = '';
      if (draft.board) {
        const { readStoryboard } = await import('../storyboard-store.ts');
        context = scenesContext(await readStoryboard(draft.board), draft.scenes ?? []);
      }
      let { text } = await call('invent', inventPrompt(draft.request ?? '', context));
      let found = blocksOf(text), raw = found.blocks.find(b => b.truth || b.proposals) as { truth?: Record<string, unknown>; inputs?: unknown; proposals?: MachineProposal[] } | undefined;
      if (!raw?.proposals?.length) throw new Error(`The reply has no proposals. ${found.problems.join(' ')}`);
      let truth = truthOf(raw.truth ?? {});
      // A model that fails its tests goes back; a reply that fails more of them than the one before is not taken.
      for (let i = 0; truth.problems.length && i < TRUTH_REPAIRS; i++) {
        await log(`the model fails ${truth.problems.length}: ${truth.problems.slice(0, 4).join(' · ')}`);
        ({ text } = await call('truth repair', `The model as it is:\n\`\`\`json\n${JSON.stringify(raw.truth)}\n\`\`\`\n${truthRepairPrompt(truth.problems)}`));
        found = blocksOf(text);
        const again = found.blocks.find(b => b.truth) as { truth?: Record<string, unknown> } | undefined;
        if (!again?.truth) { await log(`truth repair: no truth block${found.problems.length ? ` (${found.problems[0]})` : ''}`); continue; }
        const next = truthOf(again.truth);
        if (next.problems.length > truth.problems.length) { await log(`truth repair: it fails ${next.problems.length}, more than before; keeping the one before`); continue; }
        raw.truth = again.truth; truth = next;
      }
      const v: MachineVersion = { ...draft, truth: { model: truth.model, sources: {}, tests: truth.tests, ...(raw.inputs !== undefined && { inputs: raw.inputs as MachineVersion['truth']['inputs'] }) }, proposals: raw.proposals.slice(0, 3), problems: truth.problems, engine: o.engine, model: o.model, cost: run.cost };
      await store(v);
      if (truth.problems.length) await log(`the model still fails ${truth.problems.length} checks: ${truth.problems.slice(0, 3).join(' · ')}`);
      await log(`proposed: ${v.proposals!.map(p => p.name).join(' · ')}`);
      await phase('choosing');
    } else {
      // The machine picked (or the next version of a built one), checked until it passes.
      let v: MachineVersion, proposal: MachineProposal;
      if (o.note) {
        const from = machine.versions.find(x => x.id === machine.current) ?? draft;
        const id = `v${Math.max(...machine.versions.map(x => Number(x.id.slice(1)) || 0)) + 1}`;
        proposal = from.proposals?.find(p => p.id === from.picked) ?? { id: 'machine', name: machine.name, silhouette: from.explains, maps: from.maps };
        await phase('parts');
        const { text } = await call('revise', revisePrompt(from, o.note));
        const patch = blocksOf(text).blocks.find(b => b.set || b.add || b.remove || b.params || b.maps);
        if (!patch) throw new Error('The reply has no patch.');
        const applied = applyPatch({ ...from, id, at: Date.now(), from: from.id, note: o.note, audit: undefined, sheets: undefined }, patch as never);
        v = applied.version;
        machine = { ...machine, versions: [...machine.versions, v] };
        run.version = id;
      } else {
        proposal = draft.proposals?.find(p => p.id === draft.picked) ?? draft.proposals?.[0] as MachineProposal;
        if (!proposal) throw new Error('There is no proposal to build: run invent first, and pick one.');
        await phase('parts');
        const { text } = await call('build', buildPrompt(draft, proposal, draft.truth.inputs));
        const found = blocksOf(text), raw = found.blocks.find(b => Array.isArray(b.parts)) as Partial<MachineVersion> | undefined;
        if (!raw) throw new Error(`The reply has no machine. ${found.problems.join(' ')}`);
        v = { ...draft, explains: raw.explains ?? draft.explains, params: { lit: '', explode: 0, ...(raw.params ?? {}) }, ports: raw.ports ?? {}, parts: raw.parts!, ...(raw.enclosure && { enclosure: raw.enclosure }), ...(raw.displays && { displays: raw.displays }), maps: raw.maps ?? proposal.maps };
        machine.name = proposal.name;
      }
      // Checks, repairs and looks, until it passes or the rounds run out.
      let report: AuditReport | undefined, warnings: string[] = [], looks = 0, repairs = 0;
      // The last version that passed every check: kept when later rounds (a look's changes and their repairs) end worse.
      let passed: { v: MachineVersion; report: AuditReport } | undefined;
      const dirV = path.join(dir, v.id);
      await mkdir(dirV, { recursive: true });
      const current = () => JSON.stringify({ explains: v.explains, params: v.params, ports: v.ports, parts: v.parts, enclosure: v.enclosure, displays: v.displays, maps: v.maps });
      for (;;) {
        await phase('audit');
        warnings = warningsOf(v, kit);
        report = auditMachine(v, { props: { open: 1 } });
        const n = report.findings.length + warnings.length;
        run.left = Object.fromEntries([...report.findings.reduce((m, f) => m.set(f.check, (m.get(f.check) ?? 0) + 1), new Map<string, number>()), ...(warnings.length ? [['scene graph', warnings.length] as [string, number]] : [])]);
        if (run.rounds.length) run.rounds[run.rounds.length - 1].findings = n;
        await log(`checked: ${report.parts} parts; ${n ? Object.entries(run.left).map(([k, c]) => `${c} ${k}`).join(', ') : 'it passes'}`);
        if (!n) passed = { v, report };
        if (run.cost >= run.cap) { await log('the cap is reached: stopping here'); break; }
        if (n && repairs < REPAIRS) {
          repairs++;
          const { text } = await call(`repair ${repairs}`, `The machine as it is now:\n\`\`\`json\n${current()}\n\`\`\`\n${repairPrompt(report.findings, warnings)}`);
          const found = blocksOf(text), patch = found.blocks.find(b => b.set || b.add || b.remove);
          if (!patch) { await log(`repair ${repairs}: no patch in the reply`); continue; }
          const applied = applyPatch(v, patch as never);
          v = applied.version;
          if (applied.problems.length) await log(`repair ${repairs}: ${applied.problems.join(' ')}`);
          continue;
        }
        if (n || !o.visual || looks >= LOOKS) break;
        // It passes the checks: look at it.
        looks++;
        await phase('look');
        const pic = await draw.review(v, kit, path.join(dirV, `review-${looks}.jpg`));
        v = { ...v, sheets: { ...v.sheets, review: path.relative(ROOT, path.join(dirV, `review-${looks}.jpg`)) } };
        const { text } = await call(`look ${looks}`, `The machine as it is now:\n\`\`\`json\n${current()}\n\`\`\`\n${lookPrompt(proposal, pic.views)}`, [pic.image]);
        const found = blocksOf(text);
        if (found.good) { await log(`look ${looks}: it reads well`); break; }
        const patch = found.blocks.find(b => b.set || b.add || b.remove);
        if (!patch) { await log(`look ${looks}: no patch and not GOOD`); break; }
        v = applyPatch(v, patch as never).version;
      }
      if (passed && (report?.findings.length || warnings.length)) {
        await log('the last rounds did not pass: keeping the last version that did');
        v = passed.v; report = passed.report; warnings = []; run.left = {};
      }
      v = { ...v, audit: report, engine: o.engine, model: o.model, cost: (v.cost ?? 0) + run.cost };
      if (o.visual) {
        await phase('skins');
        // The final version drawn plainly, as it was saved, then in a few looks.
        await draw.review(v, kit, path.join(dirV, 'review.jpg'));
        v.sheets = { ...v.sheets, review: path.relative(ROOT, path.join(dirV, 'review.jpg')) };
        await draw.skins(v, kit, path.join(dirV, 'skins.jpg'));
        v.sheets = { ...v.sheets, skins: path.relative(ROOT, path.join(dirV, 'skins.jpg')) };
      }
      await store(v);
      await log(`saved ${v.id}: ${v.parts.length} parts, ${report?.ok && !warnings.length ? 'passes every check' : `${report?.findings.length ?? 0} findings and ${warnings.length} warnings left`}, $${run.cost.toFixed(2)}`);
      await phase('done');
    }
  } catch (e) {
    run.error = (e as Error).message;
    await log(`failed: ${run.error}`);
    await phase('failed');
  } finally {
    run.finished = Date.now();
    await save();
    if (o.visual && !o.draw) await import('../sg/frames.ts').then(f => f.closeFrames()).catch(() => undefined);
  }
  return run;
}

// The command line: run it as a process of its own.
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const args = process.argv.slice(2), opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  const [id, stage] = args;
  if (!id || (stage !== 'invent' && stage !== 'build' && stage !== 'truth')) { console.log('Usage: run.ts <machine> invent|truth|build [--note "…"] [--engine claude] [--model …] [--effort …] [--cap 8]'); process.exit(1); }
  const engine = opt('engine') ?? 'claude', model = opt('model') ?? 'claude-opus-5-5', effort = opt('effort');
  const { enableDetachedMonitor } = await import('../dev-monitor.ts');
  const { API_LOG } = await import('../api-process.ts');
  enableDetachedMonitor({ source: `Machine · ${id} · ${stage}` });
  const client = await clientFor(engine, effort);
  const r = await runMachine({ id, stage, note: opt('note'), engine, model, ...(effort && { effort }), cap: Number(opt('cap') ?? RUN_CAP), client, visual: true,
    log: line => { console.log(line); appendFile(API_LOG, `${new Date().toLocaleTimeString()} [machine ${id}] ${line}\n`).catch(() => undefined); } });
  process.exit(r.phase === 'failed' ? 1 : 0);
}
