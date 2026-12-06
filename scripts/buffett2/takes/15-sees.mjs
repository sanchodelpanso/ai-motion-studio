// SC 15 · sees: See's shop, full screen, 1972; the price, $25M, against what is inside on a
// balance, $8M on paper; the frame: the mill keeps every dollar, See's hands them to its owner; chocolates again, then the
// owner's tray filling: $2 billion+.
import { take } from '../../sff3d/kit.mjs';
import { MUNGER_END, MUNGER_CAM } from './14-munger.mjs';
export const BOARD = 'buffett-legal-loophole';
export const SEES_CAM = [1030, 428, 1.14];
const SPEED = 380;

export function build(style = 'collage') {
  const X = take(BOARD, 'sees', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still on the footage and the shop; a slow push on the balance; close on the frame.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's5', type: 's5', about: 'Scene 14 as it ended, under the footage.', at: { x: 800, y: 450 } });
  X.node({ id: 's6', type: 's6', about: 'See\'s: the shop, the balance, the frame (scripts/buffett2/parts/s6.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(MUNGER_END)) { k('s5', ch, 0, v); if (ch !== 'gOut' && ch !== 'cigarOut') { k('s5', ch, .05, v); k('s5', ch, .06, 0, 'linear'); } }
  // in 1972 they tested it on See's: the shop, full screen, from the first word (the chocolates' 2.6 s flash is gone: no
  // sequence under three seconds; the shop, the balance and the shelves each hold three or more)
  const b0 = T('paying') - .2, r2 = T('grow') + .35, r3 = T('two') - .1;   /* (the chart holds 3.3 s: back on "two") */
  k('s6', 'shop', 0, 1); go('s6', 'push', 0, b0 + .4, 0, 1, 'linear');
  go('s6', 'year', .15, .45, 0, 1, 'linear'); go('s6', 'cal', T('candies') + .05, T('candies') + .4, 0, 1, 'linear');
  X.beat(0, ['s6'], "See's Candies, 1972");
  // paying $25 million, three times what it was worth on paper: the balance; the price lands in its pan and sinks
  go('s6', 'shopOut', b0, b0 + .5, 0, 1, 'eio'); go('s6', 'bal', b0, b0 + .5, 0, 1, 'linear');
  go('s6', 'fig', T('twenty-five') - .1, T('twenty-five') + .3, 0, 1, 'linear');
  go('s6', 'fly', T('twenty-five') + .2, T('million') + .35, 0, 1, 'eio'); go('s6', 'lblL', T('million') + .1, T('million') + .45, 0, 1, 'linear');
  go('s6', 'tilt', T('three') - .05, T('worth') + .3, 0, 1, 'eio');
  go('s6', 'lblR', T('worth') - .1, T('worth') + .25, 0, 1, 'linear'); go('s6', 'paper', T('paper') - .25, T('paper') + .15, 0, 1, 'linear');
  X.beat(b0, ['s6'], 'the price, three times what is inside: $25M against $8M on paper');
  // unlike the mill: the frame; the mill keeps every dollar; See's needed almost no cash: its dollars go to the owner
  const d0 = T('unlike') - .15;   // ($8M ON PAPER holds through "on paper"; the diagram rides in on its panel)
  go('s6', 'navy', d0, d0 + .35, 0, 1, 'linear'); k('s6', 'balOut', d0 + .35, 0); k('s6', 'balOut', d0 + .37, 1, 'linear');
  go('s6', 'earn', d0 + .1, d0 + .35, 0, 1, 'linear'); go('s6', 'track', d0 + .15, T('mill') + .1, 0, 1, 'linear'); go('s6', 'one', d0 + .2, d0 + .45, 0, 1, 'linear');
  go('s6', 'dash', d0 + .25, d0 + .5, 0, 1, 'linear'); go('s6', 'two', d0 + .3, d0 + .55, 0, 1, 'linear'); go('s6', 'tray', d0 + .3, d0 + .6, 0, 1, 'linear');
  // (See's is in the frame from "unlike": the mill's turn there was a 1 s flash, under the three-second floor; way 1 stays
  // the road the mill took, empty)
  const sw = d0 + .45;
  go('s6', 'seesIn', d0 + .1, d0 + .5, 0, 1, 'linear');
  k('s6', 'flow2', 0, 0); k('s6', 'flow2', sw, 0); k('s6', 'flow2', L, SPEED * (L - sw), 'linear');
  X.beat(sw, ['s6'], "See's in the frame: its dollars go to the owner");
  // it just raised prices a little every year: a cut to the shelves, the price of a pound climbing a step a year while no
  // new money goes in; back on the frame for "two billion": the tray fills, $2 billion+
  k('s6', 'shelves', 0, 0); k('s6', 'shelves', r2 - .001, 0); k('s6', 'shelves', r2, 1); k('s6', 'shelvesOut', 0, 0); k('s6', 'shelvesOut', r3 - .001, 0); k('s6', 'shelvesOut', r3, 1);
  go('s6', 'dimS', r2, r2 + .4, 0, 1, 'linear'); go('s6', 'push2', r2, r3, 0, 1, 'linear'); go('s6', 'card', r2, r2 + .4, 0, 1, 'linear');
  go('s6', 'stairs', r2 + .35, T('every') + .1, 0, 1, 'linear'); go('s6', 'newm', r2 + .45, T('every') + .1, 0, 1, 'linear');   // (drawn by "every year": the finished chart holds a second before the cut back)
  X.beat(r2, ['s6'], "SEE'S · PRICE OF A POUND: $1.95 in 1972, a step a year; NEW MONEY PUT IN stays flat");
  go('s6', 'fill', sw + 1.2, L, 0, 1, 'linear'); go('s6', 'bn', T('two') - .05, T('two') + .35, 0, 1, 'linear');
  X.beat(r3, ['s6'], "the owner's tray fills: $2 billion+");
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', b0, [800, 450, 1.02], 'linear'); k('camera', 'view', b0 + .7, [810, 440, 1.02], 'eio'); k('camera', 'view', d0, [812, 438, 1.05], 'linear');
  k('camera', 'view', d0 + .5, [1025, 426, 1.1], 'eio'); k('camera', 'view', r2 - .01, [1025, 426, 1.12], 'linear'); k('camera', 'view', r2, [800, 450, 1]); k('camera', 'view', r3 - .01, [800, 450, 1]);
  k('camera', 'view', r3, [1025, 426, 1.11]); k('camera', 'view', L, SEES_CAM, 'linear');
  return { key: 'sees@collage', graph: X.done('Buffett recut SC 15 (scripts/buffett2/takes/15-sees.mjs).') };
}
