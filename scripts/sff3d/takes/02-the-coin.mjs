// v4 SC 02 · the-coin (references 2a–2d): two charts nobody can tell apart, the answer, Malkiel's chartist, and the
// coin beside the ruler the test will use.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'the-coin', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a small push in on the answer.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title', about: 'SC 01\'s title, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'ruler', type: 'ruler', about: 'The nickel coin, large, with H / T under it; a brass ruler of DAILY RETURN slides in at the right; four dated days of the Dow on slips drop their days as pellets onto its scale.', means: 'the coin makes predictions we can test against real days', at: { x: 800, y: 450 } });
  X.node({ id: 'verdict', type: 'verdict', about: 'A turned sheet of graph paper: the coin\'s chart from START $50, a cobalt trend line, the loop and BREAKOUT, CHARTIST\'S VERDICT · BUY; then IT WAS A COIN.', means: 'a professional chart reader bought a coin\'s chart', at: { x: 800, y: 450 } });
  X.node({ id: 'pair', type: 'pair', about: 'Two slips of paper with a hundred days each in the same heavy ink; on the answer the left is named COIN FLIPS and the right turns pale blue with a cobalt line: REAL DOW, newsprint under them.', means: 'a coin\'s chart and the market\'s cannot be told apart', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 01's end: the title leaves as the two slips land
  for (const [ch, v] of [['in', 1], ['ribbon', 1], ['title', 1], ['sub', 1], ['sphere', 1], ['coin', 1], ['toss', 1]]) k('title', ch, 0, v);
  go('title', 'at.y', .1, .9, 450, -640, 'ein'); go('title', 'in', .9, 1.0, 1, 0);
  k('light', 'k', 0, 1);
  // 2a · two charts, drawn together
  const one = T('one', 0, 'p0201'), coin1 = T('coin', 0, 'p0201'), real = T('real', 0, 'p0202');
  k('pair', 'in', 0, 1); go('pair', 'left', .6, 1.5, 0, 1); go('pair', 'right', .85, 1.75, 0, 1);
  const down = E('down'), sq = T('squinting'), tell = T('tell');
  go('pair', 'draw', one - .3, down, 0, 1, 'linear');
  // looked at in turn: the left one, then the right one
  k('pair', 'nudge', 0, 0); k('pair', 'nudge', sq - .2, 0); k('pair', 'nudge', sq + .4, -1, 'eio'); k('pair', 'nudge', tell - .1, -1); k('pair', 'nudge', tell + .7, 1, 'eio'); k('pair', 'nudge', real - .5, 1); k('pair', 'nudge', real, 0, 'eio');
  X.beat(0, ['pair'], 'two charts of a hundred days: one is the market, one a coin');
  // 2b · the answer
  const right = T('right', 0, 'p0202');
  go('pair', 'reveal', right - .25, right + .75, 0, 1, 'eio'); go('pair', 'news', real - .2, right + .6, 0, 1);
  k('camera', 'view', 0, [800, 448, 1.02]); k('camera', 'view', 1.2, [800, 450, 1], 'eio'); k('camera', 'view', real - .3, [800, 452, 1.02], 'linear'); k('camera', 'view', right + .9, [800, 458, 1.04], 'eio');
  X.beat(real, ['pair'], 'the real market is the one on the right');
  // 2c · Malkiel's chartist
  const took = T('took'), looked = T('looked'), spotted = T('spotted'), brk = T('breakout'), buy = T('buy'), spot = E('spot');
  k('verdict', 'in', 0, 1); k('verdict', 'at.x', 0, -1500);
  go('pair', 'at.x', took - 1.0, took + .3, 800, 2900, 'eio'); go('verdict', 'at.x', took - 1.0, took + .3, -1500, 800, 'eio');
  k('camera', 'view', took - 1.0, [800, 458, 1.04]); k('camera', 'view', took + .3, [800, 450, 1], 'eio');
  go('verdict', 'line', took + .2, looked - .1, 0, 1, 'linear');
  go('verdict', 'trend', looked, looked + .7, 0, 1, 'eout'); go('verdict', 'loop', spotted - .1, spotted + .6, 0, 1); go('verdict', 'word', brk - .1, brk + .5, 0, 1);
  go('verdict', 'buy', buy - .1, buy + .3, 0, 1, 'eout'); go('verdict', 'coin', spot + .15, spot + .6, 0, 1, 'eout');
  go('verdict', 'strike', T('honestly') - .1, T('raises') + .2, 0, 1, 'linear');
  X.beat(took - .6, ['verdict'], 'Malkiel\'s coin chart: the chartist saw a breakout and wanted to buy; it was a coin');
  // 2d · the coin, and the ruler the test will use
  const iff = T('if', 0, 'p0205'), toss = T('toss'), news = T('news'), coin2 = T('coin', 0, 'p0206'), often = T('often'), test = T('test');
  k('ruler', 'in', 0, 1);
  go('verdict', 'at.x', iff - .5, iff + .7, 800, -1700, 'eio'); go('verdict', 'in', iff + .6, iff + .8, 1, 0); go('pair', 'in', took + .3, took + .5, 1, 0);
 
  go('ruler', 'coin', iff + .3, iff + 1.1, 0, 1, 'linear'); const just = T('just', 0, 'p0205'); go('ruler', 'label', just - .2, just + .3, 0, 1); const rnd = T('randomness'); go('ruler', 'walk', rnd - .1, T('market', 0, 'p0205') + .3, 0, 1, 'linear'); go('ruler', 'walkOut', T('daily', 0, 'p0205') + .4, just - .4, 0, 1);
  go('ruler', 'toss', just - .35, just + 1.4, 0, 1, 'linear');
  go('ruler', 'ruler', just + 1.6, just + 2.8, 0, 1, 'linear');
  k('ruler', 'slips', 0, 0); k('ruler', 'slips', coin2 - .1, 0); k('ruler', 'slips', often - .2, 4, 'linear');
  k('ruler', 'drop', 0, 0); k('ruler', 'drop', often + .2, 0); k('ruler', 'drop', test + 1.3, 4, 'linear');
  X.beat(iff, ['ruler'], 'maybe prices are a coin toss: a coin makes strict predictions, and real days can test them');
  // down beside the coin for its toss, then back above the desk for the rule
  k('camera', 'view', iff - .5, [800, 450, 1]); k('camera', 'view', iff + .9, [372, 500, 1.3, 58, -6], 'eio'); k('camera', 'view', just - .6, [372, 490, 1.36, 52, -8], 'linear'); k('camera', 'view', just + .4, [372, 436, .98, 40, -9, 24, 165], 'eio'); k('camera', 'view', just + 1.35, [372, 446, 1.02, 41, -9, 24, 130], 'linear'); k('camera', 'view', just + 2.9, [978, 450, .9], 'eio'); k('camera', 'view', L, [978, 452, .915], 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 440, 940);
  X.light(.2, 800, 480, 1000); X.light(sq - .2, 452, 480, 720, .9); X.light(tell - .2, 1176, 480, 720, .9); X.light(real - .6, 800, 480, 1000, 1.0); X.light(right - .2, 1176, 470, 780, 1.1);
  X.light(took - 1.0, 800, 450, 960); X.light(spotted - .4, 1000, 540, 620, 1.1); X.light(buy - .9, 800, 450, 960, 1.0);
  X.light(iff - .4, 372, 450, 640); X.light(just + 1.6, 978, 450, 1080, 1.4);
  return { key: `the-coin@${style || 'desk'}`, graph: X.done('v4 SC 02 staged by hand after the creator\'s reference sheet 2 (scripts/sff3d/takes/02-the-coin.mjs).') };
}
