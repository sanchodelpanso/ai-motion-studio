// v3.2 SC 03 · histogram: sort the 2,528 returns onto a ruler and stack them; the drift that compounds
// (plan docs/statistics-for-finance/ep1/v3/plans/03-histogram.md; narration tightened 2026-11-30: no single days narrated, no guess, no "Histogram" title)
import { take } from '../kit.mjs';
import { STRIP } from './v3-02-daily-returns.mjs';

const HX = v => 800 + v * 105, HBASE = 770, HH = 500, MU = 0.0441;
export const HALF_RIGHT = [727, 193, .58];

export function build() {
  const X = take('histogram'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ruler of returns, still.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'strip', type: 'strip', about: 'The band of 2,528 returns from SC 02, stepped back at the top; its four dated tiles fall first; it empties as the days rain into the bins.', means: 'the returns in order', params: STRIP, at: { x: 0, y: 300 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s daily returns falling into half-percent bins on a ruler from −5.5% to +5.5% and piling into a histogram; TRADING DAYS up the side; the middle, sides and edges counted; the cobalt average line μ.', means: 'the episode\'s main picture', params: { handY: 430, stripY: 180, countAt: [1430, 92], tubes: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'count', type: 'note', about: '2,528 RETURNS · ONE A DAY, carried from SC 02, leaving.', params: { text: '2,528 returns · one a day', align: 'left', tone: 'stone', size: 17 }, at: { x: 170, y: 112 } });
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
  const rl = T('ruler');
  go('hist', 'axis', T('size') - .1, rl + .7, 0, 1, 'eout');
  go('hist', 'leaders', rl + .1, rl + .9, 0, 1);
  k('hist', 'sides', 0, 0); k('hist', 'sides', T('losses') - .1, 0); k('hist', 'sides', T('losses') + .3, .5); k('hist', 'sides', T('gains') - .1, .5); k('hist', 'sides', T('gains') + .3, 1);
  const hp = T('half-percent');
  go('hist', 'bins', hp - .1, E('bins', 0, 'p0301') + .2, 0, 1, 'eout');
  k('hist', 'glass', 0, 0); go('hist', 'glass', hp - .1, E('bins', 0, 'p0301') + .4, 0, .25, 'eout');
  X.beat(S('p0301').t, ['hist'], 'the returns sorted by size onto a ruler, in half-percent bins');
  // stack every day into its bin: the four dated days first, one after another, then all ten years
  k('hist', 'drop', 0, 0); k('hist', 'flight', 0, 1); k('hist', 'ymax', 0, 12);
  const sk = T('stack');
  go('hist', 'yaxis', sk - .2, sk + .6, 0, 1, 'eout');
  for (let n = 1; n <= 4; n++) { const t = sk - .1 + (n - 1) * .42; k('hist', 'drop', t, n - 1); k('hist', 'drop', t + .6, n, 'ein'); k('strip', 'gone', t, n + 1); k('strip', 'gone', t + .05, n + 2); }
  const cm = sk + 1.95, rainEnd = S('p0307').t - .3;
  go('hist', 'glass', cm - .2, cm + .6, .25, 1);
  k('hist', 'drop', cm - .1, 4); k('hist', 'drop', cm + .8, 34, 'linear'); k('hist', 'drop', rainEnd - .2, 2528 + 150, 'ein');
  k('hist', 'flight', cm - .1, 1); k('hist', 'flight', cm + .2, 6); k('hist', 'flight', cm + .8, 12); k('hist', 'flight', cm + 1.9, 150);
  k('hist', 'ymax', cm + .1, 12); k('hist', 'ymax', cm + 1.3, 100, 'eio'); k('hist', 'ymax', rainEnd, 650, 'eio');
  k('strip', 'gone', cm - .1, 6); k('strip', 'gone', cm + .8, 36, 'linear'); k('strip', 'gone', rainEnd - .4, 2530, 'ein');
  go('strip', 'out', rainEnd - .4, rainEnd, 0, 1);
  go('hist', 'count', cm + 2.3, cm + 2.8, 0, 1);   // the count comes once days are landing (while 150 are in flight it reads 0)
  X.beat(S('p0302').t, ['hist', 'strip'], 'every day stacked into its bin: all 2,528 fall');
  // the shape: crowded round zero, thin toward the edges
  go('hist', 'bins', rainEnd, rainEnd + .8, 1, 0);
  const mo = T('most'), cr = T('crowd'), xt = T('extreme'), ed = T('edges');
  go('hist', 'mid', mo - .1, mo + .5, 0, 1); go('hist', 'lab1', cr - .1, cr + .5, 0, 1);
  go('hist', 'mid', xt - .2, xt + .3, 1, 0); go('hist', 'lab1', xt - .2, xt + .2, 1, 0);
  go('hist', 'two', xt - .1, xt + .5, 0, 1);
  go('hist', 'two', ed - .5, ed - .1, 1, 0);
  go('hist', 'edge', ed - .4, ed + .2, 0, 1); go('hist', 'edges', ed - .2, ed + .4, 0, 1);
  X.beat(S('p0307').t, ['hist'], 'most days crowd round zero; extreme moves thin out toward the edges');
  // the centre sits just right of zero; the drift that nearly tripled the Dow
  const hg = T('notice');
  go('hist', 'edge', hg - .3, hg + .2, 1, 0); go('hist', 'edges', hg - .4, hg + .1, 1, 0); go('hist', 'count', hg - .3, hg + .2, 1, 0);
  const zr = T('zero', 0, 'p0308');
  k('hist', 'mu', 0, 1); k('hist', 'muA', 0, 0); go('hist', 'muA', T('center') - .2, T('center') + .4, 0, 1);
  go('mag', 'in', T('right', 0, 'p0308') - .2, T('right', 0, 'p0308') + .4, 0, 1); go('mag', 'arrow', zr - .1, zr + .6, 0, 1);
  go('grew', 'in', T('tiny') - .1, T('tiny') + .4, 0, 1); k('grew', 'tick', T('compounded'), 0); k('grew', 'tick', T('tripled') + .3, 1, 'linear');
  X.beat(S('p0308').t, ['hist', 'mag', 'grew'], 'the average day +0.04%; compounded over a decade: 820 → 2,247');
  // hand-off: the pile steps to the right half for the coin
  const nw = T('now', 0, 'p0309'), bd = T('build');
  go('mag', 'in', nw - .2, nw + .3, 1, 0); go('grew', 'in', nw - .2, nw + .3, 1, 0);
  go('hist', 'yaxis', nw - .1, nw + .4, 1, 0); go('hist', 'titles', nw - .1, nw + .4, 1, 0); go('hist', 'sides', nw - .1, nw + .4, 1, 0);
  for (const [ch, a, b] of [['at.x', 0, HALF_RIGHT[0]], ['at.y', 0, HALF_RIGHT[1]], ['at.sc', 1, HALF_RIGHT[2]]]) go('hist', ch, nw, T('distribution') + .4, a, b);
  k('coin', 'glass', 0, 0); go('coin', 'axis', bd - .2, Math.min(L - .05, bd + 1.1), 0, 1);
  X.beat(S('p0309').t, ['hist', 'coin'], 'does a coin make the same distribution? its histogram next');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 450, 1], 'linear');
  return { key: 'histogram@sff', graph: X.done('v3.2 SC 03 staged by hand on the tightened narration: the days fall on "Stack every day", no single days narrated, no guess (scripts/sff1/takes/v3-03-histogram.mjs).') };
}
