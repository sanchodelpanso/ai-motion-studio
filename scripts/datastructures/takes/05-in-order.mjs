// Scene 5 · in order, and what is next. A search tree built on the strip (two addresses a cell); lopsided, then
// balanced; a range walk scattered over the strip; timers; the heap: a tree with no arrows, a plain block.
import { scene } from '../kit.mjs';
const TP = [[800, 290], [640, 380], [960, 380], [560, 470], [720, 470], [880, 470], [1040, 470]];
const TN = ['mia', 'eli', 'sam', 'ben', 'kai', 'noa', 'zoe'];
export function build() {
  const S = scene('in-order');
  S.chip('N = 1M | HASH MAP').dial(2).tags('mia … mio', '?', 0);
  const tree = (pre, names, o = {}) => { S.del(pre + '*'); names.forEach((t, i) => { if (t == null) return; const [x, y] = o.pos?.[i] ?? TP[i]; S.put({ id: `${pre}n${i}`, k: 'node', x, y, t, r: 30, s: 19, hot: (o.hot ?? []).includes(i) ? 1 : 0 }); if (i) { const pi = Math.floor((i - 1) / 2), [px, py] = o.pos?.[pi] ?? TP[pi]; S.put({ id: `${pre}e${i}`, k: 'line', x0: px, y0: py + 30, x1: x, y1: y - 30, head: !o.noHeads, lw: 2.2, col: o.noHeads ? 'muted' : 'line', hs: 9 }); } }); };
  // the strip: where each name sits, with its two addresses
  const AT = [6, 1, 8, 3, 9, 4, 0], cellsT = (hot = []) => Array(10).fill(0).map((_, k) => { const i = AT.indexOf(k); if (i < 0) return { key: `e${k}`, t: '' }; const l = AT[2 * i + 1], r = AT[2 * i + 2]; return { key: TN[i], t: TN[i], ptr: 2, q: l != null ? String(l) : '-', p: r != null ? String(r) : '-', hot: hot.includes(i) ? 1 : 0 }; });
  let g = S.strip('m:', cellsT(), { w: 124 });
  S.snap(0);
  S.tags(null); S.chip('N = 1M'); tree('t:', TN.slice(0, 3)); S.snap(S.w('order'), 0.9);
  tree('t:', TN.slice(0, 3)); S.put({ id: 'lt', k: 'txt', x: 560, y: 330, t: 'smaller', s: 16, col: 'muted' }, { id: 'rt', k: 'txt', x: 1040, y: 330, t: 'larger', s: 16, col: 'muted' }); S.snap(S.w('smaller'), 0.7);
  tree('t:', TN, { hot: [0, 1, 4] }); S.snap(S.w('walks'), 1.0);
  tree('t:', TN); S.del('lt', 'rt'); S.snap(S.w('shifts'), 0.5);
  // lopsided: alphabetical sign-ups make a chain
  const CH = ['ana', 'ben', 'eli', 'ida', 'kai'];
  S.del('t:*'); CH.forEach((t, i) => S.put({ id: `c:n${i}`, k: 'node', x: 600 + i * 90, y: 280 + i * 60, t, r: 28, s: 18 }, ...(i ? [{ id: `c:e${i}`, k: 'line', x0: 600 + (i - 1) * 90 + 22, y0: 280 + (i - 1) * 60 + 18, x1: 600 + i * 90 - 22, y1: 280 + i * 60 - 18, head: true, lw: 2.2, hs: 9 }] : [])));
  S.snap(S.w('lopsided'), 1.0);
  S.del('c:*'); tree('t:', ['eli', 'ben', 'kai', 'ana', null, 'ida', null]); S.snap(S.w('rotates'), 1.1);
  tree('t:', TN); S.chip('N = 1M | BALANCED TREE'); S.snap(S.w('balanced'), 0.6);
  // a range: walk down to mia, then along; every hop leaves the neighbourhood
  S.tags('mia … mio'); S.snap(S.w('between'), 0.4);
  tree('t:', TN, { hot: [0] }); S.strip('m:', cellsT([0]), { w: 124 }); S.snap(S.w('walk'), 0.6);
  [[6, 4], [4, 9], [9, 0], [0, 8]].forEach(([a, b], i) => S.leap(`hop${i}`, g, a, b, { lift: 24 + i * 8, col: 'hero' }));
  S.lat(2e-6); S.put({ id: 'waits', k: 'txt', x: 1404, y: 330, t: '20 waits', s: 26, face: 'strong', col: 'hero' }); S.snap(S.w('strip'), 1.2);
  // timers: which runs out next?
  S.del('hop*', 'waits', 't:*', 'm:*', 'meter'); S.tags(null); S.chip('N = 1M');
  const TM = [['code', '10m'], ['trial', '30d'], ['code', '2m'], ['reset', '1h'], ['code', '5m'], ['trial', '14d']];
  TM.forEach(([a, b], i) => S.put({ id: `tm${i}`, k: 'box', x: 330 + i * 160, y: 330, w: 140, h: 70, t: `${a} ${b}`, s: 18 }));
  S.snap(S.w('timer'), 1.0);
  S.set('tm2', { hot: 1 }); S.snap(S.w('next'), 0.6);
  // the heap: parents run out before children; the tree is a way of counting
  S.del('tm*');
  const HV = ['2m', '5m', '8m', '12m', '14m', '19m', '25m'];
  tree('h:', HV, { noHeads: true }); S.snap(S.w('parent'), 1.0);
  tree('h:', HV, { noHeads: true, hot: [0] }); S.snap(S.w('top'), 0.5);
  g = S.strip('m:', HV.map((t, i) => ({ key: t, t })), { w: 104 }); S.snap(S.w('strip'), 0.9);
  S.put({ id: 'na', k: 'tag', x: 44, y: 132, t: 'no arrows', s: 28 }); S.snap(S.w('arrows'), 0.5);
  S.leap('k1', g, 0, 1, { lift: 22, col: 'hero' }); S.leap('k2', g, 0, 2, { lift: 34, col: 'hero' }); S.snap(S.w('children'), 0.8);
  S.del('k1', 'k2'); S.leap('k3', g, 1, 3, { lift: 30, col: 'hero' }); S.leap('k4', g, 1, 4, { lift: 42, col: 'hero' }); S.snap(S.w('three'), 0.8);
  S.del('k3', 'k4'); S.put({ id: 'count', k: 'txt', x: 800, y: 600, t: 'children of slot i: 2i + 1, 2i + 2', s: 20, face: 'strong' }); S.snap(S.w('counting'), 0.7);
  // take the earliest: the last moves to the top and sinks, the tree and the strip together
  const heapAt = (vals, hot) => { tree('h:', [...vals, ...Array(7 - vals.length).fill(null)], { noHeads: true, hot: [hot] }); S.strip('m:', [...vals.map((t, i) => ({ key: t, t, hot: i === hot ? 1 : 0 })), { key: '2m', t: '', ghost: 1 }], { w: 104 }); };
  S.del('count'); tree('h:', ['', '5m', '8m', '12m', '14m', '19m', '25m'], { noHeads: true }); S.snap(S.w('earliest'), 0.8);
  heapAt(['25m', '5m', '8m', '12m', '14m', '19m'], 0); S.snap(S.w('top'), 1.0);
  heapAt(['5m', '25m', '8m', '12m', '14m', '19m'], 1); S.snap(S.w('sinks'), 0.9);
  heapAt(['5m', '12m', '8m', '25m', '14m', '19m'], 3); S.snap(S.w('place'), 0.9);
  S.put({ id: 'sw', k: 'txt', x: 800, y: 600, t: '20 swaps at most', s: 24, face: 'strong' }); S.snap(S.w('swaps'), 0.6);
  S.chip('N = 1M | BINARY HEAP'); S.snap(S.w('heap'), 0.5);
  return S.done('the search tree on the strip; balanced; the range walk; timers; the heap as a plain block');
}
