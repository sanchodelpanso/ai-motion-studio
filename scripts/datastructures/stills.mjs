// One still a scene (the creator reviews these before anything moves): each is a take of the scene's length with
// nothing keyed, built from the board's own parts (strip, picture, hud), every part given its spec.
//   node --import tsx scripts/datastructures/stage.mjs still [scene…]
import { readFileSync } from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), BOARD = 'every-data-structure';
const HOME = [0, 240, 0, 0, 0, 3000, 20, 900], BACK = [0, 215, 0, 0, 0, 3000, 20, 970];   // BACK: pulled out, the disk strip under the memory strip
const J = (o) => JSON.stringify(o);
const cells = (names, o = {}) => names.map((t, i) => ({ t, f: t === '' ? 'cream' : 'rest', ...(o[i] ?? {}) }));
const CHIPS = [['array', 'j'], ['queue', 'j'], ['stack', 'j'], ['linked list', 'a'], ['sorted array', 'j'], ['hash map', 'j'], ['balanced tree', 'a'], ['heap', 'j'], ['trie', 'a'], ['graph', 'xj'], ['LRU cache', 'ja'], ['B+ tree', 'ja'], ['LSM tree', 'j'], ['Bloom filter', 'j~'], ['HyperLogLog', 'j~']];
const board = (n, marks, o = {}) => ({ marks, chips: CHIPS.slice(0, n), ...o });
const DIAL = [['10', 'a family chat'], ['10,000', 'a small town'], ['1,000,000', 'a city'], ['100,000,000', 'a country'], ['1,000,000,000', 'the biggest apps'], ['10,000,000,000', 'more than people']];
const dial = (i, hot) => ({ i, n: DIAL[i][0], place: DIAL[i][1], hot });
const TEN = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', 'zoe'];
const E = (n) => Array(n).fill('');
const DISK = { gy: 860, h: 62, cw: 76, label: 'disk' };
const pages = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ page: true, f: 'cream', n: '', ...(o[i] ?? {}) }));
const BITS = '0100100000010010001000100010100000100001010000010100'.split('');

export const STILLS = {
  // 0103: the textbook shapes over the empty line of cells
  'the-box': () => ({
    hud: { box: { name: 'mia', stamp: 'taken', sub: '3,000,000,000' }, dial: dial(0), board: board(0, 0) },
    pic: { kind: 'shapes' },
    strips: [{ label: 'memory', cells: cells(E(12)) }],
  }),
  // 0203–0204: one sum, one jump; the neighbourhood fetched together
  'ten': () => ({
    hud: { box: { name: 'mia', stamp: 'taken' }, dial: dial(0), meter: { v: 1e-8, t: '10 ns' }, board: board(1, 1) },
    pic: { kind: 'row', names: TEN, on: 7 },
    strips: [{ label: 'memory', cells: cells(TEN, { 7: { f: 'chip' } }), arcs: [{ a: 0, b: 7, t: 'start + 7' }], brackets: [{ a: 0, b: 7, t: '64 B', below: true }] }],
  }),
  // 0306: the tidy chain on top; on the strip the same chain, every hop but one leaving the neighbourhood
  'ten-thousand': () => ({
    hud: { box: { label: 'waiting to sign up', name: '10,000' }, dial: dial(1), meter: { v: 1e-3, t: '1 ms', hot: true, label: '10,000 arrows' }, board: board(4, 2) },
    pic: { kind: 'chain', names: ['ana', 'ben', 'eli', 'ida', 'kai', 'lea'] },
    strips: [{ label: 'memory', cells: cells(['eli', '', 'ana', '', 'lea', '', 'ida', '', '', 'ben', 'kai', ''], { 0: { p: '6' }, 2: { p: '9' }, 4: { p: '-' }, 6: { p: '10' }, 9: { p: '0' }, 10: { p: '4' }, 11: { f: 'gap', n: '' } }),
      arcs: [{ a: 2, b: 9, col: 'hero', lift: 58 }, { a: 9, b: 0, col: 'hero', lift: 40 }, { a: 0, b: 6, lift: 22 }, { a: 6, b: 10, col: 'hero', lift: 30 }, { a: 10, b: 4, col: 'hero', lift: 48 }], brackets: [{ a: 0, b: 7, t: '64 B', below: true }] }],
  }),
  // 0404–0405: the name scrambled into its slot's number; one jump; a third of the slots empty
  'find-a-name': () => ({
    hud: { box: { name: 'mia', stamp: 'taken' }, dial: dial(2), meter: { v: 1e-7, t: '0.1 µs' }, board: board(6, 2) },
    pic: { kind: 'table', name: 'mia', slot: '417,203', note: 'about a third of the slots stay empty', slots: ['ria', '', 'sam', 'lou', '', 'mia', 'mio', 'ava', '', 'tom', 'ned', 'ivy', '', 'gus', 'uma', '', 'rex', 'amy', '', 'jon'] },
    strips: [{ label: 'memory', cw: 112, cells: cells(['lou', '', 'ria', '', 'mia', 'mio', '', 'tom', 'ava'], { 4: { f: 'chip' } }).map((cl, i) => ({ ...cl, n: `417,${199 + i}` })), arcs: [{ a: -1.2, b: 4, t: '417,203', lift: 46 }, { a: 4, b: 5, lift: 12, dash: [5, 5], lw: 2 }] }],
  }),
  // 0505: a tree that is one plain block; slot 0's children are slots 1 and 2, slot 1's are 3 and 4
  'in-order': () => ({
    hud: { box: { label: 'next to run out', name: '0:10' }, dial: dial(2), board: board(8, 2) },
    pic: { kind: 'tree', nodes: ['0:10', '0:25', '1:40', '2:00', '0:50', '9:15', '4:30'], slots: true, on: [0], r: 40, s: 19, gap: 150 },
    strips: [{ label: 'memory', cw: 104, cells: [...cells(['0:10', '0:25', '1:40', '2:00', '0:50', '9:15', '4:30'], { 0: { f: 'chip' } }), { f: 'gap', n: '' }, { t: '3:20', f: 'rest', n: '999,999' }],
      arcs: [{ a: 0, b: 1, lift: 14 }, { a: 0, b: 2, lift: 30 }, { a: 1, b: 3, lift: 30, dash: [6, 5] }, { a: 1, b: 4, lift: 46, dash: [6, 5] }] }],
  }),
  // 0602: three hops for three letters; each letter keeps its best five
  'as-you-type': () => ({
    hud: { box: { label: 'search', name: 'mia', list: [['mia', '2.1M'], ['mia.k', '890K'], ['miami', '610K'], ['mia_r', '402K'], ['miaow', '377K']] }, dial: dial(3), meter: { v: 3e-7, t: '0.3 µs' }, board: board(9, 2, { y: 330 }) },
    pic: { kind: 'trie', best: [['mia', '2.1M'], ['mia.k', '890K'], ['miami', '610K'], ['mia_r', '402K'], ['miaow', '377K']] },
    strips: [{ label: 'memory', cells: cells(['', 'top', '', 'i', '', '', '', 'm', '', 'a', '', ''], { 1: { p: '7' }, 7: { p: '3' }, 3: { p: '9' }, 9: { f: 'chip', p: '-' } }), arcs: [{ a: 1, b: 7, lift: 44 }, { a: 7, b: 3, lift: 28 }, { a: 3, b: 9, lift: 58, t: '3 hops' }] }],
  }),
  // 0704: the web is two flat blocks; offset 5 says 14, offset 6 says 17
  'who-follows-whom': () => ({
    hud: { box: { label: 'who does person 5 follow?', name: '2, 8, 9' }, dial: dial(3), board: board(10, 2) },
    pic: { kind: 'web', on: 5, links: [[5, 2], [5, 8], [5, 9], [1, 3], [2, 4], [3, 7], [4, 1], [6, 2], [7, 9], [8, 6], [9, 1], [1, 6], [3, 5], [4, 8], [6, 4], [7, 2], [2, 9], [8, 3]] },
    strips: [{ label: 'memory', cells: [{ t: '11', f: 'rest', n: '4' }, { t: '14', f: 'chip', n: '5' }, { t: '17', f: 'rest', n: '6' }, { t: '19', f: 'rest', n: '7' }, { f: 'gap', n: '' }, { t: '6', f: 'rest', n: '12' }, { t: '4', f: 'rest', n: '13' }, { t: '2', f: 'chip', n: '14' }, { t: '8', f: 'chip', n: '15' }, { t: '9', f: 'chip', n: '16' }, { t: '1', f: 'rest', n: '17' }, { t: '3', f: 'rest', n: '18' }].map(cl => ({ ...cl, face: 'numeral', s: 26 })),
      arcs: [{ a: 1, b: 7, lift: 40 }], brackets: [{ a: 0, b: 3, t: 'where each part begins', below: true }, { a: 7, b: 9, t: 'person 5 follows', below: true }] }],
  }),
  // 0804: the hash map jumps straight to the entry; its neighbours' arrows are repointed and it is at the front
  'the-busy-million': () => ({
    hud: { box: { label: 'people you may know', name: 'mia', list: [['kai'], ['zoe'], ['ben']] }, dial: dial(3), meter: { v: 1e-7, t: '0.1 µs' }, board: board(11, 2) },
    pic: { kind: 'lru', names: ['zoe', 'kai', 'ana', 'mia', 'eli', 'ben'], on: 3, slots: ['a', '', 'b', 'c', '', 'd', 'e', '', 'f'], slot: 3 },
    strips: [{ label: 'memory', cells: cells(['ana', '', 'zoe', '', 'mia', '', 'kai', '', '', 'eli', '', 'ben'], { 0: { q: '6', p: '4' }, 2: { q: '-', p: '6' }, 4: { q: '0', p: '9', f: 'chip' }, 6: { q: '2', p: '0' }, 9: { q: '4', p: '11' }, 11: { q: '9', p: '-' } }), arcs: [{ a: -1.1, b: 4, lift: 44, t: 'one jump' }] }],
  }),
  // 0905: four pages deep, the top two levels in memory; mia among three billion costs two reads
  'the-wall': () => ({
    cam: BACK,
    hud: { box: { name: 'mia', stamp: 'taken', sub: '3,000,000,000' }, dial: dial(4), meter: { v: 2e-4, t: '0.2 ms' }, board: board(12, 2) },
    pic: { kind: 'btree', page: ['lea', '2041', 'mia', '2042', 'noa', '2043', 'oto'], name: 'mia', count: ['1,000,000,000', '2,000,000', '4,000', '8'] },
    strips: [{ label: 'memory', cells: [...pages(6).map((p, i) => ({ ...p, f: 'rest', n: i ? `level 2` : 'top' })), ...cells(E(6)).map(cl => ({ ...cl, n: '' }))] },
      { ...DISK, cells: pages(16, { 5: { f: 'chip', n: 'read 1' }, 11: { f: 'chip', n: 'read 2' } }) }],
  }),
  // 1002–1003: changes kept sorted in memory, written out as one file at the end of the disk, files merged later
  'writes': () => ({
    cam: BACK,
    hud: { box: { label: 'changes a second', name: '100,000' }, dial: dial(4), board: board(13, 2) },
    pic: { kind: 'lsm' },
    strips: [{ label: 'memory', cells: [...cells(['ana', 'eli', 'kai', 'mia', 'zoe']), ...cells(E(7))].map(cl => ({ ...cl, n: '' })) },
      { ...DISK, cells: [...cells(['log', 'log', 'log']).map(cl => ({ ...cl, n: '', s: 15, face: 'label' })), { f: 'gap', n: '' }, ...pages(7), ...pages(2, { 0: { f: 'chip', n: 'new' }, 1: { f: 'chip', n: 'file' } }), ...cells(E(3)).map(cl => ({ ...cl, n: '' }))], drops: [{ x: 450, y: 712, i: 11.5 }] }],
  }),
  // 1103: seven scrambles, seven bits; one of them is 0, so the name is in no file: free, and the disk is not read
  'free': () => ({
    cam: BACK,
    hud: { box: { name: 'mia_x9', stamp: 'free' }, dial: dial(5), meter: { v: 1e-6, t: '1 µs' }, board: board(14, 3) },
    pic: { kind: 'gate', name: 'mia_x9', offs: ['3', '11', '18', '26', '30', '41', '47'] },
    strips: [{ label: 'memory', cw: 24, h: 60, numbers: false, cells: BITS.map((b, i) => ({ t: [3, 11, 18, 30, 41, 47].includes(i) ? '1' : i === 26 ? '0' : b, f: i === 26 ? 'chip' : [3, 11, 18, 30, 41, 47].includes(i) ? 'rest' : 'cream', face: 'numeral', n: [3, 11, 18, 26, 30, 41, 47].includes(i) ? String(i) : '' })),
      drops: [3, 11, 18, 26, 30, 41, 47].map((o, i) => ({ x: 485 + i * 105, y: 292, i: o, al: 0.9 })) },
      { ...DISK, cells: pages(12).map((p, i) => ({ ...p, n: `file ${i + 1}` })), cw: 100 }],
  }),
  // 1203: the first bits pick a counter, the rest count zeros; sixteen thousand counters in twelve kilobytes
  'how-many': () => ({
    hud: { box: { label: 'different accounts today', name: '2,013,000,000' }, dial: dial(5), board: board(15, 3) },
    pic: { kind: 'coins', id: '48,210,377', bits: '100110000000110000010110100111', pick: 14, zeros: 5, counter: 'counter 9,731' },
    strips: [{ label: 'memory', cells: ['3', '7', '2', '4', '6', '5', '3', '8', '2', '5', '4', '6'].map((t, i) => ({ t, f: i === 5 ? 'chip' : 'rest', n: `9,${726 + i}`, face: 'numeral', s: 26 })), drops: [{ x: 600, y: 322, i: 5 }], notes: [{ x: 800, y: 776, t: '16,384 counters = 12 KB', s: 22, face: 'strong' }] }],
  }),
  // 1305: back at ten; the shapes faint above, the plain block below
  'back-to-ten': () => ({
    hud: { box: { name: 'mia', stamp: 'taken' }, dial: dial(0), meter: { v: 1e-8, t: '10 ns' }, board: { marks: 3, last: false, chips: CHIPS.map(([t, m]) => [t, t === 'trie' ? 'xj' : m]) } },
    pic: { kind: 'all' },
    strips: [{ label: 'memory', cells: cells(TEN, { 7: { f: 'chip' } }) }],
  }),
};

export function build(scene) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8')), sc = doc.scenes.find(s => s.id === scene);
  if (!sc || !STILLS[scene]) throw new Error(`no still for ${scene}`);
  const S = STILLS[scene](), L = +(sc.end - sc.start).toFixed(3), at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1 };
  const node = (id, type, params, about) => ({ id, type, params, ch: {}, about, at });
  const instances = [node('camera', 'camera', { orbit: S.cam ?? HOME }, 'the flat front view of the whole stage')];
  if (S.hud) instances.push(node('hud', 'hud', { spec: J(S.hud) }, 'the box, the dial, the meter, the board'));
  if (S.pic) instances.push(node('pic', 'picture', { spec: J(S.pic) }, `the textbook picture: ${S.pic.kind}`));
  (S.strips ?? []).forEach((s, i) => instances.push(node(i ? `strip${i + 1}` : 'strip', 'strip', { spec: J(s) }, `the strip: ${s.label ?? ''}`)));
  return { key: `${scene}@still`, graph: { scene, length: L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances, clips: [], made: { by: 'hand', at: Date.now(), notes: `still of ${scene}` } } };
}
