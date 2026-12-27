// Scene 5 · insertion sort (the creator's script v4, chapter 5). Flat front view. The row, its chip on "Insertion",
// race one's `278 · 6th` faint by the counter. "It sorts the way you'd sort a hand of cards": close on the left end,
// six slow ticks, the `key` chip on the value being slid (`shift`, `shift`, `keep`…); "The left part of the row is
// always sorted": the frame round [0, i] grows a place per number; "Every comparison either slides…": fast, the tally
// `slides · stops` climbing; `278`, `250 slides · 28 stops`; "how far the numbers have to travel": each value's slide
// as an arc under the row, one after another, then `250`; "And remember insertion sort": the arcs fade and the ? chip
// stands beside the name.
import { start, finish, rule, run, ROW, WIDE, CLOSE, FLAT, PX, P, SLOW } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('insertion-sort');
  const R = run('insertion'), TRAVEL = FLAT(10, 105, 700);
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: the row; close on its left end for the slow ticks; out; lower for the slide arcs.', at: { x: 0, y: 0, z: 0 }, params: { orbit: WIDE } });
  X.node({ id: 'row', type: 'stage', about: 'The race\'s 32 shuffled values, sorted by insertion sort.', means: 'insertion sort, step by step', params: ROW('insertion', { memo: 'race 1: 278 · 6th|race 2: 69 · 1st', tally: 'slides', tally2: 'stops' }) });
  rule(X, 'rule', 'take next item · slide left until it fits', { x: -215 });
  X.node({ id: 'sum', type: 'pill', about: 'The slides added up, under the arcs.', means: 'its cost is how far the numbers travel', at: { x: 0, y: -205, z: 0 }, params: { text: '250 places travelled', size: 22, dark: 0 } });
  X.node({ id: 'qm', type: 'pill', about: 'The ? lane\'s chip beside insertion\'s name.', means: 'the ? lane is built on insertion sort', at: { x: -178, y: 302, z: 0 }, params: { text: '?', size: 26, dark: 1 } });
  X.node({ id: 'hand', type: 'cards', about: 'A hand of playing cards: the 5 slides left into place between 4 and 7.', means: 'insertion sort is how you sort a hand of cards', at: { x: -612, y: 6, z: 0, sc: 0.62 } });
  init('row'); k('rule', 'in', 0, 0); k('hand', 'in', 0, 0); k('hand', 'slot', 0, 0); k('sum', 'in', 0, 0); k('qm', 'in', 0, 0);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e), tk = (t, v, e = 'linear') => k('row', 'tick', t, v, e);
  cam(0, WIDE);

  // ── "Insertion sort came sixth in race one": the chip; 278 · 6th faint ──
  to('row', 'name', 0.1, 0.6, 0, 1); const sixth = T('sixth'), won = T('won'); to('row', 'm1', sixth - 0.1, sixth + 0.4, 0, 0.42); to('row', 'm2', won - 0.1, won + 0.4, 0, 0.42);
  X.beat(0, ['row'], 'insertion sort: sixth in race one, the rematch\'s winner');

  // ── "a hand of cards: take the next number, slide it left…": close on the left end; six slow ticks ──
  const sorts = T('sorts'), s0 = sorts + 0.35, s1 = T('smaller') + 0.35;
  // the close on the row's left end, a little wider: the hand of cards in the room left of the row while it is named
  const CLOSEH = FLAT(-368, 128, 482);
  cam(sorts - 0.5, FLAT(WIDE[0] - 30, WIDE[1] - 6, WIDE[7] * 0.93), 'linear'); cam(sorts + 0.4, CLOSEH, 'eio');
  const hand = T('hand'), slide = T('slide'), smaller = T('smaller'), leftW = T('left', 1);
  to('hand', 'in', hand - 0.25, hand + 0.65, 0, 1, 'linear');
  k('hand', 'slot', T('take') - 0.1, 0); k('hand', 'slot', T('take') + 0.5, 0.25, 'eout'); k('hand', 'slot', slide - 0.05, 0.25); k('hand', 'slot', smaller - 0.1, 0.85, 'eio'); k('hand', 'slot', smaller + 0.25, 1, 'ein');
  k('hand', 'in', leftW - 0.4, 1); k('hand', 'in', leftW + 0.1, 0, 'linear');
  X.beat(hand - 0.25, ['hand'], 'a hand of cards: the 5 slides left until the card before it is smaller');
  to('row', 'follow', sorts - 0.5, sorts + 0.4, 0, 1); k('row', 'followAt', 0, 8.4); k('row', 'followY', 0, 318); k('row', 'followSc', 0, 0.78);
  to('row', 'm1', sorts - 0.5, sorts - 0.1, 0.42, 0); to('row', 'm2', sorts - 0.5, sorts - 0.1, 0.42, 0);
  for (const c of ['hot', ...SLOW]) to('row', c, sorts - 0.2, sorts + 0.15, 0, 1);
  to('rule', 'in', sorts, sorts + 0.4, 0, 1, 'linear');
  tk(0, 0); tk(s0, 0); tk(s1, 6);
  X.beat(sorts, ['row'], 'take the next number, slide it left until the one before it is smaller');

  // ── "The left part of the row is always sorted. It just grows": the frame round [0, i]; quicker ticks ──
  const left = T('left', 1), every = T('every');
  for (const c of ['bracket', 'verdict', 'pause', 'values', 'index', 'lift']) to('row', c, s1 - 0.05, s1 + 0.25, 1, 0);
  to('row', 'frame', left - 0.2, left + 0.25, 0, 1);
  cam(s1, CLOSEH, 'linear'); cam(s1 + 1.0, WIDE, 'eio'); to('row', 'follow', s1, s1 + 1.0, 1, 0);
  tk(every - 0.1, 40, 'linear');
  X.beat(left - 0.2, ['row'], 'the left part is always sorted; it grows a number at a time');

  // ── "Every comparison either slides a number one place, or ends its slide": the tally; fast to 278 ──
  const two = T('two'), so = T('so');
  to('row', 'tally', every - 0.15, every + 0.25, 0, 1);
  P.fastForward(X, 'row', R, every - 0.1, two - 0.1, 40, 278);
  to('row', 'loop', two - 0.1, two + 0.45, 0, 1); to('row', 'frame', two - 0.15, two + 0.25, 1, 0);
  X.beat(every - 0.1, ['row'], 'a comparison slides a number one place, or ends its slide');
  X.beat(two - 0.1, ['row'], '278: 250 slides, 28 stops');

  // ── "how far the numbers have to travel": the marks go; each slide an arc under the row; 250 ──
  for (const c of ['ptr', 'hot']) to('row', c, so - 0.4, so - 0.05, 1, 0);
  to('row', 'loop', so - 0.4, so - 0.05, 1, 0);
  cam(so - 0.5, WIDE); cam(so + 0.5, TRAVEL, 'eio');
  const tr0 = T('cost') - 0.05, tr1 = T('travel') + 0.9;
  to('row', 'travel', tr0, tr1, 0, 1, 'linear');
  to('sum', 'in', tr1 - 0.1, tr1 + 0.3, 0, 1, 'linear');
  X.beat(tr0, ['row', 'sum'], 'its cost is how far the numbers travel: 250 places');

  // ── "And remember insertion sort: the question mark is built on it": the arcs fade; the ? chip by the name ──
  const and_ = T('remember'), qm = T('question');
  k('row', 'trA', 0, 1); to('row', 'trA', and_ - 0.3, and_ + 0.4, 1, 0); to('sum', 'in', and_ - 0.3, and_ + 0.1, 1, 0, 'linear');
  cam(and_ - 0.3, TRAVEL); cam(and_ + 0.6, WIDE, 'eio');
  to('qm', 'in', qm - 0.15, qm + 0.25, 0, 1, 'linear');
  X.beat(qm - 0.15, ['row', 'qm'], 'the ? lane is built on insertion sort');
  cam(L, FLAT(WIDE[0], WIDE[1] + 4, WIDE[7] * 0.97), 'linear');
  X.chase = { add: 'insertion' };
  return finish(X, 'insertion-sort@pencil', 'Scene 5 staged by hand from the creator\'s script v4 (scripts/sorting/takes/05-insertion-sort.mjs).');
}
