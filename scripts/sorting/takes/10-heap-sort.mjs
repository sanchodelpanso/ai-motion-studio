// Scene 10 · heap sort (the creator's script v4, chapter 10). Flat front view of the heap part. "turns the row into a
// tree": the row lifts into a tree; "Each number has up to two below it": its edges; "every parent is bigger than its
// children": the build, slow at first (`parent`, the pair compared in orange), then fast: 32 on top. "Swap the top to
// the end of the row": the first extraction, slow; "Repair the tree. Repeat.": the repair; "two hundred and
// twenty-four in all": fast to 224; "more than quick sort or merge sort": `quick: 138`, `merge: 122` darken. "The Linux
// kernel's own sort function": Linux's logo. "Every classic textbook sort just had its turn": the tree goes, race 1's
// board stands, the ? row orange on "question mark's", looped on "what beat them all".
import { start, finish, FLAT } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('heap-sort');
  const TREEV = FLAT(0, 405, 1000), CARD = FLAT(0, 330, 560);
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view of the row and its tree; then the results card.', at: { x: 0, y: 0, z: 0 }, params: { orbit: TREEV } });
  X.node({ id: 'heap', type: 'heap', about: 'The race\'s 32 values as a heap: built, then the top pulled to the end of the row, again and again.', means: 'heap sort: build a max-tree, pull the top to the end, repair', params: { memo: 'quick: 138|merge: 122' } });
  X.node({ id: 'rule', type: 'pill', about: 'The rule tag above the tree.', means: 'the algorithm in one line', at: { x: 0, y: 826, z: 0 }, params: { text: 'build max-tree · pull top to end · repair', size: 20, dark: 0 } });
  X.node({ id: 'linux', type: 'logos', about: 'Linux: the kernel\'s own sort function is a heap sort.', means: 'heap sort runs inside the Linux kernel', at: { x: 590, y: 380, z: 0 }, params: { ids: 'linux-logo', size: 180, gap: 30 } });
  X.node({ id: 'card', type: 'board', about: 'Race 1\'s results: every textbook sort under the ? lane.', means: 'no textbook sort caught the ? lane\'s 114', at: { x: 0, y: 175, z: 0 }, params: { rows: '?:114,merge:122,quick:138,shell:149,heap:224,insertion:278,bubble:496,selection:496', title: 'race 1 · shuffled', hero: 'heap,?', size: 40 } });
  for (const [c, v] of Object.entries({ in: 1, tree: 0, tick: 0, hot: 0, lines: 0, ptr: 0, values: 0, name: 0, meter: 0, loop: 0, m1: 0, m2: 0 })) k('heap', c, 0, v);
  k('heap', 'at.a', 0, 1); k('rule', 'in', 0, 0); k('linux', 'in', 0, 0);
  for (const [c, v] of Object.entries({ in: 0, rows: 0, flip: 0, hot: 0, loop: 0, hot2: 0, loop2: 0 })) k('card', c, 0, v);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e), tk = (t, v, e = 'linear') => k('heap', 'tick', t, v, e);
  cam(0, TREEV);

  // ── "Heap sort turns the row into a tree, and sorts by pulling the biggest number off the top" ──
  to('heap', 'name', 0.1, 0.5, 0, 1); to('heap', 'meter', 0.3, 0.7, 0, 1);
  const tree = T('tree'); to('heap', 'tree', tree - 1.0, tree + 0.6, 0, 1, 'linear');
  to('rule', 'in', T('top') - 0.2, T('top') + 0.2, 0, 1, 'linear');
  X.beat(0, ['heap'], 'heap sort: the row becomes a tree');

  // ── "Each number has up to two below it": the edges, the numbers ──
  const each = T('each'); to('heap', 'lines', each - 0.1, each + 0.7, 0, 1); to('heap', 'values', each + 0.2, each + 0.6, 0, 1);
  to('heap', 'm1', each + 0.5, each + 1.0, 0, 0.42); to('heap', 'm2', each + 0.7, each + 1.2, 0, 0.42);
  X.beat(each - 0.1, ['heap'], 'each number has up to two below it');

  // ── "First it rearranges them so every parent is bigger than its children": the build, slow then fast ──
  const first = T('first'), heapW = T('heap', 1);
  for (const c of ['hot', 'ptr']) to('heap', c, first - 0.1, first + 0.2, 0, 1);
  tk(0, 0); tk(first + 0.3, 0); tk(T('children') - 0.9, 4); tk(heapW - 0.1, 52);
  to('heap', 'ptr', heapW - 0.3, heapW, 1, 0); to('heap', 'hot', heapW - 0.3, heapW, 1, 0);
  X.beat(first, ['heap'], 'every parent bigger than its children');
  X.beat(heapW - 0.1, ['heap'], 'a heap: the biggest on top');

  // ── "Swap the top to the end of the row, where it belongs. Repair the tree. Repeat." ──
  const swap = T('swap'), rep = T('repair'), again = T('repeat');
  to('heap', 'hot', swap - 0.2, swap, 0, 1); tk(swap, 52); tk(T('belongs'), 52.95, 'eio');
  to('heap', 'ptr', rep - 0.2, rep, 0, 1); tk(rep, 53); tk(again + 0.6, 61);
  X.beat(swap - 0.2, ['heap'], 'the top swapped to the end of the row');
  X.beat(rep - 0.2, ['heap'], 'repair the tree; repeat');

  // ── "Each repair asks two questions a level … two hundred and twenty-four in all" ──
  const each2 = T('each', 1), n224 = T('twenty-four');
  to('heap', 'ptr', each2 - 0.1, each2 + 0.2, 1, 0);
  tk(each2 + 0.2, 61); tk(each2 + 1.6, 85, 'eio'); tk(n224 - 0.1, 224);
  to('heap', 'hot', n224 - 0.2, n224 + 0.1, 1, 0); to('heap', 'loop', n224, n224 + 0.45, 0, 1);
  X.beat(each2, ['heap'], 'two questions a level: 224 in all');

  // ── "more than quick sort or merge sort" ──
  // the results card stands in the emptied tree, heap's row orange
  const more = T('more'), q = T('quick'), m = T('merge'); to('heap', 'm1', q - 0.2, q + 0.3, 0.42, 1); to('heap', 'm2', m - 0.2, m + 0.3, 0.42, 1);
  to('card', 'in', more - 0.4, more, 0, 1); to('card', 'rows', more - 0.2, more + 0.8, 0, 8, 'linear'); to('card', 'hot', more + 0.6, more + 0.8, 0, 1, 'linear');
  X.beat(more - 0.4, ['heap', 'card'], 'more than quick sort\'s 138 or merge sort\'s 122');

  // ── "But its worst row costs about the same as its usual one, and it needs no second row." ──
  const but = T('but'); cam(but, TREEV); cam(T('linux') - 0.4, FLAT(60, 405, 980), 'linear');
  to('heap', 'loop', but - 0.2, but + 0.2, 1, 0);

  // ── "The Linux kernel's own sort function is a heap sort." ──
  const lx = T('linux'); to('linux', 'in', lx - 0.15, lx + 0.35, 0, 1);
  X.beat(lx - 0.15, ['linux'], 'the Linux kernel\'s sort is a heap sort');

  // ── "Every classic textbook sort just had its turn—and not one of them caught the question mark's hundred and
  // fourteen. So what beat them all?" ──
  const every = T('every', 1), qm = T('question'), what = T('what');
  to('linux', 'in', every - 0.6, every - 0.2, 1, 0, 'linear'); to('heap', 'at.a', every - 0.5, every - 0.1, 1, 0, 'linear'); to('rule', 'in', every - 0.5, every - 0.1, 1, 0, 'linear');
  cam(every - 0.5, FLAT(60, 405, 980)); cam(every + 0.3, CARD, 'eio');
  to('card', 'hot', every - 0.3, every, 1, 0, 'linear');
  to('card', 'hot2', qm - 0.1, qm + 0.15, 0, 1, 'linear'); to('card', 'loop2', what - 0.1, what + 0.35, 0, 1);
  X.beat(every, ['card'], 'every textbook sort had its turn: none caught 114');
  cam(L, FLAT(CARD[0], CARD[1] + 3, CARD[7] * 0.97), 'linear');
  X.chase = { upto: 'quick', hide: [[26.4, L]] };   // heap lands on the results board itself (26.5)
  return finish(X, 'heap-sort@pencil', 'Scene 10 staged by hand from the creator\'s script v4 (scripts/sorting/takes/10-heap-sort.mjs).');
}
