// SC 06 · float: the gap between premium and claim rises into a glass tank: CUSTOMERS' MONEY, Buffett beside it, an
// arrow to him; FLOAT; premiums in as fast as claims go out, the level holds; his own words at the 2000 meeting, full
// screen, on the slip as he says them.
import { take } from '../../sff3d/kit.mjs';
import { SAID, CLIP_AT, LEAD, words, pauseAt } from '../kit2.mjs';
import { NI_CAM, s7End } from './05-national-indemnity.mjs';
export const BOARD = 'buffett-legal-loophole';
export const FLOAT_END = { tank: 1, pipes: 1, plate: 1, turn: 1, buff: 1, bout: 1, arrow: 1, tIn: 1, tOut: 1, eq: 1, level: 1, clip: 1, cpush: 1, mtg: 1 };

export function build(style = 'collage') {
  const X = take(BOARD, 'float', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const C = pauseAt(X, 'p0603') + LEAD, AT = CLIP_AT['ft-2000-float'];
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; on the tank; still on the footage.', at: { x: 0, y: 0 }, params: { view: NI_CAM } });
  X.node({ id: 's7', type: 's7', about: 'Scene 5 as it ended, until its pieces slide away and the gap rises.', at: { x: 800, y: 450 } });
  X.node({ id: 's8', type: 's8', about: 'The tank, FLOAT, the 2000 meeting (scripts/buffett2/parts/s8.js).', means: "float: customers' money he invests, a level that holds", at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(s7End())) k('s7', ch, 0, v);
  go('s7', 'clear', .05, .9, 0, 1, 'linear');
  k('s8', 'tt', 0, 0); k('s8', 'tt', L, L, 'linear');
  // the gap rises into the tank; the tap and the drain; the customers' money; Buffett invests it
  go('s8', 'tank', .2, T('sits') + .25, 0, 1, 'linear'); go('s8', 'pipes', T('vault') - .35, T('vault') + .3, 0, 1, 'linear');
  X.beat(.2, ['s8'], 'the amber gap rises into a glass tank of green water');
  go('s8', 'plate', T('customers') - .2, T('customers') + .25, 0, 1, 'linear');
  go('s8', 'buff', T('legally') - .15, T('legally') + .3, 0, 1, 'linear'); go('s8', 'arrow', T('invest') - .1, T('invest') + .5, 0, 1, 'linear');
  const s0 = T('invest');
  const i0 = T('vault') - .35; k('s8', 'inF', 0, 0); k('s8', 'inF', i0, 0); k('s8', 'inF', L, L - i0, 'linear');   // (premiums pour in from the moment the pipes are on)
  k('s8', 'outF', 0, 0); k('s8', 'outF', s0 + .4, 0); k('s8', 'outF', L, L - s0 - .4, 'linear');
  X.beat(T('customers') - .2, ['s8'], "CUSTOMERS' MONEY; Buffett beside it, an arrow to him");
  go('s8', 'turn', T('float') - .15, T('float') + .35, 0, 1, 'linear'); go('s8', 'bout', T('float') + .15, T('float') + .8, 0, 1, 'linear');   // (he steps out; the drum gets the page)
  X.beat(T('float') - .15, ['s8'], 'the plate turns over: FLOAT');
  go('s8', 'tIn', T('premiums') - .1, T('premiums') + .3, 0, 1, 'linear'); go('s8', 'eq', T('fast') - .1, T('fast') + .3, 0, 1, 'linear'); go('s8', 'tOut', T('paid') - .1, T('paid') + .3, 0, 1, 'linear');
  go('s8', 'level', T('tank') - .1, E('empties') + .2, 0, 1, 'linear');
  X.beat(T('premiums') - .1, ['s8'], 'PREMIUMS in, CLAIMS out, IN = OUT: the level holds');
  // his words, 2000: the meeting full screen, with its own sound
  go('s8', 'clip', C - .55, C + .05, 0, 1, 'linear'); go('s8', 'play', C - .55, L, AT - .55, AT + (L - C), 'linear'); go('s8', 'cpush', C - .5, L, 0, 1, 'linear');
  go('s8', 'mtg', C + .15, C + .55, 0, 1, 'linear');   // (his words are heard, never subtitled)
  X.beat(C - .55, ['s8'], 'his own words, 2000: the float is available for anything');
  // the camera
  k('camera', 'view', 0, NI_CAM); k('camera', 'view', T('sits') + .3, [830, 476, 1.13], 'eio'); k('camera', 'view', T('legally') - .3, [834, 474, 1.15], 'linear'); k('camera', 'view', T('legally') + .5, [770, 452, 1.0], 'eio');   // (in on the drum; out as he steps in)
  k('camera', 'view', T('float') + .3, [770, 452, 1.0], 'linear'); k('camera', 'view', T('float') + 1.2, [896, 472, 1.1], 'eio'); k('camera', 'view', T('tank'), [900, 474, 1.12], 'linear');   // (the plate turns first; then he steps out as the camera pushes in)
  k('camera', 'view', C - .55, [804, 452, 1.05], 'linear'); k('camera', 'view', C + .05, [800, 450, 1], 'eio'); k('camera', 'view', L, [800, 450, 1]);
  return { key: 'float@collage', graph: X.done('Buffett recut SC 06 (scripts/buffett2/takes/06-float.mjs).') };
}
