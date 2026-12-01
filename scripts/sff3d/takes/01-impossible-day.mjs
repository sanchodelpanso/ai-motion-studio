// v4 SC 01 · impossible-day (references 1a–1d): Black Monday on obsidian, the sheet peels to the sunlit page, the fund's
// fact sheet with volatility looped, the title.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'impossible-day', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; pushes in on the fact sheet\'s first row.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title', about: 'The title: Is the Stock Market Random? over a printed grid, STATISTICS FOR FINANCE under it, the cobalt ribbon, the sphere at the lower right.', means: 'the episode\'s question', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund', about: 'The fund\'s fact sheet on the desk, the slip AN ORDINARY DAY ±1% under its left edge; a cobalt marker loop goes round VOLATILITY (ANNUALIZED) 15.8%.', means: 'the same math, on every fund\'s fact sheet', at: { x: 800, y: 450 } });
  X.node({ id: 'crash', type: 'crash', about: 'The obsidian sheet: MONDAY, 19 OCT 1987, −22.6%, the lit crimson fall from the ring at Friday\'s close, the tag A COIN · TEN YEARS / WORST DAY −3.2%; it peels away from the right, and the same fall is crimson ink on the page under it.', means: 'the day the model calls impossible', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // 1a · the obsidian sheet: the date, the days before, then the fall on "lost"
  const lost = T('lost'), fig = T('226');
  k('light', 'k', 0, 0);
  k('crash', 'in', 0, 1); go('crash', 'date', .15, .9, 0, 1); go('crash', 'pre', .5, 2.6, 0, 1, 'eout');
  go('crash', 'line', lost - .2, fig + 1.5, 0, 1, 'ein'); go('crash', 'fig', fig - .1, fig + .45, 0, 1, 'eout');
  go('crash', 'floor', 0, 3, .4, 1);
  X.beat(0, ['crash'], 'Monday, 19 October 1987: −22.6% in a day');
  // the model's own worst day
  const s2 = S('p0102'), day = T('day', 0, 'p0102');
  go('crash', 'tag', day - .1, day + .7, 0, 1, 'eout');
  go('crash', 'w1k', T('thousand') - .4, T('thousand') + .5, 0, 1, 'eout'); go('crash', 'wuni', T('universe') - .4, T('universe') + .5, 0, 1, 'eout');
  go('crash', 'close', T('closing') - .2, T('bell', 0, 'p0101') + .3, 0, 1, 'eout'); go('crash', 'model', T('math', 0, 'p0102') - .2, T('used') + .3, 0, 1, 'linear');
  const inf = T('fact', 0, 'p0102'); k('crash', 'yrs', 0, 0); k('crash', 'yrs', T('thousand') + .3, 0); k('crash', 'yrs', T('thousand') + 1.4, 1, 'linear'); k('crash', 'yrs', T('entire') - .9, 1); k('crash', 'yrs', T('universe') + .1, 2, 'linear');
  X.beat(s2.t, ['crash'], 'the math says a day like that should not happen: a coin\'s worst day in ten years is −3.2%');
  // 1b · the sheet peels away: the sunlit page under it
  const s3 = S('p0103'), thrown = T('thrown');
  go('crash', 'peel', s3.t + .3, thrown + 1.3, 0, 1, 'eio'); go('light', 'k', s3.t + .3, s3.t + 1.6, 0, 1);
  go('crash', 'after', s3.t + 1.6, thrown + 1.2, 0, 1, 'linear');
  X.beat(s3.t, ['crash'], 'the dark sheet peels off the page');
  // 1c · travel to the fact sheet lying beside it on the desk
  const s4 = S('p0104'), open = T('open'), vol = T('volatility'), num = T('number', 0, 'p0104');
  k('fund', 'in', 0, 1); k('fund', 'at.x', 0, 2500); const today = T('today'); go('fund', 'slip', today - .9, today - .1, 0, 1);
  go('crash', 'at.x', open - .5, open + .9, 800, -900, 'eio'); go('fund', 'at.x', open - .5, open + .9, 2500, 800, 'eio');
 
  go('fund', 'loop', num - .2, vol + .3, 0, 1, 'eio');
  // other funds carry the same row; the bell sits in it, near the top; what the number hides
  k('fund', 'more', 0, 0); k('fund', 'more', T('index') - .2, 0); k('fund', 'more', T('index') + .5, 1, 'linear'); k('fund', 'more', T('retirement') - .2, 1); k('fund', 'more', T('retirement') + .5, 2, 'linear'); k('fund', 'more', T('understand') - .2, 2); k('fund', 'more', T('understand') + .6, 0, 'eio');
  go('fund', 'sketch', T('same', 0, 'p0104') - .2, T('still') + .2, 0, 1, 'linear'); go('fund', 'top', T('right', 0, 'p0104') - .1, T('top') + .2, 0, 1, 'linear'); go('fund', 'sketch', T('understand') - .3, T('understand') + .3, 1, 0);
  go('fund', 'tell', T('tells') - .2, T('tells') + .6, 0, 1, 'linear'); go('fund', 'hide', T('massive') - .2, T('hides') + .2, 0, 1, 'linear'); go('fund', 'hide', T('fell') - .2, T('love') + .1, 1, 0, 'linear'); go('fund', 'tell', T('massive') - .3, T('massive') + .2, 1, 0);
  X.beat(open - .3, ['fund'], 'the fund\'s fact sheet: the same math sits in one number, volatility');
  // the dark page is never still: a slow push towards the fall, back out as the sheet peels
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', s3.t, [790, 462, 1.07], 'linear'); k('camera', 'view', thrown + 1.3, [800, 450, 1], 'eio'); k('camera', 'view', open + .9, [800, 450, 1]);
  k('camera', 'view', T('tucked') - .2, [800, 450, 1]); k('camera', 'view', T('tucked') + .9, [1000, 400, 1.42], 'eio'); k('camera', 'view', T('understand') - .3, [1004, 398, 1.44], 'linear'); k('camera', 'view', T('understand') + .7, [1000, 450, 1.12], 'eio'); k('camera', 'view', T('massive') - .2, [1000, 450, 1.12]); k('camera', 'view', T('massive') + .8, [1010, 470, .96], 'eio'); k('camera', 'view', T('fell') - .1, [1008, 470, .97], 'linear');
  // 1d · the title
  const s5 = S('p0105'), dec = T('deceptively'), coin = T('coin', 0, 'p0105');
  k('camera', 'view', dec - .7, [860, 450, 1.0], 'eio'); k('camera', 'view', dec + .5, [800, 450, 1], 'eio');
  k('title', 'in', 0, 0); go('title', 'in', dec - .5, dec + .3, 0, 1); go('fund', 'at.y', dec - .7, dec + .5, 450, 1750, 'ein'); go('fund', 'in', dec + .4, dec + .6, 1, 0);
 
  go('title', 'ribbon', dec, dec + 1.6, 0, 1, 'eout'); go('title', 'title', dec + .5, coin + .2, 0, 1, 'eout'); go('title', 'sub', coin - .4, coin + .1, 0, 1); go('title', 'sphere', dec + .3, dec + 1.7, 0, 1, 'linear');
  go('title', 'coin', coin - .3, coin, 0, 1); go('title', 'toss', coin - .25, coin + 1.2, 0, 1, 'linear');
  X.beat(dec, ['title'], 'the question: is the stock market random?');
  k('camera', 'view', L, [800, 448, 1.02], 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 450, 920);
  X.light(open - .4, 700, 440, 980); X.light(num - .3, 980, 385, 560); X.light(dec - .8, 800, 440, 940, 1.5);
  return { key: `impossible-day@${style || 'desk'}`, graph: X.done('v4 SC 01 staged by hand after the creator\'s reference sheet 1 (scripts/sff3d/takes/01-impossible-day.mjs).') };
}
