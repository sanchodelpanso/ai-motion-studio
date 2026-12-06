// SC 08 · loaded-gun (Act 2, the catch): the float tank pouring money, $178B; why doesn't Wall Street do this? the
// trading floor; "a loaded gun": Hurricane Francine from orbit; three policies priced below their claims; the hurricane
// again, a flooded Houston street; then the tank's bottom blows out in red, the money pours out, −$$$.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';
export const GUN_CAM = [800, 470, 1.0];

export function build(style = 'collage') {
  const X = take(BOARD, 'loaded-gun', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'A push on the tank; still on the footage; a jolt when the bottom blows.', at: { x: 0, y: 0 }, params: { view: [800, 470, 1] } });
  X.node({ id: 'v2', type: 'v2', about: 'The float tank; the policies priced too cheap.', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'The trading floor; Hurricane Francine; Houston under water.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  k('v2', 'tt', 0, 0); k('v2', 'tt', L, L, 'linear');
  // a legal money printer: the tank, full and filling, its plate, $178B
  for (const [ch, v] of Object.entries({ otm: 1, otmTap: 1, otmL: .7, otmP: 1 })) k('v2', ch, 0, v);
  k('v2', 'otmL', T('printer') + .5, .8, 'eio'); go('v2', 'otmF', T('money') - .1, T('money') + .3, 0, 1, 'linear');
  X.beat(0, ['v2'], 'Wait: a legal money printer, $178B');
  // why doesn't every billionaire on Wall Street do this? the floor; because insurance is a loaded gun: the hurricane
  // (no shot under three seconds: the floor from just after "printer", the hurricane, the policies, then one Houston shot
  // for "one bad hurricane, one catastrophic year" up to the burst)
  const w0 = T('printer') + .3, g0 = w0 + 3.05, p0 = g0 + 3.05, h0 = T('one') - .08, b0 = T('bottom') - .1;
  const r = reel(X);
  r.shot(w0, g0, 16, 10.3, { z0: .2, z1: .6, tag: true });
  r.shot(g0, p0, 8, 0, { z0: .85, z1: 1, tag: true });
  r.shot(h0, b0, 9, 1.6, { z0: .1, z1: .5, grade: .45, tag: true });
  r.done();
  X.beat(w0, ['reel'], 'Wall Street: the floor');
  X.beat(g0, ['reel'], 'a loaded gun: Hurricane Francine from orbit');
  // price policies too cheap: three policies, each priced below its claims
  k('v2', 'otm', w0 - .001, 1); k('v2', 'otm', w0, 0); k('v2', 'otmTap', w0 - .001, 1); k('v2', 'otmTap', w0, 0); k('v2', 'otmF', w0 - .001, 1); k('v2', 'otmF', w0, 0);
  k('v2', 'pol', 0, 0); k('v2', 'pol', p0 - .001, 0); k('v2', 'pol', p0 + .5, 1, 'linear'); k('v2', 'pol', h0, 1); k('v2', 'pol', h0 + .001, 0);
  k('v2', 'polStack', 0, 0); k('v2', 'polStack', p0 + .45, 0); k('v2', 'polStack', h0 - .3, 1, 'linear'); k('v2', 'polStack', h0 + .001, 0);
  X.beat(p0, ['v2'], 'policies priced too cheap: premium below expected claims');
  X.beat(h0, ['reel'], 'one bad hurricane; one catastrophic year: Houston under water');
  // blows the bottom right out of the tank: it is full again, the bottom bursts red, the money pours out, −$$$
  k('v2', 'otm', b0 - .001, 0); k('v2', 'otm', b0, 1); k('v2', 'otmL', b0, .8);
  const bb = T('bottom') - .05;
  go('v2', 'blow', bb, bb + .35, 0, 1, 'eout'); k('v2', 'pour', 0, 0); k('v2', 'pour', bb, 0); k('v2', 'pour', L, L - bb, 'linear');
  k('v2', 'otmL', bb + .1, .8); k('v2', 'otmL', bb + 2.4, .02, 'eio');   // (it empties fast, then slows: the bottom is gone)
  go('v2', 'minus', T('owe') - .1, T('owe') + .3, 0, 1, 'linear');
  X.beat(b0, ['v2'], 'the bottom blows out in red; the money pours out; −$$$');
  // the camera
  k('camera', 'view', 0, [800, 415, 1.06]); k('camera', 'view', w0 - .01, [815, 402, 1.12], 'linear'); k('camera', 'view', w0, [800, 450, 1]);
  k('camera', 'view', p0 - .01, [800, 450, 1]); k('camera', 'view', p0, [800, 460, 1.0]); k('camera', 'view', T('too') - .1, [800, 462, 1.02], 'linear'); k('camera', 'view', T('cheap') + .3, [800, 474, 1.04], 'eio'); k('camera', 'view', h0 - .01, [800, 476, 1.06], 'linear'); k('camera', 'view', h0, [800, 450, 1]);
  k('camera', 'view', b0 - .01, [800, 450, 1]); k('camera', 'view', b0, [800, 480, 1.04]); k('camera', 'view', bb, [800, 480, 1.04]);
  [[.05, [812, 470, 1.035]], [.11, [790, 490, 1.03]], [.17, [806, 476, 1.02]], [.25, [800, 482, 1.0]]].forEach(([d, v]) => k('camera', 'view', bb + d, v, 'linear'));
  k('camera', 'view', L, GUN_CAM, 'eio');
  return { key: 'loaded-gun@collage', graph: X.done('Buffett recut SC 08 (scripts/buffett2/takes/08-loaded-gun.mjs).') };
}
