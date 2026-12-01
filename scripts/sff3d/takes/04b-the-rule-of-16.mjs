// SC 05 · the-rule-of-16 (the creator's beginner's version, 2026-12-01): the fact sheet's 15.8% a year and an empty card ONE
// DAY, 252 days stacked into a square sixteen on a side, the rule, three sums with their bars on one line, a headline
// beside a normal day, and the days flipping at random beside the coin. No Greek letters.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';
export const END16 = [['in', 1], ['a', 2], ['loop', 1], ['q', 1], ['out1', 1], ['sq', 1], ['side', 2], ['root', 2], ['rule', 1], ['ex', 1], ['cols', 3], ['div', 3], ['res', 3], ['eight', 1], ['colsOut', 1], ['news', 1], ['pill', 1], ['newsOut', 1], ['back', 1], ['pulse', 1], ['coin', 1], ['toss', 1]];

export function build() {
  const X = take(BOARD, 'the-rule-of-16'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a small push in on the squares and on the news.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'bell', type: 'bell', about: 'SC 04\'s washed bell and its odds, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'rule16', type: 'rule16', about: 'The fact sheet\'s 15.8% a year, an arrow ÷ ? to an empty card ONE DAY; 252 days as small tiles, each up or down at random, stacked into a square sixteen on a side, √252 ≈ 16; THE RULE OF 16 and 15.8% ÷ 16 ≈ ±1% a day; three cards with their sums (bond fund ±0.5%, global stocks ±1%, tech · crypto ±4%) over three bars on one line; the clipping MARKET PLUNGES 1.2% with NORMAL DAY ~1.0% beside TODAY 1.2%; the square of days again and the coin.', means: 'divide any annual volatility by sixteen and you have its typical daily swing, up or down', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 04's end leaves to the left
  for (const [ch, v] of [['in', 1], ['curve', 1], ['axis', 1], ['sax', 1], ['wash', 1], ['band', 1], ['band2', 1], ['t1', 1], ['t2', 1], ['t3', 1]]) k('bell', ch, 0, v);
  go('bell', 'at.x', .1, 1.1, 800, -1200, 'eio'); go('bell', 'in', 1.1, 1.2, 1, 0);
  k('light', 'k', 0, 1);
  k('camera', 'view', 0, [860, 462, 1.06]); k('camera', 'view', 1.0, [800, 450, 1], 'eio');
  // the year's number first; then the empty card, and the arrow that has to be found
  const fact = T('fact'), pct = T('158', 0, 'p0801'), soHow = T('so', 0, 'p0802'), dailyW = T('daily', 0, 'p0802'), feel = T('feel');
  k('rule16', 'in', 0, 1); k('rule16', 'a', 0, 0); k('rule16', 'a', Math.max(.95, fact - .4), 0); k('rule16', 'a', Math.max(.95, fact - .4) + .9, 1, 'eout'); k('rule16', 'a', soHow - .2, 1); k('rule16', 'a', soHow + .8, 2, 'linear');
  go('rule16', 'loop', pct - .1, pct + .8, 0, 1, 'eio'); go('rule16', 'q', dailyW - .2, dailyW + 1.0, 0, 1, 'linear');
  k('camera', 'view', fact + .2, [560, 446, 1.1], 'eio'); k('camera', 'view', soHow - .4, [566, 446, 1.13], 'linear'); k('camera', 'view', soHow + .8, [800, 450, 1], 'eio'); k('camera', 'view', feel + .6, [806, 448, 1.02], 'linear');
  X.beat(fact - .8, ['rule16'], 'a fact sheet gives a year\'s number, 15.8%, not a day\'s: divide by what?');
  // a day, up or down at random; 252 of them make a square, sixteen on a side
  const bec = T('because', 0, 'p0803'), rand = T('random'), line = T('line', 0, 'p0803'), days = T('252', 0, 'p0803'), stack = T('stack'), by = T('roughly', 0, 'p0803'), square = T('square', 1, 'p0803'), gives = T('gives'), magic = T('magic'), six = T('sixteen', 0, 'p0803');
  go('rule16', 'out1', bec - .5, bec + .4, 0, 1, 'eio');
  k('rule16', 'sq', 0, 0); k('rule16', 'sq', bec + .1, 0); k('rule16', 'sq', bec + .7, .03, 'linear'); k('rule16', 'sq', rand + .8, .03); k('rule16', 'sq', line + .2, .2, 'linear'); k('rule16', 'sq', days - .2, .5, 'linear'); k('rule16', 'sq', stack + .5, 1, 'eio');
  k('rule16', 'side', 0, 0); k('rule16', 'side', by - .1, 0); k('rule16', 'side', by + .6, 1, 'linear'); k('rule16', 'side', by + .8, 1); k('rule16', 'side', by + 1.6, 2, 'linear');
  k('rule16', 'root', 0, 0); k('rule16', 'root', gives - .1, 0); k('rule16', 'root', gives + .5, 1, 'linear'); k('rule16', 'root', six - .3, 1); k('rule16', 'root', six + .6, 2, 'linear');
  k('camera', 'view', bec - .4, [806, 448, 1.02]); k('camera', 'view', bec + .9, [540, 628, 2.1], 'eio'); k('camera', 'view', rand + 1.6, [556, 622, 2.05], 'linear'); k('camera', 'view', line + .9, [650, 560, 1.6], 'eio'); k('camera', 'view', days + .4, [664, 490, 1.34], 'eio'); k('camera', 'view', by + 1.6, [672, 484, 1.3], 'linear'); k('camera', 'view', gives + .4, [848, 470, 1.12], 'eio');
  X.beat(bec - .4, ['rule16'], 'random days: 252 of them make a square about sixteen on a side');
  // the rule
  const rule = T('rule', 0, 'p0804'), divide = T('divide', 0, 'p0804'), fund = T('158', 0, 'p0804'), normal = T('normal', 0, 'p0804');
  go('rule16', 'rule', rule - .5, rule + .4, 0, 1); k('camera', 'view', rule - .6, [848, 470, 1.12]); k('camera', 'view', rule + .6, [800, 450, 1], 'eio'); k('camera', 'view', fund - .3, [800, 452, 1.01], 'linear'); go('rule16', 'ex', fund - .2, normal + .3, 0, 1, 'linear');
  X.beat(rule - .4, ['rule16'], 'the Rule of 16: annual volatility ÷ 16 ≈ a typical daily swing, up or down: 15.8% → ±1%');
  // three investments: each whole sum stays on its card, the ÷ 16 well before its result; the bars on one line
  const bond = T('bond'), div1 = T('divide', 0, 'p0805'), half = T('half-a-percent'), glob = T('global'), pc16 = T('16', 0, 'p0805'), one = T('1', 0, 'p0805'), tech = T('tech'), pc64 = T('64', 0, 'p0805'), four = T('4', 0, 'p0805'), tues = T('tuesday');
  for (const ch of ['cols', 'div', 'res']) k('rule16', ch, 0, 0);
  for (const [t, d, r, i] of [[bond, div1, half, 1], [glob, pc16 + .1, one, 2], [tech, pc64, four, 3]]) { k('rule16', 'cols', t - .5, i - 1); k('rule16', 'cols', t + .2, i, 'linear'); const dd = Math.min(d, r - 1.15); k('rule16', 'div', dd - .15, i - 1); k('rule16', 'div', dd + .25, i, 'linear'); k('rule16', 'res', r - .15, i - 1); k('rule16', 'res', r + .9, i, 'linear'); }
  go('rule16', 'eight', four + .7, four + 1.5, 0, 1, 'eio');
  k('camera', 'view', bond - .5, [800, 452, 1.01]); k('camera', 'view', bond + .6, [800, 450, 1], 'eio'); k('camera', 'view', four + .9, [800, 450, 1.005], 'linear'); k('camera', 'view', tues + .5, [804, 454, 1.012], 'linear');
  X.beat(bond - .5, ['rule16'], '8% ÷ 16 = ±0.5%, 16% ÷ 16 = ±1%, 64% ÷ 16 = ±4% a day: the last is eight times the first');
  // the news, read with it
  const inst = T('instantly'), head = T('headline'), p12 = T('12', 0, 'p0806'), mk = T('16', 0, 'p0806'), norm = T('normally'), noise = T('noise');
  const newsW = T('news', 0, 'p0806'); go('rule16', 'colsOut', newsW - 1.5, newsW - .55, 0, 1, 'linear'); go('rule16', 'news', newsW - .8, newsW + .1, 0, 1, 'linear'); go('rule16', 'pill', p12 - .1, norm + .6, 0, 1, 'linear');
  k('camera', 'view', newsW - 1.3, [806, 455, 1.016], 'linear'); k('camera', 'view', newsW - .1, [800, 450, 1], 'eio'); k('camera', 'view', noise + .4, [800, 456, 1.02], 'linear');
  X.beat(newsW - .9, ['rule16'], 'a 1.2% day in a market whose normal day is 1%: background noise');
  // the catch: the square of days comes back and every day flips on its own, as the coin does
  const katch = T('catch'), only = T('only', 0, 'p0807'), every = T('every'), coin = T('coin', 0, 'p0807');
  go('rule16', 'newsOut', katch - .2, katch + .8, 0, 1, 'ein'); go('rule16', 'back', katch + .5, katch + 1.3, 0, 1); go('rule16', 'pulse', every - .6, every + 2.0, 0, 1, 'linear');
  go('rule16', 'coin', katch + 1.2, katch + 2.0, 0, 1, 'linear'); go('rule16', 'toss', Math.min(coin - .7, L - 1.8), Math.min(coin + .9, L - .25), 0, 1, 'linear');
  k('camera', 'view', katch, [800, 456, 1.02]); k('camera', 'view', katch + 1.2, [800, 450, 1], 'eio'); k('camera', 'view', L, [800, 452, 1.02], 'linear');
  X.beat(katch, ['rule16'], 'the rule only works if every day is independent, like a coin flip');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 560, 1080);
  X.light(.3, 520, 450, 800); X.light(pct - .4, 640, 360, 560, 1.0); X.light(soHow - .2, 900, 440, 1000); X.light(bec - .3, 600, 560, 620); X.light(stack - .4, 690, 470, 820, 1.2); X.light(gives - .3, 900, 470, 980); X.light(rule - .4, 800, 300, 960); X.light(fund - .4, 860, 720, 820);
  X.light(bond - .5, 300, 450, 620, 1.0); X.light(glob - .5, 800, 450, 620, 1.0); X.light(tech - .5, 1300, 450, 620, 1.0); X.light(four + .6, 900, 620, 1080); X.light(newsW - 1.2, 800, 470, 940);
  X.light(p12 - .4, 1060, 470, 700); X.light(mk - .3, 800, 720, 800); X.light(katch, 800, 470, 980);
  return { key: 'the-rule-of-16@desk', graph: X.done('SC 05, the Rule of 16, staged by hand (scripts/sff3d/takes/04b-the-rule-of-16.mjs).') };
}
