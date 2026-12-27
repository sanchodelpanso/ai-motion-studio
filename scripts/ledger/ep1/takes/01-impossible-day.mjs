// Episode 1 in Ledger · SC 01 impossible-day: two charts nobody can tell apart and the answer; Black Monday on the dark
// wedge; what the coin's math says about such a day; the fund's fact sheet with volatility picked out; the title.
import { take } from '../../../sff/kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-ledger';

export function build() {
  const X = take(BOARD, 'impossible-day'), { T, E, P: S } = X, k = X.key, go = (id, ch, t0, t1, a = 0, b = 1, e = 'linear') => X.go(id, ch, t0, t1, a, b, e);
  const N = (id, type, about, at, params = {}, extra = {}) => X.node({ id, type, about, at, params, ...extra });
  N('camera', 'camera', 'Straight on the page; pushes in on the fact sheet’s first row.', { x: 0, y: 0 }, { view: [800, 450, 1] });
  N('paper', 'paper', 'Cream graph paper.', { x: 800, y: 450 }, {}, { space: 'screen' });

  // ── A · two charts of a hundred days (0 – 18 s) ──
  const CH = { w: 600, h: 370, n: 101, rules: 5, lo: 47.6, hi: 60.4, tone: 'ink', dot: 'no', lw: 5 };
  N('boxA', 'panel', 'The left chart’s frame; named COIN FLIPS on the answer.', { x: 410, y: 410 }, { w: 680, h: 460, name: 'Coin flips', nameTone: 'ink' }, { means: 'a hundred coin flips' });
  N('boxB', 'panel', 'The right chart’s frame; named THE REAL MARKET on the answer.', { x: 1190, y: 410 }, { w: 680, h: 460, name: 'The real market', nameTone: 'cobalt' }, { means: 'a hundred real trading days' });
  N('lineA', 'linechart', 'A hundred coin flips as a price, in ink.', { x: 410, y: 410 }, { ...CH, series: 'coin100' });
  N('lineB', 'linechart', 'A hundred real days of the Dow, in the same ink; cobalt on the answer.', { x: 1190, y: 410 }, { ...CH, series: 'dow100', tone2: 'cobalt' });
  N('coin', 'coin', 'The coin: H on one side, T on the other.', { x: 742, y: 806 }, { glyph: 'H', back: 'T', r: 62 }, { means: 'heads up, tails down' });
  N('up', 'arrow', 'Heads: the line goes up.', { x: 860, y: 806 }, { dir: 'up', tone: 'cobalt', len: 120 });
  N('down', 'arrow', 'Tails: the line goes down.', { x: 860, y: 806 }, { dir: 'down', tone: 'crimson', len: 120 });
  const heads = T('heads'), tails = T('tails'), dn = E('down'), sq = T('squinting'), tell = T('tell'), real = T('real', 0, 'p0202'), right = T('right', 0, 'p0202');
  for (const id of ['boxA', 'boxB']) { go(id, 'in', 0, .3); go(id, 'draw', 0, .9, 0, 1, 'eio'); }
  for (const id of ['lineA', 'lineB']) { go(id, 'in', .1, .8); go(id, 'draw', .4, T('coin', 0, 'p0201') + .2, 0, 1, 'linear'); }
  k('coin', 'in', 0, 0); go('coin', 'in', heads - .5, heads - .1); go('coin', 'fall', heads - .5, heads, 0, 1, 'eout');
  k('coin', 'flip', 0, 0); k('coin', 'flip', tails - .35, 0); k('coin', 'flip', tails + .15, .5, 'eio');
  k('up', 'in', 0, 0); go('up', 'in', heads + .1, heads + .6); go('up', 'in', tails - .35, tails - .1, 1, 0);
  k('down', 'in', 0, 0); go('down', 'in', tails + .1, tails + .6);
  // looked at in turn, then the answer
  const pulse = (id, t) => { k(id, 'at.sc', t - .25, 1); k(id, 'at.sc', t + .2, 1.04, 'eout'); k(id, 'at.sc', t + .9, 1, 'eio'); };
  for (const id of ['boxA', 'lineA']) { k(id, 'at.sc', 0, 1); pulse(id, sq); }
  for (const id of ['boxB', 'lineB']) { k(id, 'at.sc', 0, 1); pulse(id, tell + .3); }
  go('coin', 'in', sq - .4, sq - .1, 1, 0); go('down', 'in', sq - .4, sq - .1, 1, 0);
  go('boxB', 'name', real - .1, real + .6); go('lineB', 'turn', real - .1, real + .7, 0, 1, 'eio'); go('boxA', 'name', right - .2, right + .5);
  X.beat(0, ['lineA', 'lineB'], 'two charts of a hundred days: one is the market, one a coin');
  X.beat(real, ['lineB', 'boxB'], 'the real market is the one on the right');

  // ── B · Monday, 19 October 1987 (18 – 27 s) ──
  const c0 = S('p0101').t, lost = T('lost'), fig = T('226'), single = T('single', 0, 'p0101');
  for (const [id, x] of [['boxA', 410], ['lineA', 410], ['boxB', 1190], ['lineB', 1190]]) { k(id, 'at.x', 0, x); k(id, 'at.x', c0 - 1.0, x); k(id, 'at.x', c0 + .1, x - 1900, 'eio'); go(id, 'in', c0 + .1, c0 + .2, 1, 0); }
  N('wedge', 'wedge', 'The dark ground sweeping in from the right, its edge a diagonal.', { x: 800, y: 450 }, { head: 0, foot: .4 });
  N('fall', 'linechart', 'The Dow’s days before, then Monday’s fall, with an arrowhead.', { x: 560, y: 452 }, { kind: 'crash', seed: 9, n: 38, w: 640, h: 780, tone: 'crimson', night: 'yes', rules: 0, axis: 'no', lw: 8 }, { means: 'the fall' });
  N('date', 'label', 'The date.', { x: 932, y: 100 }, { text: 'Monday, 19 Oct 1987', size: 38, night: 'yes', bar: 'crimson' });
  N('loss', 'bignum', 'The day’s loss.', { x: 1236, y: 236 }, { text: '−22.6%', size: 160, night: 'yes' }, { means: 'the market lost 22.6% in one day' });
  k('wedge', 'in', 0, 0); go('wedge', 'in', c0 - 1.0, c0 + .2, 0, 1);
  k('date', 'in', 0, 0); go('date', 'in', c0 + .1, c0 + .7);
  k('fall', 'in', 0, 0); go('fall', 'in', c0, c0 + .2); k('fall', 'draw', 0, 0); k('fall', 'draw', c0 + .1, 0); k('fall', 'draw', lost - .3, .34, 'linear'); k('fall', 'draw', fig + 1.4, 1, 'ein');
  k('loss', 'in', 0, 0); go('loss', 'in', fig - .1, fig + .5);
  k('loss', 'at.sc', 0, 1); k('loss', 'at.sc', single - .2, 1); k('loss', 'at.sc', single + .15, 1.06, 'eout'); k('loss', 'at.sc', single + .8, 1, 'eio');
  X.beat(c0 - .6, ['fall', 'loss'], 'Monday, 19 October 1987: −22.6% in a day');

  // ── C · what the coin’s math says (27 – 36 s) ──
  const s2 = S('p0102'), coin2 = T('coin', 0, 'p0102'), this_ = T('this', 0, 'p0102'), once = T('once'), uni = T('universe');
  N('model', 'callout', 'A coin’s worst day in ten years.', { x: 1130, y: 452 }, { value: '−3.2%', label: 'A coin’s worst day in ten years', tone: 'cobalt', size: 62, from: 'right' }, { means: 'the model’s own worst day' });
  N('coin2', 'coin', 'That coin again, beside its figure.', { x: 1516, y: 452 }, { glyph: 'H', back: 'T', r: 46 });
  N('age', 'label', 'The age of the universe, for scale.', { x: 932, y: 628 }, { text: 'Age of the universe  13,800,000,000 years', size: 24, weight: 500, night: 'yes' });
  N('wait', 'digits', 'The wait the model gives for such a day: a number that keeps growing.', { x: 932, y: 716 }, { name: 'The model’s wait for a day like this', max: 66, per: 22, size: 40, night: 'yes', lead: '4' }, { means: 'longer than the universe has existed' });
  k('model', 'in', 0, 0); go('model', 'in', s2.t + .1, s2.t + .8);
  k('coin2', 'in', 0, 0); go('coin2', 'in', coin2 - .5, coin2 - .1); go('coin2', 'fall', coin2 - .5, coin2, 0, 1, 'eout'); k('coin2', 'flip', 0, 0); k('coin2', 'flip', coin2, 0); k('coin2', 'flip', coin2 + .7, 1, 'eout');
  k('loss', 'at.sc', this_ - .3, 1); k('loss', 'at.sc', this_ + .1, 1.07, 'eout'); k('loss', 'at.sc', this_ + .9, 1, 'eio');
  k('age', 'in', 0, 0); go('age', 'in', once - .5, once + .1);
  k('wait', 'in', 0, 0); go('wait', 'in', once - .1, once + .2); k('wait', 'n', 0, 0); k('wait', 'n', once, 0); k('wait', 'n', uni + .5, 66, 'linear');
  X.beat(s2.t, ['model', 'loss'], 'the coin’s math: its worst day in ten years is −3.2%');
  X.beat(once - .3, ['wait', 'age'], 'it puts a day like this beyond the age of the universe');

  // ── D · the fund’s fact sheet (36 – 46 s) ──
  const s4 = S('p0104'), still = T('still'), today = T('today'), one = T('one', 0, 'p0104'), vol = T('volatility'), read = T('read'), spot = T('spot'), start = T('start');
  for (const id of ['fall', 'date', 'loss', 'model', 'coin2', 'age', 'wait']) { k(id, 'at.a', 0, 1); go(id, 'at.a', s4.t - .35, s4.t, 1, 0); }
  go('wedge', 'in', s4.t - .2, s4.t + .8, 1, 0);
  const ROWS = [['Volatility', 'cobalt', '15.8%', 'none'], ['Average return', 'ink', '9.4%', 'none'], ['Compound return', 'ink', '8.2%', 'none'], ['Beta', 'ink', '0.92', 'none'], ['Sharpe ratio', 'ink', '0.54', 'none'], ['Max drawdown', 'crimson', '−34.2%', 'none'], ['Value at risk', 'crimson', '−2.3%', 'none']];
  N('sheet', 'table', 'The fund’s fact sheet: seven rows, volatility first; that row is picked out.', { x: 800, y: 470 }, { rows: ROWS, w: 1040, rowH: 88, size: 46, title: 'Global Equity Fund · fact sheet', pick: 0 }, { means: 'the same math, on every fund’s fact sheet' });
  k('sheet', 'in', 0, 0); go('sheet', 'in', s4.t + .3, s4.t + 1.1); k('sheet', 'rows', 0, 0); k('sheet', 'rows', still - .2, 0); k('sheet', 'rows', today + .5, 7, 'linear');
  k('sheet', 'pick', 0, 0); go('sheet', 'pick', one - .2, vol + .2, 0, 1, 'eio');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', vol - .2, [800, 450, 1]); k('camera', 'view', read + .3, [800, 440, 1.21], 'eio'); k('camera', 'view', spot + .3, [803, 438, 1.24], 'linear'); k('camera', 'view', start + .4, [800, 450, 1], 'eio');
  X.beat(s4.t, ['sheet'], 'the same math is on the fund’s fact sheet, in one number: volatility');

  // ── E · the title (46 – 51 s) ──
  const idea = T('idea'), coin3 = T('coin', 0, 'p0105');
  k('sheet', 'at.a', 0, 1); go('sheet', 'at.a', start - .1, start + .35, 1, 0);
  N('title', 'headline', 'The episode’s question over its crimson rule.', { x: 800, y: 370 }, { text: 'Is the Stock\nMarket Random?', size: 158, w: 1340, bar: 'crimson' }, { means: 'the episode’s question' });
  N('series', 'label', 'The series’ name.', { x: 130, y: 640 }, { text: 'Statistics for finance', size: 30, weight: 500, tone: 'inkSoft' });
  N('coin3', 'coin', 'The coin the idea starts with.', { x: 1360, y: 716 }, { glyph: 'H', back: 'T', r: 92, tilt: .15 });
  k('title', 'in', 0, 0); go('title', 'in', start + .4, start + 1.5); k('title', 'bar', 0, 0); go('title', 'bar', idea - .2, idea + .6);
  k('series', 'in', 0, 0); go('series', 'in', idea + .5, idea + 1.1);
  k('coin3', 'in', 0, 0); go('coin3', 'in', coin3 - .5, coin3 - .1); go('coin3', 'fall', coin3 - .5, coin3 + .05, 0, 1, 'eout'); k('coin3', 'flip', 0, 0); k('coin3', 'flip', coin3 - .3, 0); k('coin3', 'flip', coin3 + .9, 1.5, 'eout');
  X.beat(start, ['title'], 'the question: is the stock market random?');
  return { key: 'impossible-day@ledger', graph: X.done('Episode 1 restaged in Ledger: the opening, built from the look’s components.') };
}
