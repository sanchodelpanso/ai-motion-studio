// Scene 9 · quick sort (the creator's script v4, chapter 9). Flat front view. "where C++ and Go start their sorts":
// their logos hop in over the row. "It picks one number, the pivot, and splits the row around it": the first partition,
// slow at first (the `pivot` chip, the smaller and bigger sides bracketed under the row), then quicker; "the pivot drops
// in between"; "Each side is a smaller row, and gets the same trick": fast to 138 on "thirty-eight". "even though merge
// sort needed fewer questions here": `merge: 122` darkens. "Take the first number as the pivot on a row that's already
// sorted": a sorted row under it, first-number pivots, every split peeling off one number: 496. "So this version picks
// the middle number": the middle column washes orange.
import { start, finish, rule, run, ROW, WIDE, BOTH, FLAT, P, SLOW } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('quick-sort');
  const RQ = run('quick'), RF = run('quickfirst', 'sorted'), OPEN = FLAT(10, 245, 820);
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: the logos over the row; the row; out to both rows.', at: { x: 0, y: 0, z: 0 }, params: { orbit: OPEN } });
  X.node({ id: 'logos', type: 'logos', about: 'C++ and Go: their standard sorts start with quick sort.', means: 'quick sort is where C++ and Go start', at: { x: 0, y: 385, z: 0 }, params: { ids: 'logo-cpp,go-logo', size: 140, gap: 40 } });
  X.node({ id: 'row', type: 'stage', about: 'The race\'s 32 shuffled values, sorted by quick sort (middle pivot).', means: 'quick sort, step by step', params: ROW('quick', { memo: 'merge: 122|? 114', mark: '16' }) });
  X.node({ id: 'row2', type: 'stage', about: 'The 32 values already in order, quick sort taking the first number as its pivot: 496.', means: 'a bad pivot makes quick sort as slow as bubble sort', at: { x: 0, y: -300, z: 0, sc: 0.5 }, params: ROW('quickfirst', { kind: 'sorted', chips: 2, dropH: 0, name: 'first number as pivot' }) });
  rule(X, 'rule', 'pick a pivot · smaller left, bigger right · repeat', { x: 0 });
  X.node({ id: 'mid', type: 'pill', about: 'The pivot this version takes: the middle number.', means: 'a middle pivot', at: { x: -12, y: 182, z: 0 }, params: { text: 'pivot: the middle', size: 20, dark: 0 } });
  init('row'); init('row2', { in: 0, meter: 0 }); k('row2', 'at.a', 0, 0);
  k('logos', 'in', 0, 0); k('rule', 'in', 0, 0); k('mid', 'in', 0, 0);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e);
  cam(0, OPEN);

  // ── "Quick sort is where C++ and Go start their sorts": the chip; the logos one by one ──
  to('row', 'name', 0.1, 0.5, 0, 1);
  const cpp = T('c'), go = T('go'); k('logos', 'in', cpp - 0.15, 0); k('logos', 'in', cpp + 0.3, 1, 'eio'); k('logos', 'in', go - 0.1, 1); k('logos', 'in', go + 0.35, 2, 'eio');
  X.beat(0, ['row', 'logos'], 'quick sort: where C++ and Go start');

  // ── "It picks one number, the pivot, and splits the row around it": the logos go; the first partition slow ──
  const picks = T('picks'), small = T('smaller'), then = T('then'), between = T('between');
  to('logos', 'in', picks - 0.5, picks - 0.1, 2, 0, 'linear'); cam(picks - 0.5, OPEN); cam(picks + 0.4, WIDE, 'eio');
  to('rule', 'in', picks, picks + 0.4, 0, 1, 'linear');
  for (const c of ['hot', 'sides', ...SLOW]) to('row', c, picks + 0.2, picks + 0.5, 0, 1);
  const s0 = T('pivot') + 0.2;
  k('row', 'tick', 0, 0); k('row', 'tick', s0, 0); k('row', 'tick', small + 1.2, 6, 'linear');
  for (const c of ['bracket', 'verdict', 'pause', 'values', 'index', 'lift']) to('row', c, small + 1.2, small + 1.5, 1, 0);
  k('row', 'tick', then - 0.1, 30, 'linear'); k('row', 'tick', between + 0.3, 31, 'linear');
  X.beat(picks, ['row'], 'the pivot: smaller to the left, bigger to the right');
  X.beat(then, ['row'], 'the pivot drops in between, where it belongs');

  // ── "Each side is a smaller row, and gets the same trick. One hundred and thirty-eight comparisons" ──
  const each = T('each'), n38 = T('thirty-eight');
  P.fastForward(X, 'row', RQ, each, Math.max(each + 3, n38), 31, RQ.ticks);
  to('row', 'hot', n38 - 0.1, n38 + 0.15, 1, 0); to('row', 'loop', n38, n38 + 0.45, 0, 1);
  X.beat(each, ['row'], 'each side a smaller row, the same trick: 138');

  // ── "On a real CPU, moving memory isn't free … even though merge sort needed fewer questions here" ──
  // "which is why C++ bets on quick sort": C++'s logo back over the row (the camera drifts up to it and back)
  const cpp2 = T('c', 1), merge = T('merge');
  cam(n38 + 1.0, WIDE); cam(cpp2 - 0.2, OPEN, 'eio'); cam(merge + 0.6, FLAT(10, 238, 810), 'linear');
  k('logos', 'in', cpp2 - 0.15, 0); k('logos', 'in', cpp2 + 0.3, 1, 'eio'); k('logos', 'in', merge - 0.4, 1); k('logos', 'in', merge, 0, 'linear');
  to('rule', 'in', cpp2 - 0.45, cpp2 - 0.15, 1, 0, 'linear'); to('rule', 'in', merge, merge + 0.4, 0, 1, 'linear');
  to('row', 'sides', merge - 0.8, merge - 0.4, 1, 0); to('row', 'ptr', merge - 0.8, merge - 0.4, 1, 0);
  to('row', 'm1', merge - 0.2, merge + 0.3, 0, 1); to('row', 'm2', merge + 0.2, merge + 0.7, 0, 0.42);
  X.beat(cpp2 - 0.2, ['logos'], 'C++ bets on quick sort');
  X.beat(merge - 0.2, ['row'], 'merge sort needed fewer: 122');

  // ── "Take the first number as the pivot on a row that's already sorted … four hundred and ninety-six" ──
  const take = T('take'), n96 = T('ninety-six');
  to('row', 'loop', take - 0.5, take - 0.2, 1, 0);
  cam(take - 0.6, FLAT(10, 238, 810)); cam(take + 0.4, BOTH, 'eio');
  to('row2', 'at.a', take - 0.5, take - 0.4, 0, 1, 'linear'); to('row2', 'in', take - 0.4, take + 0.5, 0, 1, 'linear');
  to('row2', 'meter', take, take + 0.4, 0, 1); to('row2', 'name', take, take + 0.4, 0, 1);
  k('row2', 'follow', 0, 1); k('row2', 'followAt', 0, 37.5); k('row2', 'followY', 0, 150); k('row2', 'followSc', 0, 1); k('row2', 'sides', 0, 1);
  to('row2', 'hot', T('sorted') - 0.1, T('sorted') + 0.1, 0, 1);
  P.fastForward(X, 'row2', RF, T('sorted') + 0.1, n96 - 0.05, 0, RF.ticks);
  to('row2', 'hot', n96 - 0.15, n96 + 0.1, 1, 0); to('row2', 'loop', n96, n96 + 0.45, 0, 1); to('row2', 'sides', n96 - 0.2, n96 + 0.2, 1, 0);
  X.beat(take - 0.2, ['row2'], 'first number as pivot on a sorted row: every split peels off one: 496');

  // ── "So this version picks the middle number, and real libraries add more safeguards." ──
  const mid = T('middle'); to('row', 'marked', mid - 0.2, mid + 0.25, 0, 1); to('mid', 'in', mid - 0.1, mid + 0.3, 0, 1, 'linear');
  X.beat(mid - 0.2, ['row'], 'this version: the middle number as pivot');
  cam(L, FLAT(BOTH[0], BOTH[1] + 6, BOTH[7] * 0.97), 'linear');
  X.chase = { add: 'quick' };
  return finish(X, 'quick-sort@pencil', 'Scene 9 staged by hand from the creator\'s script v4 (scripts/sorting/takes/09-quick-sort.mjs).');
}
