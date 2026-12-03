// Ep 3 SC 06 · thirty-stocks: the square in paper pieces, cut down to 30 × 30: 30 own pieces on the diagonal, 870 shared;
// private luck on three clippings, the own pieces flown out into one small block; then strips on the wooden rule for
// 1, 2, 30, 100, 1,000 stocks stopping at a floor, the root key and its slips, and a 31st strip no shorter than the 30th.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'thirty-stocks', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the square while it is cut; low along the desk as the diagonal lifts; back over the clippings; then wide on the strips, the floor and the key.', at: { x: 0, y: 0 }, params: { view: [800, 490, 1.085] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'sq', type: 'msquare', about: 'SC 05\'s black sheet, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'th', type: 'thirty', about: 'The square cut into 900 paper pieces: 30 own, 870 shared; then the swing left for 1, 2, 30, 100, 1,000 stocks as strips that stop at a floor; the root key.', means: 'more stocks wipe out the own pieces, never the shared ones: the swing stops at the root of the correlation', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['page', 1], ['age', 1], ['pages', 1], ['nobel', 1], ['sheet', 1], ['bars', 1], ['half', 1], ['lay', 1], ['sq', 1], ['cross', 1], ['own', 1], ['shared', 1], ['rho', .2], ['rhoOn', 1], ['gather', 1], ['dimR', 1], ['tax', 1], ['zig', 1], ['t1', 1], ['t2', 1], ['t1h', 1], ['t2h', 1], ['t1n', 1], ['t2n', 1], ['grow', 2], ['under', 1], ['ownOk', 1], ['lost', 1], ['sideT', 1]]) k('sq', ch, 0, v);
  go('sq', 'at.x', .05, 1.25, 800, -1250, 'eio'); go('sq', 'in', 1.25, 1.3, 1, 0);
  // why stop at two: the square cut finer
  const spread = T('spread'), th1 = T('thirty', 0, 'p0601'), stocks = T('stocks', 0, 'p0601'), sqW = T('square', 0, 'p0601'), th2 = T('thirty', 1, 'p0601'), side = T('side'), nine = T('nine'), pieces = T('pieces', 0, 'p0601'), only = T('only'), th3 = T('thirty', 2, 'p0601'), itself = T('itself'), other = T('other'), n870 = T('870'), shared1 = T('shared', 0, 'p0601');
  k('th', 'in', 0, 1); k('th', 'at.x', 0, 2750); go('th', 'at.x', .05, 1.25, 2750, 800, 'eio'); k('th', 'sq', 0, 1);
  k('th', 'cut', 0, 0); k('th', 'cut', spread - .1, 0); k('th', 'cut', spread + .55, 1, 'linear'); k('th', 'cut', th1 - .2, 1); k('th', 'cut', th1 + .45, 2, 'linear'); k('th', 'cut', stocks + .3, 2); k('th', 'cut', sqW + .2, 3, 'linear'); k('th', 'cut', th2 - .3, 3); k('th', 'cut', th2 + .7, 4, 'linear');
  go('th', 'sum', nine - .1, pieces + .5, 0, 1, 'linear'); go('th', 'ownUp', only - .1, th3 + .4, 0, 1);
  k('th', 'legend', 0, 0); k('th', 'legend', th3 - .1, 0); k('th', 'legend', itself, 1, 'linear'); k('th', 'legend', other - .1, 1); k('th', 'legend', shared1, 2, 'linear');
  X.beat(spread, ['th'], 'thirty stocks: 900 pieces, only 30 a stock with itself, 870 shared');
  // private luck, split thirty ways
  const own2 = T('own', 0, 'p0602'), luck = T('luck'), fact = T('factory'), law = T('lawsuit'), great = T('great'), split = T('split'), ways = T('ways'), they = T('they', 0, 'p0602'), vanish = T('vanish'), shared2 = T('shared', 0, 'p0602'), common = T('common'), more = T('more', 0, 'p0602'), cancel = T('cancel'), that = T('that', 0, 'p0602');
  k('th', 'news', 0, 0); k('th', 'news', fact - .2, 0); k('th', 'news', fact + .35, 1, 'linear'); k('th', 'news', law - .2, 1); k('th', 'news', law + .35, 2, 'linear'); k('th', 'news', great - .2, 2); k('th', 'news', great + .35, 3, 'linear');
  go('th', 'fly', split - .1, ways + .65, 0, 1, 'linear'); go('th', 'gone', they + .1, vanish + .45, 0, 1, 'linear');
  go('th', 'loopS', shared2 - .1, shared2 + .8, 0, 1, 'linear'); go('th', 'wave', T('every', 0, 'p0602') - .1, that + .3, 0, 1, 'linear');
  X.beat(own2, ['th'], 'the own pieces are private luck, and thirty of 900 is next to nothing; the shared pieces stay');
  // falls fast, then stops
  const so3 = T('so', 0, 'p0603'), falls = T('falls'), fast = T('fast'), stops = T('stops'), at3 = T('at', 0, 'p0603'), c02 = T('02', 0, 'p0603'), two3 = T('two', 0, 'p0603'), n77 = T('77'), th4 = T('thirty', 0, 'p0603'), n48 = T('48'), hund = T('hundred', 0, 'p0603'), n46 = T('46'), thou = T('thousand'), n45 = T('45', 0, 'p0603');
  go('th', 'stage', so3 - .2, falls - .05, 0, 1, 'linear');
  k('th', 'bars', 0, 0); k('th', 'bars', falls - .15, 0); k('th', 'bars', falls + .4, 1, 'linear'); k('th', 'bars', two3 - .1, 1); k('th', 'bars', n77, 2, 'linear'); k('th', 'bars', th4 - .1, 2); k('th', 'bars', n48, 3, 'linear'); k('th', 'bars', hund - .1, 3); k('th', 'bars', n46, 4, 'linear'); k('th', 'bars', thou - .1, 4); k('th', 'bars', n45, 5, 'linear');
  go('th', 'curve', falls + .2, stops + .2, 0, 1, 'linear'); go('th', 'floor', stops - .1, stops + .95, 0, 1, 'linear'); go('th', 'tag', at3 - .1, at3 + .5, 0, 1);
  X.beat(so3, ['th'], 'at a correlation of 0.2: 100%, 77%, 48%, 46%, 45%: it falls fast and stops');
  // the shortcut
  const floorW = T('floor'), short = T('shortcut'), sq4 = T('square', 0, 'p0604'), root4 = T('root', 1, 'p0604'), is4 = T('is', 0, 'p0604'), how = T('however'), add = T('add'), n45b = T('45', 0, 'p0604'), stays = T('stays', 0, 'p0604');
  go('th', 'key', short - .2, short + .5, 0, 1);
  k('th', 'press', 0, 0); k('th', 'press', root4 + .2, 0); k('th', 'press', is4 + .05, 1, 'linear'); k('th', 'slips', 0, 0); k('th', 'slips', is4 - .1, 0); k('th', 'slips', is4 + .5, 1, 'linear');
  go('th', 'more', how - .1, add + .3, 0, 1, 'linear'); go('th', 'link', T('of', 0, 'p0604') - .1, T('correlation', 0, 'p0604') + .9, 0, 1, 'linear'); go('th', 'stays', how - .1, stays + .3, 0, 1, 'linear');
  X.beat(short, ['th'], 'the floor is the square root of the correlation: √0.2 = 0.45');
  // any pile of similar things
  const works = T('works'), any = T('any'), things = T('things'), c025 = T('025'), half5 = T('half', 0, 'p0605'), c05 = T('05'), n71 = T('71'), and5 = T('and', 0, 'p0605'), after = T('after'), one5 = T('one', 0, 'p0605'), more5 = T('more', 0, 'p0605'), noth = T('nothing', 0, 'p0605');
  go('th', 'linkOut', works - .45, works - .1, 0, 1); k('th', 'piles', 0, 0); k('th', 'piles', works - .1, 0); k('th', 'piles', things + .4, 3, 'linear');
  k('th', 'press', c025 - .5, 1); k('th', 'press', c025 + .2, 2, 'linear'); k('th', 'slips', c025 + .2, 1); k('th', 'slips', half5 + .2, 2, 'linear'); k('th', 'press', c05 - .5, 2); k('th', 'press', c05 + .2, 3, 'linear'); k('th', 'slips', c05 + .1, 2); k('th', 'slips', n71, 3, 'linear');
  go('th', 'b31', one5 - .1, more5 + .6, 0, 1, 'linear');
  X.beat(works, ['th'], 'correlation 0.25 leaves half, 0.5 leaves 71%; a 31st stock changes almost nothing');
  k('camera', 'view', 0, [800, 490, 1.085]); k('camera', 'view', 1.25, [820, 452, 1.13], 'eio'); k('camera', 'view', side + .3, [822, 452, 1.15], 'linear'); k('camera', 'view', nine + .5, [900, 450, 1.04], 'eio'); k('camera', 'view', only - .2, [902, 450, 1.045], 'linear');
  // low along the desk while the diagonal lifts
  k('camera', 'view', th3 + .5, [960, 400, 1.08, 60, 0], 'eio'); k('camera', 'view', shared1 + .3, [966, 402, 1.09, 60, 0], 'linear'); k('camera', 'view', own2 + .9, [828, 456, 1.0], 'eio'); k('camera', 'view', split - .2, [832, 458, 1.01], 'linear'); k('camera', 'view', vanish + .5, [860, 452, 1.03], 'eio'); k('camera', 'view', so3 - .2, [864, 452, 1.04], 'linear');
  k('camera', 'view', falls + .2, [700, 468, 1.2], 'eio'); k('camera', 'view', n45 + .5, [712, 468, 1.215], 'linear'); k('camera', 'view', short + .5, [868, 446, 1.02], 'eio'); k('camera', 'view', stays, [872, 446, 1.03], 'linear'); k('camera', 'view', and5, [876, 446, 1.035], 'linear'); k('camera', 'view', one5 + .5, [850, 452, 1.0], 'eio'); k('camera', 'view', L, [846, 454, .99], 'linear');
  X.lightFrom(800, 620, 1080);
  X.light(.3, 820, 450, 1040, .9); X.light(nine, 1100, 380, 1100); X.light(own2, 500, 500, 1040); X.light(shared2, 1000, 450, 1100); X.light(so3, 700, 480, 1160); X.light(short, 1200, 400, 1040); X.light(one5 - .2, 700, 520, 1080);
  return { key: 'thirty-stocks@collage', graph: X.done('Ep 3 SC 06 staged by hand (scripts/sff3d/ep3/takes/06-thirty-stocks.mjs).') };
}
