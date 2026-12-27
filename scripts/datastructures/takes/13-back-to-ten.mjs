// Scene 13 · back to ten. The whole board, each structure with its marks (leaps, arrows, ≈); where the arrows went;
// the clock; the box at three billion: taken is a page or two, free a few bits; the ten names in one block.
import { scene } from '../kit.mjs';
const BOARD = [['array', 'j'], ['queue', 'j'], ['stack', 'j'], ['linked list', 'a'], ['sorted array', 'j'], ['hash map', 'j'], ['balanced tree', 'a'], ['binary heap', 'j'], ['trie', 'a'], ['graph', 'j'], ['LRU cache', 'ja'], ['B+ tree', 'ja'], ['LSM tree', 'j'], ['Bloom filter', 'j~'], ['HyperLogLog', 'j~']];
const ICON = { array: 'row', queue: 'ring', stack: 'stack', 'linked list': 'chain', 'sorted array': 'row', 'hash map': 'table', 'balanced tree': 'tree', 'binary heap': 'tree', trie: 'trie', graph: 'web', 'LRU cache': 'chain', 'B+ tree': 'pages', 'LSM tree': 'files', 'Bloom filter': 'bits', HyperLogLog: 'bits' };
export function build() {
  const S = scene('back-to-ten');
  S.chip('N = 10B | HYPERLOGLOG').dial(5);
  S.snap(0);
  S.chip('THE WHOLE BOARD');
  BOARD.forEach(([n, m], i) => { const x = 240 + (i % 5) * 280, y = 270 + Math.floor(i / 5) * 190; S.put({ id: `ic${i}`, k: 'icon', name: ICON[n], x, y, s: 130, lw: 2 }, { id: `lb${i}`, k: 'txt', x, y: y + 70, t: n, s: 19, face: 'strong' }, { id: `mk${i}`, k: 'txt', x, y: y + 96, t: m.split('').map(c => c === 'j' ? 'jump' : c === 'a' ? 'arrows' : '≈').join(' + '), s: 16, col: m.includes('~') ? 'hero' : m.includes('a') ? 'ink' : 'muted' }); });
  S.snap(S.w('board'), 1.4);
  S.each('mk', e => ({ s: 18 })); S.snap(S.w('lie'), 0.6);
  // where the arrows went
  S.snap(S.w('arrows'), 0.4);
  const strike = (i, t) => { S.set(`ic${i}`, { col: 'muted' }); S.put({ id: `fx${i}`, k: 'txt', x: 240 + (i % 5) * 280, y: 270 + Math.floor(i / 5) * 190 + 122, t, s: 16, face: 'strong', col: 'hero' }); };
  strike(7, 'one plain block'); S.snap(S.w('heap'), 0.5);
  strike(9, 'two flat blocks'); S.snap(S.w('graph'), 0.5);
  strike(8, 'packed in one'); S.snap(S.w('packed'), 0.5);
  strike(11, 'pages = sorted arrays'); S.snap(S.w('page'), 0.5);
  strike(5, 'groups of neighbours'); S.snap(S.w('group'), 0.5);
  // the clock
  S.del('ic*', 'lb*', 'mk*', 'fx*'); S.snap(S.w('reason'), 0.5);
  S.put({ id: 'k1', k: 'bar', x: 400, y: 330, w: 700, label: 'next door', val: '1 s', v: 0.01 }, { id: 'k2', k: 'bar', x: 400, y: 400, w: 700, label: 'memory', val: '2 min', v: 0.12 }, { id: 'k3', k: 'bar', x: 400, y: 470, w: 700, label: 'disk page', val: '> 1 day', v: 1 });
  S.chip('THE CLOCK'); S.snap(S.w('clock'), 0.9);
  const TEN = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', 'zoe'];
  const g = S.strip('m:', TEN.map((t, i) => ({ key: i, t })), { x0: 330 }); S.set('k2', { hot: 1 }); S.snap(S.w('hundred'), 0.8);
  S.strip('m:', TEN.map((t, i) => ({ key: i, t, hot: i < 8 ? 1 : 0 })), { x0: 330 }); S.put({ id: 'nb', k: 'bracket', x0: g.x(0) - 44, x1: g.x(7) + 44, y: g.bot + 40, below: true, t: '64 B' }); S.set('k2', { hot: 0 }); S.snap(S.w('together'), 0.8);
  S.del('k1', 'k2', 'k3'); S.put({ id: 'pk', k: 'icon', name: 'row', x: 800, y: 420, s: 360, lw: 2.4 }); S.snap(S.w('packed'), 0.8);
  // the box at three billion
  S.del('pk', 'nb', 'm:*'); S.chip('N = 3B').dial(4.4, 0, '3,000,000,000'); S.tags('mia'); S.snap(S.w('box'), 0.9);
  S.tags('mia', 'taken'); S.put({ id: 'tk', k: 'icon', name: 'pages', x: 560, y: 450, s: 230, lw: 2.2 }, { id: 'tkc', k: 'txt', x: 560, y: 590, t: '1 or 2 pages', s: 20, face: 'strong' }); S.snap(S.w('taken'), 0.8);
  S.tags('mia_x9', 'free'); S.put({ id: 'fr', k: 'icon', name: 'bits', x: 1040, y: 450, s: 260, lw: 2.2 }, { id: 'frc', k: 'txt', x: 1040, y: 590, t: '7 bits', s: 20, face: 'strong' }); S.snap(S.w('free') + 0.2, 0.8);
  // back to ten
  S.del('tk', 'tkc', 'fr', 'frc'); S.chip('N = 10'); S.dial(0); S.tags(null); S.strip('m:', TEN.map((t, i) => ({ key: i, t, hot: i === 7 ? 1 : 0 })), { x0: 330 }); S.snap(S.w('family'), 1.4);
  S.chip('N = 10B'); S.dial(5); S.snap(S.w('billion'), 1.6);
  [['tree', 560], ['ring', 800], ['web', 1040]].forEach(([n, x]) => S.put({ id: `sh:${n}`, k: 'icon', name: n, x, y: 440, s: 170, col: 'muted', lw: 2 })); S.snap(S.w('think'), 0.9);
  S.del('sh:*'); S.strip('m:', TEN.map((t, i) => ({ key: i, t })), { x0: 330 }); S.snap(S.w('there'), 1.2);
  return S.done('the whole board with its marks; where the arrows went; the clock; taken and free at three billion; back to ten', { transition: { kind: 'dissolve', length: 0.8 } });
}
