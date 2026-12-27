// Scene 8 · merge sort (the creator's script v4, chapter 8). Flat front view of the tiers part: the race's row on tier
// 0. "splitting the row in half, and the halves in half, down to single numbers": the row splits down five tiers, the
// counter still 0. "A number on its own is already sorted": the single values. "compare their fronts, take the
// smaller, repeat": close on the first merges, slow takes (the fronts orange, `take`). "Each round of merging": out to
// all the tiers, the rounds run, each round's comparisons beside it (16, 20, 26, 29, 31). "thirty-two times five: a
// hundred and sixty": `32 × 5 = 160`; 122 on the counter, `? 114` darkening; "its log, base two": `log₂ 32 = 5`;
// "n times log n": `n × log₂ n`. "needs a second row to copy into": the dashed second row slides out under the row.
import { start, finish, FLAT } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('merge-sort');
  const ROW0 = FLAT(-30, 100, 560), TREE = FLAT(-60, -255, 1040), BOTTOM = FLAT(0, -660, 620), MCLOSE = FLAT(-400, -650, 420), TREE2 = FLAT(-60, -180, 940), PRICE = FLAT(0, 40, 600);
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: the row; out to the tiers as it splits; close on the first merges; out for the rounds.', at: { x: 0, y: 0, z: 0 }, params: { orbit: ROW0 } });
  X.node({ id: 'tiers', type: 'tiers', about: 'The race\'s 32 values split down five tiers and merged back up, a round at a time.', means: 'merge sort: split to singles, merge sorted fronts', params: { memo: '? 114', tall: 3.4, dy: 145 } });
  X.node({ id: 'rule', type: 'pill', about: 'The rule tag above the row.', means: 'the algorithm in one line', at: { x: -60, y: 238, z: 0 }, params: { text: 'split to singles · merge sorted fronts', size: 20, dark: 0 } });
  const MATH = [['m160', '32 × 5 = 160', 0], ['mhalf', '32 · 16 · 8 · 4 · 2 · 1', 0], ['mlog', 'log_2 32 = 5', 0], ['mnlogn', 'n × log_2 n', 1]];
  MATH.forEach(([id, text, dark], i) => X.node({ id, type: 'pill', about: `Merge sort's bound, worked out: ${text}.`, means: 'never more than n times log n comparisons', at: { x: 0, y: -215 - 76 * i, z: 0 }, params: { text, size: 28, dark } }));
  for (const [c, v] of Object.entries({ in: 1, split: 0, tick: 0, hot: 0, bracket: 0, name: 0, meter: 0, rounds: 0, ghost: 0, m1: 0, m2: 0, loop: 0 })) k('tiers', c, 0, v);
  for (const id of ['rule', ...MATH.map(m => m[0])]) k(id, 'in', 0, 0);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e);
  cam(0, ROW0);

  // ── "Merge sort skips sliding altogether": the chip, the counter, ? 114 faint ──
  to('tiers', 'name', 0.1, 0.5, 0, 1); to('tiers', 'meter', 0.3, 0.7, 0, 1); to('tiers', 'm1', 1.0, 1.5, 0, 0.42);
  X.beat(0, ['tiers'], 'merge sort: no sliding at all');

  // ── "It starts without asking a single question—splitting the row in half … down to single numbers" ──
  const single = T('single'), h1 = T('half'), h2 = T('half', 1), nums = T('numbers');
  k('tiers', 'split', single + 0.3, 0); k('tiers', 'split', h1 + 0.2, 1, 'eio'); k('tiers', 'split', h2 + 0.2, 2, 'eio'); k('tiers', 'split', nums + 0.1, 5, 'eio');
  cam(single + 0.2, ROW0); cam(h1 + 0.8, TREE, 'eio');
  to('rule', 'in', single + 0.3, single + 0.7, 0, 1, 'linear');
  X.beat(single, ['tiers'], 'split in half, and in half again, down to single numbers: no comparisons yet');

  // ── "A number on its own is already sorted": the single values ──
  const alone = T('own');
  cam(alone - 0.9, TREE); cam(alone + 0.4, FLAT(-40, -245, 1080), 'eio');
  X.beat(alone - 0.8, ['tiers'], 'a single number is already sorted');

  // ── "Now merge them back. Two sorted piles: compare their fronts, take the smaller, repeat.": slow takes ──
  const now = T('now'), cmp = T('compare'), rep = T('repeat');
  cam(now - 0.2, FLAT(-40, -245, 1080)); cam(now + 1.2, MCLOSE, 'eio');
  to('tiers', 'hot', cmp - 0.3, cmp, 0, 1); to('tiers', 'bracket', cmp - 0.3, cmp, 0, 1);
  k('tiers', 'tick', cmp - 0.1, 0); k('tiers', 'tick', rep + 0.4, 4, 'linear');
  X.beat(cmp - 0.3, ['tiers'], 'compare the fronts, take the smaller');

  // ── "Each round of merging costs at most one comparison per number … five rounds": out; the rounds run ──
  const each = T('each'), fin = T('twenty-twothe') - 0.1;
  to('tiers', 'bracket', each - 0.3, each, 1, 0);
  cam(rep + 0.4, MCLOSE); cam(each + 0.6, TREE, 'eio');
  to('tiers', 'rounds', each, each + 0.4, 0, 1);
  k('tiers', 'tick', each + 0.2, 4); k('tiers', 'tick', each + 2.6, 32, 'linear'); k('tiers', 'tick', fin, 160, 'linear');
  to('tiers', 'hot', fin - 0.1, fin + 0.15, 1, 0);
  X.beat(each, ['tiers'], 'each round: at most one comparison per number; five rounds');

  // ── "Never more than thirty-two times five: a hundred and sixty." ──
  const never = T('never'); to('m160', 'in', never - 0.1, never + 0.3, 0, 1, 'linear');
  X.beat(never - 0.1, ['m160'], 'never more than 32 × 5 = 160');

  // ── "On this row, a hundred and twenty-two—the closest yet, and still eight behind the question mark." ──
  const onr = T('on', 1), qm = T('question');
  cam(onr - 0.4, TREE); cam(onr + 0.6, TREE2, 'eio');
  to('tiers', 'loop', fin, fin + 0.45, 0, 1); to('tiers', 'm1', qm - 0.2, qm + 0.3, 0.42, 1);
  X.beat(onr, ['tiers'], '122 on this row: eight behind the ? lane\'s 114');

  // ── "That five is how many times thirty-two halves down to one: its log, base two." ──
  const lg = T('log'), hv = T('halves', 2); to('mhalf', 'in', hv - 0.1, hv + 0.3, 0, 1, 'linear'); to('mlog', 'in', lg - 0.2, lg + 0.2, 0, 1, 'linear');
  X.beat(lg - 0.2, ['mlog'], 'five rounds: log₂ 32');

  // ── "The size times that, n times log n, is the shape of every fast sort that works by asking." ──
  const nn = T('n'); to('mnlogn', 'in', nn - 0.2, nn + 0.2, 0, 1, 'linear'); to('tiers', 'loop', nn - 0.3, nn, 1, 0);
  X.beat(nn - 0.2, ['mnlogn'], 'n × log₂ n: the shape of every fast sort by asking');

  // ── "Its price: the usual merge sort needs a second row to copy into. Quick sort doesn't." ──
  const price = T('price'), second = T('second');
  for (const [id] of MATH) to(id, 'in', price - 0.4, price, 1, 0, 'linear');
  cam(price - 0.4, TREE2); cam(price + 0.6, PRICE, 'eio');
  to('tiers', 'ghost', second - 0.2, second + 0.8, 0, 1);
  X.beat(price, ['tiers'], 'its price: a second row to copy into');
  cam(L, FLAT(PRICE[0], PRICE[1] + 3, PRICE[7] * 0.97), 'linear');
  X.chase = { add: 'merge', at: T('twenty-twothe') - 0.3 };
  return finish(X, 'merge-sort@pencil', 'Scene 8 staged by hand from the creator\'s script v4 (scripts/sorting/takes/08-merge-sort.mjs).');
}
