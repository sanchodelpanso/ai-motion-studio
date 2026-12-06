// SC 10 · tank-after-tank: his portrait, a push; three policies priced below their claims, each stamped DECLINED; a cream
// sheet: National Indemnity's tank, GEICO's, General Re's; the float, a bar a decade, $19M in 1967 to $178B in 2025.
import { take } from '../../sff3d/kit.mjs';
import { reel } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';
export const TANKS_CAM = [800, 452, 1.0];

export function build(style = 'collage') {
  const X = take(BOARD, 'tank-after-tank', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still on the portrait; a push to each stamp; close on the first bar, riding the bars up.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'v2', type: 'v2', about: 'The row (scene 9 as it ended); the policies stamped DECLINED.', at: { x: 800, y: 450 } });
  X.node({ id: 's9', type: 's9', about: 'The three tanks and the float bars (scripts/buffett2/parts/s9.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'His portrait.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // ruthless: his portrait, full screen, a push
  const p0 = T('favor') + .05;   // (his portrait three seconds)
  reel(X).shot(0, p0, 5, 0, { z0: .2, z1: 1 }).done();
  X.beat(0, ['reel'], 'Buffett was ruthless: his portrait');
  // if the odds weren't in his favour he walked away: the policies, DECLINED, one stamp a beat
  k('v2', 'pol', 0, 0); k('v2', 'pol', p0 - .001, 0); k('v2', 'pol', p0, .4); k('v2', 'pol', p0 + .4, 1, 'linear');
  k('v2', 'dec', 0, 0); k('v2', 'dec', T('walked') - .08, 0); k('v2', 'dec', T('walked') + .25, 1, 'eout'); k('v2', 'dec', T('away') + .1, 1); k('v2', 'dec', T('away') + .4, 2, 'eout');
  k('v2', 'dec', T('losing') - .05, 2); k('v2', 'dec', T('losing') + .25, 3, 'eout');
  X.beat(p0, ['v2'], 'policies priced below their claims, DECLINED one by one');
  // over sixty years, tank after tank: a cream sheet; National Indemnity's, GEICO's, General Re's
  const s0 = T('over') - .25;
  k('s9', 'tt', 0, 0); k('s9', 'tt', L, L, 'linear');
  go('v2', 'polOut', s0, s0 + .6, 0, 1, 'ein'); go('s9', 'paper', s0, s0 + .6, 0, 1, 'linear');
  go('s9', 'tank1', T('sixty') - .15, T('sixty') + .3, 0, 1, 'linear'); go('s9', 'tank2', T('geico') - .2, T('geico') + .25, 0, 1, 'linear'); go('s9', 'tank3', T('general') - .2, T('general') + .25, 0, 1, 'linear');
  X.beat(s0, ['s9'], "tank after tank: National Indemnity's, GEICO's, General Re's");
  // the float, a bar a decade: $19M in 1967 … $178B in 2025
  const n1 = T('scaling') - .3;
  go('s9', 'navy1', n1, n1 + .65, 0, 1, 'linear'); go('s9', 'mini', n1, T('from') - .1, 0, 1, 'eio');
  k('s9', 'bars', 0, 0); k('s9', 'bars', T('pool') - .1, 0); k('s9', 'bars', T('pool') + .35, 1 / 8, 'eout'); k('s9', 'bars', T('to') - .1, 1 / 8); k('s9', 'bars', T('billion') + .15, 1, 'linear');
  go('s9', 'f19', T('nineteen') - .1, T('nineteen') + .3, 0, 1, 'linear'); go('s9', 'tie', T('from') - .35, T('nineteen') + .1, 0, 1, 'linear'); go('s9', 'f178', T('billion') - .15, T('billion') + .25, 0, 1, 'linear');
  X.beat(n1, ['s9'], 'the float: $19M in 1967 … $178B in 2025');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', p0 - .01, [800, 450, 1]); k('camera', 'view', p0, [800, 462, 1.0]);
  k('camera', 'view', T('walked') + .3, [520, 480, 1.12], 'eio'); k('camera', 'view', T('away') + .45, [820, 470, 1.1], 'eio'); k('camera', 'view', T('losing') + .3, [1100, 480, 1.1], 'eio');
  k('camera', 'view', s0, [1060, 470, 1.06], 'linear'); k('camera', 'view', s0 + .7, [440, 470, 1.3], 'eio'); k('camera', 'view', T('geico') - .25, [450, 470, 1.32], 'linear'); k('camera', 'view', T('geico') + .4, [620, 465, 1.15], 'eio'); k('camera', 'view', T('general') + .4, [800, 456, 1.0], 'eio');
  k('camera', 'view', n1, [800, 450, 1.03], 'linear'); k('camera', 'view', n1 + .7, [800, 450, 1.0], 'eio'); k('camera', 'view', T('from') - .1, [790, 455, 1.03], 'linear'); k('camera', 'view', T('from') + .5, [752, 463, 1.12], 'eio'); k('camera', 'view', T('to') - .1, [760, 463, 1.12], 'linear'); k('camera', 'view', T('billion') + .3, TANKS_CAM, 'eio');
  return { key: 'tank-after-tank@collage', graph: X.done('Buffett recut SC 10 (scripts/buffett2/takes/10-tank-after-tank.mjs).') };
}
