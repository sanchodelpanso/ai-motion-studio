// Ep 2 SC 10 · which-average (keyframes 4 #51 and #52): the fact sheet again, the gap closed from its own volatility, the three
// tools as a checklist, the title's sum, the rule once more, episode 3's card, the sign-off.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'which-average', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; the whole sheet, its rows as they are read, then the blocks, the rule, the black sheet.', at: { x: 0, y: 0 }, params: { view: [818, 446, 1.12] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'two', type: 'twofunds', about: 'SC 09\'s two funds, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund2', about: 'The fund\'s fact sheet, clean but for the hook\'s question mark; the index fund\'s under it.', means: 'the gap between its two returns is its own volatility, squared and halved', at: { x: 500, y: 450 } });
  X.node({ id: 'check', type: 'check', about: 'The sum in the hand, the room and one tile, the index fund\'s sum, the worst drop and its way back, the checklist.', means: 'three tools on one sheet', at: { x: 800, y: 450 } });
  X.node({ id: 'blocks', type: 'blocks2', about: 'The opening\'s card: the percentages fold flat, the gap stays.', means: 'the percentages cancel, the money does not', at: { x: 800, y: 450 } });
  X.node({ id: 'rule', type: 'rule10', about: 'The formula: its average lifted, or the square of its swing made small.', means: 'two ways to grow faster', at: { x: 800, y: 450 } });
  X.node({ id: 'teaser', type: 'teaser3', about: 'Episode 3\'s card on the black torn sheet: 20% and 20% mix to 14% on the same average.', means: 'next: shrink the swing, keep the average', at: { x: 800, y: 450 } });
  X.node({ id: 'signoff', type: 'signoff2', about: 'Thanks for watching, the pressed button, the ringing bell, the Nasdaq\'s line.', means: 'the end', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['head', 1], ['avg', 1], ['calm', 1], ['wild', 1], ['la', 1], ['lb', 1], ['ea', 1], ['eb', 1], ['gap', 1]]) k('two', ch, 0, v);
  go('two', 'at.x', .02, 1.0, 800, -1500, 'eio'); go('two', 'in', 1.0, 1.05, 1, 0);
  // the sheet: the two returns, and the number one line above them
  const avg = T('average', 0, 'p1001'), n94 = T('94'), comp = T('compound'), n82 = T('82'), line = T('line', 0, 'p1001'), vol = T('volatility', 0, 'p1001'), n158 = T('158'), sq = T('square', 0, 'p1001'), hv = T('halve', 0, 'p1001'), n12 = T('12', 0, 'p1001'), that = T('that\'s', 0, 'p1001'), gap = T('gap');
  k('fund', 'in', 0, 1); k('fund', 'q', 0, 1); k('fund', 'at.x', 0, 2500); go('fund', 'at.x', .05, 1.15, 2500, 500, 'eio'); k('check', 'in', 0, 1);
  go('fund', 'loopA', n94 - .15, n94 + .55, 0, 1, 'linear'); go('fund', 'loopC', n82 - .15, n82 + .55, 0, 1, 'linear'); go('fund', 'hl', line - .2, vol + .2, 0, 1); go('fund', 'loopV', n158 - .15, n158 + .6, 0, 1, 'linear');
  go('check', 'calc', sq - .2, hv + .5, 0, 1, 'linear'); go('check', 'eq', n12 - .2, n12 + .4, 0, 1, 'linear'); go('check', 'brace', that - .2, gap + .2, 0, 1, 'linear'); go('check', 'gapTick', gap + .1, gap + .6, 0, 1, 'linear'); go('fund', 'q', sq - .5, sq - .05, 1, 0, 'linear');
  X.beat(0, ['fund'], '15.8 squared and halved is 1.2: the whole gap between 9.4 and 8.2');
  k('camera', 'view', 0, [818, 446, 1.12]); k('camera', 'view', 1.15, [800, 470, 1.0], 'eio'); k('camera', 'view', avg, [800, 472, 1.0]); k('camera', 'view', n94 + .4, [780, 500, 1.1], 'eio'); k('camera', 'view', vol, [784, 498, 1.11], 'linear'); k('camera', 'view', sq + .2, [820, 500, 1.0], 'eio'); k('camera', 'view', gap + .4, [822, 502, 1.005], 'linear');
  // which average
  const ask = T('ask', 0, 'p1002'), which = T('which'), avg2 = T('average', 1, 'p1002'), big = T('bigger'), room = T('room'), small = T('smaller'), yours = T('yours'), and = T('and', 0, 'p1002'), show = T('show'), bigone = T('big'), can = T('can', 0, 'p1002'), dragW = T('drag', 0, 'p1002'), off = T('off', 0, 'p1002'), self = T('yourself');
  const quotes = T('quotes'), anR = T('an', 0, 'p1002'), retR = T('return', 0, 'p1002'); go('check', 'calcOut', quotes - .2, quotes + .45, 0, 1); go('check', 'card', anR - .1, retR + .45, 0, 1, 'linear'); k('check', 'lines', 0, 0); k('check', 'lines', which - .1, 0); k('check', 'lines', avg2 + .3, 1, 'linear'); go('fund', 'loopV', ask - .4, ask + .1, 1, 0, 'linear'); go('fund', 'hl', ask - .4, ask + .1, 1, 0);
  k('check', 'icons', 0, 0); k('check', 'icons', T('belongs') - .1, 0); k('check', 'icons', room + .5, 1, 'linear'); k('check', 'icons', small + .1, 1); k('check', 'icons', yours + .3, 2, 'linear'); k('check', 'ticks', 0, 0); k('check', 'ticks', yours + .3, 0); k('check', 'ticks', yours + .8, 1, 'linear');
  go('check', 'iconsOut', and - .1, and + .4, 0, 1); go('fund', 'other', and + .1, show, 0, 1, 'linear'); k('fund', 'cover', 0, 1);
  k('check', 'osum', 0, 0); k('check', 'osum', bigone, 0); k('check', 'osum', can + .2, 1, 'linear'); k('check', 'lines', bigone, 1); k('check', 'lines', bigone + .5, 2, 'linear'); k('check', 'osum', dragW, 1); k('check', 'osum', off + .3, 3, 'linear'); go('fund', 'cover', off + .1, self + .2, 1, 0, 'linear'); k('check', 'ticks', self - .1, 1); k('check', 'ticks', self + .4, 2, 'linear');
  X.beat(ask, ['check'], 'which average? the bigger is the room\'s, the smaller is yours; the drag can be taken off');
  k('camera', 'view', quotes - .1, [822, 502, 1.005], 'linear'); k('camera', 'view', retR + .5, [882, 628, .91], 'eio'); k('camera', 'view', ask - .1, [883, 628, .912], 'linear'); k('camera', 'view', room + .4, [884, 628, .914], 'linear'); k('camera', 'view', self + .5, [885, 628, .916], 'linear');
  // the worst drop, and the way back
  const then = T('then', 0, 'p1003'), worst = T('worst'), drop = T('drop'), n34 = T('34', 0, 'p1003'), askw = T('ask', 0, 'p1003'), back = T('back', 0, 'p1003'), l34 = T('34', 1, 'p1003'), lost = T('lost'), over = T('over'), n66 = T('66'), left = T('left', 0, 'p1003'), fall = T('fall'), needed = T('needed'), n52 = T('52'), gain = T('gain', 0, 'p1003'), even = T('even');
  go('fund', 'other', then - .2, worst + .2, 1, 0, 'linear'); go('check', 'osumOut', then - .3, then + .1, 0, 1); go('fund', 'loopA', then - .2, then + .2, 1, 0, 'linear'); go('fund', 'loopC', then - .2, then + .2, 1, 0, 'linear'); go('fund', 'loopW', worst, drop + .5, 0, 1, 'linear'); go('check', 'drop', n34 - .4, n34 + .8, 0, 1, 'linear');
  k('check', 'lines', askw - .2, 2); k('check', 'lines', back + .2, 3, 'linear'); go('check', 'strip', l34 - .3, lost + .3, 0, 1, 'linear'); k('check', 'sum', 0, 0); k('check', 'sum', lost, 0); k('check', 'sum', lost + .4, 1, 'linear'); k('check', 'sum', over - .1, 1); k('check', 'sum', over + .3, 2, 'linear'); k('check', 'sum', n66 + .1, 2); k('check', 'sum', left + .2, 3, 'linear'); k('check', 'sum', n52 - .3, 3); k('check', 'sum', n52 + .4, 5, 'linear'); go('check', 'back', T('after', 0, 'p1003') - .1, gain + .2, 0, 1, 'linear'); k('check', 'ticks', even - .1, 2); k('check', 'ticks', even + .4, 3, 'linear');
  X.beat(then, ['check'], 'the worst drop: 34 lost over 66 left, a 52% gain just to break even');
  k('camera', 'view', then - .2, [885, 628, .916], 'linear'); k('camera', 'view', even + .3, [888, 628, .92], 'linear');
  // the title's sum once more
  const plus = T('plus', 0, 'p1004'), perc = T('percentages'), canc = T('cancel'), money = T('money', 0, 'p1004'), doesnt = T('doesn\'t');
  for (const [ch, v] of [['head', 1], ['line', 1], ['ring', 0], ['arrow', 1]]) k('blocks', ch, 0, v); k('blocks', 'in', 0, 0); k('blocks', 'in', plus - .5, 1); k('blocks', 'at.x', 0, 2700);
  go('fund', 'at.x', plus - .45, plus + .4, 500, -1700, 'eio'); go('check', 'at.x', plus - .45, plus + .4, 800, -1400, 'eio'); go('blocks', 'at.x', plus - .45, plus + .4, 2700, 800, 'eio'); go('fund', 'in', plus + .4, plus + .45, 1, 0); go('check', 'in', plus + .4, plus + .45, 1, 0);
  go('blocks', 'up', plus - .05, plus + .55, 0, 1, 'eout'); k('blocks', 'arrow', plus, 0); k('blocks', 'arrow', T('then', 0, 'p1004'), 0); k('blocks', 'arrow', T('minus', 0, 'p1004') + .1, 1, 'linear'); go('blocks', 'down', T('minus', 0, 'p1004') - .05, T('50', 1, 'p1004') + .4, 0, 1, 'eio');
  go('blocks', 'fold', perc, canc + .45, 0, 1, 'linear'); go('blocks', 'gap', money - .15, doesnt + .1, 0, 1, 'linear'); go('blocks', 'brace', doesnt - .1, doesnt + .4, 0, 1, 'linear'); go('blocks', 'sq', doesnt + .15, doesnt + .5, 0, 1);
  X.beat(plus, ['blocks'], 'the percentages cancel, the money does not');
  k('camera', 'view', plus - .4, [888, 628, .92]); k('camera', 'view', plus + .4, [800, 452, 1.0], 'eio'); k('camera', 'view', doesnt + .4, [830, 462, 1.06], 'linear');
  // the rule once more
  const but = T('but', 0, 'p1005'), ruleW = T('rule', 0, 'p1005'), two = T('two', 0, 'p1005'), raise = T('raise'), avg3 = T('average', 0, 'p1005'), trying = T('trying'), shrink = T('shrink'), swing = T('swing', 0, 'p1005'), inn = T('in', 0, 'p1005'), epis = T('episode'), mix = T('mix'), each = T('each', 0, 'p1005'), n20 = T('20', 0, 'p1005'), get = T('get', 0, 'p1005'), n14 = T('14'), without = T('without'), offW = T('off', 0, 'p1005'), avg4 = T('average', 1, 'p1005');
  k('rule', 'in', 0, 0); k('rule', 'in', but - .5, 1); k('rule', 'at.x', 0, 2700); go('blocks', 'at.x', but - .4, but + .6, 800, -1300, 'eio'); go('rule', 'at.x', but - .4, but + .6, 2700, 800, 'eio'); go('blocks', 'in', but + .6, but + .65, 1, 0);
  go('rule', 'square', two - .2, two + .5, 0, 1, 'linear'); go('rule', 'up', raise - .1, avg3 + .2, 0, 1, 'linear'); go('rule', 'up', shrink - .3, shrink + .3, 1, 0, 'linear'); go('rule', 'shrink', shrink, swing + .5, 0, 1, 'linear');
  X.beat(but, ['rule'], 'two ways to grow faster: raise the average or shrink the swing');
  k('camera', 'view', but - .4, [830, 462, 1.06]); k('camera', 'view', but + .6, [800, 450, 1.0], 'eio'); k('camera', 'view', trying, [800, 440, 1.04], 'linear'); k('camera', 'view', swing + .3, [860, 500, 1.06], 'eio'); k('camera', 'view', inn - .2, [864, 500, 1.07], 'linear');
  // episode 3
  k('teaser', 'in', 0, 0); k('teaser', 'in', inn - .4, 1); go('teaser', 'base', inn - .35, inn + 1.1, 0, 1, 'linear'); go('rule', 'at.x', inn - .4, inn + .6, 800, -1400, 'eio'); go('rule', 'in', inn + .6, inn + .65, 1, 0);
  go('teaser', 'ep', epis - .2, epis + .5, 0, 1); go('teaser', 'pathA', mix - .1, two + 0 > 0 ? T('two', 1, 'p1005') + .6 : 0, 0, 1, 'linear'); go('teaser', 'pathB', T('stocks') - .2, each + .5, 0, 1, 'linear'); go('teaser', 'labA', n20 - .3, n20 + .2, 0, 1); go('teaser', 'labB', n20 + .1, n20 + .6, 0, 1); go('teaser', 'mix', get - .1, get + .7, 0, 1, 'linear'); go('teaser', 'pathM', get + .2, n14 - .1, 0, 1, 'linear'); go('teaser', 'labM', n14 - .1, n14 + .4, 0, 1); go('teaser', 'avg', without, avg4 + .1, 0, 1, 'linear');
  X.beat(inn, ['teaser'], 'next: two stocks that swing 20% mix to 14, nothing off the average');
  k('camera', 'view', inn + .7, [800, 450, 1.0], 'eio'); k('camera', 'view', avg4 + .3, [806, 450, 1.015], 'linear'); go('light', 'k', inn - .2, inn + .7, 1, .8);
  // the end
  const last = E('average', 1, 'p1005'), thx = T('thanks'), an = T('and', 0, 'p1007'), sub = T('subscribe');
  go('teaser', 'out', last + .05, last + 1.0, 0, 1, 'linear'); go('signoff', 'line', last + 1.0, L - 1.2, 0, 1, 'linear'); go('signoff', 'fall', L - 1.1, L - .6, 0, 1); go('signoff', 'thanks', thx - .02, E('watching') + .15, 0, 1, 'linear'); go('signoff', 'button', an - .15, an + .6, 0, 1, 'linear'); go('signoff', 'press', sub + .05, sub + .95, 0, 1, 'linear'); go('signoff', 'bell', sub + .5, sub + 1.4, 0, 1, 'linear'); go('signoff', 'ring', sub + 1.45, L, 0, 1, 'linear');
  k('camera', 'view', last + 1.0, [800, 450, 1.0], 'eio'); k('camera', 'view', L, [800, 450, 1.012], 'linear');
  X.beat(thx, ['signoff'], 'thanks for watching'); X.beat(sub, ['signoff'], 'subscribe');
  X.lightFrom(1180, 330, 960);
  X.light(.2, 700, 470, 1080, .9); X.light(n94 - .3, 760, 520, 960); X.light(sq - .2, 1060, 500, 1000); X.light(ask, 900, 640, 1140); X.light(room - .3, 900, 540, 960); X.light(show, 1000, 600, 1080); X.light(worst, 860, 700, 1040); X.light(l34, 1120, 600, 1040); X.light(plus, 820, 460, 1100); X.light(but, 820, 420, 1080); X.light(shrink, 1000, 560, 1000); X.light(inn, 800, 450, 1160); X.light(thx - .5, 800, 460, 1200, 1.2);
  return { key: 'which-average@collage', graph: X.done('Ep 2 SC 10 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/10-which-average.mjs).') };
}
