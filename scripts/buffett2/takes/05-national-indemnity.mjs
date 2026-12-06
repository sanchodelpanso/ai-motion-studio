// SC 05 · national-indemnity: National Indemnity full screen, 1967, Omaha, $8,600,000; a cream sheet: the safe, the
// drivers, their premiums flying in, TODAY; "The car crash?" a hard cut to the crash test; back: one driver, his
// $1,000, the strip of years, the crash far along it.
import { take } from '../../sff3d/kit.mjs';
export const BOARD = 'buffett-legal-loophole';
export const NI_CAM = [800, 456, 1.06];

export function build(style = 'collage') {
  const X = take(BOARD, 'national-indemnity', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still on the photograph; back for the drivers; down to the years.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's7', type: 's7', about: 'National Indemnity, the drivers, the safe, the years (scripts/buffett2/parts/s7.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // 1967: National Indemnity full screen, the push to its sign; dated, placed, named, priced
  go('s7', 'ni', 0, .3, 0, 1, 'eout'); go('s7', 'push', .1, E('dollars') + .4, 0, 1, 'eio');
  go('s7', 'year', T('sixty-seven') - .1, T('sixty-seven') + .3, 0, 1, 'linear'); go('s7', 'omaha', T('omaha') - .1, T('omaha') + .3, 0, 1, 'linear');
  go('s7', 'plate', T('insurer') - .1, T('insurer') + .35, 0, 1, 'linear'); go('s7', 'fig', T('eight') - .1, T('eight') + .35, 0, 1, 'linear');
  X.beat(0, ['s7'], 'National Indemnity, Omaha, 1967: $8,600,000');
  // one quirk: a cream sheet; the safe; thousands of drivers, their premiums fly in: TODAY
  const p0 = T('quirk') - .3, f0 = T('hand') - .1;
  go('s7', 'paper', p0, p0 + .6, 0, 1, 'linear'); go('s7', 'safe', T('business') - .15, T('business') + .3, 0, 1, 'linear'); go('s7', 'dial', T('business'), T('drivers') + .2, 0, 2, 'eio');
  for (const ch of ['ni', 'push', 'year', 'omaha', 'plate', 'fig']) { k('s7', ch, p0 + .65, 1); k('s7', ch, p0 + .651, 0); }
  go('s7', 'crowd', T('quirk') + .1, T('drivers') + .2, 0, 1, 'linear'); go('s7', 'many', T('thousands') - .1, T('drivers') + .3, 0, 1, 'linear'); go('s7', 'arrows', T('drivers') - .1, T('hand') + .3, 0, 1, 'linear');
  k('s7', 'flow', 0, 0); k('s7', 'flow', f0, 0); k('s7', 'flow', L, L - f0, 'linear'); k('s7', 'stopAt', 0, 1e9);
  go('s7', 'today', T('today') - .1, T('today') + .3, 0, 1, 'linear');
  X.beat(p0, ['s7'], 'the safe, the drivers, their premiums flying in: TODAY');
  // (the car crash: no crash-test flash here, it was 1.3 s; the crash is drawn far along the strip of years)
  const c1 = T('that') - .08;
  // that might not happen for years: one driver, ringed; his $1,000 in; the strip of years; the crash far along it
  const o0 = T('car') - .15;   // (the layout turns to the one driver on "the car crash?": the wreck lands far along the strip as it is said)
  k('s7', 'stopAt', o0 - .01, 1e9); k('s7', 'stopAt', o0, o0 - f0, 'linear');
  go('s7', 'one', o0 - .1, o0 + .4, 0, 1, 'linear'); go('s7', 'shift', o0 - .1, o0 + .6, 0, 1, 'linear');
  go('s7', 'ring', o0 + .05, o0 + .4, 0, 1, 'linear'); go('s7', 'pay', T('might') - .05, T('not') + .3, 0, 1, 'linear');
  go('s7', 'strip', o0, T('happen') + .1, 0, 1, 'eio'); go('s7', 'crash', T('crash') - .15, T('crash') + .3, 0, 1, 'linear');   /* (the wreck and CLAIM? on "crash?"; the strip of years then grows under it) */ go('s7', 'gap', T('years') + .1, L, 0, 1, 'linear');
  X.beat(o0, ['s7'], 'one driver, his $1,000; the crash, if ever, years along the strip');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', p0, [800, 450, 1]); k('camera', 'view', p0 + .6, [800, 446, 1.02], 'eio');
  k('camera', 'view', T('today'), [810, 444, 1.05], 'linear'); k('camera', 'view', o0 - .1, [812, 446, 1.055], 'linear'); k('camera', 'view', o0 + .6, [800, 466, 1], 'eio'); k('camera', 'view', L, NI_CAM, 'eio');
  return { key: 'national-indemnity@collage', graph: X.done('Buffett recut SC 05 (scripts/buffett2/takes/05-national-indemnity.mjs).') };
}
/** Scene 5 as it ends (scene 6 holds it while the gap rises into the tank). */
export function s7End() {
  const X = take(BOARD, 'national-indemnity'), f0 = X.T('hand') - .1, o0 = X.T('that') - .08;
  return { paper: 1, crowd: 1, many: 1, arrows: 1, flow: X.L - f0, stopAt: o0 - f0, safe: 1, dial: 2, today: 1, shift: 1, one: 1, ring: 1, pay: 1, strip: 1, crash: 1, gap: 1 };
}
