// Scene 7 · who follows whom. The web; twenty billion arrows; drawn as boxes and arrows it outgrows the machine; two
// flat blocks (offsets, follows) a sixth of the size; person five's follows are three neighbours.
import { scene } from '../kit.mjs';
const NP = [[640, 300], [770, 250], [900, 280], [600, 420], [720, 380], [860, 400], [980, 470], [740, 500], [1010, 340], [1050, 430]];
const ED = [[0, 1], [1, 2], [0, 4], [1, 4], [4, 3], [3, 7], [4, 5], [5, 7], [5, 2], [5, 6], [5, 8], [5, 9], [2, 8], [7, 6], [1, 5]];
export function build() {
  const S = scene('who-follows-whom');
  S.chip('N = 100M | TRIE').dial(3);
  const web = (hot = -1, show = NP.length) => { NP.forEach(([x, y], i) => { if (i < show) S.put({ id: `p${i}`, k: 'node', x, y, t: String(i), r: 24, s: 18, hot: i === hot ? 1 : 0 }); }); ED.forEach(([a, b], i) => { if (a < show && b < show) { const [x0, y0] = NP[a], [x1, y1] = NP[b], d = Math.hypot(x1 - x0, y1 - y0); S.put({ id: `e${i}`, k: 'line', x0: x0 + (x1 - x0) * 24 / d, y0: y0 + (y1 - y0) * 24 / d, x1: x1 - (x1 - x0) * 26 / d, y1: y1 - (y1 - y0) * 26 / d, head: true, hs: 8, lw: a === hot ? 3 : 2, col: a === hot ? 'hero' : 'line' }); } }); };
  S.snap(0);
  S.chip('N = 100M'); web(-1, 5); S.snap(S.w('follow'), 1.0);
  web(); S.snap(S.w('anyone'), 1.0);
  S.put({ id: 'arrows', k: 'txt', x: 800, y: 590, num: 20000000000, fmt: 'int', s: 34, face: 'strong' }, { id: 'arrcap', k: 'cap', x: 800, y: 632, t: 'arrows', align: 'center' }); S.snap(S.w('billion'), 0.9);
  S.chip('N = 100M | GRAPH'); S.snap(S.w('graph'), 0.5);
  // as drawn: too big
  S.del('arrows', 'arrcap');
  S.put({ id: 'big', k: 'bar', x: 1200, y: 410, w: 330, label: 'boxes and arrows', val: '480 GB', v: 1, over: 256 / 480, overT: 'this machine 256 GB', hot: 1 }); S.snap(S.w('drawn'), 1.0);
  S.lat(1e-6); S.snap(S.w('machine'), 0.5);
  // two flat blocks
  const OFF = ['0', '2', '5', '7', '9', '14', '17', '19', '22', '24'];
  const FV = { 5: '4', 6: '1', 7: '4', 8: '3', 9: '7', 10: '0', 11: '5', 12: '7', 13: '4', 14: '2', 15: '8', 16: '9', 17: '6', 18: '3' };
  const fol = (hot = []) => S.strip('f:', Object.entries(FV).map(([k, t]) => ({ key: k, t, n: k, hot: hot.includes(+k) ? 1 : 0 })), { y: 680, h: 70, w: 80, label: 'follows' });
  const gf = fol(); S.snap(S.w('end'), 1.0);
  const go = S.strip('o:', OFF.map((t, i) => ({ key: i, t, n: String(i) })), { y: 540, h: 70, w: 80, label: 'offsets' }); S.snap(S.w('second'), 1.0);
  S.put({ id: 'ob', k: 'line', x0: go.x(5), y0: go.bot + 26, x1: gf.x(9), y1: gf.top - 6, head: true, dash: [6, 5], lw: 2.2, col: 'muted' }); S.snap(S.w('begins'), 0.6);
  S.del('ob'); S.each('e', e => (e.k === 'line' ? { col: 'muted', head: false } : {})); S.snap(S.w('arrows'), 0.6);
  S.put({ id: 'small', k: 'bar', x: 1200, y: 490, w: 330, label: 'two blocks', val: '80 GB', v: 80 / 480 }); S.snap(S.w('sixth'), 0.8);
  // person five
  web(5); S.strip('o:', OFF.map((t, i) => ({ key: i, t, n: String(i), hot: i === 5 ? 1 : 0 })), { y: 540, h: 70, w: 80, label: 'offsets' }); S.snap(S.w('five'), 0.6);
  S.strip('o:', OFF.map((t, i) => ({ key: i, t, n: String(i), hot: i === 5 || i === 6 ? 1 : 0 })), { y: 540, h: 70, w: 80, label: 'offsets' }); S.snap(S.w('seventeen'), 0.5);
  fol([14, 15, 16]); S.snap(S.w('cells'), 0.5);
  S.put({ id: 'nb', k: 'bracket', x0: gf.x(9) - 36, x1: gf.x(11) + 36, y: gf.bot + 40, below: true, t: 'read together', tcol: 'hero', col: 'hero' }); S.snap(S.w('neighbours'), 0.6);
  return S.done('the web; too big as arrows; two flat blocks; person five');
}
