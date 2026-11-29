// SC 09 · fact-sheet-volatility: where the viewer meets sigma, its blind spot, and the record (plan docs/statistics-for-finance/ep1/plans/09-fact-sheet-volatility.md, v2).
import { take } from '../kit.mjs';

const SMALL = [-51, 335, .5], BIG = [-149, 145.5, .85], RULER = [906, 407, .38];

export function build() {
  const X = take('fact-sheet-volatility'), { T, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const at = (ids, t0, t1, a, b) => { for (const id of ids) ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go(id, ch, t0, t1, a[i], b[i])); };
  X.node({ id: 'camera', type: 'camera', about: 'Straight on, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'Sunlit alabaster, dissolving to obsidian from "eighty-seven".', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile with its ±1σ band: small at the left, then centre-left and largest, then back at the long ruler\'s scale.', means: 'the ordinary decade', params: { handY: 360, countAt: [1430, 92] }, at: { x: SMALL[0], y: SMALL[1], sc: SMALL[2] } });
  X.node({ id: 'bell', type: 'bell', about: 'The bell over the pile, faint.', means: 'the model', at: { x: SMALL[0], y: SMALL[1], sc: SMALL[2], a: .35 } });
  X.node({ id: 'tails', type: 'tails', about: 'The pile\'s tails beyond ±3σ hatched crimson on "beyond them".', at: { x: BIG[0], y: BIG[1], sc: BIG[2] } });
  X.node({ id: 'dow', type: 'fundlink', about: 'THE DOW · 1977–87, σ = 0.92% A DAY ≈ 14.6% A YEAR over the band, moving with the pile.', at: { x: SMALL[0], y: SMALL[1], sc: SMALL[2] } });
  X.node({ id: 'sheet', type: 'factsheet', about: 'An unbranded fund\'s fact sheet: volatility 15.8% ≈ 1.0% a day; a blank WORST DROP; BLIND SPOT: ASSUMES THE BELL. Shrinks to a slip at the top right on "sigma".', means: 'where you meet sigma', at: { x: 1060, y: 450 } });
  X.node({ id: 'link', type: 'link', about: 'A cobalt hairline from the Dow\'s ≈ 14.6% A YEAR to the fund\'s volatility row, a σ at each end.', params: { pts: [[690, 312], [990, 312], [990, 172], [1032, 172]], label: 'same measurement: σ' }, at: { x: 0, y: 0 } });
  X.node({ id: 'axis', type: 'crashaxis', about: 'The pile\'s axis drawn far to the left at the ruler\'s scale (SC 07\'s), on "19th".', params: { zero: 1210, px: 39.9, base: 700, under: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'pin', type: 'pinfly', about: 'The crimson pin lifting off the blind-spot stamp on "worst" and landing at −22.6% with 19 OCT 1987.', params: { from: [1250, 322], to: [308, 470], base: 700 }, at: { x: 0, y: 0 } });
  X.node({ id: 'finale', type: 'finale', about: 'THE MODEL: IMPOSSIBLE; then −22.6% at the centre, still the record.', params: { from: [308, 470] }, at: { x: 0, y: 0 } });

  // SC 08's end
  for (const [ch, v] of [['sides', 0], ['titles', 1], ['axis', 1], ['yaxis', 0], ['mu', 1], ['band', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['k', 0]]) k('hist', ch, 0, v);
  k('bell', 'draw', 0, 1); k('bell', 'k', 0, 0); k('axis', 'k', 0, 0);
  // 1–2: the fact sheet, its volatility line
  go('sheet', 'in', .2, 1.3, 0, 1); go('hist', 'at.a', .3, 1.1, 1, .55); go('bell', 'at.a', .3, 1.1, .35, .2);
  go('sheet', 'vol', T('volatility', 0, 'p0902') - .2, T('volatility', 0, 'p0902') + .4, 0, 1);
  X.beat(S('p0901').t, ['sheet'], 'a fund fact sheet, its line called volatility');
  // 3: 15.8% a year; the same measurement we made; about 1% a day
  go('sheet', 'stamp', T('158') - .1, T('158') + .3, 0, 1);
  const sm = T('same');
  go('hist', 'at.a', sm - .2, sm + .4, .55, 1); go('bell', 'at.a', sm - .2, sm + .4, .2, .35);
  go('hist', 'breath', sm, sm + 1.0, 0, 1, 'linear');
  go('dow', 'title', sm - .1, sm + .5, 0, 1); go('dow', 'day', sm + .1, sm + .7, 0, 1);
  go('sheet', 'day', T('about', 0, 'p0903') - .1, T('1', 0, 'p0903') + .3, 0, 1);
  X.beat(S('p0903').t, ['sheet', 'hist'], '15.8% a year ≈ 1.0% a day: the same measurement as the Dow\'s 0.92% a day');
  // 4: it is sigma: the pile grows, the sheet shrinks to a slip
  const sg = T('sigma', 0, 'p0904');
  at(['hist', 'bell', 'dow'], sg - .1, sg + 1.0, SMALL, BIG);
  go('sheet', 'at.x', sg - .1, sg + 1.0, 1060, 1250); go('sheet', 'at.y', sg - .1, sg + 1.0, 450, 205); go('sheet', 'at.sc', sg - .1, sg + 1.0, 1, .55);
  go('dow', 'year', sg + .7, sg + 1.2, 0, 1);
  go('link', 'p', sg + 1.0, sg + 1.8, 0, 1);
  go('hist', 'breath', T('pile', 0, 'p0904') - .1, T('pile', 0, 'p0904') + .8, 0, 1, 'linear');
  X.beat(S('p0904').t, ['hist', 'dow', 'link'], 'it is sigma: the width of the pile');
  // 5: its blind spot
  const bs = T('blind');
  go('sheet', 'blind', bs - .1, bs + .3, 0, 1);
  go('sheet', 'day', bs, bs + .5, 1, 0); go('dow', 'day', bs, bs + .5, 1, 0); go('dow', 'year', bs, bs + .5, 1, 0); go('link', 'out', bs, bs + .5, 0, 1);
  go('tails', 'fat', T('beyond', 0, 'p0905') - .2, T('beyond', 0, 'p0905') + .4, 0, 1);
  X.beat(S('p0905').t, ['sheet', 'tails'], 'its blind spot: it trusts the bell beyond the ordinary days');
  // 6: how rough a normal day; not how bad the worst
  go('hist', 'breath', T('normal', 0, 'p0906') - .1, T('normal', 0, 'p0906') + .8, 0, 1, 'linear');
  const ws = T('worst', 0, 'p0906');
  go('sheet', 'worst', ws - .1, ws + .3, 0, 1); go('pin', 'lift', ws - .1, ws + .3, 0, 1);
  X.beat(S('p0906').t, ['sheet', 'pin'], 'it does not tell you how bad the worst day can get');
  // 7: 19 Oct 1987 on the ruler; obsidian; impossible
  const th = T('19th');
  go('tails', 'fat', th - .3, th + .1, 1, 0); go('dow', 'title', th - .3, th + .1, 1, 0);
  at(['hist', 'bell'], th - .2, th + .9, BIG, RULER);
  for (const ch of ['axis', 'band', 'titles']) go('hist', ch, th - .2, th + .3, 1, 0);
  go('axis', 'axis', th, th + 1.0, 0, 1);
  go('pin', 'fly', th - .1, th + .5, 0, 1); go('pin', 'land', th + .4, th + .7, 0, 1); go('pin', 'date', th + .5, th + .8, 0, 1);
  const e7 = T('eighty-seven', 0, 'p0907');
  for (const [id, ch] of [['ground', 'dark'], ['hist', 'k'], ['bell', 'k'], ['axis', 'k'], ['pin', 'k']]) go(id, ch, e7 - .1, e7 + .6, 0, 1);
  go('sheet', 'at.a', e7 - .3, e7 + .3, 1, 0);
  go('finale', 'word', T('impossible') - .1, T('impossible') + .4, 0, 1);
  X.beat(S('p0907').t, ['pin', 'finale'], 'on 19 Oct 1987 the bell\'s answer was: impossible');
  // 8: the market's answer is still the record
  const an = T('answer', 1);
  go('pin', 'out', an - .6, an - .1, 0, 1);
  go('finale', 'big', an - .1, an + .8, 0, 1); go('axis', 'dim', an - .2, an + .5, 0, 1);
  go('hist', 'at.a', an - .2, an + .5, 1, .06); go('bell', 'at.a', an - .2, an + .5, .35, 0);
  X.beat(S('p0908').t, ['finale'], 'the market\'s answer, −22.6%, is still the record');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 452, 1.012], 'linear');
  return { key: 'fact-sheet-volatility@sff', graph: X.done('SC 09 staged by hand from plans/09-fact-sheet-volatility.md v2 (scripts/sff1/takes/09-fact-sheet-volatility.mjs).') };
}
