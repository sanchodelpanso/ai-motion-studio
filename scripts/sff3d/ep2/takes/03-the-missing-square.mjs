// Ep 2 SC 03 · the-missing-square (keyframes 2 #1 and #2): a dollar of ruled paper under glass, half again as wide, half as
// tall, and the square that is missing; then three swings on one line.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-2-why-50-then-50-loses-money';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-missing-square', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; pushes in on the hole and on the small squares.', at: { x: 0, y: 0 }, params: { view: [900, 476, 1.13] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'years', type: 'fiveyears', about: 'SC 02\'s six strips, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'swing', type: 'swing2', about: 'Three dollars of ruled paper on one line, each short of a corner as wide as its swing; an up and a down cancel and the corner is still gone.', means: 'an up and a down cost the swing, squared', at: { x: 800, y: 450 } });
  X.node({ id: 'square', type: 'square', about: 'A dollar of ruled paper under a pane of glass: half again as wide, half as tall; the piece sticking out slides into the missing strip and leaves 0.5 by 0.5.', means: 'what goes missing is a square as wide as the swing', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['rule', 1], ['grow', 6], ['rets', 5], ['avg', 2], ['mult', 7], ['sink', 1], ['hundred', 1], ['ring', 1], ['piece', 1]]) k('years', ch, 0, v);
  go('years', 'at.x', .02, .95, 800, -1300, 'eio'); go('years', 'in', .95, 1.0, 1, 0);
  // which quarter? a square of paper, one by one
  const which = T('which'), quarter = T('quarter', 0, 'p0301'), missing = T('missing', 0, 'p0301'), take1 = T('take'), paper = T('paper'), one1 = T('one', 0, 'p0301'), one2 = T('one', 1, 'p0301'), dollar = T('dollar', 0, 'p0301'), gain = T('gain', 0, 'p0301'), half1 = T('half', 0, 'p0301'), wide = T('wide', 0, 'p0301'), loss = T('loss', 0, 'p0301'), cuts = T('cuts'), half2 = T('half', 1, 'p0301'), area = T('area'), left = T('left', 0, 'p0301'), three = T('three'), quarters = T('quarters');
  k('square', 'in', 0, 1); k('square', 'coin', 0, 1); k('square', 'at.x', 0, 2700); go('square', 'at.x', .02, 1.0, 2700, 800, 'eio');
  go('square', 'ask', which - .05, missing + .55, 0, 1, 'linear'); go('square', 'land', take1 - .1, paper + .3, 0, 1, 'linear'); go('square', 'one', one1 - .15, one2 + .35, 0, 1, 'linear'); go('square', 'glass', dollar - .7, dollar + .15, 0, 1, 'linear'); go('square', 'trace', dollar - .05, gain - .3, 0, 1, 'linear');
  go('square', 'wide', half1 - .35, wide + .35, 0, 1, 'linear'); go('square', 'cut', cuts - .5, half2 + .35, 0, 1, 'linear');
  k('square', 'count', 0, 0); k('square', 'count', left - .1, 0); k('square', 'count', left + .3, 1, 'linear'); k('square', 'count', three - .15, 1); k('square', 'count', quarters + .35, 3, 'linear');
  X.beat(take1, ['square'], 'one by one is a dollar; half again as wide, half as tall: three quarters are left');
  // the piece at the side, the strip on top, and what stays empty
  const comp = T('compare'), piece = T('piece'), stick = T('sticking'), strip = T('strip'), top = T('top', 0, 'p0302'), lost = T('lost', 0, 'p0302'), slide = T('slide'), other = T('other', 0, 'p0302'), still = T('still'), clean = T('clean'), sq = T('square', 1, 'p0302'), exact = T('exactly'), swing = T('swing', 0, 'p0302'), n1 = T('05', 0, 'p0302'), n2 = T('05', 1, 'p0302'), oneq = T('one', 1, 'p0302');
  go('square', 'compare', comp - .05, comp + 1.5, 0, 1, 'linear'); go('square', 'over', stick - .25, stick + .5, 0, 1, 'linear'); go('square', 'strip', strip - .1, top + .2, 0, 1, 'linear'); go('square', 'slide', slide - .05, other + .55, 0, 1, 'linear'); go('square', 'hole', still + .05, sq + .25, 0, 1, 'linear');
  k('square', 'dims', 0, 0); k('square', 'dims', swing - .15, 0); k('square', 'dims', n1 + .25, 1, 'linear'); k('square', 'dims', n2 - .2, 1); k('square', 'dims', n2 + .35, 2, 'linear'); go('square', 'sum', oneq - .2, oneq + .6, 0, 1, 'linear');
  X.beat(comp, ['square'], 'the piece at the side fills the strip but for one corner: 0.5 × 0.5');
  k('camera', 'view', 0, [874, 476, 1.1]); k('camera', 'view', .95, [800, 450, 1], 'eio'); k('camera', 'view', take1, [800, 450, 1.0]); k('camera', 'view', dollar + .2, [740, 476, 1.1], 'eio'); k('camera', 'view', wide + .2, [780, 476, 1.1], 'eio'); k('camera', 'view', area - .2, [782, 476, 1.11], 'linear'); k('camera', 'view', three, [770, 484, 1.13], 'eio'); k('camera', 'view', comp + .3, [780, 462, 1.05], 'eio'); k('camera', 'view', stick - .2, [782, 462, 1.06], 'linear'); k('camera', 'view', stick + .7, [800, 480, 1.12], 'eio'); k('camera', 'view', strip + .5, [760, 468, 1.14], 'eio'); k('camera', 'view', slide - .1, [762, 468, 1.15], 'linear'); k('camera', 'view', slide + 1.0, [770, 474, 1.1], 'eio'); k('camera', 'view', clean + .1, [770, 426, 1.28], 'eio'); k('camera', 'view', n1 - .3, [776, 425, 1.31], 'linear'); k('camera', 'view', oneq + .2, [850, 430, 1.28], 'eio');
  // three swings on one line
  const that = T('that'), any = T('any'), up10 = T('up', 0, 'p0303'), hole1 = T('hole', 0, 'p0303'), p1 = T('1', 0, 'p0303'), up20 = T('up', 1, 'p0303'), l2 = T('leaves', 1, 'p0303'), p4 = T('4', 0, 'p0303'), dbl = T('doubled'), sqw = T('square', 0, 'p0303'), side = T('side', 0, 'p0303'), dbls = T('doubles'), four = T('four', 0, 'p0303'), fit = T('fit'), inside = T('inside');
  k('swing', 'in', 0, 0); k('swing', 'in', that - .6, 1); k('swing', 'at.x', 0, 2700); go('square', 'at.x', that - .55, that + .6, 800, -1300, 'eio'); go('swing', 'at.x', that - .55, that + .6, 2700, 800, 'eio'); go('square', 'in', that + .6, that + .65, 1, 0);
  k('swing', 'head', 0, 0); k('swing', 'head', any - .2, 0); k('swing', 'head', any + .4, 1); k('swing', 'head', dbl + .1, 1); k('swing', 'head', dbl + .5, 0); go('swing', 'line', that + .3, any + .4, 0, 1, 'linear');
  k('swing', 'squares', 0, 0); k('swing', 'squares', that + .1, 0); k('swing', 'squares', any + .8, 3, 'linear');
  k('swing', 'holes', 0, 0); k('swing', 'holes', up10 + .1, 0); k('swing', 'holes', hole1 + .3, 1, 'linear'); k('swing', 'holes', up20 + .1, 1); k('swing', 'holes', l2 + .4, 2, 'linear'); k('swing', 'holes', p4 + .15, 2); k('swing', 'holes', p4 + 1.0, 3, 'linear');
  k('swing', 'labels', 0, 0); k('swing', 'labels', up10, 0); k('swing', 'labels', p1 + .4, 1, 'linear'); k('swing', 'labels', up20, 1); k('swing', 'labels', p4 + .35, 2, 'linear'); k('swing', 'labels', p4 + .5, 2); k('swing', 'labels', p4 + 1.2, 3, 'linear');
  go('swing', 'double', dbl - .5, sqw + .2, 0, 1, 'linear'); k('swing', 'four', 0, 0); k('swing', 'four', side - .2, 0); k('swing', 'four', inside + .25, 4, 'linear'); go('swing', 'text', fit - .3, inside + .2, 0, 1);
  X.beat(that, ['swing'], '±10% leaves 1%, ±20% leaves 4%: four of the small holes fill the second');
  k('camera', 'view', that - .55, [850, 430, 1.28]); k('camera', 'view', that + .7, [800, 450, 1], 'eio'); k('camera', 'view', up10 - .1, [800, 452, 1.0]); k('camera', 'view', up10 + .8, [805, 480, 1.1], 'eio'); k('camera', 'view', dbl - .4, [808, 480, 1.115], 'linear'); k('camera', 'view', sqw + .2, [640, 420, 1.75], 'eio'); k('camera', 'view', four, [642, 420, 1.77], 'linear'); k('camera', 'view', inside + .2, [644, 420, 1.78], 'linear');
  // nobody had bad luck
  const nob = T('nobody'), luck = T('luck'), ups = T('ups'), downs = T('downs'), perf = T('perfect'), match = T('match'), simply = T('simply'), swg = T('swing', 0, 'p0304'), sqd = T('squared');
  go('swing', 'up', ups - .1, ups + .5, 0, 1, 'linear'); go('swing', 'down', downs - .1, downs + .5, 0, 1, 'linear'); go('swing', 'meet', perf, match + 1.0, 0, 1, 'linear');
  k('swing', 'sides', 0, 0); k('swing', 'sides', swg - .15, 0); k('swing', 'sides', swg + .55, 1, 'linear'); k('swing', 'sides', sqd - .1, 1); k('swing', 'sides', sqd + .6, 2, 'linear');
  k('camera', 'view', nob - .5, [646, 420, 1.78], 'linear'); k('camera', 'view', luck + .2, [1089, 542, 1.35], 'eio'); k('camera', 'view', simply, [1091, 542, 1.355], 'linear'); k('camera', 'view', L, [1094, 541, 1.36], 'linear');   // (lower: the ±20% and ±50% lines clear of the foot; the ±10% square wholly out at the left)
  X.beat(nob, ['swing'], 'an up and a down cancel; the corner is gone all the same: the swing, squared');
  X.lightFrom(1040, 520, 880);
  X.light(.2, 800, 450, 1060, .9); X.light(dollar - .4, 760, 500, 960); X.light(area - .2, 820, 580, 900); X.light(comp, 800, 470, 1040); X.light(stick - .3, 940, 560, 860); X.light(strip - .3, 720, 440, 860); X.light(clean - .4, 830, 430, 820); X.light(that - .3, 800, 450, 1100); X.light(up10 - .2, 330, 520, 860); X.light(up20 - .2, 800, 520, 860); X.light(p4 + .4, 900, 480, 1060); X.light(dbl - .4, 760, 430, 860); X.light(luck - .4, 1250, 500, 900);
  return { key: 'the-missing-square@collage', graph: X.done('Ep 2 SC 03 staged by hand after the creator\'s keyframes (scripts/sff3d/ep2/takes/03-the-missing-square.mjs).') };
}
