// One still a scene for scenes 4–14: the scene's machine at the moment of its flip, held for the scene's length
// (docs/data-structures/script-v4-rest.md). Each is one state of the `live` stage; the moving scene replaces it.
import { scene } from '../../live.mjs';
import { CELL, TEN, cells, tok } from '../pilot/01-the-flood.mjs';
import { PHONE, BR } from '../pilot/02-ten.mjs';
const X = 400, W = 1150;
const PH = (o) => ({ ...PHONE, ...o });
const PICS = [['ring', 'queue'], ['table', 'hash map'], ['tree', 'tree'], ['heap', 'heap'], ['rail', 'trie'], ['web', 'graph'], ['chain', 'cache'], ['pages', 'B+ tree'], ['files', 'LSM tree'], ['bits', 'Bloom filter'], ['coins', 'HyperLogLog']];
export const STILLS = {
  'find-a-name': (S) => S.put(PH({ screen: 'signup', users: 1000000, name: 'kim', typed: 3, ans: 'taken' }), { id: 'm', k: 'hashwall', x: 660, y: 104, w: 880, h: 700, hx: 494, hy: 330, name: 'kim', slot: '417,203', tq: 6, tr: 3, px: 388, py: 806 }),
  'in-order': (S) => S.put(PH({ screen: 'list', users: 1000000 }), { id: 'm', k: 'ntree', x: 384, y: 62, w: 1176, dy: 76, leaf: 57, find: 'kio', my: 708, px: 388, py: 848 }),
  'the-timer': (S) => S.put(PH({ screen: 'code', left: '0:12' }), { id: 'm', k: 'heap', x: 384, y: 112, w: 1176, ry: 590, px: 388, py: 806 }),
  'as-you-type': (S) => S.put(PH({ screen: 'search' }), { id: 'm', k: 'ltrie', x: 400, y: 400, bx: 1200, by: 110, px: 1218, py: 400 }),
  'who-follows-whom': (S) => S.put(PH({ screen: 'profile' }), { id: 'm', k: 'web', x: X, y: 70, w: W, h: 410, oy: 560, fy: 724, px: 1290, py: 586 }),
  'the-busy-million': (S) => S.put(PH({ screen: 'feed' }), { id: 'm', k: 'shelf', x: X, y: 236, hx: 640, hy: 72, cut: 6, name: 'noa' }),
  'the-wall': (S) => S.put(PH({ screen: 'signup', users: 1000000000, name: 'mia', typed: 3, ans: 'taken' }), { id: 'm', k: 'btree', x: X, y: 56, w: W, px: 400, py: 852 }),
  'writes': (S) => S.put(PH({ screen: 'chats' }), { id: 'm', k: 'lsm', x: X, y: 56, w: W, px: 400, py: 846 }),
  'free': (S) => S.put(PH({ screen: 'signup', users: 10000000000, name: 'mia_x9', typed: 6, ans: 'free' }), { id: 'm', k: 'bloom', x: X, y: 50, w: W, name: 'mia_x9', px: 400, py: 78 }),
  'how-many': (S) => S.put(PH({ screen: 'stats' }), { id: 'm', k: 'hll', x: X, y: 50, w: W, px: 400, py: 836 }),
  'back-to-ten': (S) => { const z = 2.35, ax = (1600 - 10 * CELL.pw * z) / 2, ay = 668, cx = 800, cy = 530, n = PICS.length; S.cam(CELL.x0, CELL.y, z, ax, ay);
    for (let i = 0; i < 10; i++) S.put({ id: `c:${i}`, k: 'slot', wd: 1, x: CELL.x0 + i * CELL.pw + 2, y: CELL.y, w: CELL.pw - 4, h: CELL.h, n: String(i) });
    TEN.forEach((nm, i) => S.put(tok(nm, i))); S.put({ ...BR, t: '64 B', col: 'hero', s: 30 });
    const l = []; PICS.forEach(([name, label], i) => { const px = 120 + i * 136, py = 172 + 280 * ((px - cx) / 680) ** 2, dx = cx - px, dy = cy - py, d = Math.hypot(dx, dy);
      S.put({ id: `p:${i}`, k: 'pic', name, x: px, y: py, s: 124, col: 'line', lw: 2.4 }, { id: `n:${i}`, k: 'txt', x: px, y: py - 72, t: label, s: 20, col: 'ink' }); l.push([px + dx / d * 78, py + dy / d * 78, cx - dx / d * 44, cy - dy / d * 44]); });
    S.put({ id: 'lk', k: 'links', l }); },
};
export function still(id) {
  const S = scene(id);
  if (id !== 'back-to-ten') S.view(0, 0, 1);
  STILLS[id](S); S.snap(0);
  return S.done(`still: the machine of ${id} at its flip, held (scenes 4–14 are stills until the plan is accepted)`, { transition: { kind: 'dissolve', length: 0.6 } });
}
