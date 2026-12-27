// Scene 3 · ten thousand. A queue on a block: serving the front shifts everyone (fifty million moves); the ring
// buffer moves nothing; a stack; the second trick, an arrow; the linked list scattered across the strip.
import { scene } from '../kit.mjs';
const Q = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', 'oto', 'ray'];
export function build() {
  const S = scene('ten-thousand');
  S.chip('N = 10').dial(0);
  const TEN = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', 'zoe'];
  S.strip('m:', TEN.map((t, i) => ({ key: i, t })), { x0: 330 }); S.snap(0);
  S.chip('N = 10K').dial(1); S.snap(S.w('dial'), 1.4);
  // the line, waiting in the array
  const line = (names, o = {}) => S.strip('q:', [...names.map(t => ({ key: t, t, hot: (o.hot ?? []).includes(t) ? 1 : 0 })), ...Array(Math.max(0, 11 - names.length)).fill(0).map((_, i) => ({ key: `e${o.e ?? 0}-${i}`, t: '' })), { key: 'gap', t: '…', n: '' }, { key: 'last', t: 'ty', n: '9,999' }]);
  S.del('m:*'); let g = line(Q); S.tags('waiting', '10,000', 0); S.snap(S.w('line'), 0.9);
  // serve the front: everyone steps forward, every time
  S.put({ id: 'moves', k: 'txt', x: 800, y: 360, num: 0, fmt: 'int', s: 64, face: 'strong' }, { id: 'movescap', k: 'cap', x: 800, y: 418, t: 'moves', align: 'center' });
  line(Q.slice(1), { e: 1 }); S.del('q:e1-0'); S.strip('q:', [{ key: 'hole', t: '' }, ...Q.slice(1).map(t => ({ key: t, t })), { key: 'gap', t: '…', n: '' }, { key: 'last', t: 'ty', n: '9,999' }]); S.snap(S.w('empty'), 0.6);
  line(Q.slice(1), { hot: Q.slice(1), e: 2 }); S.set('moves', { num: 10, col: 'hero' }); S.snap(S.w('forward'), 0.9);
  line(Q.slice(2), { hot: Q.slice(2), e: 3 }); S.set('moves', { num: 19 }); S.snap(S.w('time'), 0.9);
  line(Q.slice(2), { e: 3 }); S.set('moves', { num: 49995000 }); S.snap(S.w('fifty'), 2.2);
  // the fix: two offsets, nothing moves
  const R = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', '', '', ''];
  const ring = (names) => S.strip('r:', names.map((t, i) => ({ key: i, t })));
  S.del('q:*', 'moves'); g = ring(R); S.put({ id: 'moves0', k: 'txt', x: 800, y: 360, t: '0', s: 64, face: 'strong' }); S.tags(null); S.snap(S.w('nothing'), 0.9);
  const flag = (id, i, t) => S.put({ id, k: 'txt', x: g.x(i), y: g.bot + 64, t, s: 19, face: 'strong', col: 'hero' }, { id: id + ':l', k: 'line', x0: g.x(i), y0: g.bot + 48, x1: g.x(i), y1: g.bot + 30, head: true, hs: 8, lw: 2.4, col: 'hero' });
  flag('fs', 0, 'start'); S.snap(S.w('starts'), 0.5);
  flag('fe', 9, 'end'); S.snap(S.w('ends'), 0.5);
  R[0] = ''; ring(R); flag('fs', 1, 'start'); S.snap(S.w('forward'), 0.7);
  R[9] = 'oto'; R[10] = 'ray'; R[11] = 'sam'; ring(R); S.snap(S.w('last'), 0.7);
  R[0] = 'tia'; ring(R); flag('fe', 0, 'end'); S.leap('wrap', g, 11, 0, { under: true, col: 'hero', lift: 46 }); S.snap(S.w('wraps'), 1.0);
  S.put({ id: 'ringic', k: 'icon', name: 'ring', x: 800, y: 330, s: 300, lw: 2.4 }); S.del('moves0', 'movescap'); S.snap(S.w('buffer'), 0.9);
  S.chip('N = 10K | QUEUE'); S.snap(S.w('queue'), 0.5);
  // a stack: one offset at one end
  S.del('ringic', 'wrap', 'fs', 'fs:l', 'fe', 'fe:l', 'r:*');
  const ST = ['name: mia', 'photo', 'bio'];
  const stack = (n) => { g = S.strip('s:', [...ST.slice(0, n).map((t, i) => ({ key: i, t: t.split(':')[0], s: 18 })), ...Array(12 - n).fill(0).map((_, i) => ({ key: `e${i + n}`, t: '' }))]); ST.forEach((t, i) => { if (i < n) S.put({ id: `st:${i}`, k: 'box', x: 680, y: 480 - i * 78, w: 240, h: 66, t, s: 20 }); else S.del(`st:${i}`); }); flag('ft', n - 1, 'top'); };
  stack(3); S.snap(S.w('same'), 0.9);
  S.chip('N = 10K | STACK'); S.snap(S.w('stack'), 0.5);
  stack(2); S.put({ id: 'undo', k: 'tag', x: 960, y: 324, t: 'undo', hot: 1, s: 22 }); S.snap(S.w('undo'), 0.7);
  // the middle leaves: the gap closes by shifting
  S.del('st:*', 'undo', 'ft', 'ft:l', 's:*');
  const L8 = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia'];
  const lst = (names, o = {}) => S.strip('l:', [...names.map(t => ({ key: t, t, hot: (o.hot ?? []).includes(t) ? 1 : 0, ...(o.ptr ? { ptr: 1, p: o.p?.[t] ?? '' } : {}) })), ...Array(12 - names.length).fill(0).map((_, i) => ({ key: `e${names.length + i}`, t: '' }))]);
  g = lst(L8); S.chip('N = 10K'); S.snap(S.w('middle'), 0.9);
  lst(L8, { hot: ['kai'] }); S.snap(S.w('gives'), 0.4);
  lst(L8.filter(t => t !== 'kai'), { hot: ['lea', 'max', 'mia'] }); S.snap(S.w('shifts'), 0.9);
  // the second trick: every slot holds the next one's address
  const P8 = Object.fromEntries(L8.map((t, i) => [t, i < 7 ? String(i + 1) : '-']));
  g = lst(L8, {}); S.snap(S.w('trick'), 0.8);
  lst(L8, { ptr: 1, p: P8 }); S.snap(S.w('address'), 0.8);
  L8.forEach((t, i) => S.put({ id: `ch:${t}`, k: 'box', x: 290 + i * 128, y: 330, w: 92, h: 66, t, s: 22 }, ...(i < 7 ? [{ id: `cha:${i}`, k: 'line', x0: 386 + i * 128, y0: 363, x1: 414 + i * 128, y1: 363, head: true, lw: 2.4, hs: 9 }] : [])));
  for (let i = 0; i < 7; i++) S.leap(`la:${i}`, g, i, i + 1, { lift: 18 }); S.snap(S.w('arrow'), 0.9);
  lst(L8, { ptr: 1, p: { ...P8, kai: '', ida: '5' } }); S.set('l:kai', { t: '', p: '' }); S.del('la:3', 'la:4'); S.leap('la:35', g, 3, 5, { lift: 34, col: 'hero', lw: 3 }); S.del('ch:kai', 'cha:3', 'cha:4'); S.put({ id: 'chb', k: 'arc', x0: 290 + 3 * 128 + 46, y0: 328, x1: 290 + 5 * 128 + 46, y1: 328, lift: 34, col: 'hero', lw: 3, head: true }); S.snap(S.w('repoint'), 0.9);
  // the linked list on the strip: scattered
  S.chip('N = 10K | LINKED LIST'); S.snap(S.w('list'), 0.5);


  S.del('la:*'); lst(['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia'].slice(0, 0)); S.snap(S.w('strip'), 0.8);
  const AT = { eli: 0, ana: 2, lea: 4, ida: 6, ben: 9, kai: 10 }, nx = { ana: 9, ben: 0, eli: 6, ida: 10, kai: 4, lea: '-' };
  g = S.strip('l:', Array(12).fill(0).map((_, i) => { const t = Object.keys(AT).find(k => AT[k] === i); return t ? { key: t, t, ptr: 1, p: String(nx[t]) } : { key: `e${i}`, t: '' }; }));
  const hops = [[2, 9], [9, 0], [0, 6], [6, 10], [10, 4]];
  hops.forEach(([a, b], i) => S.leap(`hop:${i}`, g, a, b, { lift: 26 + i * 7, col: a <= 7 && b <= 7 ? 'line' : 'hero', lw: 2.6 }));
  S.snap(S.w('does'), 1.2);
  S.put({ id: 'nb', k: 'bracket', x0: g.x(0) - 44, x1: g.x(7) + 44, y: g.bot + 40, below: true, t: '64 B fetched' }); S.snap(S.w('neighbourhood'), 0.7);
  S.put({ id: 'b1', k: 'bar', x: 330, y: 470, w: 520, label: 'walking 10,000 neighbours', val: '10 µs', v: 0.04 }); S.snap(S.w('walking'), 0.7);
  S.put({ id: 'b2', k: 'bar', x: 330, y: 540, w: 520, label: 'walking 10,000 arrows', val: '1 ms', v: 0.96, hot: 1 }); S.snap(S.w('hundred'), 1.2);
  S.put({ id: 'cut', k: 'tag', x: 940, y: 505, t: 'cut here?', s: 20 }); S.snap(S.w('find'), 0.6);
  hops.forEach((_, i) => S.set(`hop:${i}`, { col: 'hero', lw: 3.4 })); S.snap(S.w('walk'), 0.6);
  S.set('cut', { t: 'cut here', hot: 1 }); hops.forEach((_, i) => S.set(`hop:${i}`, { lw: 2.6, col: 'muted' })); S.set('l:kai', { hot: 1 }); S.snap(S.w('exactly'), 0.6);
  S.del('b1', 'b2'); S.snap(S.w('thought'), 0.9);
  return S.done('the queue shifts; the ring buffer; the stack; the arrow; the linked list scattered');
}
