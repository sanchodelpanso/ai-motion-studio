// Scene 6 · the rematch (the creator's script v4, chapter 6). Flat front view. The almost-sorted row (race 2's: the 32
// in order but for 31 and 23, washed orange on "except for two"). Three rows, one under another, each played in turn
// with the camera on it: insertion (fast to 69; the tally `38 slides · 31 stops`; on "how far the numbers travel" its
// slide arcs, all short), bubble (the swapped flag; two passes carry the strays home, the third swaps nothing: 90),
// selection (496). "So insertion sort owns almost-sorted lists": out to all three, insertion's 69 looped. "Then how did
// the question mark drop to fifth here": the rows go, race 2's board stands, the ? row orange; "yet beat every textbook
// sort on a full shuffle": the card flips to race 1's board, the ? row on top, looped.
import { start, finish, run, ROW, FLAT, P } from './_row.mjs';

const SC = 0.6, Y = [0, -235, -470], ONE = (r, H = 420) => FLAT(24, Y[r] + 92, H), ALL = FLAT(16, -148, 740), CARD = FLAT(0, 222, 560);
export function build() {
  const { X, T, L, k, init, to } = start('the-rematch');
  const RUN = { insertion: run('insertion', 'almost'), bubble: run('bubble', 'almost'), selection: run('selection', 'almost') };
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: on each row as it plays; out to all three; on the results card.', at: { x: 0, y: 0, z: 0 }, params: { orbit: ONE(0) } });
  const rows = ['insertion', 'bubble', 'selection'];
  rows.forEach((a, r) => X.node({ id: a, type: 'stage', about: `Race 2's almost-sorted row, sorted by ${a} sort.`, means: `${a} sort on an almost-sorted list`, at: { x: 0, y: Y[r], z: 0, sc: SC }, params: ROW(a, { kind: 'almost', mark: '31,23', dropH: 0, ...(a === 'insertion' && { tally: 'slides', tally2: 'stops' }) }) }));
  X.node({ id: 'card', type: 'board', about: 'Race 2\'s results, flipping to race 1\'s.', means: 'the ? lane: fifth on the almost-sorted row, first on the shuffle', params: { rows: 'insertion:69,bubble:90,merge:106,quick:110,?:118,shell:119,heap:225,selection:496', title: 'race 2 · almost sorted', rows2: '?:114,merge:122,quick:138,shell:149,heap:224,insertion:278,bubble:496,selection:496', title2: 'race 1 · shuffled', hero: '?', size: 40 } });
  init('insertion', { in: 0, meter: 0 }); init('bubble', { in: 0, meter: 0 }); init('selection', { in: 0, meter: 0 });
  for (const a of ['bubble', 'selection']) k(a, 'at.a', 0, 0);
  for (const [c, v] of Object.entries({ in: 0, rows: 0, flip: 0, hot: 0, loop: 0 })) k('card', c, 0, v);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e);
  cam(0, ONE(0, 450));

  // ── "That solves our first puzzle: the rematch. The same thirty-two numbers, sorted except for two" ──
  k('insertion', 'in', 0, 1); to('insertion', 'meter', 0.1, 0.5, 0, 1);
  const exc = T('except'); to('insertion', 'marked', exc - 0.1, exc + 0.4, 0, 1);
  X.beat(0, ['insertion'], 'race 2: the same 32, in order but for two');

  // ── "Insertion sort slides each number until it fits … Sixty-nine comparisons." ──
  const ins = T('insertion'), n69 = T('sixty-nine');
  to('insertion', 'name', ins - 0.1, ins + 0.3, 0, 1); to('insertion', 'hot', ins + 0.1, ins + 0.3, 0, 1); to('insertion', 'tally', ins + 0.2, ins + 0.6, 0, 1);
  k('insertion', 'tick', 0, 0); P.fastForward(X, 'insertion', RUN.insertion, ins + 0.3, n69 - 0.05, 0, RUN.insertion.ticks);
  to('insertion', 'hot', n69 - 0.15, n69 + 0.1, 1, 0); to('insertion', 'loop', n69 - 0.05, n69 + 0.45, 0, 1);
  cam(ins - 0.2, ONE(0, 450)); cam(n69 + 1, ONE(0, 430), 'linear');
  X.beat(ins - 0.1, ['insertion'], 'insertion sort: no number has more than two places to go: 69');

  // ── "Its cost was always how far the numbers travel, and here they barely move": its slide arcs, all short ──
  const cost = T('cost');
  to('insertion', 'loop', cost - 0.3, cost, 1, 0); to('insertion', 'travel', cost, T('move') + 0.2, 0, 1, 'linear');
  cam(cost - 0.2, ONE(0, 430)); cam(cost + 0.6, FLAT(6, Y[0] + 60, 470), 'eio');
  X.beat(cost, ['insertion'], 'how far the numbers travel: barely at all');

  // ── "Bubble sort carries the two strays home in two passes. The third pass swaps nothing, and it stops: ninety." ──
  const bub = T('bubble'), third = T('third'), n90 = T('ninety');
  cam(bub - 0.6, FLAT(6, Y[0] + 60, 470)); cam(bub + 0.3, ONE(1), 'eio');
  k('insertion', 'trA', 0, 1); to('insertion', 'trA', bub - 0.6, bub, 1, 0.25);
  to('bubble', 'at.a', bub - 0.6, bub - 0.5, 0, 1, 'linear'); to('bubble', 'in', bub - 0.5, bub + 0.2, 0, 1, 'linear');
  to('bubble', 'meter', bub - 0.2, bub + 0.2, 0, 1); to('bubble', 'name', bub - 0.1, bub + 0.3, 0, 1); to('bubble', 'flag', bub + 0.1, bub + 0.4, 0, 1);
  to('bubble', 'hot', bub + 0.2, bub + 0.4, 0, 1); k('bubble', 'tick', 0, 0);
  const p1 = bub + 0.4, p2 = (p1 + third) / 2;
  k('bubble', 'tick', p1, 0); k('bubble', 'tick', p2, 31, 'linear'); k('bubble', 'tick', third - 0.15, 61, 'linear'); k('bubble', 'tick', n90 - 0.1, 90, 'linear');
  to('bubble', 'hot', n90 - 0.15, n90 + 0.1, 1, 0); to('bubble', 'loop', n90 - 0.05, n90 + 0.45, 0, 1);
  X.beat(bub, ['bubble'], 'bubble sort carries the strays home in two passes');
  X.beat(third - 0.15, ['bubble'], 'the third pass swaps nothing: it stops at 90');

  // ── "Selection sort still hunts through everything that's left: four hundred and ninety-six, as always." ──
  const sel = T('selection'), n96 = T('ninety-six');
  cam(sel - 0.6, ONE(1)); cam(sel + 0.3, ONE(2), 'eio'); to('bubble', 'flag', sel - 0.6, sel - 0.2, 1, 0);
  to('selection', 'at.a', sel - 0.6, sel - 0.5, 0, 1, 'linear'); to('selection', 'in', sel - 0.5, sel + 0.2, 0, 1, 'linear');
  to('selection', 'meter', sel - 0.2, sel + 0.2, 0, 1); to('selection', 'name', sel - 0.1, sel + 0.3, 0, 1); to('selection', 'hot', sel + 0.2, sel + 0.4, 0, 1);
  k('selection', 'tick', 0, 0); P.fastForward(X, 'selection', RUN.selection, sel + 0.4, n96 - 0.05, 0, RUN.selection.ticks);
  to('selection', 'hot', n96 - 0.15, n96 + 0.1, 1, 0); to('selection', 'loop', n96 - 0.05, n96 + 0.45, 0, 1);
  X.beat(sel - 0.1, ['selection'], 'selection sort: 496, as always');

  // ── "So insertion sort owns almost-sorted lists": out to all three, insertion's 69 looped again ──
  const so = T('so'), own = T('owns');
  cam(so - 0.4, ONE(2)); cam(so + 0.6, ALL, 'eio');
  for (const a of ['bubble', 'selection']) to(a, 'loop', so - 0.2, so + 0.2, 1, 0);
  to('insertion', 'travel', so - 0.2, so + 0.2, 1, 0); to('insertion', 'loop', own - 0.1, own + 0.4, 0, 1);
  X.beat(so - 0.2, rows, 'insertion sort owns almost-sorted lists');

  // ── "Then how did the question mark drop to fifth here": the rows go; race 2's board, the ? row orange; "yet beat
  // every textbook sort on a full shuffle": the card flips to race 1's, the ? row first, looped ──
  const then = T('then'), fifth = T('fifth'), yet = T('yet'), shuf = T('shuffle');
  for (const a of rows) { k(a, 'at.a', 0, 1); to(a, 'at.a', then - 0.5, then - 0.1, 1, 0, 'linear'); }
  cam(then - 0.5, ALL); cam(then + 0.2, CARD, 'eio');
  to('card', 'in', then - 0.2, then + 0.2, 0, 1); to('card', 'rows', then - 0.15, then + 0.55, 0, 8, 'linear');
  to('card', 'hot', fifth - 0.1, fifth + 0.15, 0, 1, 'linear');
  to('card', 'flip', yet - 0.1, yet + 0.5, 0, 1);
  to('card', 'loop', shuf - 0.3, shuf + 0.2, 0, 1);
  X.beat(then, ['card'], 'race 2: the ? lane fifth');
  X.beat(yet - 0.1, ['card'], 'race 1: the ? lane first');
  cam(L, FLAT(CARD[0], CARD[1] + 3, CARD[7] * 0.97), 'linear');
  X.chase = { upto: 'insertion', hide: [[40.0, L]] };   // the results board is the scoreboard then
  return finish(X, 'the-rematch@pencil', 'Scene 6 staged by hand from the creator\'s script v4 (scripts/sorting/takes/06-the-rematch.mjs).');
}
