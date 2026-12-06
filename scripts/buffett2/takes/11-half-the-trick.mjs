// SC 11 · half-the-trick (Act 3, where to aim it): the float tank, $178B; three ? targets, green bands curving out of it to them,
// looking for a target among three dashed cards with a ?; the hardest way: a hall of looms running, full screen.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';

export function build(style = 'collage') {
  const X = take(BOARD, 'half-the-trick', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Wide on the tank; along the cannon to the targets.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'v2', type: 'v2', about: 'The float tank and its cannon.', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'The looms.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  k('v2', 'tt', 0, 0); k('v2', 'tt', L, L, 'linear');
  // $178 billion: the tank, full, the figure
  go('v2', 'otm', 0, .3, .5, 1, 'eout'); for (const [ch, v] of Object.entries({ otmL: .82, otmP: 1, otmTap: 1 })) k('v2', ch, 0, v);
  go('v2', 'otmF', 0, .3, 0, 1, 'linear');   // (the creator, 2026-12-06: the line no longer says $178 billion again after the scene before; the figure is on from the start: "But having all that money…")
  X.beat(0, ['v2'], '$178 billion in the tank');
  // only half the trick: the figure goes; where to aim it: the cannon grows and swings; three targets, each a ?
  go('v2', 'otmFo', T('trick') + .2, T('trick') + .5, 0, 1, 'linear');   // (it holds three seconds)
  go('v2', 'cannon', T('know') - .1, T('it') + .35, 0, 1, 'linear');   // (green bands out of the drum to the targets: the references' arrows)
  k('v2', 'aim', 0, 0); k('v2', 'aim', T('still') - .1, 0); k('v2', 'aim', T('know') + .1, 1, 'eio'); k('v2', 'aim', T('aim') + .1, .25, 'eio'); k('v2', 'aim', T('it') + .5, .85, 'eio'); k('v2', 'aim', T('learned'), .45, 'eio');
  go('v2', 'targets', T('still') - .3, T('know') + .1, 0, 1, 'linear');
  X.beat(T('still') - .3, ['v2'], 'three targets, each a ?; green bands grow out of the tank to them: where to aim it?');
  // the hardest way possible: the looms
  const m0 = T('buffett') - .1;   // (three seconds of looms at least)
  reel(X).shot(m0, L, 11, 1.0, { z0: 0, z1: .45 }).done();
  X.beat(m0, ['reel'], 'the hardest way: a hall of looms');
  k('camera', 'view', 0, [800, 415, 1.06]); k('camera', 'view', T('money') + .3, [880, 415, 1.04], 'eio'); k('camera', 'view', T('half'), [870, 420, 1.03], 'linear'); k('camera', 'view', T('where'), [960, 440, 1.0], 'eio'); k('camera', 'view', m0 - .01, [990, 440, 1.04], 'linear'); k('camera', 'view', m0, [800, 450, 1]); k('camera', 'view', L, [800, 450, 1]);
  return { key: 'half-the-trick@collage', graph: X.done('Buffett recut SC 11 (scripts/buffett2/takes/11-half-the-trick.mjs).') };
}
