// Ep 3 SC 01 · the-puzzle: the picture episode 2 ended on (two paths of 20%, their mix 14%), the year it failed on the
// black torn sheet (2008: seven kinds of stocks, all down), the fund's fact sheet close on its fourth row, the title.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-puzzle', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a slow push on each thing, close on the fact sheet\'s fourth row.', at: { x: 0, y: 0 }, params: { view: [800, 458, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title3', about: 'The title: How Two Risky Stocks Make a Safer One over a printed grid, the ribbon, the sphere, a coin.', means: 'the episode\'s question', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund3', about: 'The fund\'s fact sheet, clean: a loop round the fourth row\'s 0.92, an arrow and a question mark.', means: 'one row measures the risk no mix removes', at: { x: 800, y: 450 } });
  X.node({ id: 'seven', type: 'seven', about: '2008 on a black torn sheet: seven kinds of stocks, all down, −29% to −43%.', means: 'the year nothing cancelled', at: { x: 800, y: 450 } });
  X.node({ id: 'paths', type: 'paths3', about: 'Two ink paths that each swing 20%, and their mix, 14%, on the same dashed average.', means: 'the title\'s puzzle', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  // two stocks, 20% each; half of each: 14
  const sw1 = T('swings', 0, 'p0101'), put = T('put'), half = T('half', 0, 'p0101'), mix = T('mix', 0, 'p0101'), n14 = T('14');
  k('paths', 'in', 0, 1); go('paths', 'pathA', .05, 1.25, 0, 1, 'linear'); go('paths', 'pathB', .5, 1.7, 0, 1, 'linear');
  go('paths', 'labA', sw1 + .1, sw1 + .5, 0, 1); go('paths', 'labB', sw1 + .45, sw1 + .85, 0, 1); go('paths', 'avg', sw1 + .8, put - .1, 0, 1, 'linear');
  go('paths', 'mix', put + .05, half + .7, 0, 1, 'linear'); go('paths', 'pathM', mix - .75, n14 - .15, 0, 1, 'linear'); go('paths', 'labM', n14 - .1, n14 + .4, 0, 1);
  X.beat(0, ['paths'], 'two stocks that each swing 20%; half of each swings 14');
  // neither got safer; the average did not drop; six points gone, for free
  const any = T('any'), avg = T('average', 0, 'p0102'), drop = T('drop'), six = T('six'), gone = T('gone'), free = T('free');
  go('paths', 'under', any - .1, any + .9, 0, 1, 'linear'); go('paths', 'ball', avg - .2, drop + .5, 0, 1, 'linear'); go('paths', 'gap', six - .45, six + 1.0, 0, 1, 'linear'); go('paths', 'price', free - .3, free + .6, 0, 1, 'linear');
  k('camera', 'view', 0, [800, 458, 1.0]); k('camera', 'view', n14 + .5, [808, 460, 1.035], 'linear'); k('camera', 'view', any + .6, [812, 458, 1.04], 'linear'); k('camera', 'view', six - .3, [816, 460, 1.04], 'linear'); k('camera', 'view', six + .7, [834, 480, 1.05], 'eio'); k('camera', 'view', free + .5, [838, 482, 1.055], 'linear');
  // 2008: the camera slides along the desk onto the black sheet
  const then = T('then', 0, 'p0103'), seven = T('seven'), kinds = T('kinds'), fell = T('fell'), n29 = T('29'), n43 = T('43'), noth = T('nothing'), canc = T('cancelled');
  k('seven', 'in', 0, 1); k('seven', 'year', 0, 1); k('seven', 'at.x', 0, 2750); go('paths', 'at.x', then - .35, then + .9, 800, -1250, 'eio'); go('seven', 'at.x', then - .35, then + .9, 2750, 800, 'eio'); go('paths', 'in', then + .9, then + .95, 1, 0);
  k('seven', 'tiles', 0, 0); k('seven', 'tiles', seven - .15, 0); k('seven', 'tiles', kinds + .55, 7, 'linear'); go('seven', 'names', kinds - .1, kinds + .9, 0, 1, 'linear');
  go('seven', 'fall', fell - .1, n29 + .55, 0, 1, 'linear'); go('seven', 'figs', n29 - .1, n29 + .4, 0, 1); go('seven', 'pick', n29 + .2, n43 + .3, 0, 1, 'linear'); go('seven', 'note', noth - .05, canc + .3, 0, 1);
  k('camera', 'view', then - .35, [838, 482, 1.055]); k('camera', 'view', then + .9, [706, 446, 1.08], 'eio'); k('camera', 'view', fell - .1, [700, 444, 1.09], 'linear'); k('camera', 'view', n29 + .6, [690, 456, 1.12], 'eio'); k('camera', 'view', canc + .5, [686, 454, 1.13], 'linear');
  X.beat(then, ['seven'], '2008: seven kinds of stocks fell together, 29 to 43%');
  // the fact sheet: one row measures the risk no mix can remove
  const and = T('and', 0, 'p0103'), row = T('row'), fact = T('fact'), meas = T('measures'), that = T('that', 0, 'p0103'), risk = T('risk'), rem = T('remove');
  k('fund', 'in', 0, 1); k('fund', 'at.x', 0, 2750); go('seven', 'at.x', and - .3, and + .95, 800, -1350, 'eio'); go('fund', 'at.x', and - .3, and + .95, 2750, 800, 'eio'); go('seven', 'in', and + .95, and + 1.0, 1, 0);
  go('fund', 'hl', fact + .25, meas + .1, 0, 1); go('fund', 'dim', fact + .25, meas + .2, 0, 1); go('fund', 'loopB', meas, that - .1, 0, 1, 'linear'); go('fund', 'arrow', risk - .25, risk + .45, 0, 1, 'linear'); go('fund', 'q', risk + .4, rem + .1, 0, 1, 'linear');
  k('camera', 'view', and - .3, [686, 454, 1.13]); k('camera', 'view', and + .95, [800, 500, 1.0], 'eio'); k('camera', 'view', fact + .2, [800, 502, 1.005], 'linear'); k('camera', 'view', meas + .5, [870, 584, 1.06], 'eio'); k('camera', 'view', rem + .1, [876, 588, 1.075], 'linear');
  X.beat(and, ['fund'], 'the fourth row of the fact sheet: beta to the market, 0.92');
  // the title
  const ti = E('remove') - .12;
  go('fund', 'at.y', ti, ti + .62, 450, 1800, 'ein'); go('fund', 'in', ti + .62, ti + .66, 1, 0); k('camera', 'view', ti + .8, [800, 450, 1], 'eio'); k('camera', 'view', L, [800, 450, 1.006], 'linear');
  k('title', 'in', 0, 0); go('title', 'in', ti + .25, ti + .6, 0, 1); go('title', 'ribbon', ti + .42, ti + 1.3, 0, 1, 'eout'); go('title', 'title', ti + .38, ti + 1.0, 0, 1, 'eout'); go('title', 'sub', ti + .85, ti + 1.2, 0, 1); go('title', 'sphere', ti + .5, Math.min(L - .05, ti + 1.6), 0, 1, 'linear');
  go('title', 'coin', ti + .5, ti + .62, 0, 1); go('title', 'toss', ti + .5, Math.min(L - .02, ti + 1.6), 0, 1, 'linear');
  X.beat(ti, ['title'], 'the title');
  X.lightFrom(800, 470, 1060);
  X.light(put, 900, 470, 1000); X.light(six - .2, 1040, 560, 940); X.light(then - .3, 760, 460, 1060); X.light(fell, 700, 520, 960); X.light(and - .2, 780, 480, 1080); X.light(meas, 960, 640, 900); X.light(ti, 800, 440, 1100, .9);
  return { key: 'the-puzzle@collage', graph: X.done('Ep 3 SC 01 staged by hand (scripts/sff3d/ep3/takes/01-the-puzzle.mjs).') };
}
