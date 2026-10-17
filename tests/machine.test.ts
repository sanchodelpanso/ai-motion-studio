// Machines (docs/machine-plan.md): the format compiles to a scene graph prefab whose parts sort for each frame's
// camera, lit by name, marks hidden with their face, words laid in it, exploded along their ways out, the enclosure
// over the parts; the audit passes the token engine from every angle it sweeps and catches what it is for: a part on
// nothing, a part floating, two parts passing into each other, a map row naming no part, a budget overrun.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { auditMachine } from '../src/machine/audit.ts';
import { compileMachine } from '../src/machine/compile.ts';
import { currentMachine, type Machine, type MachineVersion, type Part } from '../src/machine/types.ts';

const block = (id: string, at: number[], on: string, extra: Partial<Part> = {}): Part => ({ id, group: 'structure', tone: 'mid', on, at, shape: { kind: 'box', w: 40, d: 40, h: 40 }, ...extra });
const small = (parts: Part[], o: Partial<MachineVersion> = {}): MachineVersion => ({
  id: 'v1', at: 1, explains: 'a test', maps: [], params: {}, ports: {}, parts,
  truth: { model: { init: {}, step: 'function step(s) { return s; }' }, sources: {}, tests: [] }, ...o,
});
// Thirty parts in a row on a slab: within the budget, each touching the slab and none another.
const row = (extra: Part[] = []): Part[] => [block('slab', [0, 0, 0], 'ground', { group: 'base', tone: 'lo', shape: { kind: 'box', w: 3200, d: 60, h: 10 } }), ...Array.from({ length: 29 }, (_, i) => block(`b${i}`, [i * 100 - 1400, 0, 10], 'slab')), ...extra];

test('a machine compiles to a sorted group of parts, lit by name, with marks and words on their faces', () => {
  const v = small([
    block('base', [0, 0, 0], 'ground', { group: 'base', tone: 'lo', pieces: [
      { id: 'dial', group: 'controls', face: '+y', at: [0, 21, 20], shape: { kind: 'ellipse', r: 5 }, style: { fill: 'ink' } },
      { id: 'name', group: 'controls', face: '+x', at: [21, 0, 20], shape: { kind: 'text', text: 'GPT', size: 12 }, style: { fill: 'ink' } },
    ] }),
    block('arm', [0, 0, 40], 'base', { tone: "=m.on ? 'hi' : 'mid'", litAs: 'arms', explode: [0, 0, 100] }),
  ], { params: { name: 'GPT' }, enclosure: [block('lid', [0, 0, 0], 'ground', { shape: { kind: 'box', w: 60, d: 60, h: 90 } })] });
  const prefab = compileMachine(v), [engine, lid] = prefab.children, parts = engine.children![0];
  assert.equal(parts.sort, true);
  assert.deepEqual(parts.children!.map(c => [c.id, c.on]), [['base', undefined], ['arm', 'base']]);
  assert.equal(parts.children![0].material, "=lit=='base' ? 'tone:lit' : 'tone:lo'");
  assert.equal(parts.children![1].material, "=lit=='arms' ? 'tone:lit' : 'tone:' + (m.on ? 'hi' : 'mid')");
  assert.deepEqual(parts.children![1].at, [0, 0, '(40) + ((100)*eio(clamp(explode)))']);
  const [dial, name] = parts.children![0].children!;
  assert.deepEqual([dial.facing, dial.lay], [[0, 1, 0], undefined]);
  assert.deepEqual([name.facing, name.lay], [[1, 0, 0], [0, -1, 0]]);
  assert.equal(lid.id, 'enclosure');
  assert.deepEqual(prefab.params, { lit: '', explode: 0, name: 'GPT' });
});

test('the audit passes the token engine from every angle it sweeps, at rest and at the end of each truth test', () => {
  const machine = JSON.parse(readFileSync(new URL('../library/machines/token-engine.json', import.meta.url), 'utf8')) as Machine;
  const r = auditMachine(currentMachine(machine), { props: { open: 1 } });
  assert.deepEqual(r.findings, []);
  assert.ok(r.ok && r.views === 24 && r.moments.length === 1 + currentMachine(machine).truth.tests.length);
  assert.ok(r.parts >= 30 && r.parts <= 60, `${r.parts} parts`);
});

test('the audit catches a part on nothing, a part floating, two passing into each other, a map row naming nothing', () => {
  assert.deepEqual(auditMachine(small(row()), { views: [] }).findings, [], 'the row itself is sound');
  const kinds = (parts: Part[], o: Partial<MachineVersion> = {}) => auditMachine(small(parts, o), { views: [] }).findings.map(f => `${f.check}: ${(f.parts ?? []).join(' ')}`);
  assert.deepEqual(kinds(row([block('loose', [2000, 400, 0], '')])), ['mounts: loose']);
  assert.deepEqual(kinds(row([block('float', [1500, 0, 90], 'slab')])), ['mounts: float slab']);
  assert.deepEqual(kinds(row([block('into', [20, 0, 10], 'slab')])), ['overlap: b14 into']);
  assert.deepEqual(kinds(row([block('into', [20, 0, 10], 'slab', { through: ['b14'] })])), [], 'unless it passes through by design');
  assert.deepEqual(kinds(row(), { maps: [{ concept: 'a key', part: 'lock', how: 'turns' }] }), ['maps: lock']);
  assert.deepEqual(kinds(row([block('meant', [1600, 0, 10], 'slab', { means: 'something' })])), ['maps: meant']);
  assert.match(auditMachine(small(row().slice(0, 5)), { views: [] }).findings[0].detail, /5 parts; a machine has 30–60/);
});
