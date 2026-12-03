// Ep 3 SC 02 · one-day: a ruled card with one day's two moves cut in half and carried to the mix; three slips on one
// average; the two stocks as two coins; four kinds of day, and on two of them the halves fold flat.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'one-day', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; close on the card and its mix column, back for the slips; a mild tilt while the two coins are tossed; wide on the four day cards, then on the two that cancel.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1.006] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title3', about: 'SC 01\'s title page, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'day', type: 'oneday', about: 'One day on a ruled card (A +2%, B −1%, half of each: +½%), three slips of 10% a year, the two coins, the four day cards.', means: 'returns average; on a day the two disagree the halves cancel', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['ribbon', 1], ['title', 1], ['sub', 1], ['sphere', 1], ['coin', 1], ['toss', 1]]) k('title', ch, 0, v);
  go('title', 'at.x', .05, 1.25, 800, -1250, 'eio'); go('title', 'in', 1.25, 1.3, 1, 0);
  // one day
  const up = T('up', 0, 'p0201'), down = T('down', 0, 'p0201'), hold = T('hold'), half1 = T('half', 0, 'p0201'), plus = T('plus'), minus = T('minus'), your = T('your', 0, 'p0201'), pct = T('percent');
  k('day', 'in', 0, 1); k('day', 'at.x', 0, 2750); go('day', 'at.x', .05, 1.25, 2750, 800, 'eio');
  go('day', 'upA', up - .25, up + .65, 0, 1, 'linear'); go('day', 'dnB', down - .25, down + .6, 0, 1, 'linear'); go('day', 'cut', half1 - .15, half1 + .95, 0, 1, 'linear');
  go('day', 'moveA', plus - .55, plus + .4, 0, 1, 'linear'); go('day', 'moveB', minus - .35, minus + .65, 0, 1, 'linear'); go('day', 'net', your + .1, pct + .15, 0, 1, 'linear');
  X.beat(up - .3, ['day'], 'half of +2 and half of −1: the day is +½%');
  k('camera', 'view', 0, [800, 450, 1.006]); k('camera', 'view', 1.25, [800, 428, 1.0], 'eio'); k('camera', 'view', hold, [800, 426, 1.01], 'linear'); k('camera', 'view', plus - .3, [850, 432, 1.07], 'eio'); k('camera', 'view', pct + .3, [868, 436, 1.1], 'linear');
  // returns average
  const so = T('so', 0, 'p0202'), simply = T('simply'), each = T('each', 0, 'p0202'), ten1 = T('10', 0, 'p0202'), mixW = T('mix', 0, 'p0202'), ten2 = T('10', 1, 'p0202'), noth = T('nothing', 0, 'p0202'), avg = T('average', 1, 'p0202');
  go('day', 'loopR', so + .1, simply + .5, 0, 1, 'linear');
  k('day', 'slips', 0, 0); k('day', 'slips', each - .1, 0); k('day', 'slips', ten1 + .5, 2, 'linear'); k('day', 'slips', mixW - .1, 2); k('day', 'slips', ten2 + .3, 3, 'linear'); go('day', 'avg', noth - .2, avg + .5, 0, 1, 'linear');
  X.beat(so, ['day'], 'returns average: 10% and 10% make 10%');
  k('camera', 'view', simply + .6, [872, 438, 1.105], 'linear'); k('camera', 'view', each + .5, [790, 498, .97], 'eio'); k('camera', 'view', noth, [790, 500, .974], 'linear'); k('camera', 'view', avg + .6, [782, 504, .985], 'linear');   // (the dashed average 80 px inside the foot of the frame)
  // swings do not: the stocks as coins
  const swings = T('swings', 0, 'p0203'), see = T('see'), make = T('make'), every = T('every'), flips = T('flips'), coin = T('coin'), heads = T('heads'), up1 = T('up', 0, 'p0203'), tails = T('tails'), down1 = T('down', 0, 'p0203');
  go('day', 'card', swings - .2, swings + 1.05, 1, 0, 'linear'); go('day', 'coins', see - .25, make + 1.25, 0, 1, 'linear'); go('day', 'toss', flips - .35, heads - .05, 0, 1, 'linear'); go('day', 'sqA', up1 - .3, up1 + .25, 0, 1); go('day', 'sqB', down1 - .3, down1 + .25, 0, 1);
  X.beat(swings, ['day'], 'two coin stocks: heads up 1%, tails down 1%');
  k('camera', 'view', swings - .2, [782, 504, .985]); k('camera', 'view', swings + 1.05, [800, 440, 1.04], 'eio'); k('camera', 'view', every - .2, [800, 442, 1.05], 'linear'); k('camera', 'view', flips - .2, [800, 404, 1.08, 66, 0], 'eio'); k('camera', 'view', coin + .5, [800, 408, 1.09, 66, 0], 'linear'); k('camera', 'view', heads + .5, [800, 462, 1.06], 'eio'); k('camera', 'view', E('1', 1, 'p0203') + .2, [800, 468, 1.075], 'linear');
  // four kinds of day
  const two = T('two', 0, 'p0204'), four = T('four'), both1 = T('both', 0, 'p0204'), mixU = T('mix', 0, 'p0204'), both2 = T('both', 1, 'p0204'), its2 = T('it\'s', 0, 'p0204'), but = T('but'), either = T('either'), halves = T('halves'), cancel = T('cancel'), doesnt = T('doesn\'t'), move = T('move', 0, 'p0204');
  go('day', 'coinsOut', two - .1, four - .1, 0, 1, 'linear'); k('day', 'cards', 0, 0); k('day', 'cards', four - .45, 0); k('day', 'cards', both1 - .25, 4, 'linear');
  go('day', 'mixU', mixU - .2, mixU + .9, 0, 1, 'linear'); go('day', 'mixD', its2 - .3, its2 + .8, 0, 1, 'linear'); go('day', 'mixX', but + .3, either + .9, 0, 1, 'linear'); go('day', 'fold', halves - .1, cancel + .55, 0, 1, 'linear'); go('day', 'zero', doesnt - .2, move + .1, 0, 1);
  X.beat(two, ['day'], 'four kinds of day: the mix moves on two, and on two the halves cancel');
  k('camera', 'view', two - .1, [800, 468, 1.075]); k('camera', 'view', four + .5, [800, 488, .99], 'eio'); k('camera', 'view', but - .2, [806, 490, .995], 'linear'); k('camera', 'view', either + .2, [812, 498, 1.02], 'eio'); k('camera', 'view', move + .4, [814, 500, 1.026], 'linear');   // (all four cards stay whole: the two that cancel are picked out by the loops and by dimming the other two)
  // where the risk goes
  const on = T('on', 0, 'p0205'), each5 = T('each', 0, 'p0205'), full = T('full'), felt = T('felt'), noth5 = T('nothing', 0, 'p0205'), thats = T('that\'s', 0, 'p0205'), into = T('into'), dis = T('disagree');
  go('day', 'pulse', each5 - .1, full + .9, 0, 1, 'linear'); go('day', 'loop0', felt - .1, noth5 + .7, 0, 1, 'linear'); go('day', 'dimAgree', thats - .1, thats + .7, 0, 1); go('day', 'brace', T('goes', 0, 'p0205') - .1, into + .6, 0, 1, 'linear');
  X.beat(on, ['day'], 'each stock still swung 1%; the mix did not: 2 days in 4');
  k('camera', 'view', thats - .2, [816, 502, 1.03], 'linear'); k('camera', 'view', into + .4, [806, 506, 1.0], 'eio'); k('camera', 'view', L, [804, 508, .99], 'linear');
  X.lightFrom(800, 440, 1100);
  X.light(.3, 800, 440, 1080, .9); X.light(plus - .3, 1000, 420, 960); X.light(each, 800, 620, 1000); X.light(swings + .3, 800, 420, 1060); X.light(heads, 700, 520, 980); X.light(tails, 980, 540, 980); X.light(four, 800, 480, 1160); X.light(either, 1100, 480, 980); X.light(into, 1100, 560, 1000);
  return { key: 'one-day@collage', graph: X.done('Ep 3 SC 02 staged by hand (scripts/sff3d/ep3/takes/02-one-day.mjs).') };
}
