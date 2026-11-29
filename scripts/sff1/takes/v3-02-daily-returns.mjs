// v3 SC 02 · daily-returns: a pro was fooled; percent, not points; 2,528 numbers (plan docs/statistics-for-finance/ep1/v3/plans/02-daily-returns.md; review folded: v3/plan-review.md)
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
  X.node({ id: 'coin', type: 'note', about: 'IT WAS A COIN, one line under the chart.', params: { text: 'It was a coin', align: 'center', tone: 'ink', size: 44 }, at: { x: 780, y: 778 } });
  X.node({ id: 'path', type: 'pricepath', about: 'The Dow\'s real daily closes, 17 Oct 1977 – 16 Oct 1987, drawn left to right with a date and day counter at its tip; a price axis at the left.', means: 'ten years of prices', at: { x: 0, y: 0 } });
  const L1 = [500, 310], L2 = [1250, 590];
  X.node({ id: 'loupe77', type: 'loupe', about: 'A close-up of the line round 10 Nov 1977 (832.55), drawn in percent: +20 PTS = 2.5% OF 800.', means: '20 points near 800', params: { day: D77, level: 800, label: '+20 pts at 800', to: [ppX(D77) - L1[0], ppY(C77) - L1[1]] }, at: { x: L1[0], y: L1[1] } });
  X.node({ id: 'loupe87', type: 'loupe', about: 'A close-up of the line round 16 Dec 1986 (1,936.16), drawn in percent: +20 PTS = 1.0% OF 2,000.', means: '20 points near 2,000', params: { day: D87, level: 2000, label: '+20 pts at 2,000', to: [ppX(D87) - L2[0], ppY(C87) - L2[1]] }, at: { x: L2[0], y: L2[1] } });
  X.node({ id: 'pct77', type: 'note', about: '2.5% large under the left loupe.', params: { value: '2.5%', align: 'center', tone: 'ink', size: 1, vsize: 64 }, at: { x: L1[0], y: 492 } });
  X.node({ id: 'pct87', type: 'note', about: '1.0% large under the right loupe.', params: { value: '1.0%', align: 'center', tone: 'ink', size: 1, vsize: 64 }, at: { x: L2[0], y: 782 } });
  X.node({ id: 'work', type: 'stepslip', about: 'BY WHAT PERCENT DID THE PRICE CHANGE?, a made-up example 1,000 → 1,010, the step lifting off as the return tile +1.0%, DAILY RETURN.', means: 'a return is a percent change', params: { single: true }, at: { x: 800, y: 450, sc: 1.15 } });
  X.node({ id: 'strip', type: 'strip', about: 'Every day\'s return as a tick up or down from a zero line (36 px per 1%), ±1% hairlines; four days as dated tiles under it.', means: '2,528 numbers, one a day', params: STRIP, at: { x: 0, y: 450 } });
  X.node({ id: 'count', type: 'note', about: '2,528 RETURNS · ONE A DAY at the band\'s left end.', params: { text: '2,528 returns · one a day', align: 'left', tone: 'stone', size: 17 }, at: { x: 170, y: 262 } });
  X.node({ id: 'd77', type: 'note', about: '17 OCT 1977 under the band\'s left end.', params: { text: '17 Oct 1977', align: 'left', tone: 'muted', size: 16 }, at: { x: 170, y: 648 } });
  X.node({ id: 'd87', type: 'note', about: '16 OCT 1987 under the band\'s right end.', params: { text: '16 Oct 1987', align: 'right', tone: 'muted', size: 16 }, at: { x: 1430, y: 648 } });

  // SC 01's title and sphere dissolve away
  k('title', 'in', 0, 3); k('title', 'rule', 0, 1); k('sphere', 'in', 0, 1);
  go('title', 'at.a', 0, .6, 1, 0); go('sphere', 'at.a', 0, .6, 1, 0);
  // 1: a professional was fooled by a coin
  go('chart', 'axes', .2, .7, 0, 1, 'eout'); go('chart', 'start', .2, .5, 0, 1);
  k('chart', 'draw', .35, 0); k('chart', 'draw', T('showing') + .2, 100, 'eio');
  go('chart', 'start', T('showing'), T('showing') + .4, 1, 0);
  k('chart', 'marks', T('chart', 0, 'p0201') - .1, 0); k('chart', 'marks', T('reader') + .3, .6); k('chart', 'marks', T('wanted') + .2, 1);
  go('chart', 'stamp', T('buy') - .1, T('buy') + .35, 0, 1);
  go('coin', 'in', T('once') - .05, T('once') + .4, 0, 1);
  X.beat(S('p0201').t, ['chart'], 'a professional chart reader wanted to buy a coin');
  // 2: prices can't compare: the Dow's path
  const cp = T('compare'), id = T('idea');
  go('chart', 'out', id - .2, id + .4, 0, 1); go('coin', 'in', id - .2, id + .2, 1, 0);
  go('path', 'axis', id, id + .6, 0, 1, 'eout');
  k('path', 'counter', id + .3, 0); k('path', 'counter', id + .6, 1);
  k('path', 'draw', id + .3, 0); k('path', 'draw', E('that', 0, 'p0202') + .2, 1, 'eio');
  X.beat(S('p0202').t, ['path'], 'ten years of the Dow\'s prices');
  // 3: twenty points at 800 against 2,000
  const t20 = T('twenty', 0, 'p0203'), t800 = T('800'), t2k = T('thousand', 0, 'p0203'), pc = T('percent', 0, 'p0203');
  go('path', 'counter', t20 - .2, t20 + .2, 1, 0);
  go('loupe77', 'in', t20 - .1, t20 + .5, 0, 1); go('loupe77', 'leader', t20 - .1, t20 + .5, 0, 1); go('loupe77', 'bracket', t800 - .1, t800 + .5, 0, 1);
  go('loupe87', 'in', t2k - .4, t2k + .2, 0, 1); go('loupe87', 'leader', t2k - .4, t2k + .2, 0, 1); go('loupe87', 'bracket', t2k - .1, t2k + .5, 0, 1);
  go('pct77', 'in', pc - .35, pc + .1, 0, 1); go('pct87', 'in', pc - .2, pc + .25, 0, 1);
  X.beat(S('p0203').t, ['loupe77', 'loupe87'], 'the same 20 points: 2.5% at 800, 1.0% at 2,000');
  // 4: the day's return, alone on its slip
  const fr = T('from', 0, 'p0204');
  for (const id of ['loupe77', 'loupe87', 'pct77', 'pct87']) go(id, 'at.a', fr - .35, fr + .1, 1, 0);
  go('path', 'out', fr - .35, fr + .1, 0, 1);
  go('work', 'in', fr - .6, fr, 0, 1);
  k('work', 'step1', T('one', 0, 'p0204'), 0); k('work', 'step1', T('ten', 0, 'p0204') + .1, .5); k('work', 'step1', T('plus', 0, 'p0204') - .05, .5); k('work', 'step1', T('plus', 0, 'p0204') + .4, 1);
  go('work', 'label', T('return', 0, 'p0204') - .1, T('return', 0, 'p0204') + .5, 0, 1);
  X.beat(S('p0204').t, ['work'], '1,000 → 1,010: +1%, the day\'s return');
  // 5: ten years become 2,528 numbers
  const dt = T('do', 0, 'p0205'), oc = T('october', 0, 'p0205'), fd = T('friday', 0, 'p0205'), bc = T('becomes');
  go('work', 'in', dt - .1, dt + .4, 1, 0, 'ein');
  k('path', 'out', dt - .2, 1); k('path', 'out', dt + .4, .45);
  k('strip', 'in', oc - .2, 0); k('strip', 'in', E('numbers', 0, 'p0205'), 1, 'linear');
  go('d77', 'in', oc - .1, oc + .4, 0, 1); go('d87', 'in', fd - .1, fd + .4, 0, 1);
  go('path', 'out', bc - .1, bc + .5, .45, 1);
  go('count', 'in', T('two', 0, 'p0205') - .2, T('two', 0, 'p0205') + .4, 0, 1);
  X.beat(S('p0205').t, ['strip'], 'ten years of the Dow become 2,528 numbers');
  // 6: noise in order; four days step out
  const nz = T('noise'), so = T('so', 0, 'p0206'), st = T('stop');
  go('strip', 'scale', nz - .3, nz + .3, 0, 1);
  for (const id of ['d77', 'd87']) go(id, 'in', so - .2, so + .2, 1, 0);
  for (const [id, y0] of [['strip', 450], ['count', 262]]) go(id, 'at.y', so - .1, so + .5, y0, y0 - 150);
  k('strip', 'tiles', st - .3, 0); k('strip', 'tiles', st + 1.4, 4, 'linear');
  go('count', 'in', st - .4, st, 1, 0);
  X.beat(S('p0206').t, ['strip'], 'read in order they are noise: four days step out');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 446, 1.015], 'linear');
  return { key: 'daily-returns@sff', graph: X.done('v3 SC 02 staged by hand from v3/plans/02-daily-returns.md with its plan review folded (scripts/sff1/takes/v3-02-daily-returns.mjs).') };
}
