// v3.2 SC 02 · daily-returns: a pro was fooled; raw points distort a ten-year chart; each day as a percentage return; 2,528 daily returns
// (plan docs/statistics-for-finance/ep1/v3/plans/02-daily-returns.md; review folded: v3/plan-review.md; narration tightened 2026-11-30: the 1,000 → 1,010 slip is gone)
import { take } from '../kit.mjs';

const ppX = i => 170 + i / 2528 * 1260, ppY = v => 760 - (v - 600) / 2200 * 560;
const D77 = 18, D87 = 2317, C77 = 832.55, C87 = 1936.16;
export const STRIP = { base: 450, px: 36, lw: 1.2, tileDy: 250, labelDy: 205 };

export function build() {
  const X = take('daily-returns'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the alabaster ground at the frame\'s centre, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'sphere', type: 'sphere', about: 'SC 01\'s sphere, fading away.', params: { r: 100 }, at: { x: 1190, y: 705 } });
  X.node({ id: 'title', type: 'titlecard', about: 'SC 01\'s title, fading away.', params: { lines: ['Is the Stock', 'Market Random?'] }, at: { x: 150, y: 300 } });
  X.node({ id: 'chart', type: 'coinchart', about: 'A coin\'s stock chart (from $50, ±½ a flip), centred: the chartist\'s pencil trend line and circled breakout, his deep-ink BUY stamp.', means: 'even a professional was fooled', params: { seed1: 1, seed2: 5 }, at: { x: 120, y: 0 } });
  X.node({ id: 'coin', type: 'coin', about: 'The nickel coin dropped beside the chart it drew, tossed once as it lands and again on "that coin" (no words).', means: 'it was a coin', params: { rise: 70 }, at: { x: 1420, y: 430, sc: 1.2 } });
  X.node({ id: 'path', type: 'pricepath', about: 'The Dow\'s real daily closes, 17 Oct 1977 – 16 Oct 1987, drawn left to right with a date and day counter at its tip; a price axis at the left.', means: 'ten years of prices', at: { x: 0, y: 0 } });
  const L1 = [590, 320], L2 = [1010, 320];   // both cards over the flat years, clear of the axis title, the line and the year labels
  X.node({ id: 'loupe77', type: 'loupe', about: 'A close-up of the line round 10 Nov 1977 (832.55), drawn in percent: +20 PTS = 2.5% OF 800.', means: '20 points near 800', params: { day: D77, level: 800, label: '+20 pts at 800', to: [ppX(D77) - L1[0], ppY(C77) - L1[1]] }, at: { x: L1[0], y: L1[1] } });
  X.node({ id: 'loupe87', type: 'loupe', about: 'A close-up of the line round 16 Dec 1986 (1,936.16), drawn in percent: +20 PTS = 1.0% OF 2,000.', means: '20 points near 2,000', params: { day: D87, level: 2000, label: '+20 pts at 2,000', to: [ppX(D87) - L2[0], ppY(C87) - L2[1]] }, at: { x: L2[0], y: L2[1] } });
  X.node({ id: 'pct77', type: 'note', about: '2.5% large under the first loupe.', params: { value: '2.5%', align: 'center', tone: 'ink', size: 1, vsize: 64 }, at: { x: L1[0], y: L1[1] + 182 } });
  X.node({ id: 'pct87', type: 'note', about: '1.0% large under the second loupe.', params: { value: '1.0%', align: 'center', tone: 'ink', size: 1, vsize: 64 }, at: { x: L2[0], y: L2[1] + 182 } });
  X.node({ id: 'strip', type: 'strip', about: 'Every day\'s return as a tick up or down from a zero line (36 px per 1%), ±1% hairlines; four days as dated tiles under it.', means: '2,528 numbers, one a day', params: STRIP, at: { x: 0, y: 450 } });
  X.node({ id: 'count', type: 'note', about: '2,528 RETURNS · ONE A DAY at the band\'s left end.', params: { text: '2,528 returns · one a day', align: 'left', tone: 'stone', size: 17 }, at: { x: 170, y: 262 } });
  X.node({ id: 'd77', type: 'note', about: '17 OCT 1977 under the band\'s left end.', params: { text: '17 Oct 1977', align: 'left', tone: 'muted', size: 16 }, at: { x: 170, y: 648 } });
  X.node({ id: 'd87', type: 'note', about: '16 OCT 1987 under the band\'s right end.', params: { text: '16 Oct 1987', align: 'right', tone: 'muted', size: 16 }, at: { x: 1430, y: 648 } });

  // SC 01's title and sphere dissolve away
  k('title', 'in', 0, 3); k('title', 'rule', 0, 1); k('sphere', 'in', 0, 1);
  go('title', 'at.a', 0, .6, 1, 0); go('sphere', 'at.a', 0, .6, 1, 0);
  // 1: a professional was fooled by a coin: the chart draws as it is "generated", the pencil marks as the chartist reads it
  go('chart', 'axes', .2, .7, 0, 1, 'eout'); go('chart', 'start', .2, .5, 0, 1);
  k('chart', 'draw', .35, 0); k('chart', 'draw', E('flips', 0, 'p0207') + .2, 100, 'eio');
  go('chart', 'start', T('took'), T('took') + .4, 1, 0);
  k('chart', 'marks', T('showed') - .1, 0); k('chart', 'marks', T('chartist') + .3, .6); k('chart', 'marks', T('breakout') + .3, 1);
  go('chart', 'stamp', T('buy') - .1, T('buy') + .35, 0, 1);
  const cd = T('immediately') + .2;
  const c2 = T('coin', 0, 'p0202');
  go('coin', 'in', cd, cd + .45, 0, 1); k('coin', 'flips', cd + .5, 0); k('coin', 'flips', cd + 1.0, 1, 'eio'); k('coin', 'flips', c2 - .25, 1); k('coin', 'flips', c2 + .3, 2, 'eio');
  X.beat(S('p0201').t, ['chart'], 'a professional chartist wanted to buy a coin: the coin beside its chart');
  // 2: raw price points can't compare swings across time: the Dow's path
  const id = T('we', 0, 'p0202');   // the coin and its chart stay through "to test whether the real market behaves like that coin"
  go('chart', 'out', id - .2, id + .4, 0, 1); go('coin', 'at.a', id - .2, id + .2, 1, 0);
  go('path', 'axis', id, id + .6, 0, 1, 'eout');
  k('path', 'counter', id + .3, 0); k('path', 'counter', id + .6, 1);
  k('path', 'draw', id + .3, 0); k('path', 'draw', E('that', 1, 'p0202') + .2, 1, 'eio');
  X.beat(S('p0202').t, ['path'], 'ten years of the Dow\'s prices');
  // 3: twenty points at 800 against 2,000
  const t20 = T('twenty-point'), t800 = T('800'), t2k = T('thousand', 0, 'p0203'), p25 = T('25', 0, 'p0203'), p1 = T('1', 0, 'p0203');
  go('path', 'counter', t20 - .2, t20 + .2, 1, 0);
  go('loupe77', 'in', t20 - .1, t20 + .5, 0, 1); go('loupe77', 'leader', t20 - .1, t20 + .5, 0, 1); go('loupe77', 'bracket', t800 - .1, t800 + .5, 0, 1);
  go('pct77', 'in', p25 - .15, p25 + .3, 0, 1);
  go('loupe87', 'in', t2k - .4, t2k + .2, 0, 1); go('loupe87', 'leader', t2k - .4, t2k + .2, 0, 1); go('loupe87', 'bracket', t2k - .1, t2k + .5, 0, 1);
  go('pct87', 'in', p1 - .15, p1 + .3, 0, 1);
  X.beat(S('p0203').t, ['loupe77', 'loupe87'], 'the same 20 points: 2.5% at 800, 1.0% at 2,000');
  // 4: strip out the price levels (the price axis goes), measure each day as a percentage return (the first returns stand up)
  const sp = T('strip', 0, 'p0204'), me = T('measure');
  go('path', 'axis', sp - .1, sp + .6, 1, 0);
  for (const id of ['loupe77', 'loupe87', 'pct77', 'pct87']) go(id, 'at.a', me - .5, me - .05, 1, 0);
  k('path', 'out', me - .3, 0); k('path', 'out', me + .4, .45);
  // 5: ten years become 2,528 daily returns: the strip stands up from "measure each day" to "returns"
  const oc = T('october', 0, 'p0205'), fd = T('friday', 0, 'p0205'), bc = T('becomes');
  k('strip', 'in', me - .1, 0); k('strip', 'in', S('p0205').t, .12, 'linear'); k('strip', 'in', E('returns', 0, 'p0205'), 1, 'linear');
  go('d77', 'in', oc - .1, oc + .4, 0, 1); go('d87', 'in', fd - .1, fd + .4, 0, 1);
  go('path', 'out', bc - .1, bc + .5, .45, 1);
  go('count', 'in', T('two', 0, 'p0205') - .2, T('two', 0, 'p0205') + .4, 0, 1);
  X.beat(S('p0204').t, ['path', 'strip'], 'price levels stripped out: each day as a percentage return');
  X.beat(S('p0205').t, ['strip'], 'ten years of the Dow become 2,528 daily returns');
  // 6: static in order; four days step out
  const nz = T('static'), so = T('to', 0, 'p0206'), st = T('take', 0, 'p0206');
  go('strip', 'scale', nz - .3, nz + .3, 0, 1);
  for (const id of ['d77', 'd87']) go(id, 'in', so - .2, so + .2, 1, 0);
  for (const [id, y0] of [['strip', 450], ['count', 262]]) go(id, 'at.y', so - .1, so + .5, y0, y0 - 150);
  k('strip', 'tiles', st - .3, 0); k('strip', 'tiles', Math.min(L - .1, st + 1.4), 4, 'linear');
  go('count', 'in', st - .4, st, 1, 0);
  X.beat(S('p0206').t, ['strip'], 'read in order they are static: four days step out');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 446, 1.015], 'linear');
  return { key: 'daily-returns@sff', graph: X.done('v3.2 SC 02 staged by hand on the tightened narration: no 1,000 → 1,010 slip; the strip of returns stands up from "measure each day" (scripts/sff1/takes/v3-02-daily-returns.mjs).') };
}
