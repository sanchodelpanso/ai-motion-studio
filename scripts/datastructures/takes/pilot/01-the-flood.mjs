// Pilot scene 1 · the flood (hook and promise), directed: close on one request card, its words rolling; out to the
// table, two everyday words scatter; the request's words all hit slot 7 and the frame races up the tower; all the way
// back, the tower becomes one tick on the dial; three textbook pictures are pressed flat into one line of cells; ten
// names drop in and the dial is cranked to ten billion.
import { scene } from '../../live.mjs';
export const CELL = { x0: 56, pw: 62, y: 90, h: 54, n: 24 };            // the flat line of numbered cells (world)
export const TEN = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', 'zoe'];
export const cells = (S, o = {}) => { for (let i = 0; i < CELL.n; i++) S.put({ id: `c:${i}`, k: 'slot', wd: 1, x: CELL.x0 + i * CELL.pw + 2, y: CELL.y, w: CELL.pw - 4, h: CELL.h, n: String(i), ...o }); return S; };
export const tok = (name, i, o = {}) => ({ id: `t:${name}`, k: 'tok', wd: 1, x: CELL.x0 + i * CELL.pw, y: CELL.y, w: CELL.pw, h: CELL.h, t: name, s: 20, ...o });
export const BIGDIAL = { id: 'dial', k: 'dial2', x: 800, y: 640, R: 280, i: 0, icons: 1, place: 'users' };
export const TOPVIEW = [800, 117, 1, 800, 117];                         // the line along the top of the frame
export function build() {
  const S = scene('the-flood');
  const F = { x0: 80, pw: 96, y: 620, sh: 90, tgt: 7 }, RX = 1170, K = 240, ZT = 1.22, ZR = 2.1, TOP = -11225;
  const DOC = { id: 'docA', k: 'doc', wd: 1, x: 80, y: 120, w: 330, h: 300, roll: 1, rate: 2.2, t0: 0, r0: 0, foot: '65,536 words' };
  // one request, close: its words roll by, faster and faster
  S.cam(245, 270, 2.3).put(DOC).chip('28 DEC 2011'); S.snap(0);
  const t1 = S.w('no'), tj = S.w('just'), te = S.w('a'), r1 = (2.2 - 7) * t1, r2 = r1 + (7 - 34) * tj;
  S.cam(245, 270, 2.45); S.snap(0.1, t1 - 0.2, 0);
  S.cam(245, 270, 2.6).set('docA', { rate: 7, r0: r1 }); S.snap(t1, tj - t1 - 0.1, 0);
  S.cam(245, 270, 2.75).set('docA', { rate: 34, r0: r2, fhot: 1 }); S.snap(tj, te - tj - 0.35, 0);
  // out to the table: everyday words scatter, one slot each
  S.cam(656, 430, ZT).chip().set('docA', { rate: 0, r0: Math.round(r2 + 34 * te), fhot: 0 });
  for (let i = 0; i < 12; i++) S.put({ id: `s:${i}`, k: 'slot', wd: 1, x: F.x0 + i * F.pw + 4, y: F.y, w: F.pw - 8, h: F.sh, n: String(i) });
  S.put({ id: 'docB', k: 'doc', wd: 1, grey: 1, x: 80, y: 440, w: 330, h: 150, head: 'POST /signup', lines: ['name=mia', 'email=m@fam.io'] });
  S.put({ id: 'fl', k: 'flood', wd: 1, ...F, bw: 88, bh: 46, hx: 560, hy: 330, hs: 120, cx: 200, cy: 280, ncx: 200, ncy: 530, rstep: 10, kn: 0, ka: 0, K, rule: 1, total: 65536 });
  S.put({ id: 'cpu', k: 'gauge', x: RX, y: 150, w: 300, label: 'CPU', val: '3 %', v: 0.03 });
  S.snap(te, 1.0);
  S.set('fl', { kn: 1 }); S.snap(S.w('each'), 1.25, 0.1);
  S.set('fl', { kn: 2 }); S.snap(S.w('normally') - 0.5, 1.25);
  // these all land in slot seven
  S.del('docB').set('docA', { odd: 1 }).set('fl', { ka: 1 }).put({ id: 'chk', k: 'num', x: RX, y: 310, num: 1, fmt: 'tri', label: 'checks', s: 50 }); S.snap(S.w('these'), 1.0);
  S.set('fl', { ka: 2 }).set(`s:${F.tgt}`, { hot: 1 }).set('chk', { num: 2 }); S.snap(S.w('slot'), 0.9, 0.3);
  S.set('fl', { ka: 4 }).set('chk', { num: 4 }).set('cpu', { val: '100 %', v: 1, hot: 1 }); S.snap(S.w('seven') + 0.1, 0.8, 0);
  // the server froze: the frame races up the tower
  const tr = S.w('and');
  S.set('fl', { ka: 12 }).set('chk', { num: 12, hot: 1 }).cam(800, 330, 1.6);                         // first the tower is centred, the pile still countable
  S.put({ id: 'sw', k: 'num', x: RX, y: 470, num: 0, rate: 22, t0: tr, fmt: 'clock', s: 68, label: 'server busy', col: 'hero' });
  S.snap(tr, 1.2, 0);
  S.set('fl', { ka: K }).set('chk', { num: 65536 }).cam(800, TOP, ZR);
  S.snap(tr + 1.2, S.w('spot') - tr - 1.1, 0);
  // all the way back: the tower is one tick on the dial
  S.del('cpu', 'chk', 'sw').cam(800, 665, 0.00275, 723.8, 344.4).put({ id: 'dial', k: 'dial2', x: 800, y: 600, R: 300, i: 0, icons: 0, place: '', t: '', tk: 2, tka: 1 }); S.snap(S.w('every'), 2.3);
  S.del('fl', 'docA', 's:*').set('dial', { icons: 1 }); S.snap(S.w('science') - 0.1, 0.5, 0);
  S.set('dial', { i: 5 }); S.snap(S.w('has') - 0.1, 2.6, 0);                                          // every structure: the needle passes each one's tick
  // none of the textbook pictures exist: pressed flat into one line of numbered cells
  const LY = CELL.y + CELL.h / 2, LV = [CELL.x0, LY, 1.5, 60, 470], PIC = (name, x) => ({ id: `p:${name}`, k: 'pic', wd: 1, name, x, y: LY - 33, s: 270, sx: 1, sy: 1 });
  S.set('dial', { a: 0, tka: 0 }).cam(...LV).put(PIC('tree', 216)); S.snap(S.w('none') - 0.1, 0.6);
  S.put(PIC('ring', 549)); S.snap(S.w('rings'), 0.35);
  S.put(PIC('web', 883)); S.snap(S.w('webs'), 0.35);
  S.each('p:', () => ({ y: LY, sy: 0.03, sx: 2.4 })); S.snap(S.w('inside') - 0.1, 1.2);
  S.del('p:*'); cells(S); S.snap(S.w('memory'), 1.0);
  // ten names into that line; the dial, cranked to ten billion
  const td = S.w('drop') - 0.1;
  for (let i = 0; i < 10; i += 2) { S.put(tok(TEN[i], i), tok(TEN[i + 1], i + 1)); S.snap(td + i * 0.09, 0.17, 0); }
  S.cam(...TOPVIEW).del('dial').put(BIGDIAL); S.snap(S.w('crank') - 0.1, 0.8, 0);
  S.set('dial', { i: 5 }); S.snap(S.w('ten') - 0.2, 2.5, 0);
  S.set('dial', { i: 0 }); S.snap(S.w("you'll"), 1.4);
  return S.done('close on one request; everyday words scatter; the tower on slot 7, raced up; back to a tick on the dial; pictures pressed flat into one line; ten names; the dial to ten billion', { transition: { kind: 'cut', length: 0 } });
}
