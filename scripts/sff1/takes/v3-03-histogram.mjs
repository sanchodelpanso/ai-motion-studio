// v3 SC 03 · histogram: guess the shape, then let 2,528 days fall (plan docs/statistics-for-finance/ep1/v3/plans/03-histogram.md)
import { take } from '../kit.mjs';
import { STRIP } from './v3-02-daily-returns.mjs';

const HX = v => 800 + v * 105, HBASE = 770, HH = 500, MU = 0.0441;
export const HALF_RIGHT = [727, 193, .58];

export function build() {
  const X = take('histogram'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ruler of returns; in on the first days falling, back out for the guess and the rain.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'strip', type: 'strip', about: 'The band of 2,528 returns from SC 02, stepped back at the top; its four dated tiles fall first; it empties as the days rain into the bins.', means: 'the returns in order', params: STRIP, at: { x: 0, y: 300 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s daily returns falling into half-percent bins on a ruler from −5.5% to +5.5% and piling into a histogram; TRADING DAYS up the side; the middle, sides and edges counted; the cobalt average line μ.', means: 'the episode\'s main picture', params: { handY: 430, stripY: 180, countAt: [1430, 92], tubes: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'count', type: 'note', about: '2,528 RETURNS · ONE A DAY, carried from SC 02, leaving.', params: { text: '2,528 returns · one a day', align: 'left', tone: 'stone', size: 17 }, at: { x: 170, y: 112 } });
  X.node({ id: 'ask', type: 'note', about: 'A large pale question mark over the empty middle while the viewer guesses the shape.', means: 'what shape?', params: { serif: '?', align: 'center', vsize: 130, size: 1, tone: 'muted' }, at: { x: 800, y: 490 } });
  X.node({ id: 'name', type: 'note', about: 'Histogram, in the editorial serif, above the crest.', means: 'the picture\'s name', params: { serif: 'Histogram', align: 'center', vsize: 56, size: 1 }, at: { x: 800, y: 118 } });
  X.node({ id: 'mag', type: 'muloupe', about: 'The average magnified ×1,000 above the pile: 0% and the cobalt μ apart, an arrow between them, +0.04%.', means: 'just right of zero', params: { to: [HX(MU) - 1200, HBASE - HH - 6 - 120] }, at: { x: 1200, y: 120 } });
  X.node({ id: 'grew', type: 'note', about: 'THE DOW, 17 OCT 1977 → 16 OCT 1987 and 820 → 2,247 beside the pile.', means: 'nearly tripled', params: { text: 'The Dow · 1977 → 1987', align: 'center', tone: 'cobalt', size: 18, vsize: 56, tick: [820, 2247], tickPre: '820 → ' }, at: { x: 440, y: 110 } });
  X.node({ id: 'coin', type: 'coindays', about: 'The coin\'s axis at half size on the left, drawn on "coin": where its pile will stand.', means: 'the coin next', params: { ts: 2, tubes: true, air: false, labelY: -78, glassH: 387 }, at: { x: HALF_RIGHT[0] - 806, y: HALF_RIGHT[1], sc: HALF_RIGHT[2] } });
  X.node({ id: 'little', type: 'note', about: 'ALMOST NOTHING over the left edge, a leader down to its empty bins.', params: { text: 'Almost nothing', align: 'center', tone: 'ink', size: 20, to: [-20, 104] }, at: { x: 330, y: 650 } });
  X.node({ id: 'little2', type: 'note', about: 'ALMOST NOTHING over the right edge, a leader down to its empty bins.', params: { text: 'Almost nothing', align: 'center', tone: 'ink', size: 20, to: [20, 104] }, at: { x: 1270, y: 650 } });

  // the ruler
  k('strip', 'in', 0, 1); k('strip', 'tiles', 0, 4); k('strip', 'gone', 0, 0);
  k('strip', 'scale', 0, 1); k('strip', 'scale', .1, 1); k('strip', 'scale', 1.3, 0);
  go('strip', 'dim', .1, 1.3, 0, .8); go('strip', 'at.y', .1, 1.3, 300, 180);
  k('count', 'in', 0, 0);
  go('hist', 'axis', T('ruler') - .1, T('returns', 0, 'p0301') + .4, 0, 1, 'eout');
  go('hist', 'leaders', T('ruler') + .2, T('returns', 0, 'p0301') + .6, 0, 1);
  k('hist', 'sides', 0, 0); k('hist', 'sides', T('losses') - .1, 0); k('hist', 'sides', T('losses') + .3, .5); k('hist', 'sides', T('gains') - .1, .5); k('hist', 'sides', T('gains') + .3, 1);
  go('hist', 'bins', T('bins') - .1, T('wide') + .2, 0, 1, 'eout');
  k('hist', 'glass', 0, 0); go('hist', 'glass', T('bins') - .1, T('wide') + .4, 0, .25, 'eout');
  X.beat(S('p0301').t, ['hist'], 'a ruler of returns in half-percent bins');
  // one day, then three more, close up
  k('hist', 'drop', 0, 0); k('hist', 'flight', 0, 1); k('hist', 'ymax', 0, 12);
  const tk = T('take');
  k('camera', 'view', tk - .4, [800, 450, 1]); k('camera', 'view', tk + .6, [800, 590, 1.5], 'eio');
    go('hist', 'yaxis', tk, tk + .8, 0, 1, 'eout');
  const drops = [[T('drops') - .3, 1], [T('08') - .1, 2], [T('next', 0, 'p0302') - .1, 3], [T('next', 1, 'p0302') - .1, 4]];
  for (const [t, n] of drops) { k('hist', 'drop', t, n - 1); k('hist', 'drop', t + .9, n, 'ein'); k('strip', 'gone', t, n + 1); k('strip', 'gone', t + .05, n + 2); }
  go('hist', 'handTags', T('drops') + .5, T('drops') + .9, 0, 1);
  X.beat(S('p0302').t, ['hist', 'strip'], 'one day drops into its bin; then the next');
  // the guess
  go('ask', 'in', T('shape', 0, 'p0303') - .2, T('make', 0, 'p0303') + .2, 0, 1, 'eout');
  X.beat(S('p0303').t, ['ask', 'hist'], 'so what shape do all 2,528 of them make?');
  // here they come: all ten years fall
  const cm = T('come'), rainEnd = S('p0307').t - .3;
  go('ask', 'in', cm - .2, cm + .3, 1, 0); go('hist', 'handTags', cm - .3, cm, 1, 0); go('hist', 'glass', cm - .2, cm + .6, .25, 1);
  k('camera', 'view', cm - .3, [800, 590, 1.5]); k('camera', 'view', cm + .7, [800, 450, 1], 'eio');
  k('hist', 'drop', cm - .1, 4); k('hist', 'drop', cm + .8, 34, 'linear'); k('hist', 'drop', rainEnd - .2, 2528 + 150, 'ein');
  k('hist', 'flight', cm - .1, 1); k('hist', 'flight', cm + .2, 6); k('hist', 'flight', cm + .8, 12); k('hist', 'flight', cm + 1.9, 150);
  k('hist', 'ymax', cm + .1, 12); k('hist', 'ymax', cm + 1.3, 100, 'eio'); k('hist', 'ymax', rainEnd, 650, 'eio');
  k('strip', 'gone', cm - .1, 6); k('strip', 'gone', cm + .8, 36, 'linear'); k('strip', 'gone', rainEnd - .4, 2530, 'ein');
  go('strip', 'out', rainEnd - .4, rainEnd, 0, 1);
  go('hist', 'count', cm - .2, cm + .3, 0, 1);
  X.beat(S('p0305').t, ['hist'], 'all 2,528 days fall');
  // the shape: middle, sides, edges
  go('hist', 'bins', rainEnd, rainEnd + .8, 1, 0);
  const md = T('middle', 0, 'p0307'), sd = T('side'), ed = T('edges');
  go('hist', 'mid', T('tall') - .1, T('tall') + .5, 0, 1); go('hist', 'lab1', md - .1, md + .5, 0, 1);
  go('hist', 'mid', sd - .1, sd + .4, 1, 0); go('hist', 'lab1', sd - .1, sd + .3, 1, 0);
  go('hist', 'two', sd - .1, sd + .5, 0, 1);
  go('hist', 'two', ed - .1, ed + .4, 1, 0);
  go('hist', 'edge', ed - .1, ed + .5, 0, 1); go('hist', 'edges', ed + .1, ed + .7, 0, 1);
  X.beat(S('p0307').t, ['hist'], 'a tall middle, thinning sides, almost nothing at the edges');
  // a histogram; its middle just right of zero; the Dow nearly tripled
  const hg = T('histogram');
  go('hist', 'edge', hg - .3, hg + .2, 1, 0); go('hist', 'edges', hg - .4, hg + .1, 1, 0); go('hist', 'count', hg - .3, hg + .2, 1, 0);
    go('name', 'in', hg - .1, hg + .5, 0, 1);
  const zr = T('zero');
  k('hist', 'mu', 0, 1); k('hist', 'muA', 0, 0); go('hist', 'muA', zr - .2, zr + .4, 0, 1);
  go('mag', 'in', T('right', 0, 'p0308') - .2, T('right', 0, 'p0308') + .4, 0, 1); go('mag', 'arrow', zr - .1, zr + .6, 0, 1);
  go('name', 'in', T('and', 0, 'p0308') + .1, T('and', 0, 'p0308') + .5, 1, 0);
  go('grew', 'in', T('tiny') - .1, T('tiny') + .4, 0, 1); k('grew', 'tick', T('tiny'), 0); k('grew', 'tick', T('tripled') + .3, 1, 'linear');
  X.beat(S('p0308').t, ['hist', 'mag', 'grew'], 'a histogram; the average day +0.04%; 820 → 2,247');
  // hand-off: the pile steps to the right half for the coin
  const nw = T('now', 0, 'p0309');
  go('mag', 'in', nw - .2, nw + .3, 1, 0); go('grew', 'in', nw - .2, nw + .3, 1, 0);
  go('hist', 'yaxis', nw - .1, nw + .4, 1, 0); go('hist', 'titles', nw - .1, nw + .4, 1, 0); go('hist', 'sides', nw - .1, nw + .4, 1, 0);
  for (const [ch, a, b] of [['at.x', 0, HALF_RIGHT[0]], ['at.y', 0, HALF_RIGHT[1]], ['at.sc', 1, HALF_RIGHT[2]]]) go('hist', ch, nw, E('coin', 0, 'p0309') + .3, a, b);
  k('coin', 'glass', 0, 0); go('coin', 'axis', T('coin', 0, 'p0309') - .2, E('coin', 0, 'p0309') + .5, 0, 1);
  X.beat(S('p0309').t, ['hist', 'coin'], 'now the same picture for the coin');
  k('camera', 'view', cm + .7, [800, 450, 1]); k('camera', 'view', L, [800, 450, 1], 'linear');
  return { key: 'histogram@sff', graph: X.done('v3 SC 03 staged by hand from v3/plans/03-histogram.md (scripts/sff1/takes/v3-03-histogram.mjs).') };
}
