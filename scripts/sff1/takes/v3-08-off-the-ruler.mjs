// v3 SC 08 · off-the-ruler: Monday 19 Oct 1987 on the Dow's own ruler (plan docs/statistics-for-finance/ep1/v3/plans/08-off-the-ruler.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';

export const RULER = [906, 407, .38];

export function build() {
  const X = take('off-the-ruler'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the obsidian ground, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'The ground completing its dissolve to matte obsidian.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'tails', type: 'tails', about: 'SC 07\'s edges, the Friday tag and Monday\'s empty ring, leaving.', params: { top: 160, rx: 1335 }, at: { x: 0, y: 0 } });
  X.node({ id: 'day', type: 'intraday', about: 'Monday 19 Oct 1987, 9:30 AM to 4:00 PM: a pale band A NORMAL DAY ±1%, the crimson line of the day falling from the open, steadying late in the morning, then collapsing, a live readout, the ring at 4 PM and −22.6% large (levels a placeholder of the confirmed shape).', means: 'the day itself', at: { x: 0, y: 0 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile, small at the right on the long ruler\'s scale.', means: 'the ordinary decade', params: { handY: 360, countAt: [1430, 92], tubes: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'bell', type: 'bell', about: 'The bell over the small pile.', means: 'the model', at: { x: 0, y: 0 } });
  X.node({ id: 'dowl', type: 'note', about: 'THE DOW\'S 2,528 DAYS over the small pile.', params: { text: "The Dow's 2,528 days", align: 'center', tone: 'muted', size: 18 }, at: { x: 1210, y: 482 } });
  X.node({ id: 'axis', type: 'crashaxis', about: 'The ruler carried far left at the pile\'s scale, sigma sticks to −25σ; the crimson pin at −22.6% with 19 OCT 1987, 1 DAY · −22.6%, MORE THAN 24σ (24.6σ); the dimension line 24.6σ FROM THE AVERAGE and THE MODEL: IMPOSSIBLE.', means: '1987 on the ruler', params: { zero: 1210, px: 39.9, base: 700, under: true, sigText: 'more than 24σ  (24.6σ)' }, at: { x: 0, y: 0 } });
  X.node({ id: 'pin', type: 'pinfly', about: 'The crimson pin\'s head travelling left along the ruler, past the −5σ stick, to −22.6%.', params: { from: [1026, 470], to: [308, 470], base: 700 }, at: { x: 0, y: 0 } });
  X.node({ id: 'ladder', type: 'ladder', about: 'The ladder of waits on its own plate, adding 7σ: once in 1,500,000,000 years.', params: { rows: 6, w: 360 }, at: { x: 770, y: 110, sc: 1.15 } });
  X.node({ id: 'digits', type: 'digits', about: 'The 20σ wait as a whole number of days, 89 digits, against the universe\'s age in days, 13 digits.', means: 'how long the wait is', at: { x: 0, y: 0 } });
  X.node({ id: 'worst', type: 'barslip', about: 'The Dow\'s worst days, 1987 to today, at the top where the verdict was, as crimson bars to scale: 19 Oct 1987 −22.6%, then the closest since, 16 Mar 2020 −12.9% and 12 Mar 2020 −10.0%.', means: 'no day has come close', params: { title: "The Dow's worst days, 1987 to today", w: 760, max: 24, rows: [['19 Oct 1987', -22.61, '−22.6%'], ['16 Mar 2020', -12.93, '−12.9%'], ['12 Mar 2020', -9.99, '−10.0%']] }, at: { x: 800, y: 290 } });

  // SC 07's end
  for (const [ch, v] of [['dots', 1], ['crim', 1], ['n4', 1], ['n5', 1], ['t3', 1], ['t4', 1], ['t5', 1], ['fri', 1], ['date', 1], ['mon', 1]]) k('tails', ch, 0, v);
  for (const [ch, v] of [['axis', 1], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['tailOut', 1]]) k('hist', ch, 0, v);
  k('bell', 'draw', 0, 1);
  go('ground', 'dark', 0, 1.2, .3, 1); go('hist', 'k', 0, 1.2, .3, 1); go('bell', 'k', 0, 1.2, .3, 1);
  go('tails', 'at.a', .1, .7, 1, 0); go('hist', 'at.a', .1, .7, 1, 0); go('bell', 'at.a', .1, .7, 1, 0);
  // 1: the day itself
  go('day', 'axes', .3, 1.1, 0, 1, 'eout'); go('day', 'band', .5, 1.2, 0, 1);
  k('day', 'readout', 0, 0); k('day', 'readout', T('prices') - .2, 0); k('day', 'readout', T('prices') + .2, 1);
  k('day', 'draw', T('prices'), 0); k('day', 'draw', T('pause', 0, 'p0801'), .3); k('day', 'draw', E('morning') + .2, .5); k('day', 'draw', T('collapse'), .7); k('day', 'draw', E('collapse') + .9, 1, 'ein');
  go('day', 'hatch', T('slide') - .1, E('collapse') + .9, 0, 1, 'linear');
  X.beat(S('p0801').t, ['day'], 'Monday 19 Oct 1987: falling from the open, steady late in the morning, then a collapse');
  // 2: by the close, −22.6%
  go('day', 'ring', T('close') - .1, T('close') + .4, 0, 1);
  const pc = T('226');
  go('day', 'big', pc - .2, pc + .3, 0, 1); go('day', 'readout', pc - .2, pc + .1, 1, 0);
  go('day', 'span', T('single') - .1, T('session', 0, 'p0802') + .4, 0, 1);
  X.beat(S('p0802').t, ['day'], 'by the close the Dow had lost 22.6%, in a single day');
  // 3: on our ruler: more than 24 sigma
  const ru = T('ruler'), tf = T('twenty-four', 0, 'p0803');
  go('day', 'out', ru - .2, ru + .6, 0, 1); go('day', 'lineout', ru - .2, ru + .6, 0, 1);
  // the pile and bell keep their full size while they fade out after the cut (a scale of 0 from the start hid them on the cut)
  for (const id of ['hist', 'bell']) { [['at.x', RULER[0]], ['at.y', RULER[1]], ['at.sc', RULER[2]]].forEach(([ch, v]) => { const full = ch === 'at.sc' ? 1 : 0; k(id, ch, 0, full); k(id, ch, ru - .25, full); k(id, ch, ru - .2, v); }); k(id, 'at.a', ru - .2, 0); k(id, 'at.a', ru + .4, 1); }
  go('hist', 'axis', ru - .2, ru, 1, 0);
  go('dowl', 'in', ru, ru + .5, 0, 1);
  go('axis', 'axis', ru, ru + 1.1, 0, 1, 'eio'); go('axis', 'sticks', ru + .3, ru + 1.4, 0, 1, 'linear');
  const fs = T('five-sigma');
  go('axis', 'five', fs - .3, fs + .3, 0, 1); go('axis', 'five', tf - .1, tf + .5, 1, .35);
  go('pin', 'lift', fs - .5, fs - .1, 0, 1); go('pin', 'fly', fs + .1, tf, 0, 1, 'eio');
  go('pin', 'out', tf, tf + .15, 0, 1);
  go('axis', 'pin', tf - .05, tf + .35, 0, 1); go('axis', 'fig', tf + .1, tf + .5, 0, 1); go('axis', 'sig', tf + .2, tf + .7, 0, 1);
  X.beat(S('p0803').t, ['axis'], 'on our ruler: not five sigma, more than twenty-four');
  // 4: how rare? seven sigma: once in a billion and a half years
  const hr = T('under', 0, 'p0804'), sv = T('seven', 0, 'p0804');
  for (const id of ['hist', 'bell']) go(id, 'at.a', hr - .1, hr + .4, 1, .15);
  go('axis', 'dim', hr - .1, hr + .4, 0, 1); go('dowl', 'in', hr - .1, hr + .4, 1, 0);
  go('ladder', 'in', hr, hr + .5, 0, 1); k('ladder', 'k', 0, 1); k('ladder', 'model', 0, 1);
  k('ladder', 'rows', hr, 5); k('ladder', 'rows', sv - .1, 5); k('ladder', 'rows', sv + .5, 6);
  X.beat(S('p0804').t, ['ladder'], 'at 7σ: once in a billion and a half years');
  // 5: twenty sigma: 89 digits; the universe: 13
  const at20 = T('even', 0, 'p0805'), t20 = T('twenty', 0, 'p0805'), d89 = T('89-digit'), un = T('universe');
  go('ladder', 'in', at20 - .2, at20 + .3, 1, 0);
  k('digits', 'k', 0, 1);
  k('digits', 'r20', t20 - .1, 0); k('digits', 'r20', E('number', 0, 'p0805'), 1, 'linear');
  go('digits', 'n20', d89 - .1, d89 + .4, 0, 1);
  k('digits', 'ru', un - .1, 0); k('digits', 'ru', T('old') + .1, 1, 'linear');
  go('digits', 'nu', T('13') - .1, T('13') + .4, 0, 1);
  X.beat(S('p0805').t, ['digits'], '20σ: a wait of 89 digits of days; the universe: 13');
  // 6: the model calls it impossible
  const md = T('model', 0, 'p0806'), cl = T('calls'), im = T('impossible');
  go('digits', 'dim', md - .1, md + .4, 0, 1); go('digits', 'at.a', md + .3, md + .8, 1, 0);
  for (const id of ['hist', 'bell']) go(id, 'at.a', md, md + 1.2, .15, 1);
  go('axis', 'dim', md, md + 1.2, 1, 0); go('dowl', 'in', md, md + 1.2, 0, 1); go('axis', 'five', md - .1, md + .4, .35, 0);
  go('axis', 'verdict', cl - .1, E('impossible'), 0, 1, 'eio');
  go('axis', 'word', im - .1, im + .4, 0, 1);
  X.beat(S('p0806').t, ['axis'], 'the model doesn\'t call it unlikely: it calls it impossible');
  // 8: nearly forty years later, no day has come close
  const ny = T('nearly'), lt = T('later'), nd = T('no', 0, 'p0808');
  go('axis', 'word', ny - .5, ny - .05, 1, 0);
  go('worst', 'in', ny - .1, ny + .4, 0, 1);
  k('worst', 'grow', ny, 0); k('worst', 'grow', ny + .8, 1, 'eout'); k('worst', 'grow', nd - .2, 1); k('worst', 'grow', T('close', 0, 'p0808') + .2, 3, 'linear');
  for (const id of ['hist', 'bell', 'dowl']) go(id, 'at.a', lt - .1, lt + .4, 1, .25);
  go('axis', 'dim', lt - .1, lt + .4, 0, 1);
  X.beat(S('p0808').t, ['worst'], 'nearly forty years later, no day has come close');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'off-the-ruler@sff', graph: X.done('v3 SC 08 staged by hand from v3/plans/08-off-the-ruler.md with its plan review folded (scripts/sff1/takes/v3-08-off-the-ruler.mjs).') };
}
