import test from 'node:test';
import assert from 'node:assert/strict';
import { SYNC } from '../storyboard/sync.ts';
import { keyOps, moveOps, spokenWords, stretchOps, wordAtOf } from './edit.ts';
import { KIT_DEFS } from './kit.ts';
import { applyOps, refused, type Op } from './ops.ts';
import { solveTiming } from './time.ts';
import type { Clip, ComponentDef, MotionPart, Sequence } from './types.ts';

const defs: Record<string, ComponentDef> = {
  ...KIT_DEFS,
  card: { type: 'card', about: '', size: [100, 100], channels: { in: { kind: 'progress', default: 1, about: '' }, k: { kind: 'progress', default: 0, about: '' } } },
};
const clip = (c: Partial<Clip> & Pick<Clip, 'id' | 'start' | 'length'>): Clip => ({ target: 'card', verb: 'drive', channel: 'k', by: 'model', ...c });
// one sentence, a word a second from 1 s: "one two three four five six seven eight"
const parts: MotionPart[] = [{ id: 'p', start: 1, end: 9, say: 'one two three four five six seven eight', words: Array.from({ length: 8 }, (_, i) => ({ text: String(i), start: 1 + i, end: 1.8 + i })) }];
const words = spokenWords(parts), wordAt = wordAtOf(parts);
const env = { duration: 10, wordAt };
const scene = (): Sequence => ({
  scene: 's', length: 10, instances: [{ id: 'card', type: 'card', about: 'a card', at: { x: 0, y: 0 } }],
  clips: [
    clip({ id: 'in', verb: 'enter', start: { part: 'p', word: 1, said: 'two', by: 'model', at: 1.85 }, length: .5, moment: 'a' }),
    clip({ id: 'k1', start: { after: 'in', gap: .1 }, length: .6, moment: 'a' }),
    clip({ id: 'k2', start: { part: 'p', word: 5, said: 'six', by: 'model', at: 5.85 }, length: 1, moment: 'b' }),
  ],
});
const apply = (s: Sequence, ops: Op[]) => { const r = applyOps(s, ops, { by: 'hand', defs }); if (refused(r)) throw new Error(r.error); return r; };

test('an op batch comes back with the batch that undoes it, and a bad one is refused whole', () => {
  const s = scene(), r = apply(s, [{ op: 'set', path: 'clips.k1.length', value: 2 }, { op: 'set', path: 'instances.card.params.text', value: 'hi' }, { op: 'unclip', id: 'k2' }]);
  assert.equal(r.seq.clips.find(c => c.id === 'k1')!.length, 2);
  assert.equal(r.seq.instances[0].params!.text, 'hi');
  assert.equal(r.seq.clips.length, 2);
  assert.deepEqual(apply(r.seq, r.inverse).seq, { ...s, instances: [{ ...s.instances[0], params: {} }] });
  assert.match((applyOps(s, [{ op: 'set', path: 'clips.nope.length', value: 1 }], { by: 'hand', defs }) as { error: string }).error, /no clip "nope"/);
  // a clip on a channel the component does not declare: the validator's error, with where
  const bad = applyOps(s, [{ op: 'set', path: 'clips.k1.channel', value: 'spin' }], { by: 'hand', defs });
  assert.ok(refused(bad) && /spin/.test(bad.error) && bad.where === 'clip k1');
  // a model may not change what was set by hand
  const hand = apply(s, [{ op: 'set', path: 'clips.k2.by', value: 'hand' }]).seq;
  assert.ok(refused(applyOps(hand, [{ op: 'set', path: 'clips.k2.length', value: 3 }], { by: 'model', defs })));
});

test('keys are fractions of their clip, checked before anything plays them; a clip holds only what a clip is', () => {
  const s = scene(), keys = (k: unknown) => applyOps(s, [{ op: 'clip', clip: clip({ id: 'x', verb: 'keys', channel: 'at.x', start: { at: 1 }, length: 9.6, keys: k as Clip['keys'] }) }], { by: 'model', defs });
  assert.ok(!refused(keys([[0, null], [0.125, 50], [1, 50, 'eio']])));
  // what a model sent while it felt out the shape: each refused with the shape, none of them a crash
  for (const [k, says] of [['?', /keys "\?"/], [[null, [0, 1]], /key 1 null/], [[[0, 0], [1.2, 50], [9.6, 50]], /at 1.2, outside the clip.*not seconds/],
    [[[0, 0], [1, 5], [.5, 9]], /out of order/], [[[0, 0], [1, null]], /key 2 with no value/], [[[0, 0], [1, 5, 'bounce']], /by "bounce"/], [[{ t: 0, v: 1 }], /key 1/]] as const) {
    const r = keys(k);
    assert.ok(refused(r) && says.test(r.error), `${JSON.stringify(k)}: ${refused(r) ? r.error : 'kept'}`);
  }
  // a 3D camera keyed on its orbit, with as many numbers as its node is given; the refusal names the channel it keyed
  const cam = { ...s, dim: '3d' as const, instances: [...s.instances, { id: 'camera', type: 'camera', about: 'the camera', at: { x: 0, y: 0 }, params: { orbit: [0, 0, 0, 0, 50, 100, 30, 0] } }] };
  const orbit = (v: number[]) => applyOps(cam, [{ op: 'clip', clip: clip({ id: 'c', target: 'camera', verb: 'keys', channel: 'orbit', start: { at: 1 }, length: 2, keys: [[0, null], [1, v]] }) }], { by: 'model', defs });
  assert.ok(!refused(orbit([0, 0, 58, 0, 52, 100, 30, 0])));
  const short = orbit([0, 0, 58, 0, 52, 100, 30]);
  assert.ok(refused(short) && /keys "orbit" with no ortho where the camera's orbit has one/.test(short.error) && !/view3d/.test(short.error), refused(short) ? short.error : '');
  // a set to null removes the field, and a field a clip does not have is refused (a removal of one is not)
  const gone = apply(s, [{ op: 'set', path: 'clips.k1.moment', value: null }]).seq.clips.find(c => c.id === 'k1')!;
  assert.ok(!('moment' in gone));
  const probe = applyOps(s, [{ op: 'set', path: 'clips.k1.zzprobe', value: 1 }], { by: 'hand', defs });
  assert.ok(refused(probe) && /has no "zzprobe".*\?clip=k1/.test(probe.error));
  assert.ok(refused(applyOps(s, [{ op: 'set', path: 'clips.k1.start.zz.yy', value: 1 }], { by: 'hand', defs })));
  const junk = { ...s, clips: s.clips.map(c => c.id === 'k1' ? { ...c, zzprobe: null, start: { ...c.start, zz: { yy: null } } } as unknown as Clip : c) };
  const clean = apply(junk, [{ op: 'set', path: 'clips.k1.zzprobe' }, { op: 'set', path: 'clips.k1.start.zz' }, { op: 'set', path: 'clips.k1.start.nope.deeper' }]).seq.clips.find(c => c.id === 'k1')!;
  assert.deepEqual(clean, s.clips.find(c => c.id === 'k1'));
});

test('a moment dropped on a word lands on it, set by hand, its clips with it, and the solve keeps it there', () => {
  const s = scene(), timing = solveTiming(s, env);
  assert.equal(timing.solved.get('in')![0], 2 - SYNC.lead);
  const seven = words.find(w => w.said === 'seven')!;
  // dragged by "in" so that it starts on "seven"
  const r = apply(s, moveOps(s, timing, words, 'k1', seven.t - SYNC.lead - timing.solved.get('in')![0], { word: seven }));
  const a = r.seq.clips.find(c => c.id === 'in')!;
  assert.deepEqual(a.start, { part: 'p', word: 6, said: 'seven', by: 'hand', at: (a.start as { at: number }).at });
  assert.ok(r.seq.clips.filter(c => c.moment === 'a').every(c => c.by === 'hand'));
  // it plays as it did while dragged: here the solve had it at 1.6× (the scene has room), and so it stays
  const len = (id: string) => Math.round((timing.solved.get(id)![1] - timing.solved.get(id)![0]) * 1000) / 1000;
  assert.equal(len('in'), .8);
  const t2 = solveTiming(r.seq, env);
  assert.deepEqual(t2.solved.get('in'), [6.85, 7.65]);
  assert.deepEqual(t2.solved.get('k1'), [7.81, 8.77]);
  // the model's moment it was dragged past gives way, not the hand's
  assert.ok(!t2.dropped.some(d => d.moment === 'a'));
});

test('between words a moment stays tied to the nearest one at its offset, and follows it when the voice moves', () => {
  const s = scene(), timing = solveTiming(s, env);
  const r = apply(s, moveOps(s, timing, words, 'in', 1.3, 'nearest'));
  const a = r.seq.clips.find(c => c.id === 'in')!;
  assert.equal((a.start as { said: string }).said, 'three');
  assert.deepEqual(solveTiming(r.seq, env).solved.get('in'), [3.15, 3.95]);
  // the voice spoken again, half a second later: the clip goes with its word
  const later: MotionPart[] = [{ ...parts[0], words: parts[0].words.map(w => ({ ...w, start: w.start + .5, end: w.end + .5 })) }];
  assert.deepEqual(solveTiming(r.seq, { duration: 10, wordAt: wordAtOf(later) }).solved.get('in'), [3.65, 4.45]);
  // with ⌥, free seconds: it does not follow
  const free = apply(s, moveOps(s, timing, words, 'in', 1.3, 'free')).seq;
  assert.deepEqual(solveTiming(free, { duration: 10, wordAt: wordAtOf(later) }).solved.get('in'), [3.15, 3.95]);
});

test('an edge dragged stretches the whole moment about its start, which stays on its word', () => {
  const s = scene(), timing = solveTiming(s, env);
  const [a0] = timing.solved.get('in')!, e = timing.solved.get('k1')![1];
  const r = apply(s, stretchOps(s, timing, words, 'k1', a0 + (e - a0) * 2));
  const t2 = solveTiming(r.seq, env);
  assert.equal(t2.solved.get('in')![0], a0);
  assert.equal(t2.solved.get('k1')![1], Math.round((a0 + (e - a0) * 2) * 1000) / 1000);
  assert.equal(Math.round((t2.solved.get('in')![1] - a0) * 1000) / 1000, Math.round((timing.solved.get('in')![1] - a0) * 2000) / 1000);
});

test('a node keyed at the playhead: a key in the keys clip running there, else a move into it set by hand', () => {
  const s = scene(), timing = solveTiming(s, env);
  // nothing keys it yet: a 0.6 s move into 5 s, from where it rests, x and y as one moment
  const r = apply(s, keyOps(s, timing, 'card', 5, { 'at.x': 300, 'at.y': 40 })!);
  const made = r.seq.clips.filter(c => c.verb === 'keys');
  assert.equal(made.length, 2);
  assert.ok(made.every(c => c.by === 'hand' && c.moment === 'card-key-1'));
  assert.deepEqual(made.find(c => c.channel === 'at.x')!.keys, [[0, 0], [1, 300, 'eio']]);
  const t2 = solveTiming(r.seq, env);
  assert.deepEqual(t2.solved.get('card-key-1-x'), [4.4, 5]);
  // keyed again inside that move: a key added at its fraction, the move kept where it is
  const k = apply(r.seq, keyOps(r.seq, t2, 'card', 4.7, { 'at.x': 100, 'at.y': 0 })!).seq.clips.find(c => c.id === 'card-key-1-x')!;
  assert.deepEqual(k.keys, [[0, 0], [.5, 100, 'eio'], [1, 300, 'eio']]);
});
