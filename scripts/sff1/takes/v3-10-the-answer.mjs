// v3 SC 10 · the-answer: random, but not the coin's kind; sigma on a fact sheet; a coin has no October 1987 (plan docs/statistics-for-finance/ep1/v3/plans/10-the-answer.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';

// The fact sheet (470 wide, about 720 tall) in three framings, one move between each: close on its first row; a step back
// with the card of 100 ordinary days at its left, where the stamp falls; close on the blank of WORST DROP. [x, y, scale].
const SHEET0 = [800, 921, 2.3], SHEET1 = [1090, 744, 1.6], SHEET2 = [800, 130, 2];
// where the blank of WORST DROP (row 5) is in the frame in the last framing: the finale's figure grows out of it
const U = 470 / 420, WORST = [Math.round(SHEET2[0] + (235 - 34 * U - 39 * U) * SHEET2[2]), Math.round(SHEET2[1] + (-322 * U + 102 * U + 66 * U * 5.5 - 15 * U) * SHEET2[2])];

export function build() {
  const X = take('the-answer'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground, creeping in slowly to the end.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'Sunlit alabaster, dissolving to obsidian for the last line.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'falls', type: 'falls', about: 'SC 09\'s slip of falls, leaving.', params: { crash: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'charts', type: 'twocharts', about: 'IS THE STOCK MARKET RANDOM? over the opening\'s two charts, named: COIN · 20 FLIPS A DAY and MARKET · THE DOW, 100 ordinary days, ≈ between them; each pulled back to ten years of daily returns on one shared scale; the coin\'s worst day ringed, WORST DAY −3.2%; the market\'s 19 OCT 1987 · −22.6% a long crimson tick; RANDOM. and JUST NOT THE COIN\'S KIND. at the top, where the question was.', means: 'the answer', params: { oneAxis: true, base: 640, amp: 170, subR: 'The Dow, 100 ordinary days' }, at: { x: 0, y: 0 } });
  X.node({ id: 'sheet', type: 'factsheet', about: 'The series\' fund fact sheet, seven rows with six still blank: close on its first row at first (VOLATILITY (ANNUALIZED), a cobalt σ, then 15.8% stamped, σ SCALED TO A YEAR, ≈ 1.0% A DAY), then the whole sheet with a small card of 100 ordinary days beside it; the rubber stamp leaves ASSUMES THE BELL under the figure; the blank of WORST DROP thickens in ink and stays behind.', means: 'sigma under another name', params: { worstInk: true }, at: { x: SHEET0[0], y: SHEET0[1], sc: SHEET0[2] } });
  X.node({ id: 'coinw', type: 'coinband', about: 'On obsidian, dim at the lower left: the coin\'s ten years as a cobalt band, its worst day ringed: A COIN · TEN YEARS, WORST DAY −3.2%.', means: 'a coin has no October 1987 in it', at: { x: 0, y: 0 } });
  X.node({ id: 'close', type: 'finale', about: 'On obsidian: −22.6% grown out of the blank WORST DROP box to the centre; MONDAY 19 OCT 1987 under it on "October", THE DOW over it on "a market".', means: 'a market does', params: { from: WORST, caption: 'Monday 19 Oct 1987', caption2: 'The Dow' }, at: { x: 0, y: 0 } });

  // SC 09's end
  for (const [ch, v] of [['in', 1], ['crash', 1], ['seven', 1], ['sig', 1], ['foot', 1], ['rows', 9], ['count', 1]]) k('falls', ch, 0, v);
  go('falls', 'in', .1, .6, 1, 0);
  // 1: so, is the stock market random? day to day, a coin can pass for it
  const rd = T('random', 0, 'p1001');
  go('charts', 'q', rd - .3, rd + .3, 0, 1);
  go('charts', 'in', .5, 1.3, 0, 1); go('charts', 'names', .7, 1.4, 0, 1); k('charts', 'tint', 0, 1);
  k('charts', 'draw', T('day', 0, 'p1001') - .1, 0); k('charts', 'draw', T('direction', 0, 'p1001') + .3, 1, 'linear');
  go('charts', 'pass', T('impersonate') - .2, T('impersonate') + .3, 0, 1);
  X.beat(S('p1001').t, ['charts'], 'is the stock market random? day to day, a coin can impersonate a chart');
  // 2: pull back to ten years of days
  const pb = T('zoom');
  go('charts', 'pull', pb - .1, T('decade', 0, 'p1002') + .5, 0, 1);
  go('charts', 'q', T('coin\'s', 0, 'p1002') - .4, T('coin\'s', 0, 'p1002'), 1, 0);
  // 3: the coin's worst day, about −3%; the market's, −22.6%
  const wd = T('worst', 0, 'p1002'), c3 = T('3', 0, 'p1002'), mk = T('market\'s', 0, 'p1002'), p226 = T('226', 0, 'p1002');
  go('charts', 'worst', wd - .1, wd + .4, 0, 1); go('charts', 'wfig', c3 - .2, c3 + .3, 0, 1); go('charts', 'floor', c3, c3 + .9, 0, 1);
  go('charts', 'crash', mk - .1, p226 + .1, 0, 1, 'eio');
  X.beat(S('p1002').t, ['charts'], 'pulled back to ten years: the coin\'s worst day −3.2%, the market\'s −22.6%');
  // 4: random, just not the coin's kind
  const rn = T('random', 0, 'p1003'), jn = T('just', 0, 'p1003');
  go('charts', 'random', rn - .2, rn + .4, 0, 1);
  go('charts', 'kind', jn - .1, jn + .5, 0, 1); go('charts', 'pulse', jn, jn + .7, 0, 1, 'linear');
  X.beat(S('p1003').t, ['charts'], 'the market is random, just not the coin\'s kind of random');
  // 5: sigma on every fund's fact sheet, under the name volatility: 15.8% a year, about 1% a day
  const y0 = S('p1004').t;
  go('charts', 'out', y0 - .2, y0 + .5, 0, 1);
  go('sheet', 'in', y0, y0 + 1.2, 0, 1); go('sheet', 'sigma', T('sigma', 0, 'p1004') - .1, T('sigma', 0, 'p1004') + .4, 0, 1);
  const vo = T('volatility');
  go('sheet', 'vol', vo - .2, vo + .4, 0, 1); go('sheet', 'sig', vo + .1, vo + .7, 0, 1);
  go('sheet', 'stamp', T('158') - .1, T('158') + .3, 0, 1);
  go('sheet', 'day', T('1', 0, 'p1004') - .2, T('1', 0, 'p1004') + .4, 0, 1);
  X.beat(y0, ['sheet'], 'volatility on a fund\'s fact sheet is sigma: 15.8% a year, about 1% a day');
  // 6: how rough an ordinary day will be; nothing about how bad the worst day can get
  const ro = T('rough'), no = T('nothing'), bd = T('bad');
  // a step back from the first row as "it tells you how rough" begins; the mark is left to be read for a second, then on
  // to the blank of WORST DROP as "the worst day" is said
  ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => { go('sheet', ch, ro - 1.0, ro - .15, SHEET0[i], SHEET1[i]); go('sheet', ch, bd + .2, bd + .95, SHEET1[i], SHEET2[i]); });
  go('sheet', 'dayInk', ro - .1, ro + .4, 0, 1); go('sheet', 'dayInk', no - .1, no + .3, 1, 0);
  go('sheet', 'rough', ro - .1, ro + .9, 0, 1);   // the card stays through the strike and leaves the frame with the move
  // the rubber stamp: it strikes on "nothing" (blind .3), lifts and is gone 1.3 s later, its mark left
  k('sheet', 'blind', no - .36, 0); k('sheet', 'blind', no + .84, 1, 'linear');
  go('sheet', 'worst', bd + .7, bd + 1.2, 0, 1);
  X.beat(S('p1005').t, ['sheet'], 'it says how rough an ordinary day is, nothing about how bad the worst day can get');
  // 7: a coin has no October 1987 in it; a market does
  const a7 = S('p1006').t, cn = T('coin', 0, 'p1006'), oc = T('october'), mt = T('market', 0, 'p1006');
  go('sheet', 'gone', a7, a7 + .6, 0, 1); go('ground', 'dark', a7 + .1, a7 + .75, 0, 1);
  k('sheet', 'box', 0, 0); k('sheet', 'box', a7 - .15, 0); k('sheet', 'box', a7 - .1, 1); go('sheet', 'boxK', a7 + .1, a7 + .75, 0, 1); go('sheet', 'box', oc - .05, oc + .5, 1, 0);
  go('coinw', 'in', cn + .3, cn + 1.1, 0, 1); go('coinw', 'ring', cn + .8, cn + 1.3, 0, 1);
  go('close', 'big', oc - .1, oc + 1.1, 0, 1);
  go('close', 'cap', oc + .2, oc + .7, 0, 1); go('close', 'cap2', T('a', 1, 'p1006') - .1, mt + .3, 0, 1);
  X.beat(a7, ['close'], 'a coin has no October 1987 in it; a market does');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.015], 'linear');
  return { key: 'the-answer@sff', graph: X.done('v3 SC 10 staged by hand from v3/plans/10-the-answer.md with its plan review folded (scripts/sff1/takes/v3-10-the-answer.mjs).') };
}
