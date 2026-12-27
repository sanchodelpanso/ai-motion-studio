// Scene 4 · selection sort (the creator's script v4, chapter 4). Flat front view. The row (the race's 32) with its
// name chip on "Selection", race one's `496 · 8th` and the ? lane's `114` pencilled faintly left of the counter. "It
// walks the whole row": close on the left end, six slow ticks (the `min` chip hops to each new smallest: `new min`,
// `keep`), the rest of the pass fast, the swap of 1 to place 0 slow; "Then": the frame's left edge steps in and the
// hunts run fast to 496 on "ninety-six"; "even on a row that's already sorted": a sorted row under it runs to 496 too;
// "moves": the tally `30 swaps`; bubble's 250 on a chip; "The question mark": `? 114` darkens.
import { start, finish, rule, run, ROW, WIDE, BOTH, CLOSE, FLAT, PX, P, SLOW } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('selection-sort');
  const R = run('selection'), R2 = run('selection', 'sorted');
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: the row; close on its left end for the first slow ticks; out for the hunts; out again to both rows.', at: { x: 0, y: 0, z: 0 }, params: { orbit: WIDE } });
  X.node({ id: 'row', type: 'stage', about: 'The race\'s 32 shuffled values, sorted by selection sort.', means: 'selection sort, step by step', params: ROW('selection', { memo: 'race 1: 496 · 8th|? 114|bubble: 250 swaps', tally: 'swaps' }) });
  X.node({ id: 'row2', type: 'stage', about: 'The same 32 values already in order, sorted by selection sort: 496 again.', means: 'any row costs selection sort 496', at: { x: 0, y: -300, z: 0, sc: 0.5 }, params: ROW('selection', { kind: 'sorted', chips: 2, dropH: 0, name: 'already sorted' }) });
  rule(X, 'rule', 'find smallest left · swap to front', { x: -215 });
  init('row'); init('row2', { in: 0, meter: 0, name: 0 }); k('row2', 'at.a', 0, 0);
  k('rule', 'in', 0, 0);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e), tk = (t, v, e = 'linear') => k('row', 'tick', t, v, e);
  cam(0, WIDE);

  // ── "Selection sort tied bubble sort for last": the chip; 496 · 8th and ? 114 pencilled faintly ──
  to('row', 'name', 0.1, 0.6, 0, 1);
  const last = T('last'); to('row', 'm1', last - 0.1, last + 0.4, 0, 0.42); to('row', 'm2', last + 0.2, last + 0.7, 0, 0.42);
  X.beat(0, ['row'], 'selection sort: race one 496, eighth');

  // ── "It walks the whole row, remembering the smallest so far": close on the left end; six slow ticks; the rest of
  // the pass fast; 1 swapped to place 0 slowly on "front" ──
  const walks = T('walks'), s0 = walks + 0.15, s1 = T('then', 1) - 1.6, front = T('front');
  cam(walks - 0.6, FLAT(WIDE[0] - 30, WIDE[1] - 6, WIDE[7] * 0.93), 'linear'); cam(walks + 0.3, CLOSE(0, 8), 'eio');
  to('row', 'follow', walks - 0.6, walks + 0.3, 0, 1); k('row', 'followAt', 0, 9.5); k('row', 'followY', 0, 318); k('row', 'followSc', 0, 0.78);
  to('row', 'm1', walks - 0.6, walks - 0.2, 0.42, 0); to('row', 'm2', walks - 0.6, walks - 0.2, 0.42, 0);
  for (const c of ['hot', ...SLOW]) to('row', c, walks - 0.4, walks - 0.05, 0, 1);
  to('rule', 'in', walks, walks + 0.4, 0, 1, 'linear');
  tk(0, 0); tk(s0, 0); tk(s1, 6);
  // the rest of pass one fast (marks off but the pointers and the pair), then its last tick slow: 1 to the front
  for (const c of ['bracket', 'verdict', 'pause', 'values', 'index']) to('row', c, s1 - 0.05, s1 + 0.2, 1, 0);
  k('row', 'lift', s1 - 0.05, 1); k('row', 'lift', s1 + 0.1, 0);
  const sw = Math.max(s1 + 0.9, front - 0.55);
  tk(sw, 30); k('row', 'lift', sw - 0.02, 0); k('row', 'lift', sw, 1); tk(front + 0.45, 31); k('row', 'lift', front + 0.45, 1); k('row', 'lift', front + 0.6, 0);
  cam(s1, CLOSE(0, 8), 'linear'); cam(s1 + 0.9, WIDE, 'eio'); to('row', 'follow', s1, s1 + 0.9, 1, 0);
  X.beat(walks, ['row'], 'one hunt: the smallest so far, then swapped to the front');

  // ── "Then the same hunt through the rest": the frame's left edge steps in; the hunts fast to 496 on "ninety-six" ──
  const then = T('then', 1), n96 = T('ninety-six');
  to('row', 'frame', then - 0.1, then + 0.3, 0, 1);
  P.fastForward(X, 'row', R, then + 0.05, n96 - 0.05, 31, 496);
  to('row', 'loop', n96 - 0.05, n96 + 0.5, 0, 1); to('row', 'frame', n96 - 0.1, n96 + 0.3, 1, 0);
  for (const c of ['ptr', 'hot']) to('row', c, n96 - 0.1, n96 + 0.3, 1, 0);
  to('row', 'm1', n96 + 0.2, n96 + 0.7, 0, 0.42); to('row', 'm2', n96 + 0.2, n96 + 0.7, 0, 0.42);
  X.beat(then, ['row'], 'the same hunt, again and again: each reads all that is left');
  X.beat(n96 - 0.1, ['row'], '496 comparisons');

  // ── "even on a row that's already sorted": the sorted row under it, 496 again ──
  const even = T('even');
  cam(even - 0.9, WIDE); cam(even + 0.1, BOTH, 'eio'); to('row', 'loop', even - 0.6, even - 0.2, 1, 0);
  to('row2', 'at.a', even - 0.6, even - 0.5, 0, 1, 'linear'); to('row2', 'in', even - 0.5, even + 0.4, 0, 1, 'linear'); to('row2', 'meter', even - 0.1, even + 0.3, 0, 1); to('row2', 'name', even - 0.1, even + 0.3, 0, 1);
  k('row2', 'follow', 0, 1); k('row2', 'followAt', 0, 37.5); k('row2', 'followY', 0, 150); k('row2', 'followSc', 0, 1); k('row2', 'hot', 0, 1);
  P.fastForward(X, 'row2', R2, even + 0.45, even + 3.5, 0, 496);
  to('row2', 'hot', even + 3.4, even + 3.6, 1, 0); to('row2', 'loop', even + 3.5, even + 4.0, 0, 1);
  X.beat(even - 0.2, ['row2'], 'an already sorted row: 496 as well');

  // ── "What it saves is moves": the tally; bubble's 250 on a chip; "The question mark": ? 114 darkens ──
  const moves = T('moves'), bubble = T('bubble', 1), qm = T('question');
  to('row', 'tally', moves - 0.1, moves + 0.3, 0, 1);
  to('row', 'm3', bubble - 0.15, bubble + 0.3, 0, 1);
  to('row', 'm2', qm - 0.1, qm + 0.4, 0.42, 1);
  X.beat(moves - 0.1, ['row'], 'what it saves is moves: 30 swaps; bubble made 250');
  X.beat(qm - 0.1, ['row'], 'the ? lane needed 114');
  cam(L, FLAT(BOTH[0], BOTH[1] + 6, BOTH[7] * 0.97), 'linear');
  X.chase = { add: 'selection' };
  return finish(X, 'selection-sort@pencil', 'Scene 4 staged by hand from the creator\'s script v4 (scripts/sorting/takes/04-selection-sort.mjs).');
}
