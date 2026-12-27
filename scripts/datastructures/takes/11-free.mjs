// Scene 11 · free. Ten billion; a free name reads twelve files (orange); a strip of bits per file; a name scrambled
// seven ways sets seven bits; a lookup with one zero means no, certain; twelve strips say no and the disk is never
// touched; all seven ones: probably, one time in a hundred a false alarm; ten bits a name. The Bloom filter.
import { scene } from '../kit.mjs';
const OFF = [3, 11, 18, 26, 30, 41, 47], KOFF = [1, 8, 15, 22, 35, 44, 50], ZOFF = [6, 13, 20, 27, 33, 38, 49], Q2 = [3, 8, 13, 26, 35, 41, 49];
export function build() {
  const S = scene('free');
  S.chip('N = 1B | LSM TREE').dial(4);
  const files = (hot = []) => S.strip('d:', Array(12).fill(0).map((_, i) => ({ key: i, t: '', page: true, n: `file ${i + 1}`, ns: 13, hot: hot.includes(i) ? 1 : 0 })), { y: 740, h: 56, w: 92, label: 'disk', x0: 290 });
  files(); S.snap(0);
  S.chip('N = 10B').dial(5); S.snap(S.w('billion'), 1.3);
  S.tags('mia_x9', 'free'); S.snap(S.w('free'), 0.5);
  { const t0 = S.w('twelve'); for (let k = 0; k < 12; k++) { files(Array.from({ length: k + 1 }, (_, i) => i)); S.lat(1e-4 * (k + 1)); if (k === 11) S.put({ id: 'reads', k: 'txt', x: 800, y: 340, t: '12 files, 12 reads', s: 32, face: 'strong', col: 'hero' }); S.snap(t0 + k * 0.28, 0.22); } }
  S.put({ id: 'wk', k: 'bar', x: 560, y: 430, w: 480, label: 'on the clock', val: '≈ 2 weeks', v: 0.9, hot: 1 }); S.snap(S.w('weeks'), 0.7);
  // the bits
  S.del('reads', 'wk'); files(); S.tags(null);
  const bits = (on = [], hot = []) => { const W = 20, x0 = 290; S.del('b:*'); for (let i = 0; i < 52; i++) S.put({ id: `b:${i}`, k: 'box', x: x0 + i * W, y: 600, w: W - 2, h: 40, t: on.includes(i) ? '1' : '0', s: 14, r: 3, fill: 'cream', hot: hot.includes(i) ? 1 : 0 }); S.put({ id: 'b:cap', k: 'cap', x: x0 - 20, y: 620, t: 'memory', align: 'right' }, { id: 'b:f', k: 'txt', x: x0 + 52 * W + 14, y: 620, t: 'file 1', s: 14, col: 'muted', align: 'left' }); };
  S.put({ id: 'big', k: 'txt', x: 800, y: 400, t: '≈', s: 150, col: 'hero' }); S.snap(S.w('trick'), 0.7);
  S.put({ id: 'lie', k: 'tag', x: 44, y: 132, t: '≈', s: 30, hot: 1 }); S.snap(S.w('purpose'), 0.6);
  S.del('big'); bits(); S.snap(S.w('bits'), 1.0);
  const fan = (name, hot) => { S.put({ id: 'nm', k: 'txt', x: 800, y: 300, t: name, s: 30, face: 'strong' }); OFF.forEach((o, i) => { const gx = 560 + i * 80; S.put({ id: `g${i}`, k: 'grind', x: gx, y: 400, s: 50, key: `key ${i + 1}` }, { id: `gl${i}`, k: 'line', x0: 800, y0: 320, x1: gx, y1: 372, lw: 1.8 }, { id: `go${i}`, k: 'line', x0: gx, y0: 440, x1: 290 + o * 20 + 9, y1: 596, head: true, hs: 8, lw: 2, col: hot ? 'hero' : 'line' }); }); };
  fan('ben', 0); S.snap(S.w('seven'), 1.1);
  bits(OFF, OFF); S.snap(S.w('one'), 0.8);
  S.set('nm', { t: 'ben, kai, zoe …' }); bits([...OFF, ...KOFF, ...ZOFF]); S.snap(S.w('now'), 0.6);
  // a lookup
  const Q = [3, 11, 19, 26, 30, 41, 47];
  S.del('go*', 'lie'); S.tags('mia_x9'); fan('mia_x9', 1); OFF.forEach((o, i) => S.set(`go${i}`, { x1: 290 + Q[i] * 20 + 9 })); bits([...OFF, ...KOFF, ...ZOFF], Q); S.snap(S.w('types'), 1.0);
  S.put({ id: 'zero', k: 'txt', x: 290 + 19 * 20 + 9, y: 676, t: '0: not in file 1', s: 18, face: 'strong', col: 'hero' }); S.snap(S.w('zero'), 0.6);
  S.put({ id: 'no12', k: 'txt', x: 1407, y: 470, t: '12 × no', s: 26, face: 'strong' }); S.snap(S.w('strips'), 0.5);
  S.tags('mia_x9', 'free'); S.lat(1e-6); S.put({ id: 'certain', k: 'tag', x: 1290, y: 380, t: 'disk untouched', s: 22 }); S.snap(S.w('touched'), 0.6);
  // all seven ones: probably
  S.del('zero', 'no12', 'certain'); S.tags('mia_z2'); bits([...OFF, ...KOFF, ...ZOFF], Q2); S.set('nm', { t: 'mia_z2' }); Q2.forEach((o, i) => S.set(`go${i}`, { x1: 290 + o * 20 + 9 })); S.snap(S.w('seven'), 0.8);
  files([0]); S.put({ id: 'prob', k: 'tag', x: 1290, y: 400, t: 'all 1: read file 1', s: 22 }); S.snap(S.w('read'), 0.6);
  S.put({ id: 'fa', k: 'txt', x: 1407, y: 480, t: '1 in 100', s: 26, face: 'strong' }); S.tags('mia_z2', 'free'); S.lat(1.01e-4); S.snap(S.w('hundred'), 0.6);
  // the price
  S.del('prob', 'fa', 'g*', 'gl*', 'go*', 'nm'); S.tags(null); S.del('meter'); S.put({ id: 'p1', k: 'bar', x: 400, y: 340, w: 800, label: 'bits in memory', val: '12 GB', v: 0.012 }, { id: 'p2', k: 'bar', x: 400, y: 420, w: 800, label: 'names on disk', val: '10 TB', v: 1 }); S.snap(S.w('price'), 1.0);
  S.chip('N = 10B | BLOOM FILTER'); S.snap(S.w('bloom'), 0.5);
  return S.done('twelve reads for a free name; bits per file; seven scrambles; no is certain; probably; ten bits a name');
}
