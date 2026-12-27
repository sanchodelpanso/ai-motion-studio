// Scene 9 · the wall. A billion; a terabyte to disk; the clock (neighbour 1 s, memory 2 min, disk a day); a tree's
// thirty hops are thirty pages (orange); pages of sorted names with page numbers; four levels, top two in memory;
// one or two reads; taken.
import { scene } from '../kit.mjs';
export function build() {
  const S = scene('the-wall');
  S.chip('N = 100M | LRU CACHE').dial(3);
  S.snap(0);
  S.chip('N = 1B').dial(4, 1); S.snap(S.w('billion'), 1.3);
  const NM = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', 'zoe'];
  const mem = (pages, hot = []) => S.strip('m:', pages.map((t, i) => ({ key: i, t, page: t === '', hot: hot.includes(i) ? 1 : 0 })), { y: 560, h: 66, w: 80, label: 'memory', x0: 330 });
  const disk = (hot = [], names) => S.strip('d:', Array(14).fill(0).map((_, i) => ({ key: i, t: names?.[i] ?? '', page: !names?.[i], s: 17, n: String(i), hot: hot.includes(i) ? 1 : 0 })), { y: 720, h: 66, w: 80, label: 'disk', x0: 330 });
  mem(NM); S.snap(S.w('apps'), 1.0);
  S.put({ id: 'tb', k: 'bar', x: 330, y: 330, w: 520, label: 'every account', val: '1 TB', v: 1, over: 0.25, overT: 'memory 256 GB', hot: 1 }); S.snap(S.w('terabyte'), 0.9);
  disk(); S.snap(S.w('disk'), 1.0);
  mem(NM, NM.map((_, i) => i)); S.snap(S.w('forgets'), 0.5);
  mem(NM.map(() => ' ')); S.snap(S.w('drops'), 0.6);
  disk([], [...NM, '', '', '', '']); S.snap(S.w('move'), 1.0);
  S.del('tb'); S.each('d:', e => (e.n != null ? { ncol: 'ink', ns: 18 } : {})); S.snap(S.w('numbered'), 0.6);
  disk([7], [...NM, '', '', '', '']); S.put({ id: 'pg', k: 'bracket', x0: 330 + 7 * 80 + 4, x1: 330 + 8 * 80 - 4, y: 836, below: true, t: 'one page', col: 'hero' }); S.snap(S.w('page'), 0.7);
  S.set('pg', { t: '16 KB' }); S.snap(S.w('sixteen'), 0.5);
  S.lat(1e-4); S.snap(S.w('slow'), 0.6);
  disk();
  S.put({ id: 'k1', k: 'bar', x: 330, y: 330, w: 520, label: 'next door', val: '1 s', v: 0.04 }); S.snap(S.w('second'), 0.6);
  S.put({ id: 'k2', k: 'bar', x: 330, y: 390, w: 520, label: 'memory', val: '2 min', v: 0.2 }); S.snap(S.w('minutes'), 0.6);
  S.put({ id: 'k3', k: 'bar', x: 330, y: 450, w: 520, label: 'disk page', val: '> 1 day', v: 1, hot: 1 }); S.snap(S.w('day'), 0.8);
  // a hash map on disk finds one name, but not an order
  S.del('k1', 'k2', 'k3', 'pg'); S.tags('mia');
  disk([12]); S.put({ id: 'hn', k: 'txt', x: 1130, y: 420, t: 'mia', s: 26, face: 'strong' }, { id: 'hh', k: 'grind', x: 1370, y: 420, s: 64 }, { id: 'ha', k: 'line', x0: 1170, y0: 420, x1: 1332, y1: 420, head: true, lw: 2.4 }, { id: 'hj', k: 'line', x0: 1370, y0: 456, x1: 1370, y1: 712, head: true, col: 'hero', lw: 3 }, { id: 'hr', k: 'txt', x: 1430, y: 600, t: '1 read', s: 20, face: 'strong', col: 'hero', align: 'left' }); S.snap(S.w('hash'), 0.9);
  S.del('hh', 'hj', 'hn', 'ha', 'hr'); disk(); S.tags('ana … mia', '?', 0); S.snap(S.w('order'), 0.6);
  // the balanced tree on disk: thirty pages
  S.tags('mia'); S.snap(S.w('tree'), 0.5);
  const g = disk([1, 4, 6, 9, 12]); [[1, 4], [4, 6], [6, 9], [9, 12]].forEach(([a, b], i) => S.leap(`th${i}`, g, a, b, { col: 'hero', lift: 18 }));
  S.put({ id: 'bt', k: 'icon', name: 'tree', x: 560, y: 380, s: 260, lw: 2.2 }, { id: 'hops', k: 'txt', x: 960, y: 380, t: '30 hops = 30 reads', s: 28, face: 'strong', col: 'hero' }); S.snap(S.w('thirty'), 1.0);
  S.lat(3e-3); S.snap(S.w('milliseconds'), 0.6);
  // a page of sorted names
  S.del('th*', 'hops', 'bt'); disk();
  const PG = [['ana', '2041'], ['kai', '2042'], ['mia', '2043'], ['ray', '2044']];
  S.put({ id: 'page', k: 'box', x: 400, y: 300, w: 720, h: 80, fill: 'cream' }); PG.forEach(([n, p], i) => S.put({ id: `pn${i}`, k: 'txt', x: 460 + i * 170, y: 340, t: n, s: 22, face: 'strong' }, { id: `pp${i}`, k: 'box', x: 512 + i * 170, y: 322, w: 66, h: 36, t: p, s: 15, fill: 'paper' })); S.put({ id: 'pcap', k: 'cap', x: 400, y: 280, t: 'one page: hundreds of names in order' }); S.snap(S.w('page'), 1.0);
  const LV = [['1,000,000,000', 'names'], ['2,000,000', 'after one read'], ['4,000', 'after two'], ['8', 'after three']];
  S.put({ id: 'nar0', k: 'txt', x: 470, y: 450, t: LV[0][0], s: 24, face: 'strong' }); S.snap(S.w('narrows'), 0.5);
  S.put({ id: 'nar1', k: 'txt', x: 700, y: 450, t: '→ ' + LV[1][0], s: 24, face: 'strong' }); S.set('pp2', { hot: 1 }); S.snap(S.w('couple'), 0.6);
  S.put({ id: 'nar2', k: 'txt', x: 910, y: 450, t: '→ ' + LV[2][0], s: 24, face: 'strong' }); S.snap(S.w('thousand'), 0.6);
  // four levels; the top two in memory
  S.del('page', 'pn*', 'pp*', 'pcap', 'nar*');
  const LVL = [[800, 270, 1], [800, 350, 5], [800, 430, 15], [800, 500, 30]];
  LVL.forEach(([x, y, n], l) => { const w = Math.min(130, 700 / n); for (let i = 0; i < n; i++) S.put({ id: `lv${l}:${i}`, k: 'box', x: x - n * (w + 4) / 2 + i * (w + 4), y, w, h: l === 3 ? 22 : 30, fill: 'cream', r: 4 }); });
  S.snap(S.w('four'), 1.1);
  mem(['top', 'L2', 'L2', 'L2', 'L2', 'L2', '', '', '', '']); S.each('lv0', () => ({ hot: 0 })); S.snap(S.w('memory'), 0.9);
  S.set('lv0:0', { hot: 1 }); S.set('lv1:2', { hot: 1 }); S.set('lv2:7', { hot: 1 }); S.set('lv3:14', { hot: 1 }); disk([5, 11]); S.lat(2e-4); S.snap(S.w('reads'), 0.9);
  S.chip('N = 3B').dial(4.4, 0, '3,000,000,000'); S.snap(S.w('three'), 0.8);
  S.tags('mia', 'taken'); S.snap(S.w('taken'), 0.5);
  S.chip('N = 3B | B+ TREE'); S.snap(S.w('plus'), 0.5);
  return S.done('a billion moves to disk; the clock; thirty pages; a page of names; four levels; taken', { from: [0, 240, 0, 0, 0, 3000, 20, 900] });
}
