// SC 13 · black-hole: the mill on a navy panel, a weave room pinned over it; a dollar it earns and the two ways it can go:
// every dollar back into the business, up into the looms; $0 to the owner; CLOSED 1985; then the half quarter,
// 12.5¢, and what the grudge cost: $200 billion.
import { take } from '../../sff3d/kit.mjs';
export const BOARD = 'buffett-legal-loophole';
export const HOLE_CAM = [806, 446, 1.07];
/** the scene as it ends: the half quarter, 12.5¢, the arrow and $200 BILLION */
export const HOLE_END = { navy: 1, millIn: 1, shift: 1, clear: 1, half: 1, oval: 1, step: 1, arrow: 1, why: 1, figure: 1, count: 200, source: 1 };
const SPEED = 380, HOLD = 110;   // (where the first dollar waits: short of the fork)

export function build(style = 'collage') {
  const X = take(BOARD, 'black-hole', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; a push on the mill; still on the film; back for the figure.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1.06] } });
  X.node({ id: 's4', type: 's4', about: 'The mill, the two ways, CLOSED 1985, the grudge\'s cost (scripts/buffett2/parts/s4.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // that mill was a black hole: a hard cut to the mill on the navy panel; the weave room pinned over it
  k('s4', 'navy', 0, 1); k('s4', 'shift', 0, 0); go('s4', 'millIn', 0, .3, .4, 1, 'linear');
  go('s4', 'looms', T('black') - .1, T('black') + .3, 0, 1, 'linear'); go('s4', 'loomsTag', T('hole') + .05, T('hole') + .4, 0, 1, 'linear');
  X.beat(0, ['s4'], 'the mill on the navy panel; a weave room pinned over it');
  // every dollar it earned had to go straight back in: the mill steps left; the dollar; way 1
  go('s4', 'shift', T('every') - .25, T('dollar') + .35, 0, 1, 'linear');
  const tA = T('dollar') - .2, t0 = T('go') + .1, stop0 = T('owner') + .1, stop1 = stop0 + 1;
  k('s4', 'flow', 0, 0); k('s4', 'flow', tA, 0); k('s4', 'flow', tA + .5, HOLD, 'eout'); k('s4', 'flow', t0, HOLD);
  k('s4', 'flow', stop0, HOLD + SPEED * (stop0 - t0), 'linear'); k('s4', 'flow', stop1, HOLD + SPEED * (stop0 - t0) + SPEED / 2.4, 'eout');
  go('s4', 'earnings', T('earned') - .05, T('earned') + .35, 0, 1, 'linear');
  go('s4', 'track', T('go') - .15, T('straight') + .15, 0, 1, 'linear'); go('s4', 'one', T('straight') - .1, T('straight') + .3, 0, 1, 'linear');
  X.beat(T('every'), ['s4'], 'a dollar it earns: way 1, straight back into the business');
  // into new looms just to survive: the bills run up into the weave room (no film here: a 2 s flash reads as a glitch,
  // and half-the-trick has just shown the hall of looms)
  const r1 = T('leaving') - .12;
  // leaving zero for the owner: way 2, $0; CLOSED 1985
  go('s4', 'dash', r1 - .05, r1 + .3, 0, 1, 'linear'); go('s4', 'two', r1, r1 + .35, 0, 1, 'linear'); go('s4', 'tray', T('owner') - .3, T('owner') + .1, 0, 1, 'linear');
  go('s4', 'note', T('zero') - .05, T('zero') + .35, 0, 1, 'linear');
  X.beat(r1, ['s4'], 'way 2, to the owner, carries $0');
  const c0 = T('owner') - .15;
  go('s4', 'grey', c0, c0 + .6, 0, 1, 'linear');   /* (no CLOSED stamp: up a second and never said; the grey carries it) */ go('s4', 'dim', c0 + .1, c0 + .5, 0, 1, 'linear');
  X.beat(c0, ['s4'], 'the mill goes grey');
  // what the twelve-cent grudge cost: the half quarter, 12.5¢ … $200 billion
  const b0 = T('buffett') - .1;
  go('s4', 'clear', b0, b0 + .7, 0, 1, 'linear'); go('s4', 'half', b0 + .1, b0 + .55, 0, 1, 'linear'); go('s4', 'oval', T('twelve-cent') - .05, T('twelve-cent') + .35, 0, 1, 'linear');
  go('s4', 'step', T('grudge') - .3, T('grudge') + .25, 0, 1, 'linear'); go('s4', 'arrow', T('grudge') + .1, T('cost') + .25, 0, 1, 'linear'); go('s4', 'why', T('cost') - .1, T('two') + .1, 0, 1, 'linear');
  go('s4', 'figure', T('grudge') - .1, T('grudge') + .3, 0, 1, 'linear'); k('s4', 'count', 0, 0); k('s4', 'count', T('grudge') + .1, 0); k('s4', 'count', T('hundred') + .15, 200, 'eout');   // (up on "grudge", 200 by "hundred": three seconds on screen)
  go('s4', 'source', T('dollars') - .3, T('dollars') + .15, 0, 1, 'linear');
  X.beat(b0, ['s4'], 'the half quarter, 12.5¢, and what it cost: $200 billion');
  // the camera
  k('camera', 'view', 0, [800, 450, 1.06]); k('camera', 'view', T('every') - .25, [800, 454, 1.1], 'linear'); k('camera', 'view', T('dollar') + .45, [800, 450, 1], 'eio');
  k('camera', 'view', T('new'), [806, 448, 1.03], 'linear'); k('camera', 'view', r1, [770, 446, 1.04], 'eio');   // (a slow drift along the bills' way)
  k('camera', 'view', T('owner') - .35, [764, 447, 1.035], 'linear'); k('camera', 'view', T('owner') + .25, [806, 452, .98], 'eio'); k('camera', 'view', b0 + .6, [800, 450, 1], 'eio'); k('camera', 'view', E('dollars'), [806, 446, 1.045], 'linear'); k('camera', 'view', L, HOLE_CAM, 'eio');   // (wide enough for the owner's card at the right)
  return { key: 'black-hole@collage', graph: X.done('Buffett recut SC 13 (scripts/buffett2/takes/13-black-hole.mjs).') };
}
