import test from 'node:test';
import assert from 'node:assert/strict';
import { animaticSource } from './animatic.ts';
import { SYNC, anchorAt, bakeSync, clipWord, eventKey, groupMoments, reattachAnchors, solveSync, splitMoments, stripSync, type SolveMoment, type SyncEvent } from './sync.ts';

const moment = (id: string, from: number, to: number, events: [number, number][] = [[from, to]]): SolveMoment =>
  ({ id, from, to, events: events.map(([a, b]) => ({ key: eventKey(a, b), from: a, to: b })) });

test('event keys are the window in whole milliseconds, as the kit looks them up', () => {
  assert.equal(eventKey(11, 12), '11000,12000');
  assert.equal(eventKey(11 + .3, 11.9), '11300,11900');
  assert.equal(eventKey(25.95, 26.25), '25950,26250');
});

test('moments: events that start together or run into each other move as one', () => {
  const ev = (name: string, from: number, to: number) => ({ key: eventKey(from, to), from, to, name });
  const { moments, of } = groupMoments([
    ev('slide', 11, 12), ev('in', 11.3, 11.9), ev('slice', 12, 12.9), ev('loss', 12.4, 12.9),
    ev('drop', 3.6, 4.3), ev('after', 4.3, 4.8), ev('gap', 8.9, 9.5),
  ]);
  assert.deepEqual(moments.map(m => [m.id, m.from, m.to]), [['m3600', 3.6, 4.8], ['m8900', 8.9, 9.5], ['m11000', 11, 12.9]]);
  assert.equal(of.get(eventKey(12.4, 12.9)), 'm11000');
  assert.equal(moments[2].name, 'slide, in, slice +1');
});

test('an anchor on an event inside a moment splits it there, so that event can land on a word of its own', () => {
  const ev = (name: string, from: number, to: number): SyncEvent => ({ key: eventKey(from, to), from, to, name, line: 1, moment: '' });
  const events = [ev('slide', 11, 12), ev('in', 11.3, 11.9), ev('slice', 12, 12.9), ev('loss', 12.4, 12.9)];
  const { moments } = groupMoments(events);
  const split = splitMoments(moments, events, ['m11000', 'm12000', 'm99000']);
  assert.deepEqual(split.map(m => [m.id, m.from, m.to, m.events.length]), [['m11000', 11, 12, 2], ['m12000', 12, 12.9, 2]]);
});

test('anchored moments start on their words; free ones go in proportion between them', () => {
  const r = solveSync({
    moments: [moment('a', 2, 3), moment('b', 5, 6), moment('c', 8, 9)],
    anchors: [{ moment: 'a', at: 1, edge: 'start', weight: 2 }, { moment: 'c', at: 13, edge: 'start', weight: 2 }],
    duration: 20, drawn: 12,
  });
  const at = (id: string) => r.placed.find(p => p.moment === id)!;
  assert.equal(at('a').from, 1);
  assert.equal(at('c').from, 13);
  assert.equal(at('b').from, 7);  // halfway between, as it was drawn
  assert.equal(r.windows.get(eventKey(2, 3))![0], 1);
  assert.equal(at('a').k, SYNC.longest);  // seconds of stillness after each: run as long as they may
  assert.equal(r.dropped.length, 0);
});

test('a moment the scene opens on stays put, and windows that did not move are left out', () => {
  const r = solveSync({ moments: [moment('open', 0, 2.2), moment('b', 3, 4)], anchors: [{ moment: 'open', at: 2, edge: 'start', weight: 3 }, { moment: 'b', at: 3, edge: 'start', weight: 1 }], duration: 4.5, drawn: 4.5 });
  assert.equal(r.placed[0].from, 0);
  assert.ok(!r.windows.has(eventKey(0, 2.2)));
  assert.ok(!r.windows.has(eventKey(3, 4)));
  assert.match(r.dropped[0].why, /opens on it/);
});

test('crossing anchors: the lighter one is let go, and its moment rides free', () => {
  const r = solveSync({
    moments: [moment('a', 2, 2.5), moment('b', 4, 4.5)],
    anchors: [{ moment: 'a', at: 6, edge: 'start', weight: 3 }, { moment: 'b', at: 3, edge: 'start', weight: 1.5 }],
    duration: 10, drawn: 10,
  });
  assert.deepEqual(r.dropped.map(d => d.moment), ['b']);
  assert.equal(r.placed.find(p => p.moment === 'a')!.from, 6);
  assert.ok(r.placed.find(p => p.moment === 'b')!.from > 6);
});

test('lengths: shortened to fit the room before the next moment, never under the shortest', () => {
  const r = solveSync({
    moments: [moment('a', 1, 2), moment('b', 3, 4)],
    anchors: [{ moment: 'a', at: 1, edge: 'start', weight: 2 }, { moment: 'b', at: 1.8, edge: 'start', weight: 2 }],
    duration: 10, drawn: 10,
  });
  const a = r.placed.find(p => p.moment === 'a')!;
  assert.equal(a.k, .8);
  assert.equal(a.to, 1.8);
  const tight = solveSync({
    moments: [moment('a', 1, 2), moment('b', 3, 4)],
    anchors: [{ moment: 'a', at: 1, edge: 'start', weight: 2 }, { moment: 'b', at: 1.3, edge: 'start', weight: 1 }],
    duration: 10, drawn: 10,
  });
  assert.deepEqual(tight.dropped.map(d => d.moment), ['b']);
  assert.ok(tight.placed.find(p => p.moment === 'a')!.k >= SYNC.shortest);
});

test('a still stretch over the limit: the moment before it runs longer, up to the longest', () => {
  const r = solveSync({
    moments: [moment('a', 1, 2), moment('b', 3, 4)],
    anchors: [{ moment: 'a', at: 1, edge: 'start', weight: 2 }, { moment: 'b', at: 3.5, edge: 'start', weight: 2 }],
    duration: 5, drawn: 5,
  });
  const a = r.placed.find(p => p.moment === 'a')!;
  assert.equal(a.k, 1.5);  // 1.5 s of stillness after it became the 1 s the limit allows
  assert.equal(r.still.length, 0);
  const far = solveSync({ moments: [moment('a', 1, 2), moment('b', 3, 4)], anchors: [{ moment: 'a', at: 1, edge: 'start', weight: 2 }, { moment: 'b', at: 6, edge: 'start', weight: 2 }], duration: 8, drawn: 8 });
  assert.equal(far.placed.find(p => p.moment === 'a')!.k, SYNC.longest);
  assert.deepEqual(far.still, [[2.6, 6]]);
});

test('every moment ends before the scene does', () => {
  const r = solveSync({ moments: [moment('a', 1, 3)], anchors: [{ moment: 'a', at: 4.5, edge: 'start', weight: 2 }], duration: 5, drawn: 5 });
  const a = r.placed[0];
  assert.ok(a.to <= 5 - SYNC.end + 1e-9, `ends at ${a.to}`);
});

test('a free moment that runs into the next starts earlier instead of costing it its anchor', () => {
  const r = solveSync({
    moments: [moment('a', 1, 1.5), moment('free', 2, 3), moment('b', 3, 3.5)],
    anchors: [{ moment: 'a', at: 1, edge: 'start', weight: 2 }, { moment: 'b', at: 2.4, edge: 'start', weight: 2 }],
    duration: 6, drawn: 6,
  });
  assert.equal(r.dropped.length, 0);
  const f = r.placed.find(p => p.moment === 'free')!;
  assert.ok(f.to <= 2.4 + 1e-9 && f.from >= 1.05 - 1e-9, `${f.from}–${f.to}`);
});

test('clip words: years and long numbers become several words in the clip', () => {
  const say = 'On January 27th, 2025, a single line on the US stock market snapped.';
  assert.equal(clipWord(say, 0), 0);
  assert.equal(clipWord(say, 3), 3);  // '2025,' starts after 'On January 27th,'
  assert.equal(clipWord(say, 4), 6);  // 'a': after 'two thousand twenty-five,'
  assert.equal(anchorAt(10, [{ start: 0, end: .3 }, { start: .4, end: .9 }], 1), 10.25);
  assert.equal(anchorAt(10, [{ start: 0, end: .3 }, { start: .4, end: .9 }], 1, 'end'), 10.9);
});

test('bake and strip: the block goes on top, a second bake replaces it, and stripping gives the code as drawn', () => {
  const code = 'function draw(c, s, d) {}\n';
  const once = bakeSync(code, new Map([['1000,2000', [1.5, 2.5]]]));
  assert.ok(once.startsWith('// ===== voice sync'));
  assert.ok(once.endsWith(code));
  assert.equal(stripSync(once), code);
  assert.equal(bakeSync(once, new Map([['1000,2000', [1.2, 2.2]]])).match(/voice sync:/g)!.length, 1);
  assert.equal(bakeSync(once, new Map()), code);
});

// The kit, compiled the way every player compiles a scene, on a canvas that records the numbers it is given.
function compile(code: string) {
  const { source } = animaticSource('const P = { ink: "#000" }; function background(c, s) {}', code, 'cut');
  return new Function(source)() as { draw(c: unknown, s: number, d: number): void };
}
function probe(code: string) {
  const seen: number[] = [];
  const c = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'record' ? (v: number) => seen.push(v) : () => {}, set: () => true });
  return { c, seen };
}

test('kit: without a sync table every time helper is as it always was', () => {
  const scene = compile('function draw(c, s, d) { c.record(seg(s, 2, 4)); c.record(pop(s, 2)); c.record(land(s, 2)); c.record(shake(s, 2)); c.record(count(s, 2, 4, 0, 10)); }');
  const { c, seen } = probe('');
  for (const t of [1, 2, 2.1, 3, 4.5]) scene.draw(c, t, 6);
  const seg = (s: number) => Math.min(1, Math.max(0, (s - 2) / 2));
  assert.deepEqual(seen.filter((_, i) => i % 5 === 0), [1, 2, 2.1, 3, 4.5].map(seg));
  assert.equal(seen[1], 0);
});

test('kit: with a table, an animation plays in its new window, on the scene clock or one of its own', () => {
  const scene = compile(`${bakeSync('', new Map([['2000,4000', [5, 6]]]))}function draw(c, s, d) { c.record(seg(s, 2, 4)); c.record(seg(s - 1, 1, 3)); c.record(seg(.5, 0, 1)); }`);
  const { c, seen } = probe('');
  for (const t of [2.5, 5, 5.5, 6, 7]) scene.draw(c, t, 8);
  const own = seen.filter((_, i) => i % 3 === 0), local = seen.filter((_, i) => i % 3 === 1), still = seen.filter((_, i) => i % 3 === 2);
  assert.deepEqual(own, [0, 0, .5, 1, 1]);
  assert.deepEqual(local, own);       // seg(s - 1, 1, 3) is the same window, on a clock 1 s behind
  assert.deepEqual(still, [.5, .5, .5, .5, .5]);  // not a time: left alone
});

test('kit: a camera move and a pop moved earlier play there, not at their drawn times', () => {
  const scene = compile(`${bakeSync('', new Map([['10000,11000', [3, 4]], ['10000,10350', [3, 3.35]]]))}function draw(c, s, d) { camera(c, s, [[0, 0, 0, 1], [10, 0, 0, 1], [11, 100, 0, 1]]); c.record(pop(s, 10)); }`);
  const at: number[] = [];
  const c = new Proxy({}, { get: (_, k) => k === 'translate' ? (x: number) => at.push(x) : k === 'record' ? (v: number) => at.push(v) : () => {}, set: () => true });
  scene.draw(c, 4, 12);
  // translate(W/2, H/2), then translate(-x, -y): the move has finished by 4 s, and so has the pop
  assert.equal(at[1], -100);
  assert.ok(Math.abs(at[2] - 1) < 1e-9);
});

test('anchors find their words again in a reworded sentence, or are set aside as lost', () => {
  const anchors = [
    { moment: 'a', part: 'p1', word: 3, said: 'snapped.', by: 'hand' as const },
    { moment: 'b', part: 'p1', word: 1, said: 'single', by: 'hand' as const },
    { moment: 'c', part: 'p2', word: 0, said: 'Gone', by: 'hand' as const },
  ];
  const says = new Map([['p1', 'A line on the market snapped.'], ['p2', 'Something else.']]);
  const [a, b, c] = reattachAnchors(anchors, says);
  assert.deepEqual([a.word, a.said, a.lost], [5, 'snapped.', undefined]);
  assert.equal(b.lost, true);
  assert.equal(c.lost, true);
  const back = reattachAnchors([{ ...anchors[1], lost: true }], new Map([['p1', 'A single line.']]));
  assert.deepEqual([back[0].word, back[0].lost], [1, undefined]);
});

test('a short word is only found again beside a word it stood beside, not in another phrase', () => {
  const one = { moment: 'm', part: 'p', word: 16, said: 'one', by: 'hand' as const };
  const [found] = reattachAnchors([one], new Map([['p', 'In one day, Nvidia lost about 590 billion dollars—the largest one-day drop in US history, nearly one percent of the whole US market.']]));
  assert.deepEqual(found.near, ['nearly', 'percent']);
  const [cut] = reattachAnchors([found], new Map([['p', 'In one day, Nvidia lost about 590 billion dollars, the largest one-day drop in US history.']]));
  assert.equal(cut.lost, true);
  const [kept] = reattachAnchors([found], new Map([['p', 'Nvidia lost 590 billion, nearly one percent of the market.']]));
  assert.deepEqual([kept.word, kept.lost], [5, undefined]);
});
