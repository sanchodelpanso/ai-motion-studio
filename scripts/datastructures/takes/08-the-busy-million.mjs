// Scene 8 · the busy million. Forty thousand to rank (orange); a shelf of a million answers found by a hash map; a
// chain most recent first, two arrows each; the hit is cut out and moved to the front; the back drops off.
import { scene } from '../kit.mjs';
export function build() {
  const S = scene('the-busy-million');
  S.chip('N = 100M | GRAPH').dial(3);
  S.snap(0);
  S.chip('N = 100M'); S.tags('people you may know', null);
  [['you', 800, 300]].concat([0, 1, 2, 3, 4].map(i => [`f${i}`, 560 + i * 120, 400])).forEach(([id, x, y]) => S.put({ id: `pn:${id}`, k: 'node', x, y, r: id === 'you' ? 24 : 16, t: id === 'you' ? 'you' : '', s: 15 }));
  [0, 1, 2, 3, 4].forEach(i => S.put({ id: `pe:${i}`, k: 'line', x0: 800, y0: 324, x1: 560 + i * 120, y1: 384, lw: 1.8 }));
  S.snap(S.w('follow'), 0.9);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = 520 + i * 120 + j * 26; S.put({ id: `pf:${i}${j}`, k: 'node', x, y: 490, r: 9 }, { id: `pg:${i}${j}`, k: 'line', x0: 560 + i * 120, y0: 416, x1: x, y1: 481, lw: 1.4, col: 'muted' }); }
  S.put({ id: 'rank', k: 'txt', x: 800, y: 560, num: 40000, fmt: 'int', unit: ' to rank', s: 30, face: 'strong', col: 'hero' }); S.lat(4e-3); S.snap(S.w('forty'), 1.0);
  // the shelf: a million answers, found by one jump
  S.del('pn:*', 'pe:*', 'pf:*', 'pg:*', 'rank');
  S.put({ id: 'asleep', k: 'txt', x: 800, y: 330, t: '1,000,000 come back', s: 30, face: 'strong' }); S.snap(S.w('asleep'), 0.8);
  const HM = ['', '•', '', '•', '•', '', '•', '', '•'];
  HM.forEach((t, i) => S.put({ id: `h${i}`, k: 'box', x: 440 + i * 80, y: 250, w: 72, h: 60, fill: 'cream' }, ...(t ? [{ id: `hd${i}`, k: 'txt', x: 476 + i * 80, y: 280, t: '•', s: 26, face: 'strong' }] : [])));
  S.put({ id: 'hmc', k: 'cap', x: 420, y: 280, t: 'hash map', align: 'right' }); S.del('asleep'); S.snap(S.w('shelf'), 1.0);
  S.lat(1e-7); S.set('h3', { hot: 1 }); S.snap(S.w('jump'), 0.5);
  // the chain, most recent first, two arrows each; on the strip each cell holds its value and two addresses
  const CH = ['zoe', 'kai', 'ana', 'mia', 'eli', 'ben'];
  const chain = (names, hot = -1) => { S.del('c:*'); names.forEach((t, i) => { const x = 400 + i * 140; S.put({ id: `c:${t}`, k: 'box', x, y: 430, w: 96, h: 64, t, s: 22, hot: i === hot ? 1 : 0 }); if (i) S.put({ id: `c:f${i}`, k: 'line', x0: x - 40, y0: 452, x1: x - 4, y1: 452, head: true, hs: 8, lw: 2 }, { id: `c:b${i}`, k: 'line', x0: x - 4, y0: 472, x1: x - 40, y1: 472, head: true, hs: 8, lw: 2 }); }); S.put({ id: 'c:front', k: 'cap', x: 400, y: 520, t: 'front' }, { id: 'c:back', k: 'cap', x: 1196, y: 520, t: 'back', align: 'right' }); };
  chain(CH); S.snap(S.w('longest'), 1.0);
  const AT = { ana: 0, zoe: 2, mia: 3, kai: 5, eli: 7, ben: 9 };
  const cellsOf = (order, hot) => Array(10).fill(0).map((_, k) => { const t = Object.keys(AT).find(n => AT[n] === k); if (!t) return { key: `e${k}`, t: '' }; const i = order.indexOf(t); return { key: t, t, ptr: 2, q: i > 0 ? String(AT[order[i - 1]]) : '-', p: i < order.length - 1 ? String(AT[order[i + 1]]) : '-', hot: t === hot ? 1 : 0 }; });
  const g = S.strip('m:', cellsOf(CH), { w: 124 }); S.snap(S.w('arrows'), 0.9);
  // a hit: jump to mia, cut it out, put it at the front
  S.put({ id: 'hj', k: 'line', x0: 716, y0: 312, x1: 830, y1: 426, head: true, col: 'hero', lw: 3 }); chain(CH, 3); S.strip('m:', cellsOf(CH, 'mia'), { w: 124 }); S.leap('mj', g, -1, 3, { col: 'hero', lift: 50, t: 'one jump' }); S.snap(S.w('cut'), 0.9);
  const NEW = ['mia', 'zoe', 'kai', 'ana', 'eli', 'ben'];
  S.del('hj', 'mj'); chain(NEW, 0); S.strip('m:', cellsOf(NEW, 'mia'), { w: 124 }); S.snap(S.w('front'), 1.2);
  // a new answer: the back drops off
  const N2 = ['ivy', 'mia', 'zoe', 'kai', 'ana', 'eli'];
  AT.ivy = 9; delete AT.ben; chain(N2, 0); S.strip('m:', cellsOf(N2, 'ivy'), { w: 124 }); S.snap(S.w('drops'), 1.2);
  S.chip('N = 100M | LRU CACHE'); S.snap(S.w('cache'), 0.5);
  return S.done('forty thousand to rank; the shelf; the chain with two arrows; a hit moves to the front; the back drops off');
}
