// Pilot scene 3 · ten thousand: the line. Bet, absurd consequence, silence, flip. The dial fills the frame, clicks to
// 10,000 and leaves; a town streams into the phone and sticks; the neat row: the first one goes in, the rest step
// forward. Wait: the frame pulls back without a cut to ten thousand cells, an orange ripple races through them, then
// ripple after ripple (49,995,000). The frame dives to cell 0; silence; one sign, front, moves instead. Out again for
// the second sign; in on the last cell as back reaches it; a whip across the wall as it wraps to cell 0; the wall
// folds into a ring. Then finding a name in ten thousand: the next thing to break.
import { scene } from '../../live.mjs';
import { CELL, TEN, cells, tok } from './01-the-flood.mjs';
import { PHONE, ROWVIEW, BIGVIEW, WIN, BR } from './02-ten.mjs';
const LINE = ['ora', 'pia', 'raj', 'sam', 'tia', 'uma', 'val', 'wes', 'yan', 'zed', 'abe'];
export function build() {
  const S = scene('the-line'), N = 10000, Z = 1400 / (125 * CELL.pw), PY = 858, ZC = 0.86;
  const WALLVIEW = [CELL.x0, CELL.y, Z, 100, 28], TL = [CELL.x0, CELL.y, ZC, 140, 150], BRV = [CELL.x0 + 125 * CELL.pw, CELL.y + 80 * CELL.h, ZC, 1460, 730];
  const WALL = { k: 'field', wd: 1, x: CELL.x0, y: CELL.y, cols: 125, N, pw: CELL.pw, ph: CELL.h };
  S.cam(...BIGVIEW); cells(S); TEN.forEach((n, i) => S.put({ ...tok(n, i), hot: 1 })); S.put({ ...BR, t: '64 B', col: 'hero', s: 30 });
  S.put({ ...PHONE, x: -340, screen: 'signup', users: 10, name: 'zoe', typed: 3, ans: 'taken' }); S.snap(0);
  // crank the dial: alone in the frame
  S.each('c:', () => ({ a: 0 })).each('t:', () => ({ a: 0 })).set('blk', { a: 0 }).put({ id: 'dial', k: 'dial2', x: 800, y: 560, R: 320, i: 0, icons: 0, place: '' }); S.snap(0.15, 0.6, 0);
  S.set('dial', { i: 1 }); S.snap(S.w('ten'), 0.45, 0.1);
  // a town signs up, faster than the app lets them in
  S.del('dial', 'blk', 't:*').cam(...ROWVIEW).each('c:', () => ({ a: 0 }));
  S.put({ id: 'st1', k: 'stream', x0: 1690, y0: 450, x1: 800, y1: 450, spread: 780, v: 1 }, { id: 'st2', k: 'stream', x0: -90, y0: 450, x1: 800, y1: 450, spread: 780, v: 1, n: 18 });
  S.put({ ...PHONE, x: 665, sc: 1.4, screen: 'wait', waiting: 10, ins: 0, last: '', spinr: 0.8, stuck: 0 }).raise('ph'); S.snap(S.w('signs') - 0.2, 0.8, 0);
  S.set('ph', { waiting: N }); S.snap(S.w('evening') - 0.3, 1.6, 0);
  S.set('ph', { stuck: 1, spinr: 0.1 }); S.snap(S.w('can'), 0.4);
  // so they wait in line: the same neat row
  S.del('st1', 'st2').set('ph', { x: PHONE.x, sc: 1 }).each('c:', () => ({ a: 1 })); LINE.forEach((n, i) => S.put(tok(n, i))); S.snap(S.w('so'), 1.0);
  S.set('t:ora', { hot: 1 }); S.snap(S.w('oldest'), 0.3);
  S.set('t:ora', { x: -110, y: 100, a: 0 }).set('ph', { waiting: N - 1, ins: 1, last: 'ora', spinr: 0.8 }); S.snap(S.w('goes') - 0.1, 0.9);
  S.del('t:ora').set('c:0', { hot: 1, dash: 1 }).put({ id: 'mv', k: 'num', plate: 1, x: 388, y: 600, num: 0, label: 'moves', s: 46 }); S.snap(S.w('and'), 0.3);
  LINE.forEach((n, i) => { if (i) S.set(`t:${n}`, { x: CELL.x0 + (i - 1) * CELL.pw, dl: 0.001 + (i - 1) * 0.06, mvhot: 1 }); });
  S.set('c:0', { hot: 0, dash: 0 }).set('mv', { num: 10 }).set('ph', { spinr: 0.1 }); S.snap(S.w('everyone'), 2.5, 0);   // one hop, one move
  S.each('t:', () => ({ dl: 0, mvhot: 0 })).set('mv', { hot: 1 }); S.snap(S.w('simple') - 0.1, 0.4, 0);
  // wait. everyone? the frame pulls back: the row is the first of ten thousand
  S.cam(...WALLVIEW).set('ph', { x: -340 }).put({ id: 'wall', ...WALL, s0: 0, s1: N - 1, wave: 0, mf: 0, mb: 0, leap: 0, h0: 0 });
  S.put({ id: 'wt', k: 'num', plate: 1, x: 100, y: PY, num: N - 1, label: 'waiting', s: 40 }).set('mv', { x: 520, y: PY, s: 40 }).raise('mv'); S.snap(S.w('wait') - 0.07, 1.3, 0);
  S.del('t:*', 'c:*').set('wall', { wave: 1 }).set('mv', { num: N - 1, hot: 1 }); S.snap(S.w('nine') + 0.3, 2.0, 0);
  // clearing the whole line: ripple after ripple
  S.del('mv').put({ id: 'mv2', k: 'num', plate: 1, x: 520, y: PY, num: 1, fmt: 'drain', n0: N, label: 'moves', s: 40, hot: 1 }); S.snap(S.w('clearing') - 0.25, 0.1, 0);   // the same plate, now adding up every ripple
  S.set('wall', { wave: 30, s1: 0 }).set('mv2', { num: N }).set('wt', { num: 0 }); S.snap(S.w('line') - 0.84, 2.4, 0.1);
  S.put({ id: 'big', k: 'num', x: 800, y: 420, num: 49995000, s: 170, align: 'center', col: 'hero', label: 'moves', ls: 30 }); S.snap(S.w('million') + 0.1, 0.4, 0);
  // so why are we moving ten thousand people at all? in on cell 0
  S.del('big').cam(...TL).set('wall', { s1: 7000, wave: 0, h0: 1 }).set('wt', { num: 7000 }); S.snap(S.w('so') - 0.15, 1.3, 0);
  S.veil(118, 128, 100, 92, 0.3).raise('mv2'); S.snap(S.w('people') - 0.15, 0.7, 0);
  // (silence) … just move the sign that says front
  S.del('mv', 'mv2').set('wall', { mf: 1, h0: 0 }).put({ id: 'mv0', k: 'num', plate: 1, x: 520, y: PY, num: 0, label: 'moves', s: 40, hot: 1 }); S.snap(S.w('just') - 0.05, 0.35, 0);
  S.veil().set('wall', { s0: 18 }).set('wt', { num: 6982 }); S.snap(S.w('sign'), 1.5, 0);
  // keep two signs: out to the whole wall
  S.cam(...WALLVIEW); S.snap(S.w('keep'), 1.2);
  S.set('wall', { mb: 1, mbi: 7000 }); S.snap(S.w('back'), 0.4);
  S.set('wall', { s0: 3000 }).set('wt', { num: 4000 }); S.snap(S.w('goes'), 1.3);
  S.set('wall', { s1: 8600, mbi: 8600 }).set('wt', { num: 5600 }); S.snap(S.w('joins'), 1.3);
  // and when back runs off the last slot? in on the last cell, then a whip across the wall to cell 0
  S.cam(...BRV).set('wall', { s1: 9610, mbi: 9610 }).set('wt', { num: 6610 }); S.snap(S.w('when') - 0.2, 1.2, 0);
  S.set('wall', { s1: N, mbi: N - 1 }).set('wt', { num: 7000 }); S.snap(S.w('last') - 0.25, 0.9, 0);
  S.cam(...TL).set('wall', { leap: 1, mbi: N }); S.snap(S.w('wraps') - 0.1, 1.2, 0);
  S.set('wall', { s1: N + 400, mbi: N + 400 }).set('wt', { num: 7400 }); S.snap(S.w('zero') - 0.1, 1.0, 0);      // and the freed cells fill again
  S.cam(...WALLVIEW).set('wall', { s0: 3500, s1: N + 900, mbi: N + 900 }).set('wt', { num: 7400 }); S.snap(S.w('which') + 0.2, 1.9, 0);
  // nobody moves; bend the row into a circle
  S.set('mv0', { s: 48 }); S.snap(S.w('nobody'), 0.3);
  S.del('wt').set('wall', { a: 0 }).put({ id: 'ring', k: 'ring', x: 800, y: 420, R: 290, n: 48, s0: 17, s1: 48 }); S.snap(S.w('bend'), 1.3);
  S.del('wall').set('ring', { s0: 25, s1: 54 }).put({ id: 'rb', k: 'txt', x: 800, y: 420, t: 'ring buffer', s: 46, face: 'strong' }); S.snap(S.w('and') - 0.2, 2.0, 0);
  S.set('ring', { s0: 33, s1: 60 }); S.snap(S.w('classic') - 0.3, 2.0, 0);
  // the line clears; everyone is inside; and the next thing breaks: one name looked for among ten thousand
  S.set('ring', { s0: 60 }); S.snap(S.w('clears'), 0.7);
  S.del('ring', 'rb', 'mv0').cam(CELL.x0, CELL.y, 0.145, 400, 120).put({ id: 'wall2', ...WALL, s0: 0, s1: N, wave: 0.0001, band: 0.004 });
  S.put({ ...PHONE, x: 60, screen: 'signup', users: N, name: 'kim', typed: 3, ans: '' }, { id: 'lk', k: 'num', plate: 1, x: 400, y: 806, num: 0, label: 'looks', s: 40 }); S.snap(S.w('everyone'), 0.8);
  S.set('wall2', { wave: 0.3 }).set('lk', { num: 3000, hot: 1 }).set('ph', { ans: 'checking…' }); S.snap(S.w('inside') + 0.1, 2.45, 0);
  return S.done('the dial cranked to 10,000; a town streams in and sticks; the neat row steps forward; pull back to ten thousand cells, rippled; in on cell 0, silence; front moves instead; out for back; in on the last cell; a whip to cell 0; the ring; one name among ten thousand');
}
