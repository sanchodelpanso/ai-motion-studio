// SC 08 · the-tank (docs/buffett/plans/05-16-staging.md, round 4): the gap between the premium and the claim rises into a
// tank of other people's money that he gets to invest; named FLOAT once it is seen; the level holds while premiums come
// in as fast as claims go out; his own words at the 2000 meeting, full screen; a bank pays to hold your money, Berkshire's
// insurers are paid to hold it; his letter says so.
import { take } from '../../sff3d/kit.mjs';
import { S7_CAM, s7End } from './07-paid-first.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S8_CAM = [800, 468, 1.07];
export const S8_END = { navy: 1, letter: 1, hi: 1, letterOut: 1 };
// his words inside the clip (seconds from where his voice starts), from the pauses in it
const SAID = [.22, .38, .72, .88, 1.05, 1.67, 1.8, 2.42, 3.39, 3.95, 4.75, 4.9, 5.2, 5.4, 5.96, 7.23, 7.4, 7.88, 7.98, 8.08, 8.43, 8.52, 8.62, 8.99, 9.3, 9.42, 9.56, 9.72];

export function build(style = 'collage') {
  const X = take(BOARD, 'the-tank', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const C = 13.335 + .45;   // his voice: the pause after p0802, then 0.45 s in (scripts/buffett/place-clips.ts)
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; on the tank, still on the footage, a push to each card, back for the letter.', at: { x: 0, y: 0 }, params: { view: S7_CAM } });
  X.node({ id: 's7', type: 's7', about: 'Scene 7 as it ended, until its pieces slide away and the gap rises.', at: { x: 800, y: 450 } });
  X.node({ id: 's8', type: 's8', about: 'Everything of scene 8, by channels (scripts/buffett/parts/s8.js).', means: "float: customers' money he invests, a level that holds, and he is paid to hold it", at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(s7End())) k('s7', ch, 0, v);
  go('s7', 'clear', .05, .9, 0, 1, 'linear');
  k('s8', 'tt', 0, 0); k('s8', 'tt', L, L, 'linear');
  // the gap rises into the tank; the pipes; the customers' money; Buffett invests it
  go('s8', 'tank', .2, T('sits') + .25, 0, 1, 'linear'); go('s8', 'pipes', T('hands') - .35, T('hands') + .3, 0, 1, 'linear');
  X.beat(.2, ['s8'], 'the amber gap rises into a glass tank of green water');
  go('s8', 'plate', T('customers') - .2, T('customers') + .25, 0, 1, 'linear');
  go('s8', 'buff', T('he') - .15, T('he') + .3, 0, 1, 'linear'); go('s8', 'arrow', T('invest') - .1, E('it', 1) + .2, 0, 1, 'linear');
  const s0 = T('invest');
  k('s8', 'inF', 0, 0); k('s8', 'inF', s0, 0); k('s8', 'inF', L, L - s0, 'linear'); k('s8', 'outF', 0, 0); k('s8', 'outF', s0 + .4, 0); k('s8', 'outF', L, L - s0 - .4, 'linear');
  X.beat(T('customers') - .2, ['s8'], "CUSTOMERS' MONEY; Buffett beside it, an arrow to him; bills in at the tap, out at the drain");
  go('s8', 'turn', T('float') - .15, T('float') + .35, 0, 1, 'linear');
  X.beat(T('float') - .15, ['s8'], 'the plate turns over: FLOAT');
  go('s8', 'tIn', T('premiums') - .1, T('premiums') + .3, 0, 1, 'linear'); go('s8', 'eq', T('fast') - .1, T('fast') + .3, 0, 1, 'linear'); go('s8', 'tOut', T('claims') - .1, T('claims') + .3, 0, 1, 'linear');
  go('s8', 'level', T('tank') - .1, E('empties') + .2, 0, 1, 'linear');
  X.beat(T('premiums') - .1, ['s8'], 'PREMIUMS in, CLAIMS out, IN = OUT: the level holds');
  // his words, 2000: the meeting full screen, his words on the slip as he says them
  go('s8', 'clip', C - .55, C + .05, 0, 1, 'linear'); go('s8', 'play', C - .55, L, 4.97 - .55, 4.97 + (L - C), 'linear'); go('s8', 'cpush', C - .5, C + 10.2, 0, 1, 'linear');
  go('s8', 'low', C - .2, C + .3, 0, 1, 'linear'); go('s8', 'mtg', C + .15, C + .55, 0, 1, 'linear'); go('s8', 'slip', C - .1, C + .4, 0, 1, 'linear');
  k('s8', 'words', 0, 0); SAID.forEach((s, i) => { k('s8', 'words', C + s, i); k('s8', 'words', C + s + .12, i + 1, 'linear'); });
  go('s8', 'sw', C + 5.9, C + 7.9, 0, 1, 'linear');
  X.beat(C - .55, ['s8'], 'his own words, 2000: the float is available for anything');
  // a bank pays to hold your money; Berkshire's insurers take in more than they pay out
  const n0 = T('it', 3) - .45;
  go('s8', 'navy', n0, n0 + .7, 0, 1, 'linear');
  go('s8', 'bank', T('bank') - .2, T('bank') + .25, 0, 1, 'linear'); go('s8', 'dep', T('pays') - .1, T('interest') + .25, 0, 1, 'linear'); go('s8', 'int', T('interest') + .1, T('hold') + .3, 0, 1, 'linear'); go('s8', 'pays', T('money', 1) - .1, T('money', 1) + .3, 0, 1, 'linear');
  X.beat(T('bank') - .2, ['s8'], 'a bank: $100 in, 4% a year back out: IT PAYS 4%');
  go('s8', 'bstep', T("berkshire's") - .45, T("berkshire's") + .15, 0, 1, 'eio'); go('s8', 'ins', T("berkshire's") - .1, T("berkshire's") + .35, 0, 1, 'linear'); go('s8', 'inn', T('take') - .1, T('more') + .2, 0, 1, 'linear'); go('s8', 'out', T('pay') - .1, T('claims', 1) + .1, 0, 1, 'linear'); go('s8', 'plus', T('claims', 1) + .1, T('claims', 1) + .7, 0, 1, 'linear');
  X.beat(T("berkshire's") - .2, ['s8'], "Berkshire's insurers: $100 in, $90 out, +$10 kept");
  // the evidence: his letter, the highlighter as it is said
  go('s8', 'letter', T('so') - .3, T('so') + .2, 0, 1, 'linear'); k('s8', 'letterOut', T('so') + .5, 0); k('s8', 'letterOut', T('so') + .52, 1, 'linear');
  go('s8', 'hi', T('paid') - .05, L - .05, 0, 1, 'linear');
  X.beat(T('so') - .3, ['s8'], 'his letter: get paid for holding it, highlighted');
  // the camera
  k('camera', 'view', 0, S7_CAM); k('camera', 'view', T('sits') + .3, [860, 452, 1.08], 'eio'); k('camera', 'view', T('he') - .2, [858, 450, 1.1], 'linear'); k('camera', 'view', T('invest') + .4, [806, 452, 1.0], 'eio');
  k('camera', 'view', T('premiums') - .2, [800, 452, 1.02], 'linear'); k('camera', 'view', C - .55, [804, 452, 1.05], 'linear'); k('camera', 'view', C + .05, [800, 450, 1], 'eio');
  k('camera', 'view', n0, [800, 450, 1.02], 'linear'); k('camera', 'view', n0 + .7, [800, 450, 1], 'eio'); k('camera', 'view', T('bank') + .3, [800, 456, 1.1], 'eio'); k('camera', 'view', T("berkshire's") - .45, [800, 456, 1.12], 'linear');
  k('camera', 'view', T("berkshire's") + .4, [870, 452, 1.04], 'eio'); k('camera', 'view', T('so') - .35, [880, 452, 1.06], 'linear'); k('camera', 'view', T('so') + .3, [800, 466, 1.04], 'eio'); k('camera', 'view', L, S8_CAM, 'linear');
  return { key: 'the-tank@collage', graph: X.done('Buffett SC 08 staged by hand (scripts/buffett/takes/08-the-tank.mjs), round 4.') };
}
