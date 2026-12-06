// SC 16 · the-circuit (style-2's circuit, the creator's references, 2026-12-05): the FLOAT drum on cream paper; green
// bands curve out of it and yellow S-curves from under the middle one to three ends: footage cards that land as each is
// named and keep playing (Coca-Cola bottling 1988, a BNSF train 2010) and Apple's logo (2016); never a dividend:
// SHAREHOLDERS, DIVIDEND struck out, $0; every dollar loops back in: one yellow band over the top into the drum, its level
// rising. One page from start to end: nothing flashes by (the creator: no sequence under 3 s on screen).
import { take } from '../../sff3d/kit.mjs';
import { SEES_CAM } from './15-sees.mjs';
export const BOARD = 'buffett-legal-loophole';
export const CIRCUIT_CAM = [800, 466, 1.02];

export function build(style = 'collage') {
  const X = take(BOARD, 'the-circuit', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; out as the bands grow; to each footage card as it is named; back for Apple; to the shareholders; back for the loop.', at: { x: 0, y: 0 }, params: { view: SEES_CAM } });
  X.node({ id: 's9', type: 's9', about: 'The FLOAT drum, the bands, the footage cards, the shareholders, the cash home (scripts/buffett2/parts/s9.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  k('s9', 'tt', 0, 0); k('s9', 'tt', L, L, 'linear');
  // the final circuit: a cream sheet slides over; the FLOAT tank
  k('s9', 'paper', 0, 1); go('s9', 'ftank', 0, .35, 0, 1, 'linear');
  X.beat(0, ['s9'], 'the FLOAT tank on a cream sheet');
  // aim $178 billion of free float at businesses that print cash: the bands grow out of the drum to three ends
  go('s9', 'pipe', T('aim') - .1, T('businesses') + .3, 0, 1, 'linear');
  k('s9', 'dots', 0, 0); k('s9', 'dots', T('businesses') + .3, 0); k('s9', 'dots', L, L - T('businesses') - .3, 'linear');
  go('s9', 'f178', T('hundred') - .1, T('billion') + .1, 0, 1, 'linear'); k('s9', 'f178', T('loop') - .6, 1); k('s9', 'f178', T('loop') - .2, 0, 'linear');   // (off before the cash comes home over the mouth)
  X.beat(T('aim'), ['s9'], 'green bands out of the drum, yellow from under the middle one; $178B over its mouth');
  // Coca-Cola, BNSF: footage cards land at their ends as each is named and keep playing; Apple's logo
  const c0 = T('coca-cola') - .15, b0 = T('bnsf') - .15, a0 = T('apple') - .1;
  go('s9', 'bottle', c0, c0 + .45, 0, 1, 'linear'); go('s9', 'y1', c0 + .35, c0 + .7, 0, 1, 'linear');
  go('s9', 'train', b0, b0 + .45, 0, 1, 'linear'); go('s9', 'y2', b0 + .35, b0 + .7, 0, 1, 'linear');
  go('s9', 'apple', a0, a0 + .4, 0, 1, 'linear'); go('s9', 'y3', a0 + .3, a0 + .6, 0, 1, 'linear');
  X.beat(c0, ['s9'], 'Coca-Cola bottling and a BNSF train as playing cards at their ends; Apple lands at the third');
  // never pay a dividend: SHAREHOLDERS under the drum, DIVIDEND struck out, $0
  go('s9', 'sh', T('never') - .25, T('never') + .2, 0, 1, 'linear'); go('s9', 'div', T('dividend') - .1, T('dividend') + .5, 0, 1, 'linear');
  X.beat(T('never') - .25, ['s9'], 'SHAREHOLDERS: DIVIDEND struck out, $0');
  // loop every single dollar right back in: one yellow band from the first card over the top into the drum's mouth
  go('s9', 'ret', T('loop') - .2, T('every') + .5, 0, 1, 'linear'); k('s9', 'retF', 0, 0); k('s9', 'retF', T('every') + .5, 0); k('s9', 'retF', L, L - T('every') - .5, 'linear');
  X.beat(T('loop') - .2, ['s9'], 'the cash home: one yellow band over the top, coins dropping into the drum, its level rising');
  // the camera: on the drum; out as the bands grow; to each card as it is named; back for Apple; to the shareholders;
  // back for the loop
  k('camera', 'view', 0, [380, 500, 1.4]); k('camera', 'view', T('aim'), [392, 500, 1.4], 'linear'); k('camera', 'view', T('hundred') + .3, [560, 495, 1.22], 'eio');
  k('camera', 'view', T('businesses') + .4, [720, 500, 1.06], 'eio'); k('camera', 'view', c0 - .25, [740, 498, 1.06], 'linear');
  k('camera', 'view', c0 + .45, [1190, 290, 1.42], 'eio'); k('camera', 'view', b0 - .2, [1196, 294, 1.44], 'linear');
  k('camera', 'view', b0 + .5, [1210, 510, 1.42], 'eio'); k('camera', 'view', a0 - .35, [1216, 512, 1.44], 'linear');
  k('camera', 'view', a0 + .45, [830, 500, 1.02], 'eio'); k('camera', 'view', T('never') - .35, [826, 502, 1.02], 'linear');
  k('camera', 'view', T('never') + .4, [760, 520, 1.04], 'eio'); k('camera', 'view', T('loop') - .35, [758, 522, 1.045], 'linear');   /* (a lean to the shareholders: $178B and the cards stay whole) */
  k('camera', 'view', T('loop') + .5, [800, 470, 1.0], 'eio'); k('camera', 'view', L, CIRCUIT_CAM, 'linear');
  return { key: 'the-circuit@collage', graph: X.done('Buffett recut SC 16 (scripts/buffett2/takes/16-the-circuit.mjs).') };
}
