// SC 19 · the-panic (Act 5): back to the 2017 meeting, full screen; the panic had already happened: the 2025 annual
// meeting, 3 MAY 2025, CEO · 1970 – 2025; then the navy panel: BRK.B falls 5.1% on three times the usual volume.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';

export function build(style = 'collage') {
  const X = take(BOARD, 'the-panic', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still on the footage; the push is inside the photograph; a lean in on the fall.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's13', type: 's13', about: 'The 2025 meeting; the fall (scripts/buffett2/parts/s13.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'The 2017 meeting.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // which brings us back: the 2017 meeting, full screen
  const a0 = T('the', 1) - .1;
  reel(X).shot(0, a0, 2, 1.0, { z0: .2, z1: .7, tag: true }).done();
  X.beat(0, ['reel'], 'back to the 2017 meeting');
  // the panic had already happened, nineteen months earlier: the 2025 meeting; he steps down as CEO
  k('s13', 'arena', 0, 0); k('s13', 'arena', a0 - .001, 0); k('s13', 'arena', a0, 1); go('s13', 'push', a0, T('the', 2) - .3, 0, 1, 'linear');
  go('s13', 'date', T('nineteen') - .1, T('nineteen') + .3, 0, 1, 'linear'); go('s13', 'age', T('buffett') - .1, T('buffett') + .3, 0, 1, 'linear');
  go('s13', 'ceo', T('stepping') - .1, T('stepping') + .35, 0, 1, 'linear');
  X.beat(a0, ['s13'], 'the 2025 annual meeting: 3 MAY 2025, AGE 94, CEO · 1970 – 2025');
  // the stock dropped 5% on triple the normal volume: the navy panel, the fall, the bars
  const n0 = T('the', 2) - .4;
  go('s13', 'navy', n0, n0 + .5, 0, 1, 'linear');
  go('s13', 'line', n0 + .4, T('dropped') - .05, 0, 1, 'linear'); go('s13', 'drop', T('dropped'), T('dropped') + .4, 0, 1, 'linear'); go('s13', 'pct', T('five') - .1, T('five') + .3, 0, 1, 'linear');
  go('s13', 'bars', T('on') - .3, T('triple') - .05, 0, 1, 'linear'); go('s13', 'triple', T('triple'), T('normal') + .2, 0, 1, 'linear');
  go('s13', 'ring', T('volume') - .1, T('volume') + .45, 0, 1, 'linear');
  X.beat(n0, ['s13'], 'BRK.B · 5 MAY 2025: the line falls, −5.1%; that Monday\'s bar three times the rest');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', a0, [800, 450, 1]); k('camera', 'view', n0, [800, 450, 1.02], 'linear'); k('camera', 'view', n0 + .5, [800, 452, 1], 'eio');
  k('camera', 'view', T('dropped') + .2, [860, 452, 1.07], 'eio'); k('camera', 'view', T('triple'), [860, 456, 1.07], 'linear'); k('camera', 'view', L, [830, 458, 1.03], 'eio');
  return { key: 'the-panic@collage', graph: X.done('Buffett recut SC 19 (scripts/buffett2/takes/19-the-panic.mjs).') };
}
