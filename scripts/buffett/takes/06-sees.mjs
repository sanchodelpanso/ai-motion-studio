// SC 06 · sees (docs/buffett/plans/05-16-staging.md, round 4): See's in 1972 full screen; the price against what is inside
// on scene 2's balance; the price of a pound over the shelves; the frame: the mill keeps every dollar, See's hands them to
// its owner; the first part of the machine.
import { take } from '../../sff3d/kit.mjs';
import { S5_END, S5_CAM } from './05-munger.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
const SPEED = 380;   // the bills, page px a second
export const S6_CAM = [800, 452, 1.025];

export function build(style = 'collage') {
  const X = take(BOARD, 'sees', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; still on the full-screen photographs; a slow push on the balance, the card and the frame.', at: { x: 0, y: 0 }, params: { view: S5_CAM } });
  X.node({ id: 's5', type: 's5', about: 'Scene 5 as it ended, until the shop covers it.', at: { x: 800, y: 450 } });
  X.node({ id: 's6', type: 's6', about: 'Everything of scene 6, by channels (scripts/buffett/parts/s6.js).', means: "See's: dear at the price, but it hands its owner nearly every dollar; part one of the machine", at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S5_END)) k('s5', ch, 0, v);
  for (const ch of ['left', 'right', 'price', 'sees', 'dimL']) { k('s5', ch, .7, ch === 'dimL' ? 1 : 1); k('s5', ch, .72, 0, 'linear'); }
  // 1972: the shop full screen, slid over scene 5's cards; the price
  go('s6', 'shop', 0, .7, 0, 1, 'linear'); go('s6', 'push', 0, T('that', 0), 0, 1, 'linear');
  go('s6', 'year', T('seventy-two') - .1, T('seventy-two') + .35, 0, 1, 'linear'); go('s6', 'cal', T('california') - .05, T('california') + .35, 0, 1, 'linear');
  go('s6', 'fig', T('twenty-five') - .1, T('twenty-five') + .35, 0, 1, 'linear');
  X.beat(0, ['s6'], "See's Candies, 1972, $25 million: the shop full screen");
  // three times what is inside: the shop slides out, the balance in; the figure flies to the price pan; it sinks; Graham; TOO DEAR
  const b0 = T('that', 0) - .2;
  go('s6', 'shopOut', b0, b0 + .6, 0, 1, 'eio'); go('s6', 'bal', b0, b0 + .6, 0, 1, 'linear');
  go('s6', 'fly', b0 + .2, b0 + .9, 0, 1, 'eio'); go('s6', 'lblL', b0 + .5, b0 + .85, 0, 1, 'linear');
  go('s6', 'tilt', T('three') - .1, T('times') + .3, 0, 1, 'eio');
  go('s6', 'lblR', T('shops') - .1, T('shops') + .25, 0, 1, 'linear'); go('s6', 'paper', T('paper') - .25, T('paper') + .15, 0, 1, 'linear');
  go('s6', 'graham', T("graham") - .4, T("graham"), 0, 1, 'linear'); go('s6', 'stamp', T('never') - .05, T('never') + .4, 0, 1, 'linear');
  X.beat(b0, ['s6'], 'the price three times what is inside; Graham: TOO DEAR');
  // people love the chocolate: the shelves full screen; the price of a pound steps up every year; no new money put in
  const c0 = T('but', 0) - .3;
  go('s6', 'shelves', c0, c0 + .6, 0, 1, 'linear'); k('s6', 'balOut', c0 + .6, 0); k('s6', 'balOut', c0 + .62, 1, 'linear'); go('s6', 'push2', c0, T('now') , 0, 1, 'linear');
  go('s6', 'dimS', T('so', 0) - .3, T('so', 0) + .2, 0, 1, 'linear'); go('s6', 'card', T('so', 0) - .25, T('so', 0) + .2, 0, 1, 'linear');
  go('s6', 'stairs', T('raise') - .1, T('year') + .4, 0, 1, 'linear'); go('s6', 'newm', T('almost') - .1, T('money') + .3, 0, 1, 'linear');
  X.beat(c0, ['s6'], "the shelves; a pound of See's a step dearer every year, no new money put in");
  // the frame: the navy panel; the two ways; the mill keeps every dollar
  const d0 = T('now') - .3;
  go('s6', 'navy', d0, d0 + .6, 0, 1, 'linear'); k('s6', 'shelvesOut', d0 + .6, 0); k('s6', 'shelvesOut', d0 + .62, 1, 'linear');
  go('s6', 'track', T('two', 0) - .1, T('ways') + .2, 0, 1, 'linear'); go('s6', 'one', T('ways') - .1, T('ways') + .25, 0, 1, 'linear'); go('s6', 'dash', T('go') - .2, T('go') + .2, 0, 1, 'linear'); go('s6', 'two', T('go') - .1, T('go') + .25, 0, 1, 'linear');
  go('s6', 'tray', T('go'), T('go') + .35, 0, 1, 'linear'); go('s6', 'earn', T('two', 0), T('two', 0) + .35, 0, 1, 'linear');
  go('s6', 'mill', T('mill') - .3, T('mill') + .1, 0, 1, 'linear');
  const f1 = T('kept') - .3, sw = T('hands') - .1;
  k('s6', 'flow1', 0, 0); k('s6', 'flow1', f1, 0); k('s6', 'flow1', L, SPEED * (L - f1), 'linear'); k('s6', 'stop1', 0, 1e9); k('s6', 'stop1', sw, 1e9); k('s6', 'stop1', sw + .01, SPEED * (sw - f1), 'linear');
  X.beat(T('mill'), ['s6'], 'the mill keeps every dollar: they all go up way 1');
  // See's takes its place; the dollars go to the owner; the tray fills; $2 billion+
  go('s6', 'millOut', sw - .3, sw + .3, 0, 1, 'eio'); go('s6', 'seesIn', sw - .2, sw + .35, 0, 1, 'linear');
  k('s6', 'flow2', 0, 0); k('s6', 'flow2', sw, 0); k('s6', 'flow2', L, SPEED * (L - sw), 'linear');
  go('s6', 'fill', sw + 1.4, L, 0, 1, 'linear'); go('s6', 'bn', T('billion') - .3, T('billion') + .1, 0, 1, 'linear');
  X.beat(sw, ['s6'], "See's in the frame: the dollars go to the owner; $2 billion+");
  // the machine's first part; the businesses kept since, one card at a time
  go('s6', 'part', T('first') - .1, T('first') + .35, 0, 1, 'linear');
  k('s6', 'kept', 0, 0); k('s6', 'kept', T('businesses') - .1, 0); k('s6', 'kept', T('forever') + .4, 4, 'linear');
  X.beat(T('first'), ['s6'], 'part 1, counted; the businesses kept since');
  // the camera
  k('camera', 'view', 0, S5_CAM); k('camera', 'view', .7, [800, 450, 1], 'eio'); k('camera', 'view', b0, [800, 450, 1], 'linear'); k('camera', 'view', b0 + .8, [810, 440, 1.02], 'eio'); k('camera', 'view', c0, [812, 438, 1.04], 'linear');
  k('camera', 'view', c0 + .6, [800, 450, 1], 'eio'); k('camera', 'view', d0, [800, 452, 1.03], 'linear'); k('camera', 'view', d0 + .6, [990, 452, 1.12], 'eio'); k('camera', 'view', T('first') - .4, [1000, 450, 1.14], 'linear'); k('camera', 'view', T('first') + .6, [800, 450, 1], 'eio'); k('camera', 'view', L, S6_CAM, 'linear');   // (close on the frame while it is the subject; back for the businesses kept)
  return { key: 'sees@collage', graph: X.done('Buffett SC 06 staged by hand (scripts/buffett/takes/06-sees.mjs), round 4.') };
}

