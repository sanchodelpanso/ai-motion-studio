// v4 SC 02 · the-coin (references 2c–2d): Malkiel's chartist, and the coin beside the ruler the test will use. (The two
// charts and the answer open the video since the re-cut of 2026-12-07: takes/01.)
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'the-coin', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; a small push in on the answer.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'title', type: 'title', about: 'SC 01\'s title, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'ruler', type: 'ruler', about: 'The nickel coin, large, with H / T under it; a brass ruler of DAILY RETURN slides in at the right; four dated days of the Dow on slips drop their days as pellets onto its scale.', means: 'the coin makes predictions we can test against real days', at: { x: 800, y: 450 } });
  X.node({ id: 'verdict', type: 'verdict', about: 'A turned sheet of graph paper: the coin\'s chart from START $50, a cobalt trend line, the loop and BREAKOUT, CHARTIST\'S VERDICT · BUY; then IT WAS A COIN.', means: 'a professional chart reader bought a coin\'s chart', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 01's end: the title leaves as the chartist's sheet comes in
  for (const [ch, v] of [['in', 1], ['ribbon', 1], ['title', 1], ['sub', 1], ['sphere', 1], ['coin', 1], ['toss', 1]]) k('title', ch, 0, v);
  go('title', 'at.y', .1, .9, 450, -640, 'ein'); go('title', 'in', .9, 1.0, 1, 0);
  k('light', 'k', 0, 1);
  k('camera', 'view', 0, [800, 448, 1.02]); k('camera', 'view', 1.2, [800, 450, 1], 'eio');
  // 2c · Malkiel's chartist
  const took = T('took'), looked = T('looked'), spotted = T('spotted'), brk = T('breakout'), buy = T('buy'), spot = E('spot');
  k('verdict', 'in', 0, 1); k('verdict', 'at.x', 0, -1500);
  go('verdict', 'at.x', 0, 1.3, -1500, 800, 'eio');   // in while the title is still leaving: the desk is never bare
  k('camera', 'view', took + .3, [800, 452, 1.02], 'eio'); k('camera', 'view', T('honestly'), [800, 454, 1.035], 'linear');
  go('verdict', 'line', 1.3, looked - .1, 0, 1, 'linear');
  go('verdict', 'trend', looked, looked + .7, 0, 1, 'eout'); go('verdict', 'loop', spotted - .1, spotted + .6, 0, 1); go('verdict', 'word', brk - .1, brk + .5, 0, 1);
  go('verdict', 'buy', buy - .1, buy + .3, 0, 1, 'eout'); go('verdict', 'coin', spot + .15, spot + .6, 0, 1, 'eout');
  go('verdict', 'strike', T('honestly') - .1, T('raises') + .2, 0, 1, 'linear');
  X.beat(.8, ['verdict'], 'Malkiel\'s coin chart: the chartist saw a breakout and wanted to buy; it was a coin');
  // 2d · the coin, and the ruler the test will use
  const iff = T('if', 0, 'p0205'), toss = T('toss'), news = T('news'), coin2 = T('coin', 0, 'p0206'), often = T('often'), test = T('test');
  k('ruler', 'in', 0, 1);
  go('verdict', 'at.x', iff - .5, iff + .7, 800, -1700, 'eio'); go('verdict', 'in', iff + .6, iff + .8, 1, 0);
 
  go('ruler', 'coin', iff + .3, iff + 1.7, 0, 1, 'linear'); const just = T('just', 0, 'p0205'); go('ruler', 'label', just - .2, just + .3, 0, 1); const rnd = T('randomness'); go('ruler', 'walk', rnd - .1, T('market', 0, 'p0205') + .3, 0, 1, 'linear'); go('ruler', 'walkOut', T('daily', 0, 'p0205') + .4, just - .4, 0, 1);
  go('ruler', 'toss', just - .35, just + 1.4, 0, 1, 'linear');
  go('ruler', 'ruler', just + 1.6, just + 2.8, 0, 1, 'linear');
  k('ruler', 'slips', 0, 0); k('ruler', 'slips', coin2 - .1, 0); k('ruler', 'slips', often - .2, 4, 'linear');
  k('ruler', 'drop', 0, 0); k('ruler', 'drop', often + .2, 0); k('ruler', 'drop', test + 1.3, 4, 'linear');
  X.beat(iff, ['ruler'], 'maybe prices are a coin toss: a coin makes strict predictions, and real days can test them');
  // down beside the coin for its toss, then back above the desk for the rule
  k('camera', 'view', iff - .5, [800, 454, 1.035]); k('camera', 'view', iff + .9, [372, 500, 1.3, 58, -6], 'eio'); k('camera', 'view', just - .6, [372, 490, 1.36, 52, -8], 'linear'); k('camera', 'view', just + .4, [372, 436, .98, 40, -9, 24, 165], 'eio'); k('camera', 'view', just + 1.35, [372, 446, 1.02, 41, -9, 24, 130], 'linear'); k('camera', 'view', just + 2.9, [978, 450, .9], 'eio'); k('camera', 'view', L, [978, 452, .915], 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 440, 940);
  X.light(.9, 800, 450, 960); X.light(spotted - .4, 1000, 540, 620, 1.1); X.light(buy - .9, 800, 450, 960, 1.0);
  X.light(iff - .4, 372, 450, 640); X.light(just + 1.6, 978, 450, 1080, 1.4);
  return { key: `the-coin@${style || 'desk'}`, graph: X.done('v4 SC 02 staged by hand after the creator\'s reference sheet 2 (scripts/sff3d/takes/02-the-coin.mjs).') };
}
