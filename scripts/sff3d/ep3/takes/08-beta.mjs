// Ep 3 SC 08 · beta: a stock's swing in two paper pieces (its own, struck and gone; the shared one measured and named);
// then squared paper: a day per paper square, the wooden slat through the cloud, tilted to 1, 1.5, 0.5 and back to 0.92;
// the market's strip and the fund's beside it, a −10% day, pencil sticks for the fund's own part, and the sum.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'beta', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down: along the two pieces, then the squared paper: close on the question, wide for the slat and the strips, close on the strips for the −10% day, and on the sum.', at: { x: 0, y: 0 }, params: { view: [846, 468, 1.07] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'seven', type: 'seven', about: 'SC 07\'s black sheet, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'bc', type: 'betacloud', about: 'A swing in two pieces, its own and the shared one; then every day as a paper square on squared paper, the wooden slat through the cloud, the market\'s strip and the fund\'s, and the sum 0.90 × 15.8 ÷ 15.5 = 0.92.', means: 'beta: how far the fund moves when the market moves 1%: the slope of the line through the cloud', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['head', 1], ['year', 1], ['tiles', 7], ['names', 1], ['spread', 1], ['fall', 1], ['figs', 1], ['pick', 1], ['note', 1], ['sq', 1], ['rho', 1], ['bonds', 1], ['panic', 4], ['loopB', 1], ['whole', 1], ['tie', 1]]) k('seven', ch, 0, v);
  go('seven', 'at.x', .05, 1.25, 800, -1350, 'eio'); go('seven', 'in', 1.25, 1.3, 1, 0);
  k('bc', 'in', 0, 1); k('bc', 'at.x', 0, 2750); go('bc', 'at.x', .05, 1.25, 2750, 800, 'eio'); k('bc', 'beta', 0, .92);
  // two parts: its own, and the shared one
  const two = T('two', 0, 'p0801'), parts = T('parts'), own = T('own', 0, 'p0801'), mix = T('mix', 0, 'p0801'), it1 = T('it', 0, 'p0801'), other = T('other'), shares = T('shares'), no = T('no', 0, 'p0801'), that = T('that', 0, 'p0801'), worth = T('worth'), measuring = T('measuring'), called = T('called'), b1 = T('beta', 0, 'p0801');
  go('bc', 'split', two - .1, parts + .35, 0, 1); go('bc', 'labO', own - .35, own + .1, 0, 1); go('bc', 'cancel', mix + .1, it1 + .45, 0, 1, 'linear'); go('bc', 'labS', shares + .1, shares + .5, 0, 1);
  go('bc', 'keep', other - .3, shares + .3, 0, 1); go('bc', 'pins', no - .1, that + .1, 0, 1, 'linear'); go('bc', 'measure', worth - .2, measuring + .7, 0, 1, 'linear'); go('bc', 'name', called - .1, b1 + .35, 0, 1);
  X.beat(two, ['bc'], 'a swing in two pieces: its own, which a mix cancels, and the one shared with the market, which stays: that one is measured, and named beta');
  // one question, then every day
  const b2 = T('beta', 0, 'p0802'), when = T('when'), n1 = T('1'), how = T('how', 0, 'p0802'), fund2 = T('fund', 0, 'p0802'), move = T('move', 0, 'p0802'), tk = T('take'), day = T('day', 0, 'p0802'), funds = T('fund\'s', 0, 'p0802'), lay = T('lay'), ruler = T('ruler', 0, 'p0802'), b3 = T('beta', 1, 'p0802'), steep = T('steep'), lies = T('lies');
  go('bc', 'stage', b2 - .25, b2 + 1.0, 0, 1);
  k('bc', 'ask', 0, 0); k('bc', 'ask', when + .2, 0); k('bc', 'ask', n1 + .25, 1, 'linear'); k('bc', 'ask', how, 1); k('bc', 'ask', fund2 + .3, 2, 'linear'); go('bc', 'askOut', tk + .2, tk + .8, 0, 1);
  k('bc', 'days', 0, 0); k('bc', 'days', n1 - .15, 0); k('bc', 'days', n1 + .25, 1, 'linear'); k('bc', 'days', tk - .1, 1); k('bc', 'days', day + .4, 12, 'linear'); k('bc', 'days', funds + .5, 140, 'linear');
  go('bc', 'rule', lay - .1, ruler + .9, 0, 1, 'linear'); go('bc', 'head', b3 - .15, b3 + .35, 0, 1); go('bc', 'arc', steep - .3, lies + .3, 0, 1, 'linear');
  X.beat(when, ['bc'], 'the market moves 1%: how far does the fund? every day a square, the slat through the cloud: beta is how steep it lies');
  // one, one and a half, a half
  const b4 = T('beta', 0, 'p0803'), one3 = T('one', 0, 'p0803'), fund3 = T('fund', 0, 'p0803'), moves3 = T('moves', 0, 'p0803'), far3 = T('far', 0, 'p0803'), market3 = T('market', 0, 'p0803'), one3b = T('one', 1, 'p0803'), half3 = T('half', 0, 'p0803'), half3c = T('half', 2, 'p0803');
  k('bc', 'beta', b4 - .1, .92); k('bc', 'beta', one3 + .4, 1, 'eio'); k('bc', 'beta', one3b - .1, 1); k('bc', 'beta', half3 + .7, 1.5, 'eio'); k('bc', 'beta', half3c - .2, 1.5); k('bc', 'beta', half3c + .9, .5, 'eio');
  go('bc', 'val', one3 - .2, one3 + .3, 0, 1); { const u3 = T('up', 0, 'p0803'), d3 = T('down', 0, 'p0803'); k('bc', 'flip', 0, 0); k('bc', 'flip', u3 - .15, 0); k('bc', 'flip', u3 + .3, 1, 'linear'); k('bc', 'flip', d3 + .35, 1); k('bc', 'flip', d3 + .8, 0, 'linear'); }
  k('bc', 'pair', 0, 0); k('bc', 'pair', fund3 - .2, 0); k('bc', 'pair', moves3 + .4, 1, 'linear'); k('bc', 'pair', far3 - .1, 1); k('bc', 'pair', market3 + .5, 2, 'linear');
  X.beat(b4, ['bc'], 'beta 1: as far as the market; 1.5: half as far again; 0.5: half as far');
  // this fund: 0.92; a −10% day
  const this4 = T('this', 0, 'p0804'), b5 = T('beta', 0, 'p0804'), n092 = T('092'), on = T('on', 0, 'p0804'), day4 = T('day', 0, 'p0804'), drops = T('drops'), n10 = T('10'), drop = T('drop'), n92 = T('92'), notW = T('not', 0, 'p0804'), exactly = T('exactly'), own4 = T('own', 0, 'p0804'), scatters = T('scatters');
  k('bc', 'beta', b5 - .1, .5); k('bc', 'beta', n092 + .5, .92, 'eio');
  k('bc', 'day10', 0, 0); k('bc', 'day10', on, 0); k('bc', 'day10', day4 + .5, 1, 'linear'); k('bc', 'day10', drops - .1, 1); k('bc', 'day10', n10 + .4, 2, 'linear'); k('bc', 'day10', drop - .1, 2); k('bc', 'day10', n92 + .4, 3, 'linear');
  go('bc', 'wobble', notW - .05, exactly + 1.2, 0, 1, 'linear'); go('bc', 'scatter', own4 - .2, scatters + .6, 0, 1, 'linear');
  X.beat(this4, ['bc'], 'this fund: 0.92; the market −10%, the fund about −9.2%, its own part scattering around the slat');
  // what it is made of
  const and5 = T('and', 0, 'p0805'), closely = T('closely'), market5 = T('market', 0, 'p0805'), corr = T('correlation'), n09 = T('09'), times = T('times'), size5 = T('size'), swing5 = T('swing', 0, 'p0805'), n158 = T('158'), against = T('against', 0, 'p0805'), n155 = T('155');
  go('bc', 'wave', closely - .1, market5 + .5, 0, 1, 'linear');
  k('bc', 'sum', 0, 0); k('bc', 'sum', corr - .15, 0); k('bc', 'sum', n09 + .35, 1, 'linear'); k('bc', 'sum', times - .1, 1); k('bc', 'sum', times + .4, 1.17, 'linear'); k('bc', 'sum', size5, 1.17); k('bc', 'sum', swing5 + .2, 1.3, 'linear'); k('bc', 'sum', T('next', 0, 'p0805') - .1, 1.3); k('bc', 'sum', T('market\'s', 0, 'p0805') + .4, 1.5, 'linear'); k('bc', 'sum', n158 - .1, 1.5); k('bc', 'sum', n158 + .7, 2, 'linear');
  k('bc', 'sum', against - .1, 2); k('bc', 'sum', against + .1, 2.5, 'linear'); k('bc', 'sum', n155 + .2, 3, 'linear'); k('bc', 'sum', n155 + .3, 3); k('bc', 'sum', n155 + .95, 4, 'linear');
  X.beat(corr, ['bc'], 'beta = the correlation, 0.90, times the fund\'s swing over the market\'s, 15.8 ÷ 15.5: 0.92');
  k('camera', 'view', 0, [846, 468, 1.07]); k('camera', 'view', 1.25, [800, 470, 1.08], 'eio'); k('camera', 'view', it1 + .5, [800, 472, 1.1], 'linear'); k('camera', 'view', that + .3, [800, 474, 1.15], 'linear'); k('camera', 'view', called, [800, 468, 1.17], 'linear'); k('camera', 'view', b1 + .4, [800, 432, 1.2], 'eio');
  k('camera', 'view', b2 - .25, [800, 432, 1.2]); k('camera', 'view', b2 + 1.0, [600, 476, 1.12], 'eio'); k('camera', 'view', when - .2, [602, 476, 1.125], 'linear'); k('camera', 'view', when + .9, [640, 384, 1.3], 'eio'); k('camera', 'view', move + .5, [644, 382, 1.32], 'linear');
  k('camera', 'view', tk + 1.0, [600, 476, 1.12], 'eio'); k('camera', 'view', b3 - .3, [596, 476, 1.13], 'linear'); k('camera', 'view', b3 + .9, [790, 474, 1.0], 'eio'); k('camera', 'view', this4 - .2, [796, 474, 1.02], 'linear'); k('camera', 'view', n092 + .6, [820, 462, 1.04], 'eio'); k('camera', 'view', on - .1, [822, 462, 1.045], 'linear');
  k('camera', 'view', on + 1.1, [936, 460, 1.15], 'eio'); k('camera', 'view', notW - .2, [940, 460, 1.16], 'linear'); k('camera', 'view', notW + 1.0, [800, 476, 1.02], 'eio'); k('camera', 'view', and5, [800, 476, 1.03], 'linear'); k('camera', 'view', and5 + 1.3, [540, 366, 1.25], 'eio'); k('camera', 'view', L, [544, 368, 1.27], 'linear');
  X.lightFrom(760, 520, 1060);
  X.light(two, 700, 470, 1000); X.light(other, 1000, 470, 1000); X.light(b2, 640, 470, 1100); X.light(lay, 700, 400, 1000); X.light(b4, 1000, 440, 1060); X.light(on, 1300, 520, 940); X.light(notW, 760, 470, 1080); X.light(and5 + .5, 420, 340, 960);
  return { key: 'beta@collage', graph: X.done('Ep 3 SC 08 staged by hand (scripts/sff3d/ep3/takes/08-beta.mjs).') };
}
