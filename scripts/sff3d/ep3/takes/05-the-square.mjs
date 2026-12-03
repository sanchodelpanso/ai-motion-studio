// Ep 3 SC 05 · the-square: the 1952 paper on the desk; then the black sheet: two swings halved and laid end to end, the
// square on that side in four pieces, the shared pieces filled as far as the correlation, what counts gathered into one
// square (20%, 14.1%, 15.5%); then the tax on growth: half the square of the swing, 2.0 against 1.2 points a year.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-square', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down: on the paper and its two cards, then on the black sheet; close on the square while it is built, back for the gathered square, and on the two squares of the tax.', at: { x: 0, y: 0 }, params: { view: [786, 434, 1.055] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'agr', type: 'agree', about: 'SC 04\'s rule, rows and strip, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'sq', type: 'msquare', about: 'The 1952 paper; then the black sheet with the square of the mix: own pieces solid, shared pieces as far as the correlation, gathered into one square; then the tax on growth.', means: 'the mix\'s swing is the side of what is left of the square, and a smaller swing also grows faster', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['coins', 1], ['news', 3], ['hop', 3], ['stage', 1], ['rows', 1], ['n', 60], ['labels', 1], ['rule', 1], ['pointer', 1], ['head', 1], ['headS', 1], ['sumk', 5], ['shuffle', 0], ['bar', 1], ['full', 1], ['cut', 0], ['share', 1], ['figLoop', 1], ['strike', 0], ['loop0', 0]]) k('agr', ch, 0, v);
  go('agr', 'at.x', .05, 1.25, 800, -1250, 'eio'); go('agr', 'in', 1.25, 1.3, 1, 0);
  // 1952
  const yr = T('fifty-two'), old = T('twenty-four-year-old'), named = T('named'), put = T('put'), fif = T('fifteen', 0, 'p0501'), pages = T('pages'), later = T('later'), nobel = T('nobel'), his = T('his'), fits = T('fits'), sqW = T('square', 0, 'p0501');
  k('sq', 'in', 0, 1); k('sq', 'at.x', 0, 2750); go('sq', 'at.x', .05, 1.25, 2750, 800, 'eio'); k('sq', 'page', 0, 1); k('sq', 'rho', 0, 0);
  go('sq', 'age', old - .15, old + .5, 0, 1); go('sq', 'pages', fif - .15, fif + .45, 0, 1); go('sq', 'nobel', nobel - .2, nobel + .45, 0, 1);
  X.beat(.3, ['sq'], 'Portfolio Selection, 1952: its author 24, fifteen pages, a Nobel Prize in 1990');
  go('sq', 'sheet', his - .1, fits + .45, 0, 1, 'linear'); go('sq', 'ghost', T('one', 0, 'p0501') - .15, sqW + .55, 0, 1, 'linear');
  // half the swing each, end to end, and the square on that side
  const half1 = T('half', 0, 'p0502'), each = T('each', 0, 'p0502'), stock = T('stock', 0, 'p0502'), brings = T('brings'), sw = T('swing', 0, 'p0502'), ten1 = T('10', 0, 'p0502'), lay = T('lay'), end2 = T('end', 1, 'p0502'), build = T('build'), side = T('side', 0, 'p0502'), splits = T('splits'), pieces = T('pieces', 0, 'p0502'), two1 = T('two', 0, 'p0502'), itself = T('itself'), two2 = T('two', 1, 'p0502'), other = T('other', 0, 'p0502');
  go('sq', 'bars', half1 + .1, stock + .4, 0, 1, 'linear'); go('sq', 'half', brings - .1, sw + .5, 0, 1, 'linear'); go('sq', 'lay', lay - .1, end2 + .35, 0, 1, 'linear'); go('sq', 'sq', build - .1, side + .4, 0, 1, 'linear'); go('sq', 'cross', splits - .1, pieces + .35, 0, 1, 'linear'); go('sq', 'own', two1 - .1, itself + .3, 0, 1, 'linear'); go('sq', 'shared', two2 - .1, other + .3, 0, 1, 'linear');
  X.beat(half1, ['sq'], '10 and 10 end to end; the square on that side splits into two own pieces and two shared ones');
  // a shared piece counts as far as the correlation
  const own3 = T('own', 0, 'p0503'), full3 = T('full', 0, 'p0503'), shared3 = T('shared', 0, 'p0503'), only = T('only'), tog = T('together', 0, 'p0503'), mult = T('multiply'), corr3 = T('correlation', 0, 'p0503'), gather = T('gather'), left3 = T('left', 0, 'p0503'), sq3 = T('square', 0, 'p0503'), side3 = T('side', 0, 'p0503'), mix3 = T('mix', 0, 'p0503');
  k('sq', 'rho', only - .2, 0); k('sq', 'rho', tog + .3, .5, 'eio'); go('sq', 'rhoOn', mult - .1, mult + .5, 0, 1);
  go('sq', 'gather', gather - .1, sq3 + .5, 0, 1, 'linear'); go('sq', 'dimR', side3 - .2, mix3, 0, 1, 'linear');
  X.beat(shared3, ['sq'], 'a shared piece counts only as far as the correlation; what counts makes one square, and its side is the mix\'s swing');
  // one, zero, +0.2
  const c1 = T('correlation', 0, 'p0504'), one4 = T('one', 0, 'p0504'), full4 = T('full', 0, 'p0504'), c0 = T('correlation', 1, 'p0504'), zero4 = T('zero', 0, 'p0504'), gone = T('gone'), half4 = T('half', 0, 'p0504'), n14 = T('14', 0, 'p0504'), at4 = T('at', 0, 'p0504'), fifth = T('fifth'), back = T('back'), half5 = T('half', 1, 'p0504');
  go('sq', 'ownOk', own3 - .1, full3 + .35, 0, 1, 'linear');
  const cnt = T('count', 0, 'p0504'), sa = T('side', 0, 'p0504'), sb = T('side', 1, 'p0504'), sc = T('side', 2, 'p0504'), left4 = T('left', 0, 'p0504'), n20 = T('20', 0, 'p0504');
  k('sq', 'rho', c1 - .1, .5); k('sq', 'rho', cnt + .3, 1, 'eio');
  k('sq', 'sideT', 0, 0); k('sq', 'sideT', sa - .1, 0); k('sq', 'sideT', n20 + .1, 1, 'linear'); k('sq', 'sideT', c0, 1); k('sq', 'sideT', c0 + .2, 0); k('sq', 'sideT', sb - .1, 0); k('sq', 'sideT', n14 + .3, 1, 'linear'); k('sq', 'sideT', at4 - .1, 1); k('sq', 'sideT', at4 + .1, 0); k('sq', 'sideT', sc - .1, 0); k('sq', 'sideT', half5 + .2, 1, 'linear');
  go('sq', 'lost', half4 - .1, left4 + .5, 0, 1, 'linear'); k('sq', 'rho', c0 + .2, 1); k('sq', 'rho', gone + .1, 0, 'eio'); k('sq', 'rho', at4 + .1, 0); k('sq', 'rho', back + .2, .2, 'eio'); k('sq', 'lead', 0, 0); k('sq', 'lead', at4 - .05, 0); k('sq', 'lead', T('02', 0, 'p0504') + .35, .2, 'linear'); k('sq', 'lead', back + .3, .2); k('sq', 'lead', back + .6, 0);
  X.beat(c1, ['sq'], 'correlation 1: the full 20%; 0: half the square, 14.1%; +0.2: 15.5%');
  // the tax on growth
  const and5 = T('and', 0, 'p0505'), calm = T('calmer', 0, 'p0505'), ride = T('ride'), ups = T('ups'), growth = T('growth'), sq5 = T('square', 0, 'p0505'), halve = T('halve'), at20 = T('20', 0, 'p0505'), n2 = T('2', 0, 'p0505'), year = T('year', 0, 'p0505'), fif5 = T('fifteen', 0, 'p0505'), n12 = T('12'), the5 = T('the', 1, 'p0505'), parts = T('parts'), grows = T('grows'), faster = T('faster');
  go('sq', 'tax', and5 - .15, and5 + .7, 0, 1, 'linear');
  k('sq', 't1', 0, 0); k('sq', 't1', and5 + .5, 0); k('sq', 't1', calm - .1, .36, 'linear'); k('sq', 't2', 0, 0); k('sq', 't2', calm, 0); k('sq', 't2', ride + .5, .36, 'linear');
  go('sq', 'zig', ups - .1, growth + .5, 0, 1, 'linear');
  k('sq', 't1', sq5 - .15, .36); k('sq', 't1', halve - .1, 1, 'linear'); k('sq', 't2', sq5 + .05, .36); k('sq', 't2', halve + .1, 1, 'linear'); go('sq', 't1h', halve - .05, halve + .6, 0, 1); go('sq', 't2h', halve + .15, halve + .8, 0, 1);
  go('sq', 't1n', n2 - .25, n2 + .25, 0, 1); go('sq', 't2n', n12 - .25, n12 + .25, 0, 1);
  k('sq', 'grow', 0, 0); k('sq', 'grow', the5 - .1, 0); k('sq', 'grow', the5 + .5, 1); k('sq', 'grow', grows - .3, 1); k('sq', 'grow', grows + .3, 2); go('sq', 'under', faster, faster + .6, 0, 1, 'linear');
  X.beat(and5, ['sq'], 'half the square of the swing comes off growth: 2.0 points a year at 20%, 1.2 at 15.5%');
  k('camera', 'view', 0, [786, 434, 1.055]); k('camera', 'view', 1.25, [800, 462, 1.06], 'eio'); k('camera', 'view', his - .2, [806, 466, 1.09], 'linear'); k('camera', 'view', fits + .5, [800, 470, 1.0], 'eio'); k('camera', 'view', half1 - .1, [798, 470, 1.005], 'linear'); k('camera', 'view', each + .6, [414, 508, 1.38], 'eio'); k('camera', 'view', other + .3, [416, 508, 1.4], 'linear'); k('camera', 'view', only - .3, [418, 508, 1.405], 'linear'); k('camera', 'view', mult + .3, [500, 508, 1.38], 'eio'); k('camera', 'view', gather - .2, [504, 508, 1.385], 'linear'); k('camera', 'view', gather + .9, [800, 470, 1.0], 'eio'); k('camera', 'view', c1, [802, 472, 1.01], 'linear'); k('camera', 'view', one4 + .6, [772, 478, 1.06], 'eio'); k('camera', 'view', half5 + .3, [778, 480, 1.075], 'linear'); k('camera', 'view', and5 + .8, [800, 470, 1.0], 'eio'); k('camera', 'view', sq5 - .3, [800, 474, 1.02], 'linear'); k('camera', 'view', halve + .7, [800, 486, 1.07], 'eio'); k('camera', 'view', L, [800, 490, 1.085], 'linear');
  X.lightFrom(760, 640, 1000);
  X.light(.3, 760, 460, 1100, .9); X.light(his, 800, 470, 1160); X.light(each, 500, 470, 1000); X.light(gather, 900, 470, 1160); X.light(c0, 1000, 480, 1040); X.light(and5, 800, 470, 1160); X.light(the5, 800, 620, 1080);
  return { key: 'the-square@collage', graph: X.done('Ep 3 SC 05 staged by hand (scripts/sff3d/ep3/takes/05-the-square.mjs).') };
}
