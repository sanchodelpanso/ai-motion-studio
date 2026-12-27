// Scene 2 · first move (plan docs/sorting/plans/01-03-pilot.md v3, the creator's script v4). It opens on scene 1's
// last frame: the race carried on (race 2's clock, its ranks, the camera); loops on the two puzzles (the ? lane's 5th,
// bubble's 2nd); on "Drop" the other lanes' chips fade and the iso camera pushes onto bubble's lane, then a dissolve to
// the flat front view of its row far off in the world (x +6000): numbers, places; close on the first pair as bubble
// "looks at neighbours": pointers on 21 and 17 as they are named, the bracket on "pick two", 21 > 17 and the count on
// "bigger", the swap on "swap", the counter looped; back out from "free", the next compare on "right", slow ticks on,
// the rule tag; the floor mark drawn out over the counter card.
import { readFileSync } from 'node:fs';
import { take } from '../../sff/kit.mjs';
import { build as race, ISO, W3 } from './01-the-race.mjs';
export const BOARD = 'every-sorting-algorithm-raced';
const SIM = new Function(`${readFileSync(new URL('../sim/sorts.js', import.meta.url), 'utf8')}; return { SORT_INPUT, SORT_RUN };`)();
const ALGOS = ['bubble', 'selection', 'insertion', 'shell', 'heap', 'quick', 'merge', 'tim'];
export const RX = 6000;
/** a flat front view: world point (x, y) in the middle, H units tall */
export const FLAT = (x, y, H) => [+x.toFixed(1), +y.toFixed(1), 0, 0, 0, 2400, 24, H];
const LANE0 = [380, 225, 560];   // bubble's lane (the back one) in the iso view
export const WHOLE = FLAT(RX, 150, 600), END = FLAT(RX + 20, 155, 566);
const FLOORC = FLAT(RX + 300, 352, 330), FLOORC2 = FLAT(RX + 302, 354, 314);   // the counter card and its floor mark
const CLOSE = FLAT(RX - 209, 75, 400), CLOSE2 = FLAT(RX - 212, 72, 382);

export function build() {
  const X = take(BOARD, 'the-stage'), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const R1 = race(), { go2, rate2, L: L1 } = R1.end, last1 = (id, ch) => { const c = R1.graph.clips.find(q => q.target === id && q.channel === ch); return c ? c.keys.at(-1)[1] : undefined; };
  const t2 = ALGOS.map(a => SIM.SORT_RUN(a, SIM.SORT_INPUT(32, 5, 'almost')).ticks);
  X.node({ id: 'camera', type: 'camera', about: 'Isometric as scene 1 ended; a push onto bubble\'s lane; a dissolve to the flat front view of its row; close on the first pair; back out; a slow push.', at: { x: 0, y: 0, z: 0 }, params: { orbit: last1('camera', 'orbit') } });
  X.node({ id: 'race', type: 'race', about: 'The race as scene 1 left it: race 2 still running, its ranks and struck places.', means: 'the two puzzles', at: { x: 0, y: 0, z: 0 } });
  X.node({ id: 'row', type: 'stage', about: 'Bubble sort\'s row: the race\'s 32 shuffled values, tall columns, seen flat: places and pointers under the ground line, the counter card over its right end.', means: 'one algorithm at a time, every comparison counted', at: { x: RX, y: 0, z: 0 }, params: { algo: 'bubble', kind: 'shuffled', n: 32, seed: 5, tall: 8, plane: 'front', verdictAs: 'both' } });
  X.node({ id: 'rule', type: 'pill', about: 'The rule tag above the row.', means: "bubble sort's rule", at: { x: RX - 130, y: 392, z: 0 }, params: { text: 'compare neighbours · swap if left is bigger', size: 20, dark: 0 } });

  // ── the race carried on from scene 1 ──
  const tk0 = +((L1 - go2) * rate2).toFixed(2);
  k('race', 'tick', 0, 496); k('race', 'deal', 0, 1); k('race', 'tick2', 0, tk0); k('race', 'tick2', L, +(tk0 + L * rate2).toFixed(2), 'linear');
  for (const c of ['grow', 'names', 'board']) k('race', c, 0, 1);
  k('race', 'solo', 0, 0); k('race', 'soloK', 0, 0); k('race', 'logos', 0, 0);
  ALGOS.forEach((_, i) => { k('race', `hot${i}`, 0, 0); const a = (t2[i] - tk0) / rate2; if (a <= 0) k('race', `s${i}`, 0, 1); else { k('race', `s${i}`, 0, 0); k('race', `s${i}`, a - 0.02, 0); k('race', `s${i}`, a + 0.45, 1, 'eout'); } });
  for (const i of [0, 2, 7]) k('race', `w${i}`, 0, 1);
  // 1 · the question mark: the loop from bubble's 2nd to the ? lane's 5th; 2 · "comeback": back to bubble's 2nd
  const q = T('question'), b = T('comeback');
  k('race', 'loopR', 0, 1); k('race', 'loopR', q - 0.15, 1); k('race', 'loopR', q + 0.15, 0); k('race', 'loopR', b - 0.05, 0); k('race', 'loopR', b + 0.55, 1, 'eout');
  k('race', 'loopQ', 0, 0); k('race', 'loopQ', q - 0.05, 0); k('race', 'loopQ', q + 0.55, 1, 'eout'); k('race', 'loopQ', b - 0.15, 1); k('race', 'loopQ', b + 0.15, 0);
  X.beat(0, ['race'], 'two puzzles: the question mark');
  X.beat(b - 0.1, ['race'], "and bubble sort's comeback");

  // ── 3 · "Drop straight into bubble sort's lane": the other chips fade, the push onto bubble's lane, the dissolve ──
  const drop = T('drop'), cam = (t, v, e) => k('camera', 'orbit', t, v, e);
  k('race', 'soloK', drop - 0.1, 0); k('race', 'soloK', drop + 0.4, 1); k('race', 'loopR', drop - 0.1, 1); k('race', 'loopR', drop + 0.3, 0);
  const cut = drop + 1.15;
  cam(0, last1('camera', 'orbit')); cam(drop - 0.05, last1('camera', 'orbit')); cam(cut - 0.02, ISO(...LANE0), 'eio'); cam(cut, WHOLE);
  for (const c of ['in', 'meter']) k('row', c, 0, 1);
  k('row', 'name', 0, 0);
  X.beat(drop, ['race', 'row'], "straight into bubble sort's lane");
  // ── 4 · thirty-two columns, each as tall as its number ──
  k('row', 'values', 0, 0); go('row', 'values', T('columns') - 0.05, T('columns') + 0.6, 0, 1);
  k('row', 'index', 0, 0); go('row', 'index', T('number') - 0.1, T('number') + 0.4, 0, 1);
  X.beat(T('columns') - 0.2, ['row'], 'thirty-two columns, each as tall as its number');

  // ── 5 · close on the first pair as bubble "looks at neighbours"; the pointers on 21 and 17 as they are named ──
  const looks = T('looks'), t21 = T('twenty-one'), pick = T('pick'), big = T('bigger'), swap = T('swap'), ctr = T('counter'), free = T('free');
  const thats = T("that's"), mv = T('movemoving');
  cam(looks - 0.1, WHOLE); cam(thats + 0.2, CLOSE, 'eio'); cam(mv + 0.05, CLOSE2, 'linear');
  k('row', 'followAt', 0, -3.9); k('row', 'followY', 0, 322); k('row', 'followY', looks + 0.3, 322); k('row', 'followY', looks + 0.9, 110, 'eio'); k('row', 'followSc', 0, 1.1); k('row', 'follow', 0, 0); go('row', 'follow', looks - 0.1, looks + 0.6, 0, 1);
  for (const c of ['pause', 'verdict']) k('row', c, 0, 1);
  k('row', 'ptr', 0, 0); go('row', 'ptr', t21 - 0.1, t21 + 0.3, 0, 1);
  k('row', 'hot', 0, 0); go('row', 'hot', t21 - 0.1, t21 + 0.3, 0, 1);
  X.beat(looks, ['row'], 'bubble sort only looks at neighbours: 21 and 17');
  // ── 6 · the bracket on "pick two"; 21 > 17 on "bigger" and the count; the swap on "swap"; the counter looped ──
  // lift off while the pair is picked (a slow tick washes its pair in over its first eighth); on for the count's hop
  k('row', 'lift', 0, 0); k('row', 'lift', big + 0.1, 0); k('row', 'lift', big + 0.25, 1);
  k('row', 'bracket', 0, 0); go('row', 'bracket', thats + 0.35, T('which') + 0.1, 0, 1, 'linear');
  k('row', 'tick', 0, 0); k('row', 'tick', big - 0.2, 0); k('row', 'tick', big + 0.05, 0.149, 'linear'); k('row', 'tick', big + 0.3, 0.149);
  k('row', 'tick', big + 0.75, 0.3, 'linear'); k('row', 'tick', swap - 0.45, 0.349, 'linear'); k('row', 'tick', swap + 0.9, 1, 'linear');
  k('row', 'loop', 0, 0); k('row', 'loop', ctr - 0.05, 0); k('row', 'loop', ctr + 0.6, 1, 'eout'); k('row', 'loop', free + 0.1, 1); k('row', 'loop', free + 0.5, 0);
  X.beat(pick - 0.1, ['row'], 'pick two, ask which is bigger: 21 > 17, one comparison');
  X.beat(swap - 0.3, ['row'], 'they swap; the count stays 1: moving is free');

  // ── 7 · back out from "free"; the next compare on "right"; slow ticks on; the rule tag ──
  const then = T('then'), right = T('right');
  cam(then + 0.7, WHOLE, 'eio');
  k('row', 'followY', free - 0.05, 110); k('row', 'followY', free + 0.4, 322, 'eio'); go('row', 'follow', free + 0.25, then + 0.6, 1, 0);
  k('row', 'tick', right - 0.15, 1); k('row', 'tick', right + 0.45, 1.3, 'linear'); k('row', 'tick', T('again') + 0.2, 1.349, 'linear'); k('row', 'tick', T('again') + 1.2, 2, 'linear');
  const tFloor = T('floor'), tEnd = T('end');
  // then on, one compare about every 1.6 s: 21 > 10 swap, 21 > 20 swap, then 26 kept
  const slow = [[2, T('again') + 1.2], [3, tFloor + 0.3], [4, T('fewest') + 0.8]];
  for (let i = 1; i < slow.length; i++) { const [n0, a] = slow[i - 1], [n1, b2] = slow[i]; k('row', 'tick', a + 0.2, n0, 'linear'); k('row', 'tick', b2, n1, 'linear'); }
  k('row', 'tick', L - 0.6, 4.3, 'linear');
  k('rule', 'in', 0, 0); go('rule', 'in', then + 0.3, then + 0.8, 0, 1, 'linear');
  X.beat(then, ['row', 'rule'], 'one place right, ask again; the rule');

  // ── 8 · the floor mark drawn out from "floor" to "end", orange on "floor", "fewest" and "end"; a slow push ──
  // drawn from "faint"; the camera closes on the counter card and its mark until "We'll", then back out
  const faint = T('faint'), well = T("we'll");
  k('row', 'floor', 0, 0); go('row', 'floor', faint - 0.05, tFloor + 0.8, 0, 1, 'linear');   // whole, with its ?, while it is named
  go('rule', 'in', faint - 0.4, faint, 1, 0, 'linear'); go('rule', 'in', well - 0.2, well + 0.3, 0, 1, 'linear');   // the rule tag steps aside for the close
  const few = T('fewest');
  k('row', 'floorHot', 0, 0); k('row', 'floorHot', tFloor - 0.05, 1); k('row', 'floorHot', tFloor + 0.6, 1); k('row', 'floorHot', tFloor + 0.62, 0);
  k('row', 'floorHot', few - 0.05, 0); k('row', 'floorHot', few - 0.03, 1); k('row', 'floorHot', few + 0.5, 1); k('row', 'floorHot', few + 0.52, 0);
  k('row', 'floorHot', tEnd - 0.05, 0); k('row', 'floorHot', tEnd - 0.03, 1); k('row', 'floorHot', tEnd + 0.5, 1); k('row', 'floorHot', tEnd + 0.52, 0);
  const lerp = (a, b, u) => a.map((v, i) => +(v + (b[i] - v) * u).toFixed(2)), at0 = (t) => lerp(WHOLE, END, (t - (then + 1.4)) / (L - (then + 1.4)));
  cam(then + 1.4, WHOLE); cam(faint - 0.5, at0(faint - 0.5), 'linear'); cam(faint + 0.5, FLOORC, 'eio'); cam(well - 0.3, FLOORC2, 'linear'); cam(L - 0.2, END, 'eio');
  X.beat(tFloor - 0.1, ['row'], 'a floor: the fewest questions any sort can need');

  const g = X.done('Scene 2 staged by hand from plan docs/sorting/plans/01-03-pilot.md v3 (scripts/sorting/takes/02-the-stage.mjs).', { transition: { kind: 'cut', length: 0 } });
  g.dim = '3d'; g.cuts = [{ kind: 'dissolve', length: 1.2 }];
  for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
  return { key: 'the-stage@pencil', graph: g };
}
