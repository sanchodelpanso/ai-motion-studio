// Ep 3 SC 03 · a-hundred-days: a hundred days dealt as paper squares and sorted (25 up, 25 down, 50 flat); a close look at
// a whole square and a flat one; a printed mat of a hundred cells with the wooden rule along its foot: full for one stock,
// half for the mix, the half pressed into a square of side 0.71; 71% × 20% = 14%, and the hook's card comes back small.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'a-hundred-days', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the hundred days; low and close on a red square beside a flat one; back over the mat and its rule; wide for the sum and the card it started from.', at: { x: 0, y: 0 }, params: { view: [804, 508, .99] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'day', type: 'oneday', about: 'SC 02\'s four day cards, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'days', type: 'days100', about: 'A hundred days as paper squares: dealt, sorted into 25 / 25 / 50, then laid on a mat of a hundred cells whose filled half is pressed into a square; the wooden rule reads its side, 0.71.', means: 'half the days cancel, but volatility is a root of squares, so 71% of the swing is left, not half', at: { x: 800, y: 450 } });
  X.node({ id: 'paths', type: 'paths3', about: 'The hook\'s sheet, back as a small card: the number we started with.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['card', 0], ['upA', 1], ['dnB', 1], ['cut', 1], ['moveA', 1], ['moveB', 1], ['net', 1], ['loopR', 1], ['slips', 3], ['avg', 1], ['coins', 1], ['toss', 1], ['sqA', 1], ['sqB', 1], ['coinsOut', 1], ['cards', 4], ['mixU', 1], ['mixD', 1], ['mixX', 1], ['fold', 1], ['zero', 1], ['pulse', 1], ['loop0', 1], ['dimAgree', 1], ['brace', 1]]) k('day', ch, 0, v);
  go('day', 'at.x', .05, 1.25, 800, -1250, 'eio'); go('day', 'in', 1.25, 1.3, 1, 0);
  // a hundred days, dealt
  const two = T('two', 0, 'p0301'), agree = T('agree'), time = T('time'), so = T('so', 0, 'p0301'), rough = T('roughly'), a25 = T('25', 0, 'p0301'), up = T('up', 0, 'p0301'), b25 = T('25', 1, 'p0301'), down = T('down', 0, 'p0301'), n50 = T('50', 0, 'p0301'), dis = T('disagree'), flat = T('flat', 0, 'p0301');
  k('days', 'in', 0, 1); k('days', 'at.x', 0, 2750); go('days', 'at.x', .05, 1.25, 2750, 800, 'eio');
  k('days', 'deal', 0, 0); k('days', 'deal', .35, 0); k('days', 'deal', time + .25, 100, 'linear'); go('days', 'coins', .3, 1.1, 0, 1, 'linear');
  X.beat(.4, ['days'], 'a hundred days, one square each, while the two coins flip');
  // sorted
  go('days', 'coins', so - .2, so + .5, 1, 0, 'linear');
  go('days', 'sortU', a25 - .35, up + .2, 0, 1, 'linear'); go('days', 'sortD', b25 - .35, down + .25, 0, 1, 'linear'); go('days', 'sortF', n50 - .35, dis + .55, 0, 1, 'linear');
  k('days', 'pairs', 0, 0); k('days', 'pairs', up - .3, 0); k('days', 'pairs', up + .2, 1, 'linear'); k('days', 'pairs', down - .2, 1); k('days', 'pairs', down + .3, 2, 'linear'); k('days', 'pairs', dis - .1, 2); k('days', 'pairs', dis + .5, 3, 'linear');
  k('days', 'counts', 0, 0); k('days', 'counts', a25 - .1, 0); k('days', 'counts', a25 + .45, 1, 'linear'); k('days', 'counts', b25 - .1, 1); k('days', 'counts', b25 + .45, 2, 'linear'); k('days', 'counts', n50 - .1, 2); k('days', 'counts', n50 + .45, 3, 'linear');
  X.beat(a25 - .3, ['days'], '25 both up, 25 both down, 50 where they disagree');
  k('days', 'rip', 0, 0); k('days', 'rip', flat - .3, 0); k('days', 'rip', flat + .75, 1, 'linear'); k('days', 'rip', T('flat', 0, 'p0302') - .3, 1); k('days', 'rip', T('flat', 0, 'p0302') + .75, 2, 'linear');
  // half the days flat: half the swing?
  const half2 = T('half', 0, 'p0302'), so2 = T('so', 0, 'p0302'), cut = T('cut'), half3 = T('half', 1, 'p0302'), no = T('no', 0, 'p0302'), bec = T('because'), left = T('left', 0, 'p0302'), still = T('still'), size = T('size'), vol = T('volatility'), sqs = T('squares', 0, 'p0302'), move = T('move', 0, 'p0302'), avgs = T('averages'), sqs2 = T('squares', 1, 'p0302'), then = T('then'), root = T('root', 0, 'p0302');
  go('days', 'ask', so2 + .1, half3 + .35, 0, 1, 'linear'); go('days', 'no', no - .1, no + .4, 0, 1, 'linear');
  X.beat(so2, ['days'], 'half the days are flat: is the swing halved? no');
  // close: a day that moved is still a whole square
  go('days', 'topOut', bec - .15, bec + .5, 0, 1); go('days', 'wave', left - .2, size + .5, 0, 1, 'linear'); go('days', 'dim', still - .3, size + .4, 0, 1, 'linear');
  k('days', 'sqr', 0, 0); k('days', 'sqr', sqs - .3, 0); k('days', 'sqr', sqs + .5, 1, 'linear'); k('days', 'sqr', move - .45, 1); k('days', 'sqr', move + .4, 2, 'linear');
  go('days', 'macroOut', avgs - .5, avgs, 0, 1);
  X.beat(bec, ['days'], 'the days that are left are whole squares; a flat day is none');
  // onto the mat, and the rule
  go('days', 'mat', avgs - .55, avgs + .5, 0, 1, 'linear'); go('days', 'toMat', avgs - .1, sqs2 + .75, 0, 1, 'linear'); go('days', 'rule', then - .3, root + .1, 0, 1, 'linear');
  X.beat(avgs, ['days'], 'every day\'s square on one mat of a hundred cells; the rule along its foot takes the root');
  // one stock
  const f1 = T('for', 0, 'p0303'), ev = T('every', 0, 'p0303'), one1 = T('1', 0, 'p0303'), q1 = T('squares', 0, 'p0303'), av1 = T('1', 1, 'p0303'), rt1 = T('root', 0, 'p0303'), is1 = T('1', 2, 'p0303'), f2 = T('for', 1, 'p0303'), mixW = T('mix', 0, 'p0303'), hA = T('half', 0, 'p0303'), hB = T('half', 1, 'p0303'), zero = T('zero'), q2 = T('squares', 1, 'p0303'), hC = T('half', 2, 'p0303'), sqW = T('square', 0, 'p0303'), hD = T('half', 3, 'p0303'), end3 = E('half', 3, 'p0303');
  go('days', 'one', ev - .25, one1 + .45, 0, 1, 'linear');
  k('days', 'tags', 0, 0); k('days', 'tags', f1 - .1, 0); k('days', 'tags', f1 + .4, 1); k('days', 'tags', f2 - .1, 1); k('days', 'tags', f2 + .45, 2);
  k('days', 'rows', 0, 0); k('days', 'rows', q1 - .1, 0); k('days', 'rows', av1 + .3, 1, 'linear'); k('days', 'rows', rt1 - .25, 1); k('days', 'rows', is1 + .2, 2, 'linear');
  go('days', 'mark1', rt1 - .2, is1 + .1, 0, 1, 'linear'); go('days', 'mark1Out', f2 - .2, f2 + .3, 0, 1);
  X.beat(f1, ['days'], 'one stock: every day is a whole square, the mat is full, its side is 1');
  // the mix
  go('days', 'one', hB - .2, zero + .45, 1, 0, 'linear'); go('days', 'gone', zero + .4, q2 - .05, 0, 1, 'linear');
  k('days', 'rows', q2 - .1, 2); k('days', 'rows', hC + .45, 3, 'linear'); k('days', 'rows', hD - .15, 3); k('days', 'rows', end3 + .9, 4, 'linear');
  go('days', 'root', sqW - .3, hD + .35, 0, 1, 'linear'); go('days', 'sq', hD + .3, hD + .7, 0, 1); go('days', 'mark71', hD + .2, end3 + .55, 0, 1, 'linear'); go('days', 'tab', end3 + .3, end3 + .85, 0, 1);
  X.beat(f2, ['days'], 'the mix: half the mat is left, and a square of that area has a side of 0.71');
  // 71% of 20 is 14
  const so4 = T('so', 0, 'p0304'), c71 = T('71', 0, 'p0304'), sw4 = T('swing', 0, 'p0304'), d71 = T('71', 1, 'p0304'), n20 = T('20', 0, 'p0304'), n14 = T('14', 0, 'p0304'), theres = T('there\'s'), started = T('started');
  go('days', 'rowsOut', so4 - .3, so4 + .25, 0, 1);
  k('days', 'sum', 0, 0); k('days', 'sum', c71 - .25, 0); k('days', 'sum', c71 + .15, 1); k('days', 'sum', n20 - .3, 1); k('days', 'sum', n20 + .1, 2); k('days', 'sum', n14 - .2, 2); k('days', 'sum', n14 + .2, 3);
  go('days', 'loop', n14 + .25, n14 + .95, 0, 1, 'linear');
  X.beat(so4, ['days'], '71% of the swing is left: 71% of 20% is 14%');
  // the number we started with: the hook's sheet, small
  for (const [ch, v] of [['tags', 1], ['pathA', 1], ['pathB', 1], ['labA', 1], ['labB', 1], ['mix', 1], ['pathM', 1], ['labM', 1], ['avg', 1], ['under', 0], ['ball', 0], ['gap', 0], ['price', 0], ['drop', 0], ['sc', .42]]) k('paths', ch, 0, v);
  k('paths', 'in', 0, 0); k('paths', 'in', theres - .5, 0); k('paths', 'in', theres - .45, 1); k('paths', 'at.y', 0, 620); k('paths', 'at.x', 0, 2000); go('paths', 'at.x', theres - .45, theres + .5, 2000, 1196, 'eio');
  X.beat(theres, ['paths'], 'the mix of the hook, 14%');
  k('camera', 'view', 0, [804, 508, .99]); k('camera', 'view', 1.25, [800, 462, .985], 'eio'); k('camera', 'view', so - .2, [800, 466, 1.0], 'linear'); k('camera', 'view', rough + .6, [800, 492, 1.0], 'eio'); k('camera', 'view', flat + .3, [802, 494, 1.015], 'linear'); k('camera', 'view', half2 + .9, [840, 470, 1.04], 'eio'); k('camera', 'view', no + .5, [846, 466, 1.05], 'linear');
  // low and close on the last red squares and the first flat ones
  k('camera', 'view', bec + .9, [990, 474, 1.48], 'eio'); k('camera', 'view', size + .6, [990, 474, 1.5], 'linear'); k('camera', 'view', move + .3, [990, 472, 1.52], 'linear');
  k('camera', 'view', avgs + .7, [620, 466, 1.14], 'eio'); k('camera', 'view', f1 - .1, [616, 468, 1.15], 'linear'); k('camera', 'view', f1 + .9, [740, 472, 1.08], 'eio'); k('camera', 'view', f2, [744, 474, 1.085], 'linear'); k('camera', 'view', sqW - .2, [748, 478, 1.09], 'linear'); k('camera', 'view', hD + .4, [730, 496, 1.13], 'eio'); k('camera', 'view', so4 - .3, [728, 498, 1.135], 'linear'); k('camera', 'view', c71 + .4, [800, 470, 1.0], 'eio'); k('camera', 'view', L, [808, 474, 1.015], 'linear');
  X.lightFrom(1100, 560, 1000);
  X.light(.3, 800, 480, 1140, .9); X.light(a25 - .4, 300, 480, 900); X.light(b25 - .3, 640, 480, 900); X.light(n50 - .3, 1180, 480, 1000); X.light(bec, 840, 480, 900); X.light(avgs - .3, 560, 440, 1040); X.light(f2, 600, 480, 980); X.light(so4, 1100, 380, 1000); X.light(theres - .3, 1160, 520, 1040);
  return { key: 'a-hundred-days@collage', graph: X.done('Ep 3 SC 03 staged by hand (scripts/sff3d/ep3/takes/03-a-hundred-days.mjs).') };
}
