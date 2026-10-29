import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATIC_KIT } from '../storyboard/animatic.ts';
import { evaluate, progress } from './evaluate.ts';
import { KIT_DEFS } from './kit.ts';
import { layout, solveTiming } from './time.ts';
import { validate } from './validate.ts';
import type { Clip, ComponentDef, Sequence } from './types.ts';

const clip = (c: Partial<Clip> & Pick<Clip, 'id' | 'start' | 'length'>): Clip => ({ target: 'card', verb: 'drive', channel: 'k', by: 'model', ...c });
const seq = (clips: Clip[]): Sequence => ({ scene: 's', length: 10, instances: [{ id: 'card', type: 'card', about: 'a card', at: { x: 100, y: 200 } }], clips });
const defs: Record<string, ComponentDef> = {
  ...KIT_DEFS,
  card: { type: 'card', about: '', size: [100, 100], channels: { in: { kind: 'progress', default: 1, about: '' }, k: { kind: 'progress', default: 0, about: '' } } },
};

test('the layout places clips at seconds, after and with others, to the millisecond', () => {
  const laid = layout(seq([
    clip({ id: 'a', start: { at: 1.3 }, length: .5 }),
    clip({ id: 'b', start: { with: 'a', offset: .6 }, length: 1.2 }),
    clip({ id: 'c', start: { after: 'b', gap: .1 }, length: .3 }),
    clip({ id: 'w', start: { part: 'p', word: 2, said: 'x', by: 'hand', at: 25.1 }, length: .85 }),
  ]));
  assert.deepEqual(laid.get('b'), [1.9, 3.1]);
  assert.deepEqual(laid.get('c'), [3.2, 3.5]);
  assert.deepEqual(laid.get('w'), [25.1, 25.95]);
  assert.throws(() => layout(seq([clip({ id: 'a', start: { after: 'b' }, length: 1 }), clip({ id: 'b', start: { with: 'a' }, length: 1 })])), /timed from itself/);
  assert.throws(() => layout(seq([clip({ id: 'a', start: { after: 'nope' }, length: 1 })])), /not a clip/);
});

test('a moment lands on its word and its clips move and stretch together', () => {
  const s = seq([
    clip({ id: 'a', start: { part: 'p', word: 0, said: 'x', by: 'hand', at: 2 }, length: 1, moment: 'm' }),
    clip({ id: 'b', start: { with: 'a', offset: .5 }, length: 1, moment: 'm' }),
  ]);
  // (a scene that ends soon after, so no still stretch follows that the solver would lengthen it into)
  const t = solveTiming(s, { duration: 6, wordAt: () => 4 });
  assert.deepEqual(t.solved.get('a'), [4, 5]);
  assert.deepEqual(t.solved.get('b'), [4.5, 5.5]);
  assert.deepEqual(solveTiming(s).solved.get('b'), [2.5, 3.5]);
});

test("a moved clip's progress is the kit's seg under its sync table, to the last bit", () => {
  const kit = new Function(`${ANIMATIC_KIT}\n__sync = new Map([['11000,12000', [10.258, 11.858]]]); return (s) => { __now = s; return seg(s, 11, 12); };`)() as (s: number) => number;
  for (let t = 9.9; t < 12.4; t += .0137) assert.equal(progress([11, 12], [10.258, 11.858], t), kit(t));
  const plain = new Function(`${ANIMATIC_KIT}\nreturn (s) => seg(s, 3.6, 4.3);`)() as (s: number) => number;
  for (let t = 3.5; t < 4.4; t += .0137) assert.equal(progress([3.6, 4.3], [3.6, 4.3], t), plain(t));
});

test('a channel holds its value between clips, an entrance starts from nothing, and a later clip starts where the last left it', () => {
  const s = seq([
    clip({ id: 'in', verb: 'enter', start: { at: 1 }, length: 1 }),
    clip({ id: 'up', start: { at: 2 }, length: 1, to: .5 }),
    clip({ id: 'more', start: { at: 4 }, length: 1 }),
    clip({ id: 'x', verb: 'keys', channel: 'at.x', keys: [[0, 100], [1, 300, 'eio']], start: { at: 1 }, length: 2 }),
    { id: 'cam', target: 'camera', verb: 'keys', channel: 'view', keys: [[0, [800, 450, 1]], [1, [900, 450, 2]]], start: { at: 0 }, length: 2, by: 'model' },
  ]);
  const env = { timing: solveTiming(s), defs };
  const at = (t: number) => evaluate(s, t, env);
  assert.equal(at(.5).layers[0].ch.in, 0);
  assert.equal(at(1.5).layers[0].ch.in, .5);
  assert.equal(at(3.5).layers[0].ch.k, .5);
  assert.equal(at(4.5).layers[0].ch.k, .75);
  assert.equal(at(2).layers[0].at.x, 200);
  assert.deepEqual(at(1).view, [850, 450, 1.5]);
  assert.deepEqual(at(9).view, [900, 450, 2]);
});

test('a clip on a channel its component does not have is an error', () => {
  const s = seq([clip({ id: 'bad', channel: 'spin', start: { at: 0 }, length: 1 })]);
  assert.throws(() => evaluate(s, 0, { timing: solveTiming(s), defs }), /does not have/);
});

test('a variant takes its base\'s channels and params; a component made of parts gets its parts, wired and passed down', () => {
  const lib: Record<string, ComponentDef> = {
    ...defs,
    badge: { type: 'badge', about: 'a card with a label', size: [80, 40], extends: 'card', params: { text: { kind: 'text', default: '' } }, channels: { glow: { kind: 'progress', default: 0, about: '' } } },
    pair: {
      type: 'pair', about: 'two badges side by side', size: [200, 40], params: { left: { kind: 'text' } },
      channels: { in: { kind: 'progress', default: 1, about: '' }, lit: { kind: 'progress', default: 0, about: '' } },
      parts: [
        { id: 'l', type: 'badge', about: 'the left one', at: { x: -50, y: 0 }, params: { text: '=left' }, wire: { in: 'in', glow: 'lit' } },
        { id: 'r', type: 'badge', about: 'the right one', at: { x: 50, y: 0 }, params: { text: 'R' } },
      ],
    },
  };
  const s: Sequence = { scene: 's', length: 5, instances: [{ id: 'p', type: 'pair', about: 'a pair', at: { x: 0, y: 0 }, params: { left: 'L' } }],
    clips: [clip({ id: 'up', target: 'p', channel: 'lit', start: { at: 1 }, length: 2 })] };
  const f = evaluate(s, 2, { timing: solveTiming(s), defs: lib }), [l, r] = f.layers[0].children;
  assert.equal(f.layers[0].composite, true);
  assert.deepEqual([l.id, l.params.text, l.ch.glow, l.ch.k, r.params.text], ['p/l', 'L', .5, 0, 'R']);
  assert.deepEqual(l.box, [-40, -20, 80, 40]);
});

test('validation lists every problem in a graph, with no code', () => {
  const s: Sequence = { scene: 's', length: 5, instances: [
    { id: 'camera', type: 'camera', about: 'the camera', at: { x: 0, y: 0 } },
    { id: 'card', type: 'card', about: '', at: { x: 0, y: 0 } },
    { id: 'ghost', type: 'nope', about: 'a thing', at: { x: 0, y: 0 }, parent: 'missing' },
  ], clips: [
    clip({ id: 'pan', target: 'camera', verb: 'drive', channel: 'x', start: { at: 0 }, length: 1 }),
    clip({ id: 'k', start: { after: 'k' }, length: 1 }),
  ] };
  assert.deepEqual(validate(s, defs).map(p => p.where), ['node card', 'node ghost', 'node ghost', 'clip pan', 'clip pan', 'timing']);
});
