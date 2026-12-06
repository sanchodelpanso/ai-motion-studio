// SC 09 · most-lose: storm newsreel, 1955: trees bent by the wind, cars sunk in a flooded street; then a row of five
// insurers' tanks: four leak red and get a −$ each; one holds.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';

export function build(style = 'collage') {
  const X = take(BOARD, 'most-lose', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still on the footage; a slow push along the row.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'v2', type: 'v2', about: 'The row of insurers\' tanks.', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'The 1955 storm newsreel.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  const r0 = T('their', 1) - .12;
  reel(X).shot(0, r0, 10, 11.2, { rate: .85, z0: .1, z1: .6, grade: .25, tag: true }).done();   // (one storm shot: the newsreel cuts every 2.5–3.2 s, so its longest uncut piece, the flooded street from 11.17 s to 14.38 s, at 0.85×)
  X.beat(0, ['reel'], 'a hurricane, 1955: wind, then flooded streets');
  // their float isn't free: the row lands; four leak red; a −$ on each as they pay for it
  k('v2', 'row', 0, 0); k('v2', 'row', r0 - .001, 0); k('v2', 'row', r0, .2); k('v2', 'row', r0 + .5, 1, 'linear');
  k('v2', 'rowT', 0, 0); k('v2', 'rowT', r0 + .2, 0); k('v2', 'rowT', L, (L - r0 - .2) * 1.3, 'linear');
  k('v2', 'rowNeg', 0, 0); k('v2', 'rowNeg', T('paying') - .2, 0); k('v2', 'rowNeg', T('it') + .1, 4, 'linear');
  X.beat(r0, ['v2'], 'five insurers: four leak red, −$ on each; one holds');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', r0 - .01, [800, 450, 1]); k('camera', 'view', r0, [800, 435, .95]); k('camera', 'view', L, [795, 440, .97], 'linear');
  return { key: 'most-lose@collage', graph: X.done('Buffett recut SC 09 (scripts/buffett2/takes/09-most-lose.mjs).') };
}
