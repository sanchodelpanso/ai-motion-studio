// SC 05 · the-rule-of-16 (added 2026-12-01 after the creator's teaching core): one day and one year, variances as
// squares (252 of them, sixteen on a side), the rule, three funds divided by sixteen, the news read with it, the coin.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';
export const END16 = [['in', 1], ['a', 2], ['q', 1], ['out1', 1], ['sq', 1], ['root', 2], ['rule', 1], ['cols', 3], ['res', 3], ['ex', 1], ['colsOut', 1], ['news', 1], ['sig12', 1], ['coin', 1], ['flip', 1.5]];

export function build() {
  const X = take(BOARD, 'the-rule-of-16'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a small push in on the squares and on the news.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'bell', type: 'bell', about: 'SC 04\'s washed bell and its odds, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'rule16', type: 'rule16', about: 'ONE DAY σ 0.92% beside the fact sheet\'s VOLATILITY (ANNUALIZED) 15.8%; one day\'s square and 252 of them in a block sixteen on a side, √252 = 15.87 ≈ 16; THE RULE OF 16; three cards, bond fund 8% → 0.5%, global stocks 16% → 1%, tech · crypto 64% → 4%, each with a bar of that size; the clipping MARKET PLUNGES 1.2% marked ≈ 1.2σ; the coin.', means: 'divide any annual volatility by sixteen and you have its ordinary day', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 04's end leaves to the left
  for (const [ch, v] of [['in', 1], ['curve', 1], ['axis', 1], ['sax', 1], ['wash', 1], ['band', 1], ['band2', 1], ['t1', 1], ['t2', 1], ['t3', 1]]) k('bell', ch, 0, v);
  go('bell', 'at.x', .1, 1.1, 800, -1200, 'eio'); go('bell', 'in', 1.1, 1.2, 1, 0);
  k('light', 'k', 0, 1);
  k('camera', 'view', 0, [860, 462, 1.06]); k('camera', 'view', 1.3, [800, 450, 1], 'eio');
  // one day, one year
  const daily = T('daily', 0, 'p0801'), annual = T('annual', 0, 'p0801'), feel = T('feel');
  k('rule16', 'in', 0, 1); k('rule16', 'a', 0, 0); k('rule16', 'a', daily - .5, 0); k('rule16', 'a', daily + .3, 1, 'linear'); k('rule16', 'a', annual - .5, 1); k('rule16', 'a', annual + .3, 2, 'linear');
  go('rule16', 'q', feel - .9, feel - .1, 0, 1, 'linear');
  X.beat(daily - .5, ['rule16'], 'a day\'s sigma is 0.92%; the fact sheet gives a year\'s number, 15.8%');
  // variances add: 252 day-squares, sixteen on a side
  const indep = T('independent', 0, 'p0803'), vars = T('variances'), add = T('add'), days = T('252', 0, 'p0803'), root2 = T('root', 1, 'p0803'), sixteen = T('sixteen', 0, 'p0803');
  go('rule16', 'out1', indep - .7, indep + .2, 0, 1, 'eio');
  k('rule16', 'sq', 0, 0); k('rule16', 'sq', vars - .3, 0); k('rule16', 'sq', vars + .1, .03, 'linear'); k('rule16', 'sq', add - .1, .03); k('rule16', 'sq', days + .9, 1, 'linear');
  k('rule16', 'root', 0, 0); k('rule16', 'root', root2 - .3, 0); k('rule16', 'root', root2 + .5, 1, 'linear'); k('rule16', 'root', sixteen - .3, 1); k('rule16', 'root', sixteen + .6, 2, 'linear');
  k('camera', 'view', vars - .4, [800, 450, 1]); k('camera', 'view', vars + 1.0, [690, 452, 1.3], 'eio'); k('camera', 'view', root2 - .4, [700, 452, 1.26], 'linear'); k('camera', 'view', root2 + .8, [830, 452, 1.14], 'eio');
  X.beat(indep - .5, ['rule16'], 'independent days: their squares add, so 252 days make a square about 16 days on a side');
  // the rule
  const rule = T('rule', 0, 'p0804'), divide = T('divide', 0, 'p0804');
  go('rule16', 'rule', rule - .5, rule + .4, 0, 1); k('camera', 'view', rule - .6, [830, 452, 1.14]); k('camera', 'view', rule + .6, [800, 450, 1], 'eio'); go('rule16', 'ex', divide - .3, divide + 1.2, 0, 1, 'linear');
 
  X.beat(rule - .4, ['rule16'], 'the Rule of 16: annual volatility ÷ 16 ≈ a typical day');
  // three funds
  const bond = T('bond'), half = T('half'), glob = T('global'), one = T('1', 0, 'p0805'), vol = T('volatile'), four = T('4', 0, 'p0805');
  k('rule16', 'cols', 0, 0); k('rule16', 'res', 0, 0);
  for (const [t, r, i] of [[bond, half, 1], [glob, one, 2], [vol, four, 3]]) { k('rule16', 'cols', t - .5, i - 1); k('rule16', 'cols', t + .2, i, 'linear'); k('rule16', 'res', r - .9, i - 1); k('rule16', 'res', r + .3, i, 'linear'); }
  k('camera', 'view', bond - .5, [800, 450, 1]); k('camera', 'view', four + 1.2, [800, 452, 1.015], 'linear');
  X.beat(bond - .5, ['rule16'], '8% → 0.5% a day; 16% → 1%; 64% → 4%');
  // the news, read with it
  const single = T('single'), anchor = T('anchor'), sig = T('one-sigma');
  go('rule16', 'colsOut', single - .5, single + .4, 0, 1, 'eio'); go('rule16', 'news', anchor - .8, anchor + .1, 0, 1, 'linear'); go('rule16', 'sig12', sig - .9, sig + .5, 0, 1, 'linear');
  k('camera', 'view', single - .5, [800, 452, 1.015]); k('camera', 'view', anchor + .4, [800, 450, 1], 'eio'); k('camera', 'view', sig + 1.6, [800, 456, 1.03], 'linear');
  X.beat(anchor - .8, ['rule16'], 'a 1.2% day in a 16% market is barely over one sigma');
  // the catch: it stands on the coin
  const katch = T('catch'), coin = T('coin', 0, 'p0807');
  go('rule16', 'coin', katch + .2, katch + 1.0, 0, 1, 'linear'); k('rule16', 'flip', 0, 0); k('rule16', 'flip', coin - .5, 0); k('rule16', 'flip', coin + .5, 1.5, 'eout');
  k('camera', 'view', katch, [800, 456, 1.03]); k('camera', 'view', L, [800, 452, 1.02], 'eio');
  X.beat(katch, ['rule16'], 'the rule only works if every day is independent, like a coin flip');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 560, 1080);
  X.light(.3, 520, 450, 700); X.light(annual - .6, 1130, 450, 740, 1.0); X.light(feel - 1.0, 780, 450, 920);
  X.light(indep - .4, 480, 620, 520); X.light(add - .2, 690, 450, 800, 2.2); X.light(root2 - .5, 1000, 450, 900); X.light(rule - .4, 800, 260, 900); X.light(divide - .5, 800, 560, 940);
  X.light(bond - .5, 300, 560, 620, 1.0); X.light(glob - .5, 800, 560, 620, 1.0); X.light(vol - .5, 1300, 560, 620, 1.0); X.light(single - .5, 800, 480, 940);
  X.light(sig - 1.1, 1190, 520, 640); X.light(katch, 300, 320, 640);
  return { key: 'the-rule-of-16@desk', graph: X.done('SC 05, the Rule of 16, staged by hand (scripts/sff3d/takes/04b-the-rule-of-16.mjs).') };
}
