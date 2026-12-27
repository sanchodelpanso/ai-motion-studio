// Pilot scene 2 · ten. The dial leaves and the frame dives into the first ten cells; the phone slides in; then the ten
// alone fill the frame under one bracket, 64 B; back out, a name is looked for along all ten; the frame closes on the
// bracket again, everything else dimmed.
import { scene } from '../../live.mjs';
import { CELL, TEN, cells, tok, BIGDIAL, TOPVIEW } from './01-the-flood.mjs';
export const PHONE = { id: 'ph', k: 'phone', x: 60, y: 180, w: 270, h: 540, sc: 1 };
export const ROWVIEW = [CELL.x0, CELL.y, 1.84, 388, 380];                // the ten beside the phone: cell 0's corner at (388, 380)
export const BIGVIEW = [CELL.x0, CELL.y, 2.35, 70, 400];                 // the ten alone, filling the frame
export const WIN = [50, 300, 1500, 92];                                  // the bracket and its label in BIGVIEW, on screen
export const BR = { id: 'blk', k: 'bracket', wd: 1, x0: CELL.x0 - 2, x1: CELL.x0 + 10 * CELL.pw + 2, y: CELL.y - 16, col: 'line', s: 24 };
export function build() {
  const S = scene('ten');
  S.cam(...TOPVIEW); cells(S); TEN.forEach((n, i) => S.put(tok(n, i))); S.put(BIGDIAL); S.snap(0);
  S.del('dial').cam(CELL.x0, CELL.y, 1.5, 420, 360); S.snap(0.1, 1.3, 0);
  S.put({ ...PHONE, screen: 'signup', users: 10, name: 'zoe', typed: 0, ans: '' }); S.snap(S.w('family'), 0.6);
  S.put(BR); S.snap(S.w('side'), 0.8);
  // so close that one gulp takes all ten: the ten alone, large
  S.cam(...ROWVIEW).veil(368, 286, 1181, 250, 0.6); S.snap(S.w('close'), 1.2);
  S.set('blk', { t: '64 B', col: 'hero' }).each('t:', () => ({ hot: 1 })); S.snap(S.w('gulp') - 0.15, 0.35);      // one gulp: all ten at once
  S.each('t:', () => ({ hot: 0 })); S.snap(S.w('bytes'), 0.5);
  // is a name taken? every one of the ten is looked at
  S.veil().set('ph', { typed: 3 }); S.snap(S.w('is'), 0.5);
  const tr = S.w('taken') + 0.45;
  for (let i = 0; i <= 9; i++) { TEN.forEach((n, j) => S.set(`t:${n}`, { hot: j === i ? 1 : 0 })); S.snap(tr + i * 0.1, 0.09, 0); }
  S.set('ph', { ans: 'taken' }); S.snap(tr + 1.05, 0.3, 0);
  // hold on to that gulp: the ten alone again, taken all at once
  S.cam(...BIGVIEW).set('ph', { x: -340 }).each('t:', () => ({ hot: 0 })); S.snap(S.w('hold'), 1.1);
  S.each('t:', () => ({ hot: 1 })); S.snap(S.w('gulp') - 0.1, 0.35);
  S.set('blk', { s: 30 }); S.snap(S.w('ruin'), 0.5);
  return S.done('the frame dives into the first ten cells; the phone; a push in on the ten under one bracket, 64 B, the rest dimmed; a name looked for along all ten; the ten alone again, lit as one gulp');
}
