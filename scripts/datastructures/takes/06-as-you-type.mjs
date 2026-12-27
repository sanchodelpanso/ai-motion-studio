// Scene 6 · as you type. A hundred million; m matches eight million; the tree walks them all (orange); the trie: m,
// i, a, three hops, the five best kept at each letter; boxes and arrows outgrow the names, so it is packed in a block.
import { scene } from '../kit.mjs';
export function build() {
  const S = scene('as-you-type');
  S.chip('N = 1M | BINARY HEAP').dial(2);
  S.put({ id: 'box', k: 'box', x: 330, y: 300, w: 300, h: 64, t: '', fill: 'cream' }); S.snap(0);
  S.chip('N = 100M').dial(3); S.snap(S.w('country'), 1.3);
  S.put({ id: 'typed', k: 'txt', x: 352, y: 333, t: 'm', s: 30, align: 'left' }); S.del('box'); S.put({ id: 'box', k: 'box', x: 330, y: 300, w: 300, h: 64, fill: 'none' }); S.snap(S.w('letter'), 0.4);
  S.put({ id: 'match', k: 'txt', x: 480, y: 410, num: 8000000, fmt: 'int', unit: ' match', s: 30, face: 'strong' }); S.snap(S.w('eight'), 0.8);
  const NAMES = ['mabel', 'mac', 'madi', 'mae', 'mag', 'mai', 'mal', 'mara', 'max', 'mia', 'mila', 'moe'];
  const g = S.strip('m:', NAMES.map(t => ({ key: t, t, s: 17 })), { w: 90 }); S.snap(S.w('order'), 0.8);
  S.strip('m:', NAMES.map(t => ({ key: t, t, s: 17, hot: 1 })), { w: 90 }); S.lat(4e-2); S.put({ id: 'best', k: 'txt', x: 1000, y: 410, t: 'top 5?', s: 24, face: 'strong', col: 'hero' }); S.snap(S.w('long'), 1.2);
  // the trie
  S.del('match', 'best', 'm:*'); S.strip('m:', NAMES.map(t => ({ key: t, t, s: 17 })), { w: 90 });
  const N = { r: [800, 250], m: [800, 330], i: [800, 420], a: [800, 510], a1: [660, 330], e: [940, 330], o: [900, 420], l: [700, 420] };
  const node = (id, t, hot = 0) => S.put({ id: `tn:${id}`, k: 'node', x: N[id][0], y: N[id][1], t, r: 26, s: 19, hot });
  const edge = (a, b, hot = 0) => S.put({ id: `te:${b}`, k: 'line', x0: N[a][0], y0: N[a][1] + 26, x1: N[b][0], y1: N[b][1] - 26, head: true, hs: 8, lw: hot ? 3 : 2, col: hot ? 'hero' : 'line' });
  S.put({ id: 'tn:r', k: 'node', x: 800, y: 250, r: 10 }); node('a1', 'a'); node('m', 'm'); node('e', 'e'); edge('r', 'a1'); edge('r', 'm'); edge('r', 'e');
  const TS = ['', { t: 'm', p: '6' }, '', { t: 'a', p: '-' }, '', '', { t: 'i', p: '9' }, '', { t: 'e', p: '-' }, { t: 'a', p: '·' }, '', ''];
  S.strip('m:', TS.map((c, i) => c ? { key: `t${i}`, t: c.t, ptr: 1, p: c.p } : { key: `x${i}`, t: '' }), { w: 90 }); S.snap(S.w('letters'), 1.0);
  node('m', 'm', 1); edge('r', 'm', 1); S.snap(S.w('m'), 0.4);
  node('l', 'l'); node('o', 'o'); node('i', 'i', 1); edge('m', 'l'); edge('m', 'o'); edge('m', 'i', 1); S.set('typed', { t: 'mi' }); S.snap(S.w('i'), 0.4);
  node('a', 'a', 1); edge('i', 'a', 1); S.set('typed', { t: 'mia' }); S.snap(S.w('a'), 0.4);
  S.put({ id: 'hops', k: 'txt', x: 870, y: 560, t: '3 hops', s: 24, face: 'strong', col: 'hero' }); S.snap(S.w('hops'), 0.5);
  const top5 = ['mia', 'mia.k', 'miami', 'mia_r', 'miaow'];
  S.put({ id: 'list', k: 'box', x: 1000, y: 440, w: 200, h: 168, fill: 'cream' }, { id: 'lead', k: 'line', x0: 826, y0: 510, x1: 1000, y1: 510, dash: [5, 5], lw: 2 }, ...top5.map((t, i) => ({ id: `l${i}`, k: 'txt', x: 1022, y: 462 + i * 30, t, s: 18, align: 'left', face: i ? 'label' : 'strong' })));
  S.snap(S.w('five'), 0.9);
  S.lat(3e-7); S.del('hops'); S.snap(S.w('length'), 0.7);
  S.chip('N = 100M | TRIE'); S.snap(S.w(['trie', 'try']), 0.5);
  // boxes and arrows outgrow the names; packed into one block
  S.put({ id: 'b1', k: 'bar', x: 1255, y: 470, w: 295, label: 'the names', val: '1 GB', v: 0.3 }, { id: 'b2', k: 'bar', x: 1255, y: 540, w: 295, label: 'boxes and arrows', val: '4 GB', v: 0.92, hot: 1 }); S.snap(S.w('larger'), 0.9);
  const PK = ['m', 'a', 'e', 'i', 'l', 'o', 'a', 'mia', 'mia.k', 'miami', 'mia_r', 'miaow'];
  S.strip('m:', PK.map((t, i) => ({ key: `p${i}`, t, s: i > 6 ? 15 : 22, hot: [0, 3, 6].includes(i) ? 1 : 0 })), { w: 90 }); S.set('b2', { label: 'packed in one block', val: '1.3 GB', v: 0.34, hot: 0 }); S.snap(S.w('squeeze'), 1.1);
  return S.done('eight million match m; the trie; three hops; packed into one block');
}
