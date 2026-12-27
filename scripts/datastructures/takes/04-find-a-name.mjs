// Scene 4 · a million. Looking at every name; halving a sorted block; a sign-up shifting half of it; the hash map's
// one jump; a collision and the price in space; the 2011 flood; the blind spot: no order.
import { scene } from '../kit.mjs';
const N = ['tom', 'ava', 'mia', 'kai', 'zoe', 'ben', 'lou', 'ria', 'eli', 'ida'];
export function build() {
  const S = scene('find-a-name');
  S.chip('N = 10K').dial(1);
  const blk = (names, o = {}) => S.strip('m:', [...names.map((t, i) => ({ key: t, t, hot: (o.hot ?? []).includes(i) ? 1 : 0 })), { key: 'gap', t: '…', n: '' }, { key: 'last', t: o.last ?? 'yan', n: '999,999' }]);
  let g = blk(N); S.snap(0);
  S.chip('N = 1M').dial(2); S.snap(S.w('million'), 1.3);
  S.tags('mia_x9'); S.snap(S.w('free'), 0.4);
  [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]].forEach((h, k) => { blk(N, { hot: h }); S.lat([1e-7, 1e-5, 1e-4][k]); S.snap(S.w(['every', 'million', 'looks'][k]), 0.35); });
  blk(N); S.tags('mia_x9', 'free').lat(1e-3); S.snap(S.w('millisecond'), 0.6);
  S.put({ id: 'typing', k: 'txt', x: 800, y: 380, t: '1,000 people typing', s: 30, face: 'strong', col: 'hero' }); S.snap(S.w('thousand'), 0.6);
  // sorted: halving
  S.del('typing').tags('mia');
  const SO = [...N].sort(); g = blk(SO, { last: 'zyx' }); S.lat(1e-3); S.snap(S.w('alphabetical'), 1.2);
  const halve = (hot, grey, t, arc) => { blk(SO, { hot: [hot], last: 'zyx' }); S.del('hx*'); grey.forEach(i => S.put({ id: `hx${i}`, k: 'hatch', x: g.x(i) - 44, y: g.top + 2, w: 88, h: g.h - 4 })); if (arc) S.leap(`jl${arc[0]}`, g, arc[0], arc[1], { col: 'hero', lift: 20 + Math.abs(arc[1] - arc[0]) * 5 }); S.snap(t, 0.6); };
  halve(5, [], S.w('middle'), [11, 5]);
  halve(5, [0, 1, 2, 3, 4], S.w('half'), null);
  halve(7, [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11], S.w('left'), [5, 7]);
  S.put({ id: 'jumps', k: 'txt', x: 800, y: 380, t: '20 jumps', s: 44, face: 'strong' }); S.lat(1e-6); S.tags('mia', 'taken'); S.chip('N = 1M | SORTED ARRAY'); S.snap(S.w('twenty'), 0.7);
  // a sign-up into the sorted block
  S.del('hx*', 'jl*', 'jumps'); S.tags('noa'); blk(SO, { last: 'zyx' }); S.snap(S.w('new'), 0.6);
  const SN = [...SO.slice(0, 7), 'noa', ...SO.slice(7)].slice(0, 10);
  blk(SN, { hot: [7, 8, 9], last: 'zyx' }); S.put({ id: 'moved', k: 'txt', x: 800, y: 380, t: '500,000 moved', s: 44, face: 'strong', col: 'hero' }); S.snap(S.w('shift'), 1.0);
  // the hash map: the name itself becomes the offset
  S.del('moved', 'm:*').tags('mia').chip('N = 1M');
  const H = ['lou', '', 'ria', '', 'mia', '', '', 'tom', 'ava'];
  const hb = (cells, hot = -1) => S.strip('h:', cells.map((t, i) => ({ key: i, t, hot: i === hot ? 1 : 0, n: `417,${199 + i}`, ns: 14 })), { w: 110 });
  g = hb(H.map(() => '')); S.snap(S.w('number'), 0.8);
  S.put({ id: 'hn', k: 'txt', x: 560, y: 360, t: 'mia', s: 34, face: 'strong' }, { id: 'ha1', k: 'line', x0: 620, y0: 360, x1: 700, y1: 360, head: true, lw: 2.6 }, { id: 'hg', k: 'grind', x: 750, y: 360, s: 70 }, { id: 'ha2', k: 'line', x0: 800, y0: 360, x1: 880, y1: 360, head: true, lw: 2.6 }); S.snap(S.w('scramble'), 0.8);
  S.put({ id: 'hv', k: 'txt', x: 980, y: 360, t: '417,203', s: 34, face: 'strong', col: 'hero' }); S.snap(S.w('offset'), 0.6);
  hb(H); S.snap(S.w('mia'), 0.6);
  hb(H, 4); S.leap('hj', g, -1.2, 4, { col: 'hero', lift: 46, t: '417,203', lw: 3 }); S.snap(S.w('jump'), 0.9);
  S.tags('mia', 'taken').lat(1e-7); S.snap(S.w('taken'), 0.5);
  S.set('dial', { i: 2.5, t: '10,000,000', place: 'ten cities' }); S.snap(S.w('ten'), 1.0);
  S.dial(2); S.snap(S.w('jump'), 1.0);
  // a collision: the next free neighbour; a third of the slots empty
  S.del('hj', 'hv'); S.set('hn', { t: 'mio' }); hb(H, 4); S.tags('mio'); S.leap('hj2', g, -1.2, 4, { lift: 46 }); S.snap(S.w('same'), 0.8);
  H[5] = 'mio'; hb(H, 5); S.leap('hj3', g, 4, 5, { lift: 14, col: 'hero', dash: [6, 5] }); S.snap(S.w('neighbour'), 0.7);
  S.del('hn', 'ha1', 'hg', 'ha2', 'hj2', 'hj3');
  const T = ['ria', '', 'sam', 'lou', '', 'mia', 'mio', 'ava', '', 'tom', 'ned', 'ivy', '', 'gus', 'uma', '', 'rex', 'amy', '', 'jon'];
  T.forEach((t, i) => { const x = 405 + (i % 10) * 80, y = 300 + Math.floor(i / 10) * 78; if (!t) S.put({ id: `th:${i}`, k: 'hatch', x: x + 3, y, w: 72, h: 66 }); S.put({ id: `tb:${i}`, k: 'box', x: x + 3, y, w: 72, h: 66, t, s: 19, fill: t ? 'cream' : 'none' }); });
  S.put({ id: 'empty', k: 'txt', x: 800, y: 492, t: '30 % empty', s: 26, face: 'strong' }); S.snap(S.w('third'), 0.9);
  S.chip('N = 1M | HASH MAP'); S.snap(S.w('map'), 0.5);
  // the flood
  S.del('tb:*', 'th:*', 'empty');
  S.put({ id: 'card', k: 'box', x: 640, y: 300, w: 320, h: 80, t: '28 Dec 2011', s: 30, fill: 'cream' }); S.snap(S.w('two'), 0.7);
  const W = ['AaAa', 'AaBB', 'BBAa', 'BBBB'];
  W.forEach((t, i) => S.put({ id: `fw:${i}`, k: 'txt', x: 470 + i * 110, y: 450, t, s: 22, face: 'strong', col: 'hero' }, { id: `fl:${i}`, k: 'line', x0: 470 + i * 110, y0: 470, x1: g.x(4 + i), y1: g.top - 8, head: true, col: 'hero', lw: 2.4 }));
  hb(['lou', '', 'ria', '', 'mia', 'AaAa', 'AaBB', 'BBAa', 'BBBB']); S.each('h:', e => (['h:5', 'h:6', 'h:7', 'h:8'].includes(e.id) ? { hot: 1 } : {})); S.lat(90, 'one request'); S.snap(S.w('words'), 1.2);
  S.del('fw:*', 'fl:*', 'card'); hb(H); S.lat(1e-7); S.put({ id: 'key', k: 'grind', x: 700, y: 400, s: 130, key: 'secret' }, { id: 'sk', k: 'tag', x: 520, y: 300, t: '+ 8d1f…', s: 26, hot: 1 }); S.snap(S.w('secret'), 0.9);
  hb(['AaBB', '', 'ria', 'BBAa', 'mia', '', 'AaAa', 'tom', 'BBBB']); S.each('h:', e => (['h:0', 'h:3', 'h:6', 'h:8'].includes(e.id) ? { hot: 1 } : {})); S.snap(S.w('number') , 0.9);
  S.del('key', 'sk'); hb(['lou', 'mio', 'ria', '', 'mia', 'mix', '', 'tom', 'mil']); S.put({ id: 'rq', k: 'grind', x: 760, y: 400, s: 130 }, { id: 'rqq', k: 'txt', x: 880, y: 400, t: '?', s: 72, face: 'strong', col: 'hero' }); S.snap(S.w('order'), 0.8);
  // the blind spot
  S.tags('mia … mio', '?', 0);
  hb(['lou', 'mio', 'ria', '', 'mia', 'mix', '', 'tom', 'mil'], -1); S.each('h:', e => (['h:1', 'h:4', 'h:5', 'h:8'].includes(e.id) ? { hot: 1 } : {})); S.snap(S.w('between'), 0.8);
  return S.done('scan a million; halve a sorted block; a sign-up shifts half; the hash map; a collision; the flood; no order');
}
