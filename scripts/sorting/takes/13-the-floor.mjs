// Scene 13 · the floor (the creator's script v4, chapter 13). Flat front view; the row at the origin, everything else on
// the paper above it, the camera travelling up to each. "What's the absolute floor": the row and its counter, the floor
// mark under the counter sharpening. "arranged in this many different orders": 32! in full on a chip; "Every yes-or-no
// question can, at best, rule out half of them": the halving bar, every order of the 32, cut in half 118 times (its
// count of questions climbing). "That's the floor": the floor mark's ? becomes 118, merge's 122 just above. "Wait—Timsort
// got a hundred and fourteen": the dot plot: race one's 114, the floor 118, 400 shuffles raining, their average 120.
// "Only two loopholes": radix (buckets 0–9, two passes, 0 comparisons) beside bogo (a timeline past the age of the
// universe, 600,000,000 ×). "binary search finds any price in just twenty questions": the halving bar again over a
// sorted million flights, 20 cuts. "That's a data structure": an array, a linked list, a tree; the next video's card.
import { start, finish, run, ROW, WIDE, FLAT } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('the-floor');
  const HALV = FLAT(10, 400, 900), FLOOR = FLAT(120, 250, 600), DOTS = FLAT(0, 760, 560), LOOP = FLAT(0, 885, 830), BIN = FLAT(0, 790, 730), END = FLAT(0, 845, 800);
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: the row; up to the halving bar over it; in on the floor mark; up to the dots, the two loopholes, the flights bar, the structures.', at: { x: 0, y: 0, z: 0 }, params: { orbit: WIDE } });
  X.node({ id: 'row', type: 'stage', about: 'The race\'s 32 values sorted, its counter and the floor mark under it.', means: 'the floor: no sort by questions beats 118 on average', params: ROW('merge', { memo: 'tim: 114' }) });
  X.node({ id: 'fact', type: 'pill', about: 'How many orders 32 numbers can stand in: 32!, 36 digits.', means: '32 numbers can be arranged in 263 decillion orders', at: { x: 0, y: 560, z: 0 }, params: { text: '263,130,836,933,693,530,167,218,012,160,000,000', size: 24, dark: 0 } });
  X.node({ id: 'hv', type: 'halve', about: 'Every order of the 32, halved by each yes-or-no question: 118 halvings to one.', means: 'log₂(32!) ≈ 118 questions', at: { x: 0, y: 470, z: 0 }, params: { label: 'every order of 32 numbers' } });
  X.node({ id: 'dots', type: 'dots', about: 'Timsort\'s comparisons on 400 shuffles of 32: race one\'s 114, the floor 118, the average 120.', means: 'one shuffle can get lucky; on average Timsort sits on the floor', at: { x: 0, y: 520, z: 0 } });
  X.node({ id: 'rx', type: 'radix', about: 'Radix sort: the row dropped into digit buckets twice, no comparisons.', means: 'radix sort breaks the rules: zero comparisons', at: { x: -380, y: 620, z: 0 } });
  X.node({ id: 'bg', type: 'bogo', about: 'Bogosort: shuffles at random; its time runs past the age of the universe.', means: 'bogosort: 600 million times the age of the universe', at: { x: 380, y: 620, z: 0 } });
  X.node({ id: 'hv2', type: 'halve', about: 'A sorted million flights, halved by binary search: 20 questions.', means: 'binary search: any price in 20 questions', at: { x: 0, y: 620, z: 0 }, params: { of: '1000000', unit: 'flights', cuts: 20, strip: 1, label: 'a million flights, sorted by price' } });
  X.node({ id: 'st', type: 'structs', about: 'An array, a linked list, a hash table and a B-tree: ways to store the numbers; then each in a lane of its own.', means: 'data structures: the next race', at: { x: 0, y: 650, z: 0, sc: 0.9 } });
  X.node({ id: 'next', type: 'title', about: 'The next video\'s card.', means: 'next: every data structure, raced', at: { x: 0, y: 960, z: 0, sc: 0.55 }, params: { title: 'every data structure', sub: 'raced · next', size: 96 } });
  init('row', { name: 1, tick: run('merge').ticks });
  for (const id of ['fact', 'hv', 'dots', 'rx', 'bg', 'hv2', 'st', 'next']) k(id, 'in', 0, 0);
  for (const [c, v] of Object.entries({ cut: 0, meter: 0, left: 0 })) { k('hv', c, 0, v); k('hv2', c, 0, v); }
  for (const [c, v] of Object.entries({ one: 0, rain: 0, avg: 0, fl: 0 })) k('dots', c, 0, v);
  k('rx', 'pass', 0, 0); k('rx', 'meter', 0, 1); for (const [c, v] of Object.entries({ shuf: 0, bar: 0, label: 0 })) k('bg', c, 0, v);
  for (const [c, v] of Object.entries({ p: 0, sub: 0 })) k('next', c, 0, v);
  k('row', 'floorN', 0, 0); k('row', 'floorHot', 0, 0);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e);
  cam(0, WIDE);

  // ── "So can anyone invent a sort that beats n log n by asking questions? What's the absolute floor for thirty-two
  // numbers?": on "So" scene 2's floor mark comes back faint over the counter, `?` and all; on "asking questions" the
  // pencil loops the counter (the comparisons are the questions); on "floor" the loop lifts and the mark sharpens ──
  const so = T('so'), asking = T('asking'), whats = T("what's"), floor = T('floor');
  k('row', 'floorA', 0, 0.35); to('row', 'floor', so - 0.1, so + 0.8, 0, 1, 'linear');
  to('row', 'loop', asking - 0.1, T('questions') + 0.35, 0, 1); to('row', 'loop', whats - 0.1, whats + 0.35, 1, 0, 'linear');
  to('row', 'floorA', floor - 0.25, floor + 0.35, 0.35, 1);
  cam(so, WIDE); cam(floor + 0.5, FLAT(10, 195, 555), 'eio');   // in until the row and its floor mark fill the frame
  X.beat(so, ['row'], 'the floor mark again, faint: ?');
  X.beat(asking - 0.1, ['row'], 'each comparison is a question');
  X.beat(floor - 0.25, ['row'], 'is there a floor for 32 numbers?');

  // ── "Thirty-two numbers can be arranged in this many different orders—a number thirty-six digits long." ──
  const t32 = T('thirty-two', 1), many = T('this'); cam(t32 - 0.4, FLAT(12, 199, 548), 'linear'); cam(t32 + 0.6, HALV, 'eio');
  to('fact', 'in', many - 0.1, many + 0.3, 0, 1, 'linear');
  X.beat(t32, ['fact'], '32! orders: a number 36 digits long');

  // ── "Every yes-or-no question can, at best, rule out half of them. … a hundred and eighteen halvings." ──
  const every = T('every'), half = T('half'), halv = T('halvings');
  to('fact', 'in', every - 0.3, every, 1, 0, 'linear'); to('hv', 'in', every - 0.2, every + 0.3, 0, 1); to('hv', 'meter', every, every + 0.3, 0, 1); to('hv', 'left', every, every + 0.3, 0, 1);
  k('hv', 'cut', half - 0.3, 0); k('hv', 'cut', half + 1.4, 2, 'linear'); k('hv', 'cut', halv, 118, 'eio');
  X.beat(every, ['hv'], 'each question rules out at best half: 118 halvings');

  // ── "That's the floor: no sort that asks questions can beat a hundred and eighteen on average. Merge sort and
  // Timsort sit right on top of it." ──
  const thats = T("that's"), mg = T('merge');
  to('hv', 'in', thats - 0.4, thats, 1, 0, 'linear'); cam(thats - 0.5, HALV); cam(thats + 0.5, FLOOR, 'eio');
  k('row', 'floorN', thats + 0.2, 0); k('row', 'floorN', thats + 0.25, 118); to('row', 'floorHot', thats + 0.2, thats + 0.5, 0, 1);
  to('row', 'loop', mg - 0.2, mg + 0.3, 0, 1);
  X.beat(thats, ['row'], 'the floor: 118 on average; merge sort\'s 122 just above');

  // ── "Wait—Timsort got a hundred and fourteen in race one. That's allowed: one shuffle can get lucky. Over four
  // hundred shuffles, Timsort averages a hundred and twenty." ──
  const wait = T('waittimsort'), over = T('over'), avg = T('averages');
  to('row', 'loop', wait - 0.4, wait - 0.1, 1, 0); to('row', 'm1', wait - 0.1, wait + 0.4, 0, 1);
  cam(wait + 0.6, FLOOR); cam(wait + 1.6, DOTS, 'eio');
  to('dots', 'in', wait + 0.8, wait + 1.3, 0, 1); to('dots', 'fl', wait + 1.2, wait + 1.6, 0, 1); to('dots', 'one', T('fourteen') - 0.1, T('fourteen') + 0.3, 0, 1);
  to('dots', 'rain', over - 0.1, avg + 0.6, 0, 1, 'linear'); to('dots', 'avg', T('twenty') - 0.2, T('twenty') + 0.3, 0, 1);
  X.beat(wait, ['dots'], 'one race can get lucky: 114');
  X.beat(over - 0.1, ['dots'], '400 shuffles: average 120');

  // ── "Only two loopholes leave this chart. Break the rules with radix sort … zero comparisons … Or abandon logic with
  // bogosort … six hundred million times the age of the universe." ──
  const only = T('only'), radix = T('radix'), zero = T('zero'), abandon = T('abandon'), which = T('which'), six = T('six');
  to('dots', 'in', only - 0.3, only + 0.1, 1, 0, 'linear'); cam(only - 0.3, DOTS); cam(only + 0.6, LOOP, 'eio');
  to('rx', 'in', only, only + 0.4, 0, 1); to('bg', 'in', only + 0.2, only + 0.6, 0, 1);
  k('rx', 'pass', radix + 0.3, 0); k('rx', 'pass', zero - 0.1, 4, 'linear');
  k('bg', 'shuf', abandon, 0); k('bg', 'shuf', which, 36, 'linear');
  to('bg', 'bar', which, six + 0.4, 0, 1); to('bg', 'label', six - 0.1, six + 0.3, 0, 1);
  X.beat(radix, ['rx'], 'radix sort: digit buckets, zero comparisons');
  X.beat(abandon, ['bg'], 'bogosort: 600,000,000 × the age of the universe');

  // ── "We just used halving to prove the speed limit of sorting. Run that exact same halving in reverse on a sorted
  // million flights, and binary search finds any price in just twenty questions." ──
  const we = T('we'), run2 = T('run'), binary = T('binary'), q20 = T('questions', 2);
  for (const id of ['rx', 'bg']) to(id, 'in', we - 0.3, we + 0.1, 1, 0, 'linear');
  cam(we - 0.3, LOOP); cam(we + 0.7, BIN, 'eio');
  to('hv2', 'in', we, we + 0.5, 0, 1); to('hv2', 'meter', run2, run2 + 0.4, 0, 1); to('hv2', 'left', run2, run2 + 0.4, 0, 1);
  k('hv2', 'cut', binary - 0.2, 0); k('hv2', 'cut', T('twenty', 1), 20, 'linear');
  X.beat(we, ['hv2'], 'the same halving, reversed: binary search on a million sorted flights');
  X.beat(binary - 0.2, ['hv2'], 'any price in 20 questions');

  // ── "The catch: that only works if your computer stores those million numbers the right way. That's a data
  // structure—and next, we're racing every one of them." ──
  const catchW = T('catch'), stores = T('stores'), next = T('next');
  to('hv2', 'in', catchW - 0.3, catchW + 0.1, 1, 0, 'linear'); // the pencil drawing them, close: array and linked list, then hash table and B-tree; out to all four on "That's"
  const SL = FLAT(-313, 805, 480), SR = FLAT(328, 805, 480), thats3 = T("that's", 2);
  cam(catchW - 0.3, BIN); cam(catchW + 0.6, SL, 'eio'); cam(stores - 0.1, FLAT(-300, 805, 470), 'linear'); cam(stores + 0.9, SR, 'eio'); cam(thats3 - 0.3, FLAT(338, 805, 462), 'linear'); cam(thats3 + 0.7, END, 'eio');
  k('st', 'in', catchW, 0); k('st', 'in', stores + 2.0, 4, 'linear'); k('st', 'lanes', 0, 0); to('st', 'lanes', T('racing') - 0.1, T('racing') + 1.1, 0, 1, 'linear');
  to('next', 'in', next - 0.4, next, 0, 1); to('next', 'p', next - 0.1, next + 0.9, 0, 1, 'linear'); to('next', 'sub', next + 0.6, next + 1.0, 0, 1, 'linear');
  X.beat(catchW, ['st'], 'stored the right way: an array, a linked list, a hash table, a B-tree');
  X.beat(next - 0.4, ['next'], 'next: every data structure, raced');
  X.beat(T('racing') - 0.1, ['st'], 'the four in lanes: the next race\'s line-up');
  cam(L, FLAT(END[0], END[1] + 3, END[7] * 0.97), 'linear');
  return finish(X, 'the-floor@pencil', 'Scene 13 staged by hand from the creator\'s script v4 (scripts/sorting/takes/13-the-floor.mjs).');
}
