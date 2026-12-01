// SC 05 · the-rule-of-16 (the creator's beginner's version, 2026-12-01): the fact sheet's 15.8% a year and an empty card ONE
// DAY, 252 days stacked into a square sixteen on a side, the rule, three sums with their bars on one line, a headline
// beside a normal day, and the days flipping at random beside the coin. No Greek letters.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';
export const END16 = [['in', 1], ['a', 2], ['loop', 1], ['q', 1], ['out1', 1], ['ax', 1], ['one', 1], ['same', 1], ['cancel', 1], ['fan', 16], ['b4', 1], ['b16', 1], ['curve', 1], ['tree', 1], ['rev', 1], ['row', 1], ['hl', 1], ['noise', 1], ['ul', 1], ['bellb', 1], ['chartOut', 1], ['s4', 1], ['s16', 1], ['x252', 1], ['xs', 1], ['sq', 1], ['side', 2], ['root', 2], ['rule', 1], ['ex', 1], ['cols', 3], ['div', 3], ['res', 3], ['eight', 1], ['colsOut', 1], ['news', 1], ['pill', 1], ['newsOut', 1], ['back', 1], ['pulse', 1], ['coin', 1], ['toss', 1]];

export function build(style = '') {
  const X = take(BOARD, 'the-rule-of-16', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a small push in on the squares and on the news.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'bell', type: 'bell', about: 'SC 04\'s washed bell and its odds, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'rule16', type: 'rule16', about: 'The fact sheet\'s 15.8% a year, an arrow ÷ ? to an empty card ONE DAY; 252 days as small tiles, each up or down at random, stacked into a square sixteen on a side, √252 ≈ 16; THE RULE OF 16 and 15.8% ÷ 16 ≈ ±1% a day; three cards with their sums (bond fund ±0.5%, global stocks ±1%, tech · crypto ±4%) over three bars on one line; the clipping MARKET PLUNGES 1.2% with NORMAL DAY ~1.0% beside TODAY 1.2%; the square of days again and the coin.', means: 'divide any annual volatility by sixteen and you have its typical daily swing, up or down', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 04's end leaves to the left
  for (const [ch, v] of [['in', 1], ['curve', 1], ['axis', 1], ['sax', 1], ['wash', 1], ['band', 1], ['band2', 1], ['t1', 1], ['t2', 1], ['t3', 1]]) k('bell', ch, 0, v);
  go('bell', 'at.x', .1, 1.1, 800, -1200, 'eio'); go('bell', 'in', 1.1, 1.2, 1, 0);
  k('light', 'k', 0, 1);
  k('camera', 'view', 0, [1400, 690, 1.85, 40, 8]); k('camera', 'view', 1.0, [800, 450, 1], 'eio');
  // the year's number first; then the empty card, and the arrow that has to be found
  const fact = T('fact'), move = T('moves', 0, 'p0801'), dayW = T('day', 0, 'p0801'), short = T('shortcut'), pct = T('158', 0, 'p0801'), soHow = T('so', 0, 'p0802'), dailyW = T('daily', 0, 'p0802'), feel = T('feel');
  k('rule16', 'in', 0, 1); k('rule16', 'a', 0, 0); k('rule16', 'a', Math.max(.95, fact - .4), 0); k('rule16', 'a', Math.max(.95, fact - .4) + .9, 1, 'eout'); k('rule16', 'a', soHow - .2, 1); k('rule16', 'a', soHow + .8, 2, 'linear');
  go('rule16', 'loop', pct - .1, pct + .8, 0, 1, 'eio'); go('rule16', 'scan', move - .9, dayW + .5, 0, 1, 'linear'); go('rule16', 'row', T('annual', 0, 'p0801') - .2, T('number', 0, 'p0801'), 0, 1, 'linear'); go('rule16', 'wall', T('wall') - .1, T('simple') + .2, 0, 1, 'linear'); go('rule16', 'q', dailyW - .2, dailyW + 1.0, 0, 1, 'linear');
  k('camera', 'view', fact + .2, [560, 446, 1.1], 'eio'); k('camera', 'view', soHow - .4, [566, 446, 1.13], 'linear'); k('camera', 'view', soHow + .8, [800, 450, 1], 'eio'); k('camera', 'view', feel + .6, [806, 448, 1.02], 'linear'); 
  X.beat(fact - .8, ['rule16'], 'a fact sheet gives a year\'s number, 15.8%, not a day\'s: divide by what?');
  // why sixteen: a day is 1% up or down; four the same way climb a straight line to 4%; one turns, and 2% is left
  const sayT = T('say', 0, 'p0803'), one1 = T('1', 0, 'p0803'), downW = T('down', 0, 'p0803'), same = T('same', 0, 'p0803'), four1 = T('four', 0, 'p0803'), pc4 = T('4', 0, 'p0803'), cancelW = T('cancel'), four2 = T('four', 1, 'p0803'), pc2 = T('2', 0, 'p0803'), six1 = T('sixteen', 0, 'p0803'), just4 = T('4', 1, 'p0803');
  go('rule16', 'out1', sayT - .5, sayT + .3, 0, 1, 'eio'); go('rule16', 'ax', sayT - .1, sayT + .7, 0, 1);
  go('rule16', 'one', one1 - .2, downW + .3, 0, 1, 'linear'); go('rule16', 'tree', T('independent') - .2, T('last', 0, 'p0803') + .2, 0, 1, 'linear'); go('rule16', 'same', same - .2, pc4 + .2, 0, 1, 'linear'); go('rule16', 'cancel', cancelW - .9, cancelW + .5, 0, 1, 'linear');
  k('rule16', 'fan', 0, 0); k('rule16', 'fan', four2 - .3, 0); k('rule16', 'fan', four2 + .9, 4, 'linear'); go('rule16', 'b4', pc2 - .5, pc2 + .3, 0, 1);
  k('rule16', 'fan', six1 - .3, 4); k('rule16', 'fan', just4 + .1, 16, 'linear'); go('rule16', 'b16', just4 - .7, just4 + .3, 0, 1);
  k('camera', 'view', sayT - .4, [806, 448, 1.02]); k('camera', 'view', sayT + .6, [448, 474, 2.35], 'eio'); k('camera', 'view', four2 - .4, [452, 472, 2.3], 'linear'); k('camera', 'view', four2 + .6, [520, 458, 1.6], 'eio'); k('camera', 'view', six1 - .5, [524, 456, 1.58], 'linear'); k('camera', 'view', six1 + .6, [856, 430, 1.03], 'eio');
  X.beat(sayT - .4, ['rule16'], 'a day is 1% up or down; four the same way would be 4%, but they cancel: 2% at four days, 4% at sixteen');
  // the square root, and the same days as squares: 4 days 2 on a side, 16 days 4, 252 about 16
  const rootW = T('root', 0, 'p0808'), stack = T('stack'), sideW = T('side', 0, 'p0808'), f4 = T('four', 0, 'p0808'), two = T('two', 0, 'p0808'), s16 = T('sixteen', 0, 'p0808'), four4 = T('four', 1, 'p0808'), year = T('year', 0, 'p0808'), days252 = T('252', 0, 'p0808'), square2 = T('square', 2, 'p0808'), s162 = T('sixteen', 1, 'p0808');
  go('rule16', 'curve', rootW - .7, rootW + .6, 0, 1, 'linear'); go('rule16', 'chartOut', stack - .2, stack + .7, 0, 1, 'linear');
  const sqw = T('square', 1, 'p0808'); k('rule16', 's4', 0, 0); k('rule16', 's4', stack + .15, 0); k('rule16', 's4', sqw + .5, .5, 'linear'); k('rule16', 's4', sideW - .4, .5); k('rule16', 's4', f4 + .3, .72, 'linear'); k('rule16', 's4', two - .15, .72); k('rule16', 's4', two + .4, 1, 'linear'); go('rule16', 's16', s16 - .3, four4 + .5, 0, 1, 'linear');
  go('rule16', 'sq', year - .2, days252 + .5, 0, 1, 'linear'); k('rule16', 'side', 0, 0); k('rule16', 'side', square2 - .1, 0); k('rule16', 'side', square2 + .5, 1, 'linear'); k('rule16', 'side', s162 - .1, 1); k('rule16', 'side', s162 + .5, 2, 'linear');
  k('camera', 'view', stack - .2, [858, 432, 1.04], 'linear'); k('camera', 'view', stack + .7, [208, 660, 2.7], 'eio'); k('camera', 'view', two + .2, [214, 660, 2.6], 'linear'); k('camera', 'view', s16 + .4, [300, 640, 2.05], 'eio'); k('camera', 'view', year + .2, [620, 480, 1.18], 'eio'); k('camera', 'view', s162 + .5, [630, 478, 1.16], 'linear');
  X.beat(stack - .2, ['rule16'], 'the typical swing is the side of the square the days make: 4 → 2, 16 → 4, 252 → about 16');
  // a year's swing is about sixteen of a day's, not 252
  const yrs = T('year\'s'), isnt = T('252', 0, 'p0809'), times = T('times', 0, 'p0809'), six9 = T('sixteen', 0, 'p0809'), magic = T('magic');
  go('rule16', 'x252', isnt - .2, isnt + .4, 0, 1); go('rule16', 'xs', times, times + .9, 0, 1, 'linear');
  k('rule16', 'root', 0, 0); k('rule16', 'root', six9 - .2, 0); k('rule16', 'root', six9 + .5, 1, 'linear'); k('rule16', 'root', magic - .2, 1); k('rule16', 'root', magic + .5, 2, 'linear');
  k('camera', 'view', yrs, [836, 466, 1.04], 'eio');
  // the rule, run backwards
  const rule = T('rule', 0, 'p0804'), take1 = T('take', 0, 'p0804'), divide = T('divide', 0, 'p0804'), swing = T('swing', 0, 'p0804'), fund = T('158', 0, 'p0804'), normal = T('normal', 0, 'p0804');
  go('rule16', 'rule', rule - .5, rule + .4, 0, 1); k('camera', 'view', rule - .6, [836, 466, 1.05], 'linear'); k('camera', 'view', rule + .5, [800, 450, 1], 'eio'); k('camera', 'view', fund - .3, [800, 452, 1.01], 'linear');
  k('rule16', 'ex', 0, 0); k('rule16', 'ex', fund - .2, 0); k('rule16', 'ex', normal + .3, 1, 'linear');
  go('rule16', 'ln', take1 - .2, take1 + .5, 0, 1); k('rule16', 'ln', divide - .2, 1); k('rule16', 'ln', divide + .5, 2, 'linear'); k('rule16', 'ln', swing - .7, 2); k('rule16', 'ln', swing, 3, 'linear');
  go('rule16', 'rev', T('backwards') - .4, T('backwards') + .4, 0, 1, 'linear');
  X.beat(rule - .4, ['rule16'], 'the Rule of 16: annual volatility ÷ 16 ≈ a typical daily swing, up or down: 15.8% → ±1%');
  // three investments: each whole sum stays on its card, the ÷ 16 well before its result; the bars on one line
  const bond = T('bond'), div1 = T('divide', 0, 'p0805'), half = T('half-a-percent'), glob = T('global'), pc16 = T('16', 0, 'p0805'), one = T('1', 0, 'p0805'), tech = T('tech'), pc64 = T('64', 0, 'p0805'), four = T('4', 0, 'p0805'), tues = T('tuesday');
  const tri = T('three', 0, 'p0805');
  for (const ch of ['cols', 'div', 'res']) k('rule16', ch, 0, 0);
  k('rule16', 'cols', tri - .7, 0); k('rule16', 'cols', tri + .7, 3, 'linear');
  for (const [t, d, r, i] of [[bond, div1, half, 1], [glob, pc16 + .1, one, 2], [tech, pc64, four, 3]]) { const dd = Math.min(d, r - 1.15); k('rule16', 'div', dd - .15, i - 1); k('rule16', 'div', dd + .25, i, 'linear'); k('rule16', 'res', r - .15, i - 1); k('rule16', 'res', r + .9, i, 'linear'); }
  go('rule16', 'eight', four + .7, four + 1.5, 0, 1, 'eio');
  k('camera', 'view', bond - .5, [800, 452, 1.01]); k('camera', 'view', bond + .6, [800, 450, 1], 'eio'); k('camera', 'view', four + .9, [800, 450, 1.005], 'linear'); k('camera', 'view', tues + .5, [804, 454, 1.012], 'linear');
  X.beat(bond - .5, ['rule16'], '8% ÷ 16 = ±0.5%, 16% ÷ 16 = ±1%, 64% ÷ 16 = ±4% a day: the last is eight times the first');
  // the news, read with it
  const inst = T('instantly'), head = T('headline'), p12 = T('12', 0, 'p0806'), mk = T('16', 0, 'p0806'), norm = T('normally'), noise = T('noise');
  const newsW = T('news', 0, 'p0806'); const scr = T('screams'), plg = T('plunged'); go('rule16', 'colsOut', inst - .3, inst + .6, 0, 1, 'linear'); go('rule16', 'news', inst + .35, inst + 1.2, 0, 1, 'linear'); go('rule16', 'hl', head - .1, head + .45, 0, 1, 'linear'); go('rule16', 'pill', p12 - .1, norm + .6, 0, 1, 'linear');
  k('camera', 'view', inst - .3, [806, 455, 1.016], 'linear'); k('camera', 'view', inst + .9, [800, 450, 1], 'eio'); k('camera', 'view', scr - .1, [800, 430, 1.03], 'linear'); k('camera', 'view', scr + .3, [800, 400, 1.1], 'eout'); k('camera', 'view', p12 - .3, [800, 402, 1.1]); k('camera', 'view', p12 + .7, [800, 450, 1], 'eio'); k('camera', 'view', noise + .4, [800, 456, 1.02], 'linear');
  X.beat(inst + .3, ['rule16'], 'a 1.2% day in a market whose normal day is 1%: background noise');
  // the catch: the square of days comes back and every day flips on its own, as the coin does
  const katch = T('catch'), only = T('only', 0, 'p0807'), every = T('every', 0, 'p0807'), coin = T('coin', 0, 'p0807');
  go('rule16', 'noise', T('crash') - .5, noise + .3, 0, 1, 'linear'); go('rule16', 'newsOut', katch - .2, katch + .8, 0, 1, 'ein'); go('rule16', 'back', katch + .5, katch + 1.3, 0, 1); go('rule16', 'pulse', only - .3, every + 1.6, 0, 1, 'linear');
  go('rule16', 'ul', T('rule', 0, 'p0807') - .2, T('16', 0, 'p0807') + .3, 0, 1, 'linear'); go('rule16', 'bellb', T('bell') - .2, T('behind') + .4, 0, 1, 'linear'); go('rule16', 'coin', katch + 1.2, katch + 2.0, 0, 1, 'linear'); go('rule16', 'toss', Math.min(coin - .7, L - 1.8), Math.min(coin + .9, L - .25), 0, 1, 'linear');
  k('camera', 'view', katch, [800, 456, 1.02]); k('camera', 'view', katch + 1.2, [800, 450, 1], 'eio'); k('camera', 'view', L, [800, 452, 1.02], 'linear');
  X.beat(katch, ['rule16'], 'the rule only works if every day is independent, like a coin flip');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 560, 1080);
  X.light(.3, 520, 450, 800); X.light(pct - .4, 640, 360, 560, 1.0); X.light(soHow - .2, 900, 440, 1000); X.light(sayT - .3, 500, 450, 760); X.light(six1 - .4, 820, 450, 1080); X.light(stack - .2, 330, 600, 640); X.light(year - .3, 700, 480, 940, 1.0); X.light(isnt - .4, 1150, 480, 760); X.light(rule - .4, 800, 300, 960); X.light(fund - .4, 860, 720, 820);
  X.light(bond - .5, 300, 450, 620, 1.0); X.light(glob - .5, 800, 450, 620, 1.0); X.light(tech - .5, 1300, 450, 620, 1.0); X.light(four + .6, 900, 620, 1080); X.light(inst - .2, 800, 470, 940);
  X.light(p12 - .4, 1060, 470, 700); X.light(mk - .3, 800, 720, 800); X.light(katch, 800, 470, 980);
  return { key: `the-rule-of-16@${style || 'desk'}`, graph: X.done('SC 05, the Rule of 16, staged by hand (scripts/sff3d/takes/04b-the-rule-of-16.mjs).') };
}
