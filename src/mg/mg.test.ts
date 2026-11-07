import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATIC_KIT } from '../storyboard/animatic.ts';
import { evaluate, progress } from './evaluate.ts';
import { KIT_DEFS } from './kit.ts';
import { layout, solveTiming } from './time.ts';
import { moveClips, moveFrames, peakOf } from './moves.ts';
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

test('keys on a channel of the component: a curve through its values, and only numbers', () => {
  const s = seq([clip({ id: 'tilt', verb: 'keys', channel: 'k', keys: [[0, 0], [.5, 8, 'eout'], [1, 5, 'eio']], start: { at: 1 }, length: 2 })]);
  const env = { timing: solveTiming(s), defs };
  assert.equal(evaluate(s, .5, env).layers[0].ch.k, 0);
  assert.equal(evaluate(s, 2, env).layers[0].ch.k, 8);
  assert.equal(evaluate(s, 9, env).layers[0].ch.k, 5);
  const bad = seq([clip({ id: 'tilt', verb: 'keys', channel: 'k', keys: [[0, 0], [1, [1, 2] as never]], start: { at: 1 }, length: 2 })]);
  assert.throws(() => evaluate(bad, 1, { timing: solveTiming(bad), defs }), /not a number/);
  const none = seq([clip({ id: 'spin', verb: 'keys', channel: 'spin', keys: [[0, 0], [1, 1]], start: { at: 1 }, length: 2 })]);
  assert.throws(() => evaluate(none, 1, { timing: solveTiming(none), defs }), /channels \(in, k\)/);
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

test('the kit\'s tag, flow and focus find the nodes they point at, through the groups they sit in', () => {
  const s: Sequence = {
    scene: 's', length: 4, clips: [],
    instances: [
      { id: 'g', type: 'group', about: 'a group, moved and doubled', at: { x: 100, y: 50, sc: 2 } },
      { id: 'card', type: 'card', about: 'a card', at: { x: 10, y: 0 }, parent: 'g' },
      { id: 'tag', type: 'tag', about: 'its name', at: { x: 400, y: 300 }, params: { text: 'card', to: 'card.top' } },
      { id: 'arrow', type: 'flow', about: 'from the tag to it', at: { x: 0, y: 0 }, params: { from: 'tag', to: 'card' } },
      { id: 'look', type: 'focus', about: 'brackets round it', at: { x: 0, y: 0 }, params: { to: 'card' } },
    ],
  };
  const f = evaluate(s, 0, { timing: solveTiming(s), defs }), by = new Map(f.layers.map(l => [l.id, l]));
  // the card's centre is at 100 + 2 × 10 = 120, 50; its top 50 px above at scale 2: y = 50 − 100 = −50
  assert.deepEqual(by.get('tag')!.params._to, [120 - 400, -50 - 300]);
  assert.deepEqual(by.get('arrow')!.params._from, [400, 300]);
  assert.deepEqual(by.get('arrow')!.params._to, [120, 50]);
  assert.deepEqual(by.get('look')!.params._rect, [20, -50, 200, 200]);
  const bad = { ...s, instances: [...s.instances.slice(0, 2), { ...s.instances[2], params: { text: 'x', to: 'nobody' } }, { ...s.instances[3], params: { to: 'card.middle', from: 'tag' } }] };
  const problems = validate(bad, defs).map(p => p.message).join(' | ');
  assert.match(problems, /"nobody", which is not another node/);
  assert.match(problems, /an anchor is one of/);
});

test('every kit component compiles in the motion kit and draws its rest without throwing', async () => {
  const { componentsSource, compileComponents } = await import('./flat.ts');
  const { KIT_CODE } = await import('./kit.ts');
  const made = compileComponents(componentsSource('const P = { ink: "#fff", ind: "#000", accent: "#f80", warn: "#f00" }; const LOOK = { r: 8 };', KIT_CODE, {}, 'cut'));
  for (const k of KIT_CODE) assert.equal(typeof made.components[k.type], 'function', k.type);
});

test('a keys clip whose first key is null moves from wherever its property is', () => {
  const s: Sequence = { ...seq([
    clip({ id: 'a', verb: 'keys', channel: 'at.x', start: { at: 0 }, length: 1, keys: [[0, 100], [1, 300]] }),
    clip({ id: 'b', verb: 'keys', channel: 'at.x', start: { at: 2 }, length: 2, keys: [[0, null], [1, 500]] }),
    clip({ id: 'c', verb: 'keys', channel: 'at.y', start: { at: 1 }, length: 2, keys: [[0, null], [1, 400]] }),
  ]) };
  assert.equal(validate(s, defs).filter(p => p.level === 'error').length, 0);
  const at = (t: number) => evaluate(s, t, { timing: solveTiming(s), defs }).layers[0].at;
  assert.equal(at(1.5).x, 300);
  assert.equal(at(3).x, 400);
  assert.equal(at(1).y, 200);   // from its rest
  assert.equal(at(2).y, 300);
});

test('a span finds its words in each of its scenes, and names only scenes it plays through', async () => {
  const { wordAtOf } = await import('./edit.ts');
  const words = (scene: string, at: number) => ({ id: 'p', scene, start: at, end: at + 2, say: 'one two', words: [{ text: 'one', start: at, end: at + .5 }, { text: 'two', start: at + 1, end: at + 1.5 }] });
  const wordAt = wordAtOf([words('a', 0), words('b', 10)]);
  assert.equal(wordAt({ part: 'p', word: 1, said: 'two', lead: 0, by: 'hand', at: 0 }), 1);
  assert.equal(wordAt({ part: 'p', scene: 'b', word: 1, said: 'two', lead: 0, by: 'hand', at: 0 }), 11);
  const s: Sequence = { ...seq([clip({ id: 'w', start: { part: 'p', scene: 'c', word: 0, said: 'one', by: 'hand', at: 0 }, length: 1 })]), scene: 'a', span: ['a', 'b'] };
  assert.match(validate(s, defs).map(p => p.message).join(' '), /does not play through/);
  assert.match(validate({ ...s, clips: [], span: ['b', 'a'] }, defs).map(p => p.message).join(' '), /the first its scene/);
});

test('a 3D still started from a frozen take keeps its world: its nodes put in place by id or added, their channels held, its camera unless one is given', async () => {
  const { stillSequence } = await import('../../tools/motion/still3d.ts');
  const hold = (target: string, channel: string, v: number) => ({ id: `${target}-${channel}`, target, verb: 'drive', channel, from: v, to: v, start: { at: 0 }, length: .05 }) as Clip;
  const base: Sequence = { scene: 'maze', length: 1, dim: '3d', look: { tune: { edge: 0 } }, instances: [
    { id: 'camera', type: 'camera', about: 'the take\'s camera', at: { x: 0, y: 0 }, params: { view3d: [0, 40, 40, 0, 0, 0, 28] } },
    { id: 'die', type: 'die', about: 'the silicon', at: { x: 0, y: 49, z: 0, sc: .24 }, params: { gap: 22 } },
    { id: 'gate', type: 'gate', about: 'one switch', at: { x: -25, y: 3.4, z: 25 }, params: {}, parent: 'die' }],
    clips: [hold('die', 'open', 1), hold('die', 'pat', 0)] };
  const seq = stillSequence({ scene: 'maze', title: 'core 1', nodes: [{ id: 'die', type: 'die', at: { x: 0 }, params: { avs: [5] }, ch: { pat: 2 } }, { id: 'note', type: 'text', at: { x: 80, y: 60 } }] }, base);
  const die = seq.instances.find(n => n.id === 'die')!;
  assert.deepEqual(die.params, { gap: 22, avs: [5] });
  assert.equal(die.at.y, 49);
  assert.deepEqual(seq.clips.filter(c => c.target === 'die').map(c => [c.channel, c.to]).sort(), [['open', 1], ['pat', 2]]);
  assert.equal(seq.instances.find(n => n.id === 'gate')!.parent, 'die');
  assert.ok(seq.instances.some(n => n.id === 'note'));
  assert.deepEqual(seq.instances.find(n => n.id === 'camera')!.params, { view3d: [0, 40, 40, 0, 0, 0, 28] });
  assert.deepEqual(seq.look, { tune: { edge: 0 } });
  const framed = stillSequence({ scene: 'maze', title: 'wide', camera: { orbit: [0, 50, 0, 0, 52, 57, 28] }, nodes: [] }, base);
  assert.deepEqual(framed.instances.find(n => n.id === 'camera')!.params, { orbit: [0, 50, 0, 0, 52, 57, 28] });
  assert.throws(() => stillSequence({ scene: 'maze', title: 'bare', nodes: [{ id: 'x', type: 'text', at: { x: 0 } }] }), /camera/);
});

const bot: ComponentDef = {
  type: 'bot', about: '', size: [100, 100],
  channels: { in: { kind: 'progress', default: 1, about: '' }, headBob: { kind: 'number', default: 0, about: '' }, mouthRound: { kind: 'number', default: 0, about: '' } },
  moves: {
    nod: { about: 'a dip of the head', length: .5, keys: { headBob: [[0, 0], [.4, 2, 'eout'], [1, 0, 'eio']], gone: [[0, 0], [1, 1]] } },
    talk: { about: 'mouth cycling', length: .25, loop: true, keys: { mouthRound: [[0, 0], [.5, 1], [1, 0]] } },
    reach: { about: 'the hand to a place', length: .5, absolute: ['headBob'], keys: { headBob: [[0, 20], [1, 0, 'eout']] } },
  },
};

test('a move is placed as keys clips of one moment, counted from where each channel is and scaled', () => {
  const clips = moveClips('gb', bot, 'nod', { start: { at: 2 }, amount: 1.5, base: { headBob: 1 } });
  // only the channels the component has
  assert.equal(clips.length, 1);
  assert.deepEqual(clips[0], { id: 'gb-nod-headBob', target: 'gb', verb: 'keys', channel: 'headBob', start: { at: 2 }, length: .5, moment: 'gb-nod', by: 'hand', keys: [[0, 1], [.4, 4, 'eout'], [1, 1, 'eio']] });
  assert.throws(() => moveClips('gb', bot, 'wave', { start: { at: 0 } }), /no move "wave": it has nod, talk, reach/);
  // an absolute channel goes where its keys say, wherever it was
  assert.deepEqual(moveClips('gb', bot, 'reach', { start: { at: 0 }, base: { headBob: 5 } })[0].keys, [[0, 20], [1, 0, 'eout']]);
});

test('a looping move repeats whole cycles over a longer clip; any other plays slower', () => {
  const [talk] = moveClips('gb', bot, 'talk', { start: { at: 0 }, length: .75 });
  assert.deepEqual(talk.keys, [[0, 0], [.1667, 1], [.3333, 0], [.5, 1], [.6667, 0], [.8333, 1], [1, 0]]);
  const [nod] = moveClips('gb', bot, 'nod', { start: { at: 0 }, length: 1 });
  assert.deepEqual(nod.keys?.map(k => k[0]), [0, .4, 1]);
});

test('a move plays on its own from rest, frame by frame, and its still is where it is furthest out', () => {
  const frames = moveFrames(bot, 'nod');
  assert.equal(frames.length, 16);
  assert.equal(frames[0].ch.headBob, 0);
  assert.equal(frames[6].ch.headBob, 2);
  assert.equal(frames[15].ch.headBob, 0);
  assert.equal(frames[3].ch.in, 1);
  assert.equal(peakOf(frames), 6);
  assert.deepEqual(moveFrames(bot, 'wave'), []);
});
