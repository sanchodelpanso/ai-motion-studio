// Ep 2 SC 07 · volatility-drag (keyframes 3 #4 and 5 #3): the average pinned, the swing on its rider, the drag between the two
// lines; the square of the swing cut in half, the formula, the coin's own sum.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'volatility-drag', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; holds while the rider moves, pushes in on the wedge, close on the square as it is cut, close on the formula as the black sheet comes down under it.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1.015] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper; its printed grid under the rule.', at: { x: 800, y: 450 } });
  X.node({ id: 'log', type: 'logrule', about: 'SC 06\'s bell and riders, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'drag', type: 'drag', about: 'The pinned average and the typical path on a stacked sheet, the swing on a wooden rule with a rider, the coin\'s cards, the square of the swing; the wedge between the lines is volatility drag.', means: 'the swing alone decides what the typical player gets', at: { x: 800, y: 450 } });
  X.node({ id: 'rule', type: 'rule7', about: 'The square of the swing cut in half, the formula on a torn slip, the coin\'s three blocks, the ledger, the rule against the exact growth.', means: 'growth ≈ average − swing² ÷ 2', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['rule', 1], ['grow', 1], ['lone', 1], ['crush', 1], ['log', 1], ['head', 0], ['hop', 4], ['hopOut', 1], ['sink', 0], ['bigOut', 1], ['big', 1], ['bigT', 1], ['extra', 1], ['sum', 1], ['sumOut', 1], ['bell', 1], ['flips', 100], ['flabel', 1], ['riders', 1], ['arider', 1], ['share', 1]]) k('log', ch, 0, v);
  go('log', 'at.x', .02, 1.1, 800, -1300, 'eio'); go('log', 'in', 1.1, 1.15, 1, 0);
  // the two lines, and the one thing that decides
  const what = T('what', 0, 'p0701'), part = T('part'), just = T('just'), swing1 = T('swing', 0, 'p0701'), pin = T('pin'), avg1 = T('average', 0, 'p0701'), turn = T('turn', 0, 'p0701'), down = T('down', 0, 'p0701');
  k('drag', 'in', 0, 1); k('drag', 'at.x', 0, 2700); go('drag', 'at.x', .05, 1.2, 2700, 800, 'eio'); k('drag', 'swing', 0, 45);
  go('drag', 'avg', what + .7, part + .3, 0, 1, 'linear'); go('drag', 'typ', T('fast') - .2, just + .3, 0, 1, 'linear');
  go('drag', 'rule', swing1 - .4, swing1 + .4, 0, 1, 'linear'); go('drag', 'square', swing1 + .1, swing1 + .8, 0, 1, 'linear'); go('drag', 'cards', just + .1, just + 1.1, 0, 1, 'linear');
  go('drag', 'pin', pin - .25, pin + .4, 0, 1, 'linear'); go('drag', 'tap', avg1 - .1, avg1 + .8, 0, 1, 'linear'); go('drag', 'labels', T('plus', 0, 'p0701') - .1, T('5', 0, 'p0701') + .4, 0, 1);
  X.beat(0, ['drag'], 'pin the average at +5% a flip and turn the swing down');
  // the rider: 45, 32, 20, 10, 0
  const a45 = T('45', 0, 'p0702'), a32 = T('32'), even = T('even'), a20 = T('20', 0, 'p0702'), a3 = T('3', 0, 'p0702'), a10 = T('10', 0, 'p0702'), four = T('four'), zero = T('zero'), whole = T('whole');
  go('drag', 'gm', a45 + .5, a45 + 1.2, 0, 1); go('drag', 'run', T('typical', 0, 'p0702') - .2, T('flip', 0, 'p0702') + .1, 0, 1, 'linear'); go('drag', 'gm', a32 - .6, a32 - .2, 1, 0);
  k('drag', 'swing', turn, 45); k('drag', 'swing', turn + .35, 43.4, 'eio'); k('drag', 'swing', down + .35, 45, 'eio');
  k('drag', 'swing', a32 - .55, 45); k('drag', 'swing', a32 + .3, 32, 'eio'); go('drag', 'level', even - .4, even + .5, 0, 1, 'linear'); k('drag', 'swing', a20 - .5, 32); k('drag', 'swing', a20 + .3, 20, 'eio'); k('drag', 'swing', a10 - .5, 20); k('drag', 'swing', a10 + .3, 10, 'eio'); k('drag', 'swing', zero - .55, 10); k('drag', 'swing', zero + .45, 0, 'eio');
  X.beat(a45, ['drag'], '±45 loses 5%, ±32 breaks even, ±20 gains 3%, ±10 four and a half, 0 the whole 5');
  // the average never moved; the wedge is the drag
  const never = T('never'), alone = T('alone'), losing = T('losing'), win = T('winning'), gap = T('gap'), betw = T('between'), avg2 = T('average', 1, 'p0703'), called = T('called'), vol = T('volatility'), dragW = T('drag', 0, 'p0703');
  go('drag', 'tap', never - .15, never + .7, 0, 1, 'linear'); k('drag', 'tap', a45, 0);
  k('drag', 'swing', alone - .1, 0); k('drag', 'swing', losing + .2, 45, 'eio'); k('drag', 'swing', win - .3, 45); k('drag', 'swing', win + .25, 14, 'eio'); k('drag', 'swing', gap - .2, 14); k('drag', 'swing', gap + .5, 45, 'eio');
  go('drag', 'wedge', gap + .3, called - .1, 0, 1, 'linear'); go('drag', 'name', vol - .2, dragW + .1, 0, 1, 'linear');
  X.beat(never, ['drag'], 'the gap between the average and what money grows at: volatility drag');
  k('camera', 'view', 0, [815, 450, .975]); k('camera', 'view', 1.2, [800, 450, 1.0], 'eio'); k('camera', 'view', pin - .2, [800, 452, 1.0]); k('camera', 'view', pin + .6, [790, 440, 1.0], 'eio'); k('camera', 'view', turn, [792, 442, 1.0], 'linear'); k('camera', 'view', turn + .7, [800, 464, 1.0], 'eio'); k('camera', 'view', whole, [800, 464, 1.005], 'linear'); k('camera', 'view', never, [800, 450, 1.0], 'eio'); k('camera', 'view', gap - .2, [800, 452, 1.0], 'linear'); go('drag', 'cards', gap + .3, gap + .9, 1, 0, 'linear'); go('drag', 'square', gap + .3, gap + .8, 1, 0, 'linear'); k('camera', 'view', betw + .6, [760, 470, 1.12], 'eio'); k('camera', 'view', dragW + .4, [762, 470, 1.13], 'linear');
  // its size
  const you = T('you', 0, 'p0704'), know = T('know'), size = T('size', 0, 'p0704'), up1 = T('up', 0, 'p0704'), dn1 = T('down', 0, 'p0704'), two = T('two', 0, 'p0704'), cost = T('cost'), swg = T('swing', 0, 'p0704'), sqd = T('squared', 0, 'p0704'), each = T('each'), half = T('half', 0, 'p0704');
  k('rule', 'in', 0, 0); k('rule', 'in', you - .6, 1); k('rule', 'at.x', 0, 2400); go('drag', 'at.x', you - .5, you + .9, 800, -800, 'eio'); go('rule', 'at.x', you - .5, you + .9, 2400, 800, 'eio'); go('drag', 'in', you + .9, you + .95, 1, 0);
  go('rule', 'square', you - .6, you - .35, 0, 1, 'linear'); k('rule', 'tokens', 0, 0); k('rule', 'tokens', up1 - .1, 0); k('rule', 'tokens', up1 + .3, 1, 'linear'); k('rule', 'tokens', dn1 - .1, 1); k('rule', 'tokens', dn1 + .3, 2, 'linear'); go('rule', 'label', swg - .1, sqd + .2, 0, 1);
  go('rule', 'cut', each - .15, half - .1, 0, 1, 'linear'); go('rule', 'gone', half + .05, half + .9, 0, 1, 'linear'); go('rule', 'halved', half + .1, half + .7, 0, 1);
  X.beat(you, ['rule'], 'two flips cost the swing squared; one flip half of it');
  k('camera', 'view', you - .5, [762, 450, 1.16]); k('camera', 'view', you + .9, [452, 300, 1.7], 'eio'); k('camera', 'view', cost, [454, 300, 1.71], 'linear'); k('camera', 'view', each + .2, [470, 310, 1.62], 'eio'); k('camera', 'view', half + .8, [472, 312, 1.63], 'linear');
  // the rule
  const gives = T('gives'), ruleW = T('rule', 0, 'p0705'), worth = T('worth'), money = T('money', 0, 'p0705'), grows = T('grows', 0, 'p0705'), rough = T('roughly'), avg3 = T('average', 0, 'p0705'), minus = T('minus', 0, 'p0705'), swg2 = T('swing', 0, 'p0705'), sqd2 = T('squared', 0, 'p0705'), halved = T('halved');
  go('rule', 'night', gives - .35, gives + .6, 0, 1, 'linear'); go('rule', 'slip', worth - .2, money - .15, 0, 1, 'linear'); k('rule', 'terms', 0, 0); [[money, 1], [rough, 2], [avg3, 3], [minus, 4], [swg2, 5], [halved, 6]].forEach(([t, n]) => { k('rule', 'terms', t - .15, n - 1); k('rule', 'terms', t + .3, n, 'linear'); });
  go('rule', 'tuck', sqd2 - .1, halved + .4, 0, 1, 'linear'); go('rule', 'coinOut', gives - .2, gives + .6, 0, 1, 'linear'); go('desk', 'grid', you - .3, you + .6, 0, 1); go('rule', 'variance', halved + .3, halved + .8, 0, 1);
  X.beat(gives, ['rule'], 'growth ≈ average − swing² ÷ 2');
  k('camera', 'view', gives - .1, [474, 314, 1.63], 'linear'); k('camera', 'view', worth + .5, [986, 352, 1.3], 'eio'); k('camera', 'view', halved, [980, 348, 1.33], 'linear');
  // the coin's own sum
  const four4 = T('for', 0, 'p0706'), coin = T('coin', 0, 'p0706'), pays = T('pays'), five = T('5', 0, 'p0706'), takes = T('takes'), ten = T('10', 0, 'p0706'), left = T('left', 0, 'p0706'), m5 = T('minus', 0, 'p0706'), appr = T('approximation'), stock = T('stock'), off = T('off'), tenth = T('tenth'), pt = T('point', 0, 'p0706');
  go('rule', 'up', four4 - .2, four4 + .6, 0, 1); k('rule', 'blocks', 0, 0); [[pays, five + .4, 1], [takes, ten + .4, 2], [left, m5 + .7, 3]].forEach(([t0, t1, n]) => { k('rule', 'blocks', t0 - .1, n - 1); k('rule', 'blocks', t1, n, 'linear'); });
  k('rule', 'ledger', 0, 0); k('rule', 'ledger', five - .1, 0); k('rule', 'ledger', five + .7, 1, 'linear'); k('rule', 'ledger', ten - .1, 1); k('rule', 'ledger', ten + .6, 1.6, 'linear'); k('rule', 'ledger', m5, 1.6); k('rule', 'ledger', m5 + .7, 2.2, 'linear');
  k('rule', 'table', 0, 0); k('rule', 'table', appr - .5, 0); k('rule', 'table', appr + 1.2, 2.6, 'linear'); go('rule', 'loop', tenth - .2, pt + .2, 0, 1, 'linear');
  X.beat(four4, ['rule'], 'the coin: 5.0 − 10.1 = −5.1; the rule is within a tenth of a point at a market\'s swings');
  k('camera', 'view', four4 - .2, [980, 348, 1.33]); k('camera', 'view', four4 + .8, [848, 494, 1.02], 'eio'); k('camera', 'view', appr - .4, [849, 496, 1.022], 'linear'); k('camera', 'view', appr + .6, [850, 498, 1.024], 'eio'); k('camera', 'view', off, [852, 506, 1.03], 'linear'); k('camera', 'view', tenth, [1250, 640, 1.5], 'eio'); k('camera', 'view', L, [1252, 642, 1.52], 'linear');   // (the blocks, the ledger and the table all whole: −10.1% clear of the foot, the table clear of the right edge)
  X.lightFrom(900, 500, 1100);
  X.light(.3, 780, 450, 1120, .9); X.light(swing1 - .2, 800, 560, 1060); X.light(pin, 740, 420, 1040); X.light(turn, 860, 560, 1080); X.light(never, 760, 420, 1060); X.light(gap, 760, 460, 960); X.light(you, 520, 380, 1040); X.light(each, 400, 340, 880); X.light(worth, 980, 320, 980); X.light(four4, 560, 560, 1040); X.light(five, 880, 560, 1080); X.light(appr, 1240, 580, 940);
  return { key: 'volatility-drag@collage', graph: X.done('Ep 2 SC 07 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/07-volatility-drag.mjs).') };
}
