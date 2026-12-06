// SC 07 · paid-first (docs/buffett/plans/05-16-staging.md, round 4): the machine's second part, counted; National
// Indemnity full screen, 1967, $8,600,000; the drivers' premiums fly into the safe before any claim; one driver's
// thousand dollars, and the years before a crash, if it ever comes. Scene 6's frame is held (its bills still running)
// until the photograph covers it.
import { take } from '../../sff3d/kit.mjs';
import { take as take2d } from '../../sff/kit.mjs';
import { S6_CAM } from './06-sees.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S7_CAM = [800, 488, 1.06];
const SPEED = 380;

export function build(style = 'collage') {
  const X = take(BOARD, 'paid-first', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  // scene 6 as it ended: its frame, See's sending bills to the owner (the stream carries on, four bills back so it never runs dry)
  const S6 = take2d(BOARD, 'sees'), sw6 = S6.T('hands') - .1, F2 = SPEED * (S6.L - sw6) - 1000, F1 = SPEED * (S6.L - (S6.T('kept') - .3)), STOP1 = SPEED * (sw6 - (S6.T('kept') - .3));
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; a push to the counted parts, still on the photograph, back for the drivers, down to the years.', at: { x: 0, y: 0 }, params: { view: S6_CAM } });
  X.node({ id: 's6', type: 's6', about: "Scene 6 as it ended: the frame with See's, the tray full, part 1 and the businesses kept.", at: { x: 800, y: 450 } });
  X.node({ id: 's7', type: 's7', about: 'Everything of scene 7, by channels (scripts/buffett/parts/s7.js).', means: 'an insurer is paid first: premiums now, a claim, if ever, years later', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  const S6_END = { navy: 1, track: 1, dash: 1, one: 1, two: 1, tray: 1, fill: 1, earn: 1, mill: 1, millOut: 1, seesIn: 1, bn: 1, part: 1, kept: 4, shop: 1, shopOut: 1, bal: 1, balOut: 1, shelves: 1, shelvesOut: 1, stop1: STOP1, flow1: F1 };
  for (const [ch, v] of Object.entries(S6_END)) k('s6', ch, 0, v);
  k('s6', 'flow2', 0, F2); k('s6', 'flow2', 3.2, F2 + SPEED * 3.2, 'linear');
  // the second part, counted: disc 2, a question in it
  go('s7', 'part2', T('second') - .1, T('second') + .4, 0, 1, 'linear');
  X.beat(0, ['s7'], "disc 2 lands beside See's: the second part, a question for now");
  // 1967: National Indemnity full screen, the push to its sign; scene 6 goes once it is covered
  const n0 = T('nineteen') - .65;
  go('s7', 'ni', n0, n0 + .7, 0, 1, 'linear'); go('s7', 'push', n0 + .3, E('dollars') + .3, 0, 1, 'eio');
  k('s6', 'navy', n0 + .75, 1); k('s6', 'navy', n0 + .77, 0, 'linear');
  go('s7', 'year', T('sixty-seven') - .1, T('sixty-seven') + .3, 0, 1, 'linear'); go('s7', 'omaha', T('omaha') - .1, T('omaha') + .3, 0, 1, 'linear');
  go('s7', 'plate', T('national') - .1, T('national') + .35, 0, 1, 'linear'); go('s7', 'fig', T('eight') - .1, T('eight') + .35, 0, 1, 'linear');
  X.beat(n0, ['s7'], 'National Indemnity, Omaha, 1967: $8,600,000');
  // paid first: a cream sheet; the safe; the drivers land, their premiums fly in at once (shown, then named)
  const p0 = T('an', 0) - .55, f0 = T('paid') + .25;
  go('s7', 'paper', p0, p0 + .65, 0, 1, 'linear'); go('s7', 'safe', T('insurer', 1) - .1, T('insurer', 1) + .35, 0, 1, 'linear'); go('s7', 'dial', T('insurer', 1), T('first') + .2, 0, 2, 'eio');
  go('s7', 'crowd', T('paid') - .3, T('first') + .3, 0, 1, 'linear');
  k('s7', 'flow', 0, 0); k('s7', 'flow', f0, 0); k('s7', 'flow', L, L - f0, 'linear');
  go('s7', 'arrows', T('thousands') - .2, T('drivers') + .4, 0, 1, 'linear'); go('s7', 'many', T('thousands') - .15, T('drivers') + .3, 0, 1, 'linear'); go('s7', 'today', T('today') - .1, T('today') + .3, 0, 1, 'linear');
  X.beat(p0, ['s7'], 'the safe, the drivers, their premiums flying in: TODAY');
  // one driver: the rest fade, the stream stops; his thousand dollars goes in at once
  const o0 = T('one') - .2;
  k('s7', 'stopAt', 0, 1e9); k('s7', 'stopAt', o0, 1e9); k('s7', 'stopAt', o0 + .01, o0 - f0, 'linear');
  go('s7', 'one', o0, o0 + .6, 0, 1, 'linear'); go('s7', 'shift', T('this') - .35, T('january') + .45, 0, 1, 'linear'); go('s7', 'ring', T('driver'), T('driver') + .5, 0, 1, 'linear');
  go('s7', 'pay', T('pays') - .05, E('dollars', 1) + .2, 0, 1, 'linear');
  X.beat(o0, ['s7'], 'one driver, ringed; his $1,000 into the safe');
  // the years: from JAN 2026; the crash, if it comes, far along; the gap in amber
  go('s7', 'strip', T('january') - .15, T('comes') + .3, 0, 1, 'eio');
  go('s7', 'crash', T('years') - .15, T('years') + .3, 0, 1, 'linear'); go('s7', 'gap', T('away'), L - .05, 0, 1, 'linear');
  X.beat(T('january') - .15, ['s7'], 'JAN 2026 … a crash, if ever, in 2029; the gap between in amber');
  // the camera
  k('camera', 'view', 0, S6_CAM); k('camera', 'view', .9, [600, 360, 1.2], 'eio'); k('camera', 'view', n0, [596, 358, 1.23], 'linear'); k('camera', 'view', n0 + .7, [800, 450, 1], 'eio');
  k('camera', 'view', p0, [800, 450, 1], 'linear'); k('camera', 'view', p0 + .7, [800, 446, 1.02], 'eio'); k('camera', 'view', o0, [800, 446, 1.04], 'linear'); k('camera', 'view', T('this'), [812, 440, 1.06], 'linear'); k('camera', 'view', T('january') + .6, [800, 466, 1], 'eio');
  k('camera', 'view', T('crash'), [800, 474, 1.025], 'linear'); k('camera', 'view', L, S7_CAM, 'eio');
  return { key: 'paid-first@collage', graph: X.done('Buffett SC 07 staged by hand (scripts/buffett/takes/07-paid-first.mjs), round 4.') };
}
/** Scene 7 as it ends (scene 8 holds it while the gap rises into the tank). */
export function s7End() {
  const X = take2d(BOARD, 'paid-first'), f0 = X.T('paid') + .25, o0 = X.T('one') - .2;
  return { part2: 1, ni: 1, push: 1, year: 1, omaha: 1, plate: 1, fig: 1, paper: 1, crowd: 1, arrows: 1, flow: X.L - f0, stopAt: o0 - f0, safe: 1, dial: 2, today: 1, shift: 1, one: 1, ring: 1, pay: 1, strip: 1, crash: 1, gap: 1 };
}
