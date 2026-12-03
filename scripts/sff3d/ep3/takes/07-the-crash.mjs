// Ep 3 SC 07 · the-crash: the tag CORRELATION 0.2 loses a pin and hangs loose; then the black torn sheet: seven kinds of
// stocks in 2000, 45 points apart, and the same seven in 2008, all down; they shudder as one; the small chalk square
// fills as its correlation runs to one; and bonds, the one square above the line.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-crash', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Close on the tag as it comes loose; then along the desk onto the black sheet: the seven, the small square, bonds.', at: { x: 0, y: 0 }, params: { view: [846, 454, .99] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'th', type: 'thirty', about: 'SC 06\'s strips; the tag CORRELATION 0.2 loses a pin and swings loose.', means: '0.2 is a habit of ordinary years, not a law', at: { x: 800, y: 450 } });
  X.node({ id: 'seven', type: 'seven', about: 'The black torn sheet: seven kinds of stocks on a chalk scale, 2000 (45 points apart) then 2008 (all down); the small square of the mix filling as its correlation goes to one; bonds above the line.', means: 'in a crash everything falls together, so nothing cancels; only something that falls for another reason holds', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['sq', 1], ['cut', 4], ['sum', 1], ['ownUp', 1], ['legend', 2], ['news', 3], ['fly', 1], ['gone', 1], ['loopS', 1], ['wave', 1], ['stage', 1], ['tag', 1], ['bars', 5], ['curve', 1], ['floor', 1], ['more', 1], ['key', 1], ['press', 3], ['slips', 3], ['piles', 3], ['b31', 1], ['link', 1], ['linkOut', 1], ['stays', 1]]) k('th', ch, 0, v);
  k('th', 'piles', .15, 3); k('th', 'piles', 1.3, 0, 'linear');   // the three pile tags go before the close look at the tag
  // a habit, not a law: the tag comes loose
  const that = T('that', 0, 'p0701'), isnt = T('isn\'t'), habit = T('habit'), meas = T('measured'), sl = meas + .25;
  go('th', 'loose', isnt - .05, habit + 1.0, 0, 1, 'linear');
  go('th', 'at.x', sl, sl + 1.25, 800, -1250, 'eio'); go('th', 'in', sl + 1.25, sl + 1.3, 1, 0);
  X.beat(that, ['th'], 'the tag CORRELATION 0.2 loses a pin: a habit, not a law');
  // 2000: seven kinds, 45 points apart
  const seven = T('seven', 0, 'p0702'), kinds = T('kinds'), foreign = T('foreign'), best = T('best', 0, 'p0702'), n23 = T('23'), n22 = T('22'), f45 = T('forty-five'), points = T('points'), so = T('so', 0, 'p0702'), worked = T('worked');
  k('seven', 'in', 0, 1); k('seven', 'at.x', 0, 2750); go('seven', 'at.x', sl, sl + 1.25, 2750, 800, 'eio');
  k('seven', 'tiles', 0, 0); k('seven', 'tiles', seven - .15, 0); k('seven', 'tiles', kinds + .6, 7, 'linear'); go('seven', 'names', kinds + .2, foreign + .5, 0, 1, 'linear');
  go('seven', 'spread', best - .15, n23 + .2, 0, 1, 'linear'); go('seven', 'figs', n23 - .15, n23 + .3, 0, 1);
  k('seven', 'pick', 0, 0); k('seven', 'pick', n23 + .1, 0); k('seven', 'pick', n22 + .3, 1, 'linear');
  go('seven', 'bracket', f45 - .1, points + .35, 0, 1, 'linear'); go('seven', 'ok', so + .15, worked + .1, 0, 1, 'linear');
  X.beat(seven, ['seven'], '2000: the best +23%, the worst −22%: 45 points apart');
  // 2008: the same seven, all down
  const two8 = T('two', 0, 'p0703'), same = T('same', 0, 'p0703'), best8 = T('best', 0, 'p0703'), n29 = T('29'), n43 = T('43'), notW = T('not', 0, 'p0703'), up8 = T('up', 0, 'p0703'), canc = T('cancelled');
  go('seven', 'bracket', two8 - .3, two8 + .1, 1, 0, 'linear'); go('seven', 'ok', two8 - .3, two8, 1, 0, 'linear'); k('seven', 'pick', two8 - .3, 1); k('seven', 'pick', two8 + .1, 0, 'linear');
  go('seven', 'year', two8 - .1, two8 + .45, 0, 1); go('seven', 'fall', same - .1, best8 + .35, 0, 1, 'linear');
  k('seven', 'pick', n29 - .1, 0); k('seven', 'pick', n43 + .3, 1, 'linear'); go('seven', 'note', notW - .05, up8 + .3, 0, 1);
  X.beat(two8, ['seven'], '2008: −29% to −43%, not one up');
  // everything falls together: correlations go to one
  const people = T('people'), can = T('can'), every = T('everything'), tog = T('together'), old = T('old'), saying = T('saying'), corr = T('correlations'), one4 = T('one', 0, 'p0704'), at4 = T('at', 0, 'p0704'), whole = T('whole'), again = T('again');
  k('seven', 'panic', 0, 0); k('seven', 'panic', people, 0); k('seven', 'panic', can + 1.3, 1, 'linear'); k('seven', 'panic', every - .1, 1); k('seven', 'panic', tog + .9, 2, 'linear');
  go('seven', 'sq', old - .2, saying + .5, 0, 1, 'linear'); k('seven', 'rho', 0, .2); k('seven', 'rho', corr - .1, .2); k('seven', 'rho', one4 + .35, 1, 'linear'); go('seven', 'whole', whole - .2, again + .5, 0, 1, 'linear');
  X.beat(every, ['seven'], 'in a panic everything falls together: the correlation goes to one and the square is whole again');
  // what held up: bonds
  const held = T('held'), it5 = T('it', 0, 'p0705'), up5 = T('up', 1, 'p0705'), prot = T('protection'), diff = T('different'), reasons = T('reasons'), notm = T('not', 0, 'p0705'), one5 = T('one', 0, 'p0705');
  go('seven', 'bonds', it5 - .1, up5 + .6, 0, 1, 'linear'); go('seven', 'loopB', prot - .1, T('owning') + .5, 0, 1, 'linear'); go('seven', 'tie', notm - .1, T('same', 0, 'p0705') + .3, 0, 1, 'linear');
  const wasnt = T('wasn\'t'), stock5 = T('stock', 0, 'p0705'), owning = T('owning');
  k('seven', 'panic', wasnt - .1, 2); k('seven', 'panic', stock5 + .4, 3, 'linear'); k('seven', 'panic', notm + .2, 3); k('seven', 'panic', Math.min(L - .05, one5 + .5), 4, 'linear');
  X.beat(it5, ['seven'], 'bonds, +5%: the one thing that fell for another reason');
  k('camera', 'view', 0, [846, 454, .99]); k('camera', 'view', that + .2, [600, 340, 1.4], 'eio'); k('camera', 'view', sl, [606, 343, 1.43], 'linear'); k('camera', 'view', sl + 1.25, [640, 443, 1.14], 'eio'); k('camera', 'view', f45 - .5, [650, 444, 1.16], 'linear');
  k('camera', 'view', f45 + .6, [736, 442, 1.145], 'eio'); k('camera', 'view', two8 - .3, [740, 442, 1.15], 'linear'); k('camera', 'view', two8 + .9, [650, 444, 1.15], 'eio'); k('camera', 'view', canc + .4, [644, 440, 1.165], 'linear');
  // close on the seven while they shudder; then wide for the small square and bonds
  k('camera', 'view', people + .5, [607, 552, 1.55], 'eio'); k('camera', 'view', old - .5, [610, 553, 1.57], 'linear'); k('camera', 'view', old + .8, [852, 474, 1.05], 'eio'); k('camera', 'view', held - .2, [848, 472, 1.065], 'linear'); k('camera', 'view', T('protection') - .3, [848, 471, 1.067], 'linear'); k('camera', 'view', T('reasons') + .6, [834, 462, 1.1], 'eio'); k('camera', 'view', T('not', 0, 'p0705') + .2, [834, 462, 1.103], 'linear'); k('camera', 'view', L, [846, 468, 1.07], 'eio');
  X.lightFrom(700, 520, 1080);
  X.light(that, 440, 280, 900); X.light(sl, 760, 460, 1060); X.light(best, 700, 400, 1000); X.light(two8, 700, 540, 980); X.light(old, 1100, 520, 1000); X.light(it5, 1200, 360, 960); X.light(notm, 760, 520, 1060);
  return { key: 'the-crash@collage', graph: X.done('Ep 3 SC 07 staged by hand (scripts/sff3d/ep3/takes/07-the-crash.mjs).') };
}
