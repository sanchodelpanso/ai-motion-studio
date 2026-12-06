// SC 05 · munger (docs/buffett/plans/05-16-staging.md, round 4): scene 4's figure covered by a fresh navy panel; the cigar
// butt struck out; Munger at the 2017 meeting full screen, named after he is seen; Graham's rule turned around; the two
// cards, one at a time.
import { take } from '../../sff3d/kit.mjs';
import { S4_END, S4_CAM } from './04-the-mill-eats.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
/** Scene 5 as it ends: the two cards, the left one dimmed. */
export const S5_END = { navy: 2, cigarOut: 1, gOut: 1, left: 1, step: 1, price: 1, right: 1, sees: 1, dimL: 1 };
export const S5_CAM = [800, 452, 1.03];

export function build(style = 'collage') {
  const X = take(BOARD, 'munger', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; still while Munger fills the screen; a slow push on the two cards.', at: { x: 0, y: 0 }, params: { view: S4_CAM } });
  X.node({ id: 's4', type: 's4', about: 'Scene 4 as it ended, until the new navy panel covers it.', at: { x: 800, y: 450 } });
  X.node({ id: 's5', type: 's5', about: 'Everything of scene 5, by channels (scripts/buffett/parts/s5.js).', means: 'Munger turned Graham around: wonderful businesses at a fair price, not cheap dying ones', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S4_END)) k('s4', ch, 0, v);
  k('s4', 'figure', .7, 1); k('s4', 'figure', .72, 0, 'linear'); k('s4', 'half', .7, 1); k('s4', 'half', .72, 0, 'linear'); k('s4', 'oval', .7, 1); k('s4', 'oval', .72, 0, 'linear'); k('s4', 'arrow', .7, 1); k('s4', 'arrow', .72, 0, 'linear'); k('s4', 'why', .7, 1); k('s4', 'why', .72, 0, 'linear'); k('s4', 'source', .7, 1); k('s4', 'source', .72, 0, 'linear');
  // a fresh navy panel over the figure; the cigar butt lands on it and is struck out
  go('s5', 'cigar', T('cigar') - .45, T('cigar') - .05, 0, 1, 'linear'); go('s5', 'strike', T('butts') + .05, T('butts') + .5, 0, 1, 'linear');
  X.beat(0, ['s5'], 'a fresh navy panel; the cigar butt, struck out');
  // Munger at the 2017 meeting, full screen; Omaha; named
  const f0 = T('lawyer') - .35;
  go('s5', 'ft', f0, f0 + .5, 0, 1, 'linear'); go('s5', 'play', f0, T('rule') + 1.2, 0, T('rule') + 1.2 - f0, 'linear'); go('s5', 'push', f0, T('rule'), 0, 1, 'linear');
  k('s5', 'cigarOut', f0 + .5, 0); k('s5', 'cigarOut', f0 + .52, 1, 'linear'); k('s4', 'navy', f0 + .5, 1); k('s4', 'navy', f0 + .52, 0, 'linear');
  k('s5', 'navy', 0, 0); k('s5', 'navy', .7, 1, 'linear'); k('s5', 'navy', f0 + .6, 1); k('s5', 'navy', f0 + 1, 2, 'linear');   // (scene 4 gone under the footage; the panel slides away; one set of keys a channel)
  go('s5', 'omaha', T('town') - .1, T('town') + .35, 0, 1, 'linear');
  go('s5', 'low', T('charlie') - .4, T('charlie'), 0, 1, 'linear'); go('s5', 'plate', T('charlie') - .05, T('munger', 0) + .3, 0, 1, 'linear');
  X.beat(f0, ['s5'], 'Munger at the 2017 meeting, full screen; named');
  // his rule turns Graham's around: the footage a print at the right, Graham at the left, the card turning over
  go('s5', 'go', T('rule') - .2, T('turns') + .2, 0, 1, 'eio');
  go('s5', 'graham', T("gray-um's") - .35, T("gray-um's") + .05, 0, 1, 'linear'); go('s5', 'card', T("gray-um's") - .1, T("gray-um's") + .3, 0, 1, 'linear');
  go('s5', 'arrow', T('around') - .3, T('around') + .2, 0, 1, 'linear'); go('s5', 'flip', T('around') - .15, T('around') + .45, 0, 1, 'eio');
  X.beat(T('rule'), ['s5'], "Graham's rule turned around: CHEAP FIRST to QUALITY FIRST");
  // the two cards, one at a time
  go('s5', 'gOut', T('stop') - .3, T('stop') + .3, 0, 1, 'eio'); go('s5', 'left', T('stop') - .1, T('stop') + .35, 0, 1, 'linear'); go('s5', 'price', T('cheap') - .05, T('cheap') + .35, 0, 1, 'linear');
  X.beat(T('stop'), ['s5'], 'CHEAP & DYING: the grey mill at $7.50');
  go('s5', 'step', T('wonderful') - .45, T('wonderful') + .1, 0, 1, 'eio'); go('s5', 'right', T('wonderful') - .2, T('wonderful') + .25, 0, 1, 'linear'); go('s5', 'dimL', T('wonderful'), T('wonderful') + .5, 0, 1, 'linear'); go('s5', 'sees', T('fair') - .1, T('fair') + .3, 0, 1, 'linear');
  X.beat(T('wonderful'), ['s5'], 'WONDERFUL & FAIRLY PRICED: the Coca-Cola bottle, See\'s');
  // the camera
  k('camera', 'view', 0, S4_CAM); k('camera', 'view', .7, [800, 450, 1.02], 'eio'); k('camera', 'view', f0, [800, 450, 1.04], 'linear'); k('camera', 'view', f0 + .5, [800, 450, 1], 'eio');
  k('camera', 'view', T('rule'), [800, 450, 1], 'linear'); k('camera', 'view', T('stop') + .4, [800, 456, 1], 'eio'); k('camera', 'view', L, S5_CAM, 'linear');
  return { key: 'munger@collage', graph: X.done('Buffett SC 05 staged by hand (scripts/buffett/takes/05-munger.mjs), round 4.') };
}
