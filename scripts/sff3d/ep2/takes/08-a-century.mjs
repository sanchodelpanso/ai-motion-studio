// Ep 2 SC 08 · a-century (keyframe 4 #49): 98 years of American stocks as strips, the average and the standard deviation, the
// rule's 10.0% and the actual 10.0%, and what two points a year cost.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'a-century', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; travels along the strips as they are laid, holds over the path and the bars.', at: { x: 0, y: 0 }, params: { view: [1224, 642, 1.58] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper, its printed grid leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'rule', type: 'rule7', about: 'SC 07\'s rule and table, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'cent', type: 'century', about: 'The S&P 500\'s 98 years as strips on one line, the average, one standard deviation on a pane of glass; then one path, the average\'s line, the wedge, the two sums.', means: 'the rule holds on a real market', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['square', 1], ['label', 1], ['tokens', 2], ['cut', 1], ['gone', 1], ['halved', 1], ['coinOut', 1], ['tuck', 1], ['slip', 1], ['up', 1], ['terms', 6], ['variance', 1], ['blocks', 3], ['ledger', 2.2], ['table', 2.6], ['loop', 1], ['night', 1]]) k('rule', ch, 0, v);
  k('desk', 'grid', 0, 1); k('desk', 'grid', 1.0, 0);
  go('rule', 'at.x', .02, 1.0, 800, -1600, 'eio'); go('rule', 'in', 1.0, 1.05, 1, 0);
  const test = T('test'), hist = T('history'), n98 = T('ninety-eight', 0, 'p0801'), stocks = T('stocks'), n19 = T('nineteen'), thr = T('through', 0, 'p0801'), n25 = T('twenty-five'), div = T('dividends');
  k('cent', 'in', 0, 1); k('cent', 'at.x', 0, 2700); go('cent', 'at.x', .05, 1.1, 2700, 800, 'eio');
  k('cent', 'lay', 0, 0); k('cent', 'lay', test + .3, 0); k('cent', 'lay', div - .1, 101, 'linear'); k('cent', 'tags', 0, 0); k('cent', 'tags', hist - .1, 0); k('cent', 'tags', hist + .3, 1, 'linear'); k('cent', 'tags', hist + .6, 1); k('cent', 'tags', hist + 1.0, 2, 'linear'); k('cent', 'tags', n25 - .3, 2); k('cent', 'tags', n25 + .2, 3, 'linear'); go('cent', 'small', div + .2, div + .9, 0, 1);
  X.beat(0, ['cent'], 'ninety-eight real years, 26 of them down');
  // the average, the swing, the rule
  const avg = T('average', 0, 'p0802'), n119 = T('119'), std = T('standard'), dev = T('deviation'), typ = T('typical', 0, 'p0802'), swg = T('swing', 0, 'p0802'), n19b = T('19', 0, 'p0802'), square = T('square'), halve = T('halve'), dragW = T('drag', 0, 'p0802'), n19c = T('19', 1, 'p0802'), our = T('our'), pred = T('predicts'), n100 = T('100', 0, 'p0802');
  go('cent', 'tagsOut', avg - .3, avg + .5, 0, 1, 'linear'); go('cent', 'avg', avg - .1, n119 + .2, 0, 1, 'linear'); go('cent', 'glass', std - .25, dev + .1, 0, 1, 'linear'); go('cent', 'small', std - .25, std + .25, 1, 0); go('cent', 'band', dev - .1, dev + .7, 0, 1, 'linear'); go('cent', 'typical', typ - .1, swg + .1, 0, 1); go('cent', 'bell', swg + .1, n19b + .4, 0, 1, 'linear'); go('cent', 'lens', swg - .2, n19b + .3, 0, 1, 'linear'); go('cent', 'lensOut', square - .3, square + .4, 0, 1, 'linear'); go('cent', 'square', square - .15, square + .4, 0, 1, 'linear'); go('cent', 'half', halve - .05, n19c + .45, 0, 1, 'linear');
  k('cent', 'rule', 0, 0); k('cent', 'rule', n19c + .2, 0); k('cent', 'rule', pred, .8, 'linear'); k('cent', 'rule', n100 - .2, .8); k('cent', 'rule', n100 + .5, 1.8, 'linear');
  X.beat(avg, ['cent'], 'average 11.9%, standard deviation 19.3%: the rule says 10.0%');
  k('camera', 'view', 0, [1252, 642, 1.52]); k('camera', 'view', 1.1, [748, 461, .98], 'eio'); k('camera', 'view', n98, [752, 461, .985], 'linear'); k('camera', 'view', avg - .3, [760, 461, .99], 'linear'); k('camera', 'view', avg + .2, [800, 450, 1.0], 'eio'); k('camera', 'view', std - .2, [800, 452, 1.0]); k('camera', 'view', dev + .4, [1020, 455, 1.36], 'eio'); k('camera', 'view', n19b + .3, [1024, 457, 1.37], 'linear'); k('camera', 'view', square + .3, [780, 456, 1.0], 'eio'); k('camera', 'view', our, [784, 456, 1.0], 'linear'); k('camera', 'view', pred + .6, [810, 450, 1.02], 'eio');   // (the heading 48 px under the top, AVERAGE clear of the left edge)
  // multiplied
  const mul = T('multiply'), all = T('all', 0, 'p0803'), tog = T('together'), money = T('money', 0, 'p0803'), really = T('really'), m100 = T('100', 0, 'p0803');
  go('cent', 'typical', mul - .2, mul + .2, 1, 0); go('cent', 'fold', mul - .05, money + .3, 0, 1, 'linear'); go('cent', 'actual', really, m100 + .1, 0, 1, 'linear'); go('cent', 'tick', m100 + .2, m100 + 1.0, 0, 1, 'linear');
  X.beat(mul, ['cent'], 'multiplied together, the money grew at 10.0%: the rule and the market agree');
  k('camera', 'view', mul - .2, [810, 450, 1.02]); k('camera', 'view', mul + .7, [800, 456, 1.0], 'eio'); k('camera', 'view', really, [800, 456, 1.0]); k('camera', 'view', m100 + .3, [830, 450, 1.02], 'eio'); k('camera', 'view', T('a', 0, 'p0803') + .4, [832, 450, 1.022], 'linear');
  // two points
  const now = T('now', 0, 'p0804'), two = T('two', 0, 'p0804'), round = T('rounding'), over = T('over', 0, 'p0804'), hund = T('hundred', 0, 'p0804'), grow = T('growing'), rate = T('rate'), six = T('six'), million = T('million', 0, 'p0804'), act = T('actually'), became = T('became'), one = T('one', 0, 'p0804'), vol = T('volatility', 0, 'p0804'), ate = T('ate'), four = T('four', 0, 'p0804'), five = T('five', 0, 'p0804');
  go('cent', 'loop19', two - .05, two + .6, 0, 1, 'linear'); go('cent', 'head', two - .3, two + .3, 1, 0); go('cent', 'cardsOut', over - .1, over + .7, 0, 1, 'linear');
  const but = T('but', 0, 'p0804'), what = T('what', 0, 'p0804'); go('cent', 'night', but - .25, but + .75, 0, 1, 'linear'); go('cent', 'avgC', grow - .1, million + .25, 0, 1, 'linear'); go('cent', 'realC', what - .1, T('million', 1, 'p0804') + .3, 0, 1, 'linear'); go('cent', 'voidK', vol - .2, five + .2, 0, 1, 'linear');
  X.beat(now, ['cent'], 'two points a year: $1.16 million instead of $5.9 million, four dollars in five');
  k('camera', 'view', two - .1, [832, 450, 1.022]); k('camera', 'view', round, [810, 540, 1.08], 'eio'); k('camera', 'view', over, [812, 540, 1.085], 'linear'); k('camera', 'view', over + .9, [770, 452, 1.0], 'eio'); k('camera', 'view', act - .2, [774, 452, 1.01], 'linear'); k('camera', 'view', became + .5, [767, 462, 1.035], 'eio'); k('camera', 'view', vol - .3, [769, 462, 1.04], 'linear'); k('camera', 'view', ate + .2, [1176, 420, 1.42], 'eio'); k('camera', 'view', L, [1180, 420, 1.45], 'linear');
  X.lightFrom(1240, 580, 940);
  X.light(.2, 520, 450, 1040, .9); X.light(n25 - .5, 1080, 450, 1000); X.light(avg, 800, 440, 1120); X.light(dev - .2, 940, 400, 1000); X.light(square - .2, 620, 640, 960); X.light(our, 860, 640, 980); X.light(mul, 800, 450, 1120); X.light(m100 - .2, 1080, 640, 960); X.light(two - .2, 880, 640, 900); X.light(over, 800, 430, 1120); X.light(act, 780, 640, 1080);
  return { key: 'a-century@collage', graph: X.done('Ep 2 SC 08 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/08-a-century.mjs).') };
}
