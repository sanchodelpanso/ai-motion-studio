// SC 07 · paid-to-hold: a navy panel over the 2000 meeting; a bank: $100 in, 4% a year back out, IT PAYS 4%; beside
// it Berkshire's insurers: $100 in, $90 out, +$10 kept; his letter, the highlighter over "get paid for holding it".
import { take } from '../../sff3d/kit.mjs';
import { CLIP_AT, LEAD, pauseAt } from '../kit2.mjs';
import { FLOAT_END } from './06-float.mjs';
export const BOARD = 'buffett-legal-loophole';
export const PAID_CAM = [800, 466, 1.04];

export function build(style = 'collage') {
  const X = take(BOARD, 'paid-to-hold', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; a push to each card, back for the letter.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's8', type: 's8', about: 'The bank and the insurers, his letter (scripts/buffett2/parts/s8.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // scene 6 as it ended: the 2000 meeting full screen, his words on the slip (the shot runs on)
  for (const [ch, v] of Object.entries(FLOAT_END)) k('s8', ch, 0, v);
  const F = take(BOARD, 'float', style), prevPlay = CLIP_AT['ft-2000-float'] + (F.L - (pauseAt(F, 'p0603') + LEAD));
  go('s8', 'play', 0, 1, prevPlay, prevPlay + 1, 'linear'); k('s8', 'tt', 0, 26); k('s8', 'tt', L, 26 + L, 'linear');
  // how crazy this is: a navy panel slides over; a bank pays you interest to hold your money
  const n0 = T('if') - .75;
  go('s8', 'navy', n0, n0 + .7, 0, 1, 'linear');
  for (const ch of Object.keys(FLOAT_END)) if (ch !== 'words') { k('s8', ch, n0 + .75, FLOAT_END[ch]); k('s8', ch, n0 + .751, 0); }
  k('s8', 'words', n0 + .75, 28); k('s8', 'words', n0 + .751, 0);
  go('s8', 'bank', T('bank') - .2, T('bank') + .25, 0, 1, 'linear'); go('s8', 'dep', T('hold') - .1, T('money') + .25, 0, 1, 'linear');
  go('s8', 'int', T('pay') - .1, T('interest') + .3, 0, 1, 'linear'); go('s8', 'pays', T('interest') + .1, T('interest') + .5, 0, 1, 'linear');
  X.beat(T('bank') - .2, ['s8'], 'a bank: $100 in, 4% a year back out: IT PAYS 4%');
  // Berkshire's insurers take in more than they pay out: $100 in, $90 out, +$10 kept
  go('s8', 'bstep', T("berkshire's") - .45, T("berkshire's") + .15, 0, 1, 'eio'); go('s8', 'ins', T("berkshire's") - .1, T("berkshire's") + .35, 0, 1, 'linear');
  go('s8', 'inn', T('collect') - .1, T('more') + .2, 0, 1, 'linear'); go('s8', 'out', T('pay', 1) - .1, T('claims') + .1, 0, 1, 'linear'); go('s8', 'plus', T('claims') + .1, T('claims') + .7, 0, 1, 'linear');
  X.beat(T("berkshire's") - .2, ['s8'], "Berkshire's insurers: $100 in, $90 out, +$10 kept");
  // borrowing billions for free? He was paid to hold it: his letter, the highlighter as it is said
  go('s8', 'cardsOut', T('borrowing') - .75, T('borrowing') - .05, 0, 1, 'linear');   // (the cards leave first: the creator's "fix leftovers")
  go('s8', 'letter', T('borrowing') - .2, T('borrowing') + .2, 0, 1, 'linear'); k('s8', 'letterOut', T('borrowing') + .5, 0); k('s8', 'letterOut', T('borrowing') + .52, 1, 'linear');
  go('s8', 'hi', T('getting') - .05, T('hold', 1) + .4, 0, 1, 'linear');   // (the brush runs with "getting paid to hold it")
  X.beat(T('borrowing') - .3, ['s8'], 'his letter: get paid for holding it, highlighted');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', n0, [800, 450, 1.02], 'linear'); k('camera', 'view', n0 + .7, [800, 450, 1], 'eio'); k('camera', 'view', T('bank') + .3, [800, 456, 1.1], 'eio');
  k('camera', 'view', T("berkshire's") - .45, [800, 456, 1.12], 'linear'); k('camera', 'view', T("berkshire's") + .4, [800, 452, 1.0], 'eio'); k('camera', 'view', T('borrowing') - .35, [800, 452, 1.01], 'linear');   // (both cards whole, a margin each side)
  k('camera', 'view', T('borrowing') + .3, [800, 466, 1.0], 'eio'); k('camera', 'view', L, PAID_CAM, 'linear');
  return { key: 'paid-to-hold@collage', graph: X.done('Buffett recut SC 07 (scripts/buffett2/takes/07-paid-to-hold.mjs).') };
}
