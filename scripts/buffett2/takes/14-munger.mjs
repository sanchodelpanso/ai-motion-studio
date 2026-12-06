// SC 14 · munger: a hard cut to Charlie Munger at the 2017 meeting, full screen, named; the cigar butt (cheap, dying)
// struck out; then the two cards one at a time: CHEAP & DYING, and WONDERFUL & FAIRLY PRICED.
import { take } from '../../sff3d/kit.mjs';
import { HOLE_END } from './13-black-hole.mjs';
export const BOARD = 'buffett-legal-loophole';
export const MUNGER_END = { navy: 1, cigarOut: 1, gOut: 1, left: 1, step: 1, price: 1, right: 1, sees: 1, dimL: 1 };
export const MUNGER_CAM = [800, 452, 1.03];

export function build(style = 'collage') {
  const X = take(BOARD, 'munger', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still while Munger fills the screen; a push on the cigar butt; a slow push on the two cards.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's4', type: 's4', about: 'Scene 13 as it ended, under the footage.', at: { x: 800, y: 450 } });
  X.node({ id: 's5', type: 's5', about: 'Munger, the cigar butt, the two cards (scripts/buffett2/parts/s5.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(HOLE_END)) { k('s4', ch, 0, v); k('s4', ch, .05, v); k('s4', ch, .06, 0, 'linear'); }
  // his partner Charlie Munger: full screen from the first frame, named
  const f1 = T('buying') - .25;
  k('s5', 'navy', 0, 1); k('s5', 'ft', 0, 1); go('s5', 'play', 0, f1, 0, f1, 'linear'); go('s5', 'push', 0, f1, 0, 1, 'linear');
  go('s5', 'low', T('charlie') - .4, T('charlie'), 0, 1, 'linear'); go('s5', 'plate', T('charlie') - .05, T('munger') + .3, 0, 1, 'linear');
  X.beat(0, ['s5'], 'Charlie Munger at the 2017 meeting, full screen; named');
  // out of buying cheap dying companies: a hard cut to the cigar butt on the navy panel, struck out
  k('s5', 'gOut', f1 - .001, 0); k('s5', 'gOut', f1, 1);
  k('s5', 'tt', 0, 0); k('s5', 'tt', L, L, 'linear');
  go('s5', 'cigar', f1, f1 + .35, 0, 1, 'linear'); go('s5', 'coins', f1 + .3, T('dying') - .1, 0, 1, 'linear'); go('s5', 'strike', T('dying') - .05, T('companies') + .2, 0, 1, 'linear');
  X.beat(f1, ['s5'], 'cheap, dying companies: the cigar butt, struck out');
  // stop hunting for bargains: CHEAP & DYING, $7.50
  const c0 = T('stop') - .2;
  go('s5', 'cigarOut', c0 - .1, c0 + .45, 0, 1, 'linear');
  go('s5', 'left', c0, c0 + .4, 0, 1, 'linear'); go('s5', 'price', T('bargains') - .05, T('bargains') + .3, 0, 1, 'linear');
  X.beat(c0, ['s5'], 'CHEAP & DYING: the grey mill at $7.50');
  // buy wonderful businesses at a fair price: a rule down the middle, WONDERFUL & FAIRLY PRICED lands
  go('s5', 'step', T('buy') - .45, T('buy') + .05, 0, 1, 'eio'); go('s5', 'right', T('buy') - .2, T('wonderful') + .1, 0, 1, 'linear'); go('s5', 'dimL', T('wonderful'), T('wonderful') + .45, 0, 1, 'linear');
  go('s5', 'sees', T('fair') - .1, T('fair') + .3, 0, 1, 'linear');
  X.beat(T('buy'), ['s5'], 'WONDERFUL & FAIRLY PRICED: the Coca-Cola bottle, See\'s');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', f1 - .01, [800, 450, 1]); k('camera', 'view', f1, [800, 452, 1.0]); k('camera', 'view', c0, [790, 452, 1.07], 'linear');
  k('camera', 'view', c0 + .6, [450, 470, 1.22], 'eio'); k('camera', 'view', T('buy') - .45, [460, 470, 1.23], 'linear'); k('camera', 'view', T('buy') + .3, [800, 452, 1.0], 'eio'); k('camera', 'view', L, MUNGER_CAM, 'linear');
  return { key: 'munger@collage', graph: X.done('Buffett recut SC 14 (scripts/buffett2/takes/14-munger.mjs).') };
}
