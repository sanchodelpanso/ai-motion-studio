// SC 01 · myth (the recut's cold open, docs/buffett2/plan.md): one-second flashes of the real man, full screen; a wall of
// tickers rushes at the camera on "picking good stocks"; black on "He didn't."; then the graph-paper card: Berkshire's
// line goes up and off the top, the same stocks with his own money crawls along the bottom.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';
export const MYTH_CAM = [800, 430, 1.04];

export function build(style = 'collage') {
  const X = take(BOARD, 'myth', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still while the footage fills the frame; a slow push on the card.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'v2', type: 'v2', about: 'The myth card: two lines from one start (scripts/buffett2/parts/v2.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'The real man in one-second flashes, full screen; the ticker wall; black.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // the real man, a flash a word: Omaha 1985, his portrait, the 2000 meeting, 2017, CNBC 2010, the trading floor
  const r = reel(X);
  r.shot(0, T('story'), 1, 1.2, { z0: 0, z1: .5 });
  r.shot(T('story'), T('everyone'), 5, 0, { z0: .2, z1: .8 });
  r.shot(T('everyone'), T('warren'), 4, 2.0, { z0: .3, z1: .6 });
  r.shot(T('warren'), T('one'), 2, 4.2, { z0: .5, z1: .8 });
  r.shot(T('one'), T('richest'), 3, .4, { z0: .2, z1: .5 });
  r.shot(T('richest'), T('just'), 16, .2, { z0: 0, z1: .6 });
  r.done();
  X.beat(0, ['reel'], 'the real man, a flash a word');
  // picking good stocks: the ticker wall rushes at the camera; He didn't: black
  k('reel', 'tick', 0, 0); k('reel', 'tick', T('just') - .001, 0); k('reel', 'tick', T('just'), .13); k('reel', 'tick', T('he') - .02, 1, 'ein'); k('reel', 'tick', T('he'), 0);
  k('reel', 'black', 0, 0); k('reel', 'black', T('he') - .02, 0); k('reel', 'black', T('he'), 1); k('reel', 'black', T('even') - .2, 1); k('reel', 'black', T('even') - .18, 0);
  X.beat(T('just'), ['reel'], 'picking good stocks: a wall of tickers rushes in');
  X.beat(T('he'), ['reel'], 'He didn\'t. Black.');
  // the card: Berkshire goes off the top; the same stocks with his own money crawl along the bottom
  const c0 = T('even') - .2;
  go('v2', 'myth', c0, c0 + .45, 0, 1, 'eout');
  go('v2', 'mB', T('even'), T('he\'d') + .3, 0, 1, 'ein'); go('v2', 'mTagB', T('picked') - .1, T('picked') + .35, 0, 1, 'linear');
  go('v2', 'mA', T('exact'), T('money') + .3, 0, 1, 'linear'); go('v2', 'mTagA', T('using'), T('using') + .45, 0, 1, 'linear');
  X.beat(c0, ['v2'], 'the card: Berkshire off the top, the same stocks with his own money far below');
  // the camera: still on the footage; on the card a push to the gap between the lines
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', c0, [800, 450, 1]); k('camera', 'view', c0 + .5, [800, 440, 1.0], 'eio');
  k('camera', 'view', T('using'), [840, 470, 1.05], 'eio'); k('camera', 'view', T('never'), [860, 430, 1.07], 'eio'); k('camera', 'view', L, MYTH_CAM, 'eio');
  return { key: 'myth@collage', graph: X.done('Buffett recut SC 01 (scripts/buffett2/takes/01-myth.mjs).') };
}
