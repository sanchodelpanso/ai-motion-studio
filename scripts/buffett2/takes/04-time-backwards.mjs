// SC 04 · time-backwards: rush-hour traffic, full screen (two cuts of it); on "Insurance" a 1950s crash test; on "flips
// time backwards" a white flash and the crash runs in reverse.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';

export function build(style = 'collage') {
  const X = take(BOARD, 'time-backwards', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Still: the footage fills the frame.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'reel', type: 'reel', about: 'Traffic, then the crash test, forward and back.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  const i0 = T('insurance') - .3,   // (the crash holds three seconds)
    fl = T('flips') - .05, back = .75;
  const r = reel(X);
  r.shot(0, i0, 6, 0, { z0: .1, z1: .6 });   // (one traffic shot: the jump cut made two under three seconds)
  // the crash: forward to the impact, then backwards from it
  r.shot(i0, fl, 7, 1.95 - (fl - i0), { z0: 0, z1: .25 });
  r.shot(fl, L, 7, 1.95, { rate: -back, z0: .25, z1: .5 });
  r.done();
  k('reel', 'flash', 0, 0); k('reel', 'flash', fl - .001, 0); k('reel', 'flash', fl, .85); k('reel', 'flash', fl + .22, 0, 'eout');
  X.beat(0, ['reel'], 'most businesses: traffic, money spent first');
  X.beat(i0, ['reel'], 'insurance: the crash comes later');
  X.beat(fl, ['reel'], 'flips time backwards: the crash runs in reverse');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 450, 1]);
  return { key: 'time-backwards@collage', graph: X.done('Buffett recut SC 04 (scripts/buffett2/takes/04-time-backwards.mjs).') };
}
