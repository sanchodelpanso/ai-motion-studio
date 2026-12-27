// v4 SC 01 · impossible-day (references 2a–2b, then 1a–1d): the two charts nobody can tell apart and the answer (the
// opening since the re-cut of 2026-12-07); they slide away as Black Monday's black sheet slides in; the fund's fact sheet
// with volatility looped; the title.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'impossible-day', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; pushes in on the fact sheet\'s first row.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title', about: 'The title: Is the Stock Market Random? over a printed grid, STATISTICS FOR FINANCE under it, the cobalt ribbon, the sphere at the lower right.', means: 'the episode\'s question', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund', about: 'The fund\'s fact sheet on the desk, the slip AN ORDINARY DAY ±1% under its left edge; a cobalt marker loop goes round VOLATILITY (ANNUALIZED) 15.8%.', means: 'the same math, on every fund\'s fact sheet', at: { x: 800, y: 450 } });
  X.node({ id: 'pair', type: 'pair', about: 'Two slips of paper with a hundred days each in the same heavy ink; on the answer the left is named COIN FLIPS and the right turns pale blue with a cobalt line: REAL DOW, newsprint under them.', means: 'a coin\'s chart and the market\'s cannot be told apart', at: { x: 800, y: 450 } });
  X.node({ id: 'crash', type: 'crash', about: 'The obsidian sheet: MONDAY, 19 OCT 1987, −22.6%, the lit crimson fall from the ring at Friday\'s close, the tag A COIN · TEN YEARS / WORST DAY −3.2%; it peels away from the right, and the same fall is crimson ink on the page under it.', means: 'the day the model calls impossible', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // 0a · two charts, there from the first frame, drawn together
  const real = T('real', 0, 'p0202'), down = E('down'), sq = T('squinting'), tell = T('tell'), right = T('right', 0, 'p0202');
  k('light', 'k', 0, 1);
  k('pair', 'in', 0, 1); k('pair', 'left', 0, 1); k('pair', 'right', 0, 1);
  go('pair', 'draw', .3, down, 0, 1, 'linear');
  // looked at in turn: the left one, then the right one
  k('pair', 'nudge', 0, 0); k('pair', 'nudge', sq - .2, 0); k('pair', 'nudge', sq + .4, -1, 'eio'); k('pair', 'nudge', tell - .1, -1); k('pair', 'nudge', tell + .7, 1, 'eio'); k('pair', 'nudge', real - .5, 1); k('pair', 'nudge', real, 0, 'eio');
  X.beat(0, ['pair'], 'two charts of a hundred days: one is the market, one a coin');
  // 0b · the answer
  go('pair', 'reveal', real - .1, real + .9, 0, 1, 'eio');   // the answer on "the real market", so it stands 3 s before the slips leave go('pair', 'news', real - .2, right + .6, 0, 1);
  X.beat(real, ['pair'], 'the real market is the one on the right');
  // 1a · the slips slide away left as the obsidian sheet slides in: the date, the days before, then the fall on "lost"
  const c0 = S('p0101').t, lost = T('lost'), fig = T('226'), single = T('single', 0, 'p0101');
  go('pair', 'at.x', c0 - 1.0, c0 + .2, 800, -1500, 'eio'); go('pair', 'in', c0 + .2, c0 + .3, 1, 0);
  go('light', 'k', c0 - 1.0, c0 - .1, 1, 0);
  k('crash', 'in', 0, 1); k('crash', 'at.x', 0, 2600); go('crash', 'at.x', c0 - 1.0, c0 + .2, 2600, 800, 'eio');
  go('crash', 'date', c0 - .3, c0 + .5, 0, 1); go('crash', 'pre', c0 + .1, c0 + 2.2, 0, 1, 'eout');
  go('crash', 'line', lost - .2, fig + 1.5, 0, 1, 'ein'); go('crash', 'fig', fig - .1, fig + .45, 0, 1, 'eout');
  go('crash', 'floor', c0 - 1.0, c0 + 2.0, .4, 1); go('crash', 'close', single - .2, single + .5, 0, 1, 'eout');
  X.beat(c0 - .6, ['crash'], 'Monday, 19 October 1987: −22.6% in a day');
  // the model's own worst day
  const s2 = S('p0102'), day = T('day', 0, 'p0102'), once = T('once'), uni = T('universe');
  go('crash', 'model', T('math', 0, 'p0102') - .2, T('used') + .3, 0, 1, 'linear'); 
  k('crash', 'yrs', 0, 0); k('crash', 'yrs', once - .3, 0); k('crash', 'yrs', uni + .1, 2, 'linear'); go('crash', 'wuni', uni - .3, uni + .4, 0, 1, 'eout');
  X.beat(s2.t, ['crash'], 'the math says a day like that should not happen: a coin\'s worst day in ten years is −3.2%');
  // 1b · the sheet peels away: the sunlit page under it
  const s4 = S('p0104'), almost = T('almost');
  go('light', 'k', s4.t - .2, s4.t + 1.1, 0, 1);   // (no peel and no page under it any more: it showed nothing for two seconds, comment 67)
    // 1c · travel to the fact sheet lying beside it on the desk; other funds carry the same row; the bell sits in it
  const fact = T('fact', 0, 'p0104'), today = T('today'), inside = T('inside'), num = T('number', 0, 'p0104'), vol = T('volatility'), read = T('read'), see = T('see'), start = T('start');
  k('fund', 'in', 0, 1); k('fund', 'at.x', 0, 2500);
  go('crash', 'at.x', s4.t - .2, s4.t + 1.1, 800, -900, 'eio'); go('fund', 'at.x', s4.t - .2, s4.t + 1.1, 2500, 800, 'eio');
  k('fund', 'more', 0, 0); k('fund', 'more', fact - .4, 0); k('fund', 'more', fact + .2, 1, 'linear'); k('fund', 'more', fact + .8, 2, 'linear'); k('fund', 'more', read - .3, 2); k('fund', 'more', read + .4, 0, 'eio');
  go('fund', 'slip', today - .2, today + .5, 0, 1); go('fund', 'sketch', inside - .2, inside + .6, 0, 1, 'linear'); go('fund', 'sketch', read - .3, read + .2, 1, 0);
  go('fund', 'loop', num - .2, vol + .3, 0, 1, 'eio');
  go('fund', 'tell', read - .1, read + .6, 0, 1, 'linear'); go('fund', 'tell', see - .2, see + .3, 1, 0); go('fund', 'hide', see - .1, T('spot') + .1, 0, 1, 'linear'); go('fund', 'hide', start - .1, start + .5, 1, 0, 'linear');
  X.beat(s4.t - .2, ['fund'], 'the fund\'s fact sheet: the same math sits in one number, volatility');
  // the dark page is never still: a slow push towards the fall, back out as the sheet peels
  k('camera', 'view', 0, [800, 448, 1.02]); k('camera', 'view', 1.2, [800, 450, 1], 'eio'); k('camera', 'view', real - .3, [800, 452, 1.02], 'linear'); k('camera', 'view', right + .9, [800, 458, 1.04], 'eio'); k('camera', 'view', c0 - 1.0, [800, 458, 1.04]); k('camera', 'view', c0 + .2, [800, 450, 1], 'eio');
  k('camera', 'view', s4.t - .2, [760, 440, 1.03], 'linear'); k('camera', 'view', s4.t + 1.4, [800, 450, 1], 'eio'); k('camera', 'view', inside - .3, [800, 450, 1]);
  k('camera', 'view', inside + .8, [1000, 400, 1.42], 'eio'); k('camera', 'view', read - .2, [1004, 398, 1.44], 'linear'); k('camera', 'view', read + .7, [1000, 450, 1.12], 'eio'); k('camera', 'view', see - .2, [1000, 450, 1.12]); k('camera', 'view', see + .7, [1010, 470, .96], 'eio'); k('camera', 'view', start, [1008, 470, .97], 'linear');
  // 1d · the title
  const dec = T('one', 0, 'p0105'), coin = T('coin', 0, 'p0105');
  k('camera', 'view', dec + .6, [800, 450, 1], 'eio');
  k('title', 'in', 0, 0); go('title', 'in', dec - .3, dec + .4, 0, 1); go('fund', 'at.y', dec - .5, dec + .6, 450, 1750, 'ein'); go('fund', 'in', dec + .5, dec + .7, 1, 0);
  go('crash', 'at.x', dec - .5, dec + .6, -900, -1250, 'ein');   // (the black sheet's edge, left at the frame's side beside the fact sheet, goes too: the title has the desk to itself)
  go('title', 'ribbon', dec, dec + 1.4, 0, 1, 'eout'); go('title', 'title', dec + .4, coin - .5, 0, 1, 'eout'); go('title', 'sub', coin - .7, coin - .2, 0, 1); go('title', 'sphere', dec + .1, dec + 2.0, 0, 1, 'linear');
  go('title', 'coin', coin - .4, coin - .1, 0, 1); go('title', 'toss', coin - .35, coin + 1.1, 0, 1, 'linear');
  X.beat(dec, ['title'], 'the question: is the stock market random?');
  k('camera', 'view', L, [800, 448, 1.02], 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 480, 1000);
  X.light(sq - .2, 452, 480, 720, .9); X.light(tell - .2, 1176, 480, 720, .9); X.light(real - .6, 800, 480, 1000, 1.0); X.light(right - .2, 1176, 470, 780, 1.1); X.light(c0 - 1.0, 800, 450, 920, 1.0);
  X.light(almost, 700, 440, 980); X.light(inside - .2, 980, 385, 560); X.light(see - .4, 900, 450, 900); X.light(dec - .6, 800, 440, 940, 1.4);
  return { key: `impossible-day@${style || 'desk'}`, graph: X.done('v4 SC 01 staged by hand after the creator\'s reference sheet 1 (scripts/sff3d/takes/01-impossible-day.mjs).') };
}
