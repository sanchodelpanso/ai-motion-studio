// SC 02 · daily-returns: ten years of the Dow, points against percent, one return a day (plan docs/statistics-for-finance/ep1/plans/02-daily-returns.md, v2).
import { take } from '../kit.mjs';

const ppX = i => 170 + i / 2528 * 1260, ppY = v => 760 - (v - 600) / 2200 * 560;
const D77 = 18, D87 = 2332, C77 = 832.55, C87 = 2002.25;

export function build() {
  const X = take('daily-returns'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the alabaster ground at the frame\'s centre, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'path', type: 'pricepath', about: 'The Dow\'s real daily closes, 17 Oct 1977 – 16 Oct 1987, drawn left to right with a date, price and day counter at its tip; a price axis DOW JONES INDEX at the left; a small ring travels it on "climbing and dipping".', means: 'ten years of prices', at: { x: 0, y: 0 } });
  const L1 = [420, 330], L2 = [1100, 250];
  X.node({ id: 'loupe77', type: 'loupe', about: 'A close-up of the line round 10 Nov 1977 (832.55), drawn in percent: the 20-point bracket stands tall. +20 PTS = 2.5% OF 800.', means: '20 points near 800', params: { day: D77, level: 800, label: '+20 pts = 2.5% of 800', to: [ppX(D77) - L1[0], ppY(C77) - L1[1]] }, at: { x: L1[0], y: L1[1] } });
  X.node({ id: 'loupe87', type: 'loupe', about: 'A close-up of the line round 8 Jan 1987 (2,002.25), drawn in percent: the same 20-point bracket is 2.5 times shorter. +20 PTS = 1.0% OF 2,000.', means: '20 points near 2,000', params: { day: D87, level: 2000, label: '+20 pts = 1.0% of 2,000', to: [ppX(D87) - L2[0], ppY(C87) - L2[1]] }, at: { x: L2[0], y: L2[1] } });
  X.node({ id: 'work', type: 'stepslip', about: 'The worked slip: BY WHAT PERCENT DID THE PRICE CHANGE?, a made-up example 1,000 → 1,010 → 1,005, two steps lifting off as return tiles +1.0% and −0.5%, DAILY RETURN over them.', means: 'a return is a percent change', at: { x: 800, y: 470 } });
  X.node({ id: 'strip', type: 'strip', about: 'Every day\'s return as a tick up or down from a zero line (20 px per 1%), ±1% hairlines; the two largest days ringed; four days as dated tiles under it.', means: '2,528 numbers, one a day', params: { base: 450 }, at: { x: 0, y: 450 } });
  X.node({ id: 'count', type: 'note', about: '2,528 RETURNS · ONE A DAY over the band\'s right end.', means: 'how many numbers', params: { text: '2,528 returns · one a day', align: 'right', tone: 'stone', size: 16 }, at: { x: 1430, y: 335 } });

  // 1: ten years of real prices, the counter riding the tip to the last day
  const ten = T('ten', 1, 'p0201');
  X.go('path', 'axis', T('ten', 0, 'p0201'), T('ten', 0, 'p0201') + .8, 0, 1, 'eout');
  k('path', 'counter', ten - .2, 0); k('path', 'counter', ten + .2, 1);
  k('path', 'draw', ten - .1, 0); k('path', 'draw', E('days', 0, 'p0201'), 1, 'eio');
  X.beat(S('p0201').t, ['path'], 'ten years of the Dow, about 2,500 days');
  // 2: climbing and dipping: a ring travels the line from its 1978 low to its 1987 peak
  k('path', 'ring', T('climbing') - .3, 0); k('path', 'ring', T('climbing'), 1);
  k('path', 'trace', T('climbing') - .2, 0); k('path', 'trace', E('dipping') + .4, 1, 'eio');
  k('path', 'ring', E('dipping') + .5, 1); k('path', 'ring', E('dipping') + .9, 0);
  k('path', 'counter', E('dipping') - .1, 1); k('path', 'counter', E('dipping') + .4, 0);
  X.beat(S('p0202').t, ['path'], 'one line of prices, climbing and dipping');
  // 3: points mislead: each inset as its level is said
  const t20 = T('20'), t800 = T('800'), small = T('small'), t2000 = T('two', 0, 'p0203');
  k('loupe77', 'leader', t20 - .1, 0); k('loupe77', 'leader', t20 + .6, 1);
  k('loupe77', 'in', T('stands', 0) - .4, 0); k('loupe77', 'in', T('stands', 0) + .2, 1);
  k('loupe77', 'bracket', t800 - .1, 0); k('loupe77', 'bracket', t800 + .6, 1);
  k('loupe87', 'leader', small - .3, 0); k('loupe87', 'leader', small + .3, 1);
  k('loupe87', 'in', small - .1, 0); k('loupe87', 'in', small + .5, 1);
  k('loupe87', 'bracket', t2000 - .1, 0); k('loupe87', 'bracket', t2000 + .6, 1);
  k('path', 'dim', t20 - .2, 0); k('path', 'dim', T('stands', 0), .5);
  X.beat(S('p0203').t, ['loupe77', 'loupe87'], 'the same 20 points: 2.5% against 1.0%');
  // 4: the question, on a slip; the insets close as it opens
  const so = T('so', 0, 'p0204');
  for (const [id, d] of [['loupe77', 0], ['loupe87', .2]]) { k(id, 'in', so + d - .05, 1); k(id, 'in', so + d + .4, 0, 'ein'); k(id, 'leader', so + d - .05, 1); k(id, 'leader', so + d + .4, 0); }
  k('path', 'dim', so - .1, .5); k('path', 'dim', so + .5, 1);
  k('work', 'in', so + .15, 0); k('work', 'in', so + .75, 1);
  X.beat(S('p0204').t, ['work'], 'by what percentage');
  // 5–7: the two steps and the name
  k('work', 'step1', T('moves'), 0); k('work', 'step1', T('ten', 0, 'p0205') + .3, .5); k('work', 'step1', T('plus', 0, 'p0205'), .5); k('work', 'step1', T('plus', 0, 'p0205') + .5, 1);
  k('work', 'step2', T('down'), 0); k('work', 'step2', T('five', 0, 'p0206') + .2, .5); k('work', 'step2', T('minus'), .5); k('work', 'step2', T('minus') + .5, 1);
  k('work', 'label', T('return', 0, 'p0207') - .1, 0); k('work', 'label', T('return', 0, 'p0207') + .6, 1);
  X.beat(S('p0205').t, ['work'], '+1%, then −0.5%: the day\'s return');
  // 8: a number a day: the band rises on its zero line at y 450 over the line, stepped back to a quarter
  const tn = T('ten', 0, 'p0208'), bec = T('becomes');
  k('work', 'in', tn - .2, 1); k('work', 'in', tn + .3, 0, 'ein');
  k('path', 'dim', tn - .2, 1); k('path', 'dim', bec, .82);
  k('strip', 'in', bec - .1, 0); k('strip', 'in', bec + 1.4, 1, 'eio');
  k('count', 'in', bec + 1.0, 0); k('count', 'in', bec + 1.6, 1);
  k('strip', 'scale', T('tiny') - .3, 0); k('strip', 'scale', T('tiny') + .3, 1);
  const nt = T('not', 0, 'p0208');
  k('strip', 'big', nt - .1, 0); k('strip', 'big', nt + .5, 1);
  X.beat(S('p0208').t, ['strip'], 'the line becomes 2,528 numbers: most tiny, a few not');
  // 9: noise in order: the line goes, the band lifts to the top third, four days land as tiles one by one
  const ord = T('order', 0, 'p0209'), nz = T('noise');
  k('path', 'out', ord - .1, 0); k('path', 'out', ord + .6, 1);
  k('strip', 'big', ord - .1, 1); k('strip', 'big', ord + .4, 0);
  for (const id of ['strip', 'count']) { const y0 = id === 'strip' ? 450 : 335; k(id, 'at.y', ord - .1, y0); k(id, 'at.y', nz + .2, y0 - 260, 'eio'); }
  k('strip', 'tiles', nz + .1, 0); k('strip', 'tiles', nz + .6, 1); k('strip', 'tiles', T('so', 0, 'p0209'), 1); k('strip', 'tiles', T('so', 0, 'p0209') + .5, 2);
  k('strip', 'tiles', T('we', 0, 'p0209') - .05, 2); k('strip', 'tiles', T('stop') + .4, 4);
  X.beat(S('p0209').t, ['strip'], 'read in order: noise; four days taken out');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 446, 1.015], 'linear');
  return { key: 'daily-returns@sff', graph: X.done('SC 02 staged by hand from plans/02-daily-returns.md v2 (scripts/sff1/takes/02-daily-returns.mjs).') };
}
