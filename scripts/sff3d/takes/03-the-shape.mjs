// v4 SC 03 · the-shape (references 3a–3d): the ten-year line, the two lenses, the line broken into day ticks, the ticks
// stacked into the bars, the average a hair right of zero.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'the-shape', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; pushes in on the middle of the bars for the average.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'ruler', type: 'ruler', about: 'SC 02\'s coin and brass ruler, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'decade', type: 'decade', about: 'The Dow\'s ten years as one ink line (OCT 1977 · 820 to OCT 1987 · 2,247); two glass lenses weigh 20 points at 800 (+2.5%) and at 2,000 (+1.0%); the line breaks into 2,528 day ticks; the ticks stack by size into standing bars; a cobalt line marks the average, AVG +0.04%.', means: 'ten years of prices become one shape', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 02's end leaves to the left; the ten-year line draws
  for (const [ch, v] of [['in', 1], ['coin', 1], ['label', 1], ['ruler', 1], ['slips', 4], ['drop', 4], ['flip', .5]]) k('ruler', ch, 0, v);
  go('ruler', 'at.x', .1, 1.1, 800, -1100, 'eio'); go('ruler', 'in', 1.1, 1.2, 1, 0);
  k('light', 'k', 0, 1);
  const crash = E('crash');
  k('decade', 'in', 0, 0); go('decade', 'in', .5, 1.1, 0, 1);
  go('decade', 'line', .9, crash - .2, 0, 1, 'linear'); go('decade', 'l0', 1.0, 1.5, 0, 1); go('decade', 'l1', crash - .5, crash, 0, 1);
  const cmp = T('compare'); go('decade', 'coin', cmp - .3, cmp + .1, 0, 1); go('decade', 'coinT', cmp, cmp + 1.1, 0, 1, 'linear'); go('decade', 'coin', T('fix') - .8, T('fix') - .4, 1, 0);
  X.beat(0, ['decade'], 'the Dow\'s ten years to the Friday before the crash');
  // the two lenses: 20 points at 800 and at 2,000
  const fix = T('fix'), prob = T('problem'), sat = T('sat'), e800 = T('800'), p25 = T('25'), ten = T('ten', 0, 'p0303'), two = T('two', 0, 'p0303'), p1 = T('1', 0, 'p0303');
  go('decade', 'la', fix - .2, fix + .7, 0, 1, 'linear'); go('decade', 'lb', prob - .2, prob + .7, 0, 1, 'linear');
  k('decade', 'na', 0, 0); k('decade', 'na', sat - .3, 0); k('decade', 'na', sat + .1, 1, 'linear'); k('decade', 'na', e800 - .1, 1); k('decade', 'na', e800 + .3, 2, 'linear'); k('decade', 'na', p25 - .1, 2); k('decade', 'na', p25 + .3, 3, 'linear');
  k('decade', 'nb', 0, 0); k('decade', 'nb', ten - .1, 0); k('decade', 'nb', ten + .3, 1, 'linear'); k('decade', 'nb', two - .1, 1); k('decade', 'nb', two + .3, 2, 'linear'); k('decade', 'nb', p1 - .1, 2); k('decade', 'nb', p1 + .3, 3, 'linear');
  go('decade', 'span', T('long') - .2, T('time', 0, 'p0302') + .1, 0, 1, 'linear'); go('decade', 'span', T('back', 0, 'p0303') - .3, T('back', 0, 'p0303') + .3, 1, 0); go('decade', 'ar1', T('jump') - .2, T('big') + .2, 0, 1, 'linear'); go('decade', 'ar2', T('points', 0, 'p0303') - .2, T('barely') + .2, 0, 1, 'linear'); go('decade', 'ar1', T('strip') - .3, T('strip') + .3, 1, 0); go('decade', 'ar2', T('strip') - .3, T('strip') + .3, 1, 0);
  X.beat(fix - .3, ['decade'], 'the same 20 points is 2.5% at 800 and 1% at 2,000');
  // every day becomes a percent return: the line breaks into ticks
  const stack0 = T('stack'), strip = T('strip'), turn = T('turn'), ret = E('return', 0, 'p0304'), daily = T('daily', 0, 'p0305');
  go('decade', 'la', strip - .2, strip + .5, 1, 0); go('decade', 'lb', strip, strip + .7, 1, 0);
  go('decade', 'ticks', turn - .3, ret + .3, 0, 1, 'linear'); go('decade', 'title', daily - .3, daily + .3, 0, 1);
 
  // along the strip, close enough to see single days, and back
  const gives = T('gives'), messy = T('messy');
  k('camera', 'view', 0, [978, 452, .915]); k('camera', 'view', 1.2, [800, 450, 1], 'eio');
  // down to each lens as it is laid on the line, then back above the page for what they weigh
  k('camera', 'view', fix - .5, [800, 450, 1]); k('camera', 'view', fix + .9, [560, 640, 1.75, 52, 10], 'eio'); k('camera', 'view', prob - .3, [560, 640, 1.75, 52, 10]); k('camera', 'view', prob + 1.0, [1240, 420, 1.7, 52, -10], 'eio'); k('camera', 'view', T('lie') - .1, [1240, 420, 1.7, 52, -10]); k('camera', 'view', T('long') + .5, [898, 500, 1.05, 76], 'eio'); const bk = T('back', 0, 'p0303'), ty10 = T('ten', 0, 'p0303'); k('camera', 'view', bk - .1, [898, 502, 1.05, 76]); k('camera', 'view', bk + .9, [640, 610, 1.4, 66, 5], 'eio'); k('camera', 'view', ty10 - .5, [650, 612, 1.38, 66, 5], 'linear'); k('camera', 'view', ty10 + .5, [898, 522, 1.1, 74], 'eio'); k('camera', 'view', strip - .6, [898, 522, 1.12, 74], 'linear'); k('camera', 'view', turn, [800, 450, 1], 'eio'); k('camera', 'view', gives - .1, [800, 450, 1]); k('camera', 'view', gives + 1.1, [430, 424, 2.2], 'eio'); k('camera', 'view', T('plotted') + .2, [470, 424, 2.2], 'linear'); k('camera', 'view', messy + .1, [1180, 424, 2.2], 'linear'); k('camera', 'view', messy + 1.0, [800, 450, 1], 'eio');
  // the page and its clippings slip away as the lenses come: the line lies on the bare desk (the reference)
  go('decade', 'grid', fix - .6, fix + .4, 1, 0);
  X.beat(turn - .3, ['decade'], '2,528 daily returns, in date order: static');
  // out of date order, stacked by size
  const stack = T('stack'), losses = T('losses'), gains = T('gains'), qp2 = T('quarter-percent'), sud = T('suddenly');
  go('decade', 'stack', stack - .2, gains + 1.0, 0, 1, 'linear'); go('decade', 'axis', losses - .5, losses + .3, 0, 1);
  k('camera', 'view', stack + .4, [800, 450, 1]); k('camera', 'view', qp2 - .3, [800, 452, 1]); k('camera', 'view', qp2 + .7, [930, 560, 1.5], 'eio'); k('camera', 'view', sud - 1.2, [932, 560, 1.52], 'linear'); k('camera', 'view', sud - .1, [800, 456, 1.02], 'eio');
  const qp = T('quarter-percent'); go('decade', 'bin', qp - .2, qp + .7, 0, 1, 'linear'); go('decade', 'bin', sud - .5, sud, 1, 0); go('decade', 'trace', sud - .1, sud + 1.9, 0, 1, 'linear'); go('decade', 'traceOut', T('most') - .3, T('most') + .4, 0, 1);
  X.beat(stack - .2, ['decade'], 'stacked by size, the static has a shape');
  // the shape, then its centre
  const zero = T('zero', 0, 'p0308'), out = T('outward'), center = T('center'), avg = T('average'), sounds = T('sounds'), trip = T('tripled');
  const crowd = T('crowd'), thin = T('thin'); go('decade', 'mid', crowd - .1, crowd + .6, 0, 1); go('decade', 'mid', out - .3, out + .2, 1, 0); go('decade', 'share', T('barely', 0, 'p0308') - .3, T('budges') + .3, 0, 1, 'linear'); go('decade', 'share', out - .3, out + .2, 1, 0); go('decade', 'tails', out + .2, thin + .5, 0, 1, 'linear'); go('decade', 'tails', center - .4, center, 1, 0);
  k('camera', 'view', zero + .4, [800, 466, 1.05], 'eio'); k('camera', 'view', out - .2, [800, 468, 1.06], 'linear'); k('camera', 'view', out + 1.6, [800, 450, 1], 'eio');
  go('decade', 'avg', center - .2, center + .8, 0, 1, 'linear');
  k('camera', 'view', center + .2, [800, 450, 1]); k('camera', 'view', center + 1.6, [806, 620, 2.2], 'eio'); k('camera', 'view', avg + 1.6, [820, 420, 1.2], 'eio');
  go('decade', 'tag', avg - .1, avg + .5, 0, 1);
  k('camera', 'view', sounds - .2, [820, 420, 1.2]); k('camera', 'view', sounds + 1.2, [800, 450, 1], 'eio');
  k('decade', 'grow', 0, 0); k('decade', 'grow', sounds - .5, 0); k('decade', 'grow', T('yet') - .1, .4, 'linear'); k('decade', 'grow', trip, 1, 'linear'); go('decade', 'tripled', trip - .9, trip - .3, 0, 1);
  X.beat(center - .2, ['decade'], 'the centre sits a hair right of zero: +0.04% a day, which nearly tripled the Dow');
  k('camera', 'view', L, [800, 448, 1.015], 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(978, 450, 1080);
  X.light(.2, 800, 450, 960); X.light(fix - .4, 494, 660, 720); X.light(prob - .3, 1320, 380, 720); X.light(sat - 1.2, 800, 490, 960);
  X.light(turn - .4, 800, 430, 1000); X.light(stack0, 800, 500, 960); X.light(crowd - .4, 800, 470, 540, 1.1); X.light(out - .2, 800, 560, 1080); X.light(center - .4, 806, 420, 500, 1.2); X.light(sounds - .2, 800, 470, 940);
  return { key: `the-shape@${style || 'desk'}`, graph: X.done('v4 SC 03 staged by hand after the creator\'s reference sheet 3 (scripts/sff3d/takes/03-the-shape.mjs).') };
}
