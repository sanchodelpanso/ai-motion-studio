// SC 04 · the-mill-eats (docs/buffett/plans/01-04-pilot.md, scene 4, round 3): a dollar a business earns can go two ways,
// back into itself or to its owner (the frame later chapters return to); the mill eats every dollar it earns; the
// owner gets nothing for twenty years; CLOSED 1985; what the twelve-and-a-half-cent grudge cost, $200 billion. Scene 3's
// frame and slip are held (node s3, at its end) until the navy panel covers them.
import { take } from '../../sff3d/kit.mjs';
import { S3_END, S3_CAM } from './03-an-eighth.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
/** Scene 4 as it ends: the navy panel, the half quarter, 12.5¢, the arrow and $200 BILLION (scene 5 holds it until its own panel covers it). */
export const S4_END = { navy: 1, millIn: 1, shift: 1, clear: 1, half: 1, oval: 1, step: 1, arrow: 1, why: 1, figure: 1, count: 200, source: 1 };
export const S4_CAM = [806, 446, 1.072];
const SPEED = 380;   // the bills, page px a second
const HOLD = 170;    // where the first dollar waits (S4_HOLD in the part)

export function build(style = 'collage') {
  const X = take(BOARD, 'the-mill-eats', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; the whole panel, a slow push on the loop, back for the twenty years, then the figure.', at: { x: 0, y: 0 }, params: { view: S3_CAM } });
  X.node({ id: 's3', type: 's3', about: 'Scene 3 as it ended: the 2010 interview full screen and his slip, until the navy panel covers them.', at: { x: 800, y: 450 } });
  X.node({ id: 's4', type: 's4', about: 'Everything of scene 4, by channels (scripts/buffett/parts/s4.js).', means: 'the mill ate its earnings; the owner got nothing; the grudge cost $200 billion', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S3_END)) k('s3', ch, 0, v);
  k('s3', 'frame', .95, 1); k('s3', 'frame', 1, 0, 'linear'); k('s3', 'slip', .95, 1); k('s3', 'slip', 1, 0, 'linear');
  // the navy panel; the mill lands in the middle and is the subject: a business that eats money
  go('s4', 'navy', .1, .75, 0, 1, 'linear'); go('s4', 'millIn', .38, .78, 0, 1, 'linear'); k('s4', 'shift', 0, 0);
  X.beat(.1, ['s4'], 'the mill in the middle of the navy panel');
  go('s4', 'looms', T('eats') - .1, T('eats') + .4, 0, 1, 'linear'); go('s4', 'loomsTag', T('money') + .1, T('money') + .5, 0, 1, 'linear');
  X.beat(T('eats'), ['s4'], 'a weave room pinned over the mill: LOOMS');
  // the frame the video comes back to: a dollar the business earns, and the two ways it can go
  go('s4', 'shift', T('a', 1) - .25, T('business', 1) + .4, 0, 1, 'linear');
  const tA = T('dollar') - .35, t0 = T('every') - .05, stop0 = T('eighty-five') + .1, stop1 = T('shuts') + .3;
  k('s4', 'flow', 0, 0); k('s4', 'flow', tA, 0); k('s4', 'flow', tA + .55, HOLD, 'eout'); k('s4', 'flow', t0, HOLD);
  go('s4', 'earnings', T('earns') - .05, T('earns') + .4, 0, 1, 'linear');
  X.beat(T('a', 1), ['s4'], 'the mill steps left; one dollar it earns comes out');
  go('s4', 'track', T('put') - .1, T('itself') + .15, 0, 1, 'linear'); go('s4', 'one', T('back') - .1, T('back') + .35, 0, 1, 'linear');
  X.beat(T('put'), ['s4'], 'way 1: back into the business');
  go('s4', 'dash', T('hand') - .2, T('hand') + .3, 0, 1, 'linear'); go('s4', 'two', T('hand') + .05, T('hand') + .5, 0, 1, 'linear'); go('s4', 'tray', T('owner') - .3, T('owner') + .2, 0, 1, 'linear');
  X.beat(T('hand'), ['s4'], 'way 2: to the owner');
  // the mill needs every dollar: they all go down way 1
  k('s4', 'flow', stop0, HOLD + SPEED * (stop0 - t0), 'linear'); k('s4', 'flow', stop1, HOLD + SPEED * (stop0 - t0) + SPEED * (stop1 - stop0) / 2.4, 'eout');
  X.beat(T('every'), ['s4'], 'every dollar goes back into the looms');
  go('s4', 'note', T('nothing') - .02, T('nothing') + .45, 0, 1, 'linear');
  X.beat(T('nothing'), ['s4'], 'way 2 carries nothing: $0');
  // twenty years
  go('s4', 'strip', T('he', 1) - .1, T('running') + .2, 0, 1, 'linear'); go('s4', 'mark', T('keeps'), T('eighty-five') + .25, 0, 1, 'linear');
  X.beat(T('he', 1), ['s4'], 'twenty years: 1965 to 1985');
  go('s4', 'stamp', T('shuts') - .02, T('shuts') + .45, 0, 1, 'linear'); go('s4', 'grey', T('shuts'), T('good') + .2, 0, 1, 'linear'); go('s4', 'dim', T('looms', 1) - .1, T('looms', 1) + .45, 0, 1, 'linear');
  X.beat(T('shuts'), ['s4'], 'CLOSED 1985: the mill goes grey, the looms dark');
  // what the grudge cost
  go('s4', 'clear', T('by') - .35, T('by') + .45, 0, 1, 'linear');
  go('s4', 'half', T('by') - .1, T('by') + .4, 0, 1, 'linear');   // (lands in the middle as the mill slides out: the frame is never empty)
  go('s4', 'oval', T('by') + .2, T('by') + .6, 0, 1, 'linear');
  go('s4', 'step', T('grudge') - .35, T('grudge') + .25, 0, 1, 'linear'); go('s4', 'arrow', T('grudge') + .15, T('cost') + .25, 0, 1, 'linear'); go('s4', 'why', T('cost') - .1, T('two', 1) + .1, 0, 1, 'linear');
  go('s4', 'figure', T('two', 1) - .15, T('two', 1) + .3, 0, 1, 'linear'); k('s4', 'count', 0, 0); k('s4', 'count', T('two', 1) - .1, 0); k('s4', 'count', T('hundred') + .3, 200, 'eout');
  go('s4', 'source', T('dollars') - .3, T('dollars') + .2, 0, 1, 'linear');
  X.beat(T('by'), ['s4'], 'the half quarter, 12.5 cents, and what it cost: $200 billion');
  // the camera
  k('camera', 'view', 0, S3_CAM); k('camera', 'view', 1, [800, 452, 1.04], 'eio'); k('camera', 'view', T('a', 1) - .25, [800, 456, 1.07], 'linear'); k('camera', 'view', T('business', 1) + .5, [800, 450, 1], 'eio');
  k('camera', 'view', T('owner', 1) + .4, [812, 446, 1.04], 'linear');
  k('camera', 'view', T('he', 1) + .7, [800, 452, 1], 'eio'); k('camera', 'view', T('good') + .3, [796, 456, 1.025], 'linear');
  k('camera', 'view', T('by') + .5, [800, 450, 1], 'eio'); k('camera', 'view', E('dollars') + .1, [806, 446, 1.045], 'linear'); k('camera', 'view', L, [806, 446, 1.072], 'eio');   // (a slow push through the hold: the number lands, nothing freezes)
  return { key: 'the-mill-eats@collage', graph: X.done('Buffett SC 04 staged by hand (scripts/buffett/takes/04-the-mill-eats.mjs), round 3: one dollar, two ways.') };
}
