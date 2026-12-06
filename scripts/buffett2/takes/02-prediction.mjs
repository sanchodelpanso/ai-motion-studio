// SC 02 · prediction: the myth card slides off as the float tank lands, filling with bills ($178B, OTHER PEOPLE'S
// MONEY); a hard cut to the machine (the companies he owns land on navy); a hard cut to the 2017 meeting, full screen, the
// BRK.B question, then his answer on the slip as he says it.
import { take } from '../../sff3d/kit.mjs';
import { SAID, CLIP_AT, LEAD, words, pauseAt } from '../kit2.mjs';
import { MYTH_CAM } from './01-myth.mjs';
export const BOARD = 'buffett-legal-loophole';
export const S1_PRED_END = { card: 0, ft: 1, push: 1, omaha: 1, date: 1, plate: 1, q: 1, qDrop: 1, qMark: 1, qUp: 1 };

export function build(style = 'collage') {
  const X = take(BOARD, 'prediction', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const C = pauseAt(X, 'p0203') + LEAD, AT = CLIP_AT['ft-2017-died'] - C;
  X.node({ id: 'camera', type: 'camera', about: 'A push on the card and the tank; still on the machine and the footage.', at: { x: 0, y: 0 }, params: { view: MYTH_CAM } });
  X.node({ id: 'v2', type: 'v2', about: 'The myth card leaving; the float tank.', at: { x: 800, y: 450 } });
  X.node({ id: 's1', type: 's1', about: 'The machine\'s companies on navy; the 2017 meeting, the question, his words (scripts/buffett2/parts/s1.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // the myth card as it ended, then off as the tank lands
  for (const [ch, v] of Object.entries({ myth: 1, mA: 1, mB: 1, mTagA: 1, mTagB: 1 })) k('v2', ch, 0, v);
  const t0 = T('legal') - .1;
  go('v2', 'mythOut', t0, t0 + .5, 0, 1, 'ein');
  k('v2', 'tt', 0, 0); k('v2', 'tt', L, L, 'linear');
  go('v2', 'otm', t0 + .2, t0 + .65, 0, 1, 'eout'); go('v2', 'otmTap', t0 + .5, t0 + .9, 0, 1, 'eout'); go('v2', 'otmL', t0 + .4, T('money') + .2, .12, .82, 'eio');
  go('v2', 'otmF', T('seventy-eight') - .1, T('seventy-eight') + .35, 0, 1, 'linear'); go('v2', 'otmP', T('other') - .1, T('other') + .3, 0, 1, 'linear');
  X.beat(t0 + .2, ['v2'], 'a loophole: a tank of other people\'s money, $178B');
  // a machine so automatic: a hard cut to navy, the companies he owns land on it
  const m0 = T('money') - .05;   // (the panel holds three seconds: in on "money", out on "twenty")
  k('v2', 'otm', m0 - .001, 1); k('v2', 'otm', m0, 0);
  k('s1', 'card', 0, 0); k('s1', 'card', m0 - .001, 0); k('s1', 'card', m0, 1);
  go('s1', 'machine', m0 - .5, m0, 0, 1, 'linear');   /* (the navy sheet slides in over the tank, then the companies land on it) */
  go('s1', 'partsTag', m0 + .1, m0 + .45, 0, 1, 'linear'); go('s1', 'parts', m0 + .3, T('machine') + .5, 0, 7, 'linear');   /* (all seven down by "machine": each holds a second and more before the cut) */
  X.beat(m0, ['s1'], 'a machine: the companies he owns');
  // 2017: the meeting, hard cut, full screen; the question slip; his answer, heard
  const f0 = T('twenty') - .12;
  go('s1', 'ft', f0, f0 + .12, 0, 1, 'linear'); go('s1', 'play', f0, L, f0 + AT, L + AT, 'linear'); go('s1', 'push', f0, L, 0, 1, 'linear');
  for (const ch of ['card', 'machine', 'partsTag']) { k('s1', ch, f0 + .2, 1); k('s1', ch, f0 + .201, 0); }
  k('s1', 'parts', f0 + .2, 7); k('s1', 'parts', f0 + .201, 0);
  go('s1', 'omaha', T('seventeen') - .05, T('seventeen') + .4, 0, 1, 'linear'); go('s1', 'date', T('seventeen') + .15, T('seventeen') + .6, 0, 1, 'linear');
  go('s1', 'plate', T('he', 1) - .1, T('he', 1) + .3, 0, 1, 'linear');
  go('s1', 'q', T('prediction') - .15, T('prediction') + .3, 0, 1, 'linear'); go('s1', 'qDrop', T('death') - .1, T('death') + .4, 0, 1, 'eio'); go('s1', 'qMark', T('death') + .05, T('death') + .5, 0, 1, 'linear');
  X.beat(f0, ['s1'], 'Omaha, 2017: the meeting, full screen; the question');
  // (his words are heard, never subtitled: the clip plays with its own sound)
  go('s1', 'qUp', C + 1.8, C + 2.2, 0, 1, 'eio');
  X.beat(C, ['s1'], 'his own words: the stock would go up tomorrow');
  // the camera
  k('camera', 'view', 0, MYTH_CAM); k('camera', 'view', t0, [810, 410, 1.1], 'linear'); k('camera', 'view', t0 + .5, [800, 470, 1.0], 'eio');
  k('camera', 'view', T('other') + .3, [860, 450, 1.06], 'eio'); k('camera', 'view', m0 + .1, [905, 425, 1.1], 'eio');   // (a travel under the sliding navy, centred on what he owns)
  k('camera', 'view', f0 - .01, [905, 423, 1.12], 'linear'); k('camera', 'view', f0, [800, 450, 1]); k('camera', 'view', L, [800, 450, 1]);
  return { key: 'prediction@collage', graph: X.done('Buffett recut SC 02 (scripts/buffett2/takes/02-prediction.mjs).') };
}
