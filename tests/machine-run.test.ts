// The machine authoring run (tools/machine/run.ts) with a model that answers from a script: invent writes the model
// and three proposals, sends a model that fails its tests back once, and waits for a pick; build writes the machine
// picked, repairs what the audit finds with a patch, and saves it once it passes; a note makes the next version from a
// patch. Patches replace, add and remove parts and pieces, and say what they name that is not there.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { ChatClient, ChatRequest } from '../src/agents/ollama.ts';
import type { Machine, MachineVersion, Part } from '../src/machine/types.ts';

const tmp = await mkdtemp(path.join(os.tmpdir(), 'machine-run-'));
process.env.CS_MOTION_MACHINES = path.join(tmp, 'machines');
process.env.CS_MOTION_MACHINE_RUNS = path.join(tmp, 'runs');
const { runMachine, readMachine, writeMachine } = await import('../tools/machine/run.ts');
const { applyPatch } = await import('../tools/machine/prompts.ts');
const { mkdir } = await import('node:fs/promises');
await mkdir(process.env.CS_MOTION_MACHINES, { recursive: true });

/** A model that answers each call with the next reply, and keeps what it was asked. */
const scripted = (replies: string[]) => {
  const asked: ChatRequest[] = [];
  const client: ChatClient = { chat: async req => { asked.push(req); const content = replies.shift() ?? 'GOOD'; return { content, cost: 0.1, evalCount: 1, evalSeconds: 1, loadSeconds: 0, totalSeconds: 1 }; } };
  return { client, asked };
};
const block = (v: unknown) => `Here it is.\n\`\`\`json\n${JSON.stringify(v)}\n\`\`\`\n`;
const truth = (expect: number) => ({ init: { count: 0 }, held: ['count'], step: 'function step(s, ev) { for (const e of ev) if (e.name === "add") s.count += 1; return s; }', tests: [{ name: 'adds', drive: [[0, 'add'], [0.5, 'add']], duration: 1, expect: [{ t: 0.9, v: 'count', value: expect }] }] });
const proposals = ['abacus', 'counter', 'tally'].map(id => ({ id, name: `A ${id}`, silhouette: 'It counts.', maps: [{ concept: 'a count', part: 'bead', how: 'one bead a count' }] }));
const draft = async (id: string, extra: Partial<MachineVersion> = {}) => {
  const v: MachineVersion = { id: 'v1', at: 1, explains: 'counting', request: 'how counting works', maps: [], params: {}, ports: {}, parts: [], truth: { model: { init: {}, step: '' }, sources: {}, tests: [] }, ...extra };
  await writeMachine({ id, name: id, at: 1, versions: [v] });
};
const block40 = (id: string, at: number[], on: string, extra: Partial<Part> = {}): Part => ({ id, group: 'structure', tone: 'mid', on, at, shape: { kind: 'box', w: 40, d: 40, h: 40 }, ...extra });
/** Thirty parts in a row on a slab, the bead among them: a machine the audit passes (the first block lifted: one it does not). */
const machine = (lift = 0) => ({ explains: 'An abacus.', params: { open: 0 }, ports: { top: [0, 0, 60] }, maps: [{ concept: 'a count', part: 'bead', how: 'one bead a count' }], parts: [
  block40('slab', [0, 0, 0], 'ground', { group: 'base', tone: 'lo', shape: { kind: 'box', w: 3200, d: 60, h: 10 } }),
  block40('bead', [0, 0, 10], 'slab', { group: 'subject', means: 'a count', tone: "=m.count > 0 ? 'lit' : 'hi'" }),
  ...Array.from({ length: 28 }, (_, i) => block40(`b${i}`, [i * 100 - 1450, 0, i ? 10 : 10 + lift], 'slab')),
] });
const opts = (id: string, stage: 'invent' | 'build', client: ChatClient, note?: string) => ({ id, stage, client, engine: 'claude', model: 'test', cap: 5, visual: false, ...(note && { note }) });

test('invent writes the model and three proposals, sends a failing model back once, and waits for a pick', async () => {
  await draft('counting');
  const { client, asked } = scripted([block({ truth: truth(3), inputs: { add: { means: 'one more' } }, proposals }), block({ truth: truth(2) })]);
  const run = await runMachine(opts('counting', 'invent', client));
  assert.equal(run.phase, 'choosing', run.error ?? '');
  assert.equal(asked.length, 2, 'the failing model went back once');
  assert.match(asked[1].messages[1].content, /adds: count at 0.9 s is 2, not 3/);
  assert.equal(asked[0].messages[0].role, 'system');
  assert.match(asked[0].messages[0].content, /You build machines for explainer videos/);
  const v = (await readMachine('counting')).versions[0];
  assert.deepEqual(v.proposals!.map(p => p.id), ['abacus', 'counter', 'tally']);
  assert.equal(v.truth.tests[0].expect[0].value, 2);
  assert.deepEqual(v.truth.inputs, { add: { means: 'one more' } });
  assert.ok(Math.abs(run.cost - 0.2) < 1e-9 && run.rounds.length === 2);
});

test('build writes the machine picked, repairs what the audit finds, and saves it when it passes', async () => {
  await draft('abacus', { truth: { model: { init: { count: 0 }, held: ['count'], step: truth(2).step }, sources: {}, tests: truth(2).tests as never }, proposals, picked: 'abacus' });
  // First a block floats above the slab; the repair sets it down.
  const fixed = machine().parts.find(p => p.id === 'b0')!;
  const { client, asked } = scripted([block(machine(80)), block({ set: [fixed] })]);
  const run = await runMachine(opts('abacus', 'build', client));
  assert.equal(run.phase, 'done', run.error ?? '');
  assert.match(asked[1].messages[1].content, /mounts \(b0, slab\): it does not touch slab/);
  const m = await readMachine('abacus'), v = m.versions[0];
  assert.equal(m.current, 'v1');
  assert.equal(m.name, 'A abacus');
  assert.equal(v.parts.length, 30);
  assert.ok(v.audit?.ok, JSON.stringify(v.audit?.findings));
  assert.deepEqual(v.params, { lit: '', explode: 0, open: 0 });
});

test('a look whose changes leave it failing is undone: the last version that passed is kept', async () => {
  await draft('abacus2', { truth: { model: { init: { count: 0 }, held: ['count'], step: truth(2).step }, sources: {}, tests: truth(2).tests as never }, proposals, picked: 'abacus' });
  // It passes; the look lifts a block off the slab, and every repair after it lifts it again.
  const lifted = block({ set: [machine(80).parts.find(p => p.id === 'b0')!] });
  const { client, asked } = scripted([block(machine()), lifted, lifted, lifted, lifted, lifted]);
  const drawn: string[] = [];
  const draw = { review: async (_v: MachineVersion, _k: unknown, file: string) => { drawn.push(path.basename(file)); return { image: 'x', views: ['1: at rest'] }; }, skins: async (_v: MachineVersion, _k: unknown, file: string) => { drawn.push(path.basename(file)); } };
  const run = await runMachine({ ...opts('abacus2', 'build', client), visual: true, draw: draw as never });
  assert.equal(run.phase, 'done', run.error ?? '');
  assert.deepEqual(asked.map(r => /drawn plainly/.test(r.messages[1].content) ? 'look' : /checks found/.test(r.messages[1].content) ? 'repair' : 'build'), ['build', 'look', 'repair', 'repair', 'repair', 'repair']);
  assert.ok(run.tail.some(l => /keeping the last version that did/.test(l)));
  const v = (await readMachine('abacus2')).versions[0];
  assert.ok(v.audit?.ok, 'the version kept passes');
  assert.equal(v.parts.find(p => p.id === 'b0')!.at![2], 10, 'with the block on the slab');
  assert.deepEqual(drawn, ['review-1.jpg', 'review.jpg', 'skins.jpg']);
});

test('a note makes the next version from a patch, the one before kept as it was', async () => {
  const before = await readMachine('abacus');
  const { client } = scripted([block({ add: [{ part: block40('b28', [1450, 0, 10], 'slab') }] })]);
  const run = await runMachine(opts('abacus', 'build', client, 'one more bead at the end'));
  assert.equal(run.phase, 'done', run.error ?? '');
  const m = await readMachine('abacus');
  assert.deepEqual(m.versions.map(v => [v.id, v.parts.length, v.from, v.note]), [['v1', 30, undefined, undefined], ['v2', 31, 'v1', 'one more bead at the end']]);
  assert.equal(m.current, 'v2');
  assert.deepEqual(m.versions[0], before.versions[0]);
});

test('a patch replaces, adds and removes parts and pieces, and names what it cannot find', () => {
  const v = { ...machine(), parts: [{ ...block40('a', [0, 0, 0], 'ground'), pieces: [{ id: 'mark', group: 'controls', face: '+y' } as Part] }, block40('b', [100, 0, 0], 'ground')] } as unknown as MachineVersion;
  const { version, problems } = applyPatch(v, { set: [block40('b', [200, 0, 0], 'ground')], add: [{ under: 'a', part: { id: 'dot', group: 'controls' } as Part }, { part: block40('c', [300, 0, 0], 'ground') }], remove: ['mark', 'ghost'] });
  assert.deepEqual(version.parts.map(p => [p.id, p.at?.[0], (p.pieces ?? []).map(x => x.id)]), [['a', 0, ['dot']], ['b', 200, []], ['c', 300, []]]);
  assert.deepEqual(problems, ['The patch removes "ghost", which is not a part or piece.']);
});

test('the run’s state is kept beside it, for the page', async () => {
  const state = JSON.parse(await readFile(path.join(tmp, 'runs', 'abacus', 'run.json'), 'utf8'));
  assert.equal(state.phase, 'done');
  assert.ok(state.tail.some((l: string) => /saved v2/.test(l)));
  await writeFile(path.join(tmp, 'done'), '');
});
