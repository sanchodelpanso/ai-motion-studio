// Scene 10 · writes. A hundred thousand changes a second scattered over the disk (orange); a log at the end; changes
// sorted in memory; written out as one sorted file; files merged; the LSM tree; a read may open every file.
import { scene } from '../kit.mjs';
export function build() {
  const S = scene('writes');
  S.chip('N = 1B | B+ TREE').dial(4);
  const disk = (cells) => S.strip('d:', cells.map((c, i) => ({ key: i, n: String(i), page: !c.t, ...c })), { y: 720, h: 66, w: 80, label: 'disk', x0: 330 });
  const plain = () => Array(14).fill(0).map(() => ({ t: '' }));
  let g = disk(plain()); S.put({ id: 'bt', k: 'icon', name: 'tree', x: 800, y: 380, s: 260, lw: 2.2 }, { id: 'btr', k: 'line', x0: 800, y0: 500, x1: 800, y1: 600, head: true, col: 'hero', lw: 2.6 }); S.snap(0);
  S.chip('N = 1B'); S.del('btr'); S.snap(S.w('writing'), 0.5);
  const tc = S.w('changes'); S.set('bt', { x: 280, s: 200, col: 'muted' }); S.snap(tc - 0.6, 0.7);
  S.put({ id: 'seen', k: 'box', x: 560, y: 300, w: 300, h: 64, t: 'mia · last seen: now', s: 20, fill: 'cream' }); S.snap(tc + 0.3, 0.7);
  S.put({ id: 'rate', k: 'txt', x: 1060, y: 332, num: 100000, fmt: 'int', unit: ' / s', s: 30, face: 'strong' }); S.snap(S.w('hundred'), 0.8);
  const hits = [2, 9, 5, 12, 0, 7];
  const t0 = S.w('page'), t1 = S.w('back');
  hits.forEach((h, k) => { const c = plain(); c[h].hot = 1; disk(c); S.snap(t0 + (t1 - t0 + 1.2) * k / hits.length, 0.25); });
  S.lat(1e-2); S.set('rate', { col: 'hero' }); S.snap(S.w('time'), 0.5);
  // the log at the end; sorted changes in memory
  S.del('rate', 'seen', 'bt'); disk([...plain().slice(0, 10).map(() => ({ t: '' })), { t: 'mia', s: 15 }, { t: 'ben', s: 15 }, { t: '', ghost: 1 }, { t: '', ghost: 1 }]); S.put({ id: 'log', k: 'bracket', x0: 330 + 10 * 80 + 4, x1: 330 + 14 * 80 - 4, y: 820, below: true, t: 'log' }); S.lat(1e-5); S.snap(S.w('end'), 0.9);
  const MEM = ['ana', 'ben', 'kai', 'mia', 'noa'];
  const mem = (n, hot = -1) => S.strip('m:', [...MEM.slice(0, n).map((t, i) => ({ key: t, t, hot: i === hot ? 1 : 0 })), ...Array(8 - n).fill(0).map((_, i) => ({ key: `e${n + i}`, t: '' }))], { y: 560, h: 66, w: 80, label: 'memory', x0: 330 });
  mem(2); S.snap(S.w('memory'), 0.8);
  mem(5, 3); S.snap(S.w('order'), 0.8);
  // written out as one sorted file in a single pass; files on disk, merged in the background
  const F = (id, y, t, o = {}) => ({ id, k: 'box', x: 640, y, w: 240, h: 60, t, s: 17, fill: 'cream', ...o });
  S.put(F('f1', 460, 'file 1 · sorted'), { id: 'fcap', k: 'cap', x: 640, y: 278, t: 'files on disk' }, { id: 'fw', k: 'line', x0: 600, y0: 556, x1: 660, y1: 524, head: true, dash: [6, 5], lw: 2.2 }); mem(0); S.snap(S.w('pass'), 1.1);
  S.del('fw'); S.put(F('f2', 385, 'file 2 · sorted'), F('f3', 310, 'file 3 · sorted')); S.snap(S.w('background'), 0.8);
  S.put({ id: 'fm', k: 'box', x: 960, y: 340, w: 230, h: 60, t: 'one bigger file', s: 17, fill: 'cream' }, { id: 'ma', k: 'line', x0: 884, y0: 415, x1: 956, y1: 385, head: true, lw: 2.4 }, { id: 'mb', k: 'line', x0: 884, y0: 340, x1: 956, y1: 362, head: true, lw: 2.4 });
  S.set('f2', { a: 0.35 }); S.set('f3', { a: 0.35 }); S.snap(S.w('merged'), 1.0);
  S.chip('N = 1B | LSM TREE'); S.put({ id: 'ao', k: 'tag', x: 44, y: 132, t: 'append only', s: 28 }); S.lat(1e-5); S.snap(S.w(['lsm', 'l-s-m', 'l', 'tree']), 0.6);
  // reading pays
  S.del('ao', 'log', 'ma', 'mb'); S.set('f2', { a: 1 }); S.set('f3', { a: 1 }); S.set('fm', { t: 'file 4 · sorted' }); S.tags('mia'); S.snap(S.w('reading'), 0.6);
  S.put({ id: 'any', k: 'txt', x: 1075, y: 450, t: '?', s: 40, face: 'strong', col: 'hero' }); S.snap(S.w('files'), 0.4);
  S.del('any'); S.set('f3', { hot: 1 }); S.tags('mia', 'taken'); S.lat(1e-4); S.snap(S.w('exists'), 0.6);
  S.set('f3', { hot: 0 }); S.tags('mia_x9'); S.snap(S.w('free'), 0.5);
  ['f3', 'f2', 'f1', 'fm'].forEach(f => S.set(f, { hot: 1 })); S.tags('mia_x9', 'free'); S.lat(4e-4); S.snap(S.w('every'), 0.9);
  return S.done('changes scattered over the disk; the log; sorted in memory; sorted files merged; the LSM tree; a free name opens every file');
}
