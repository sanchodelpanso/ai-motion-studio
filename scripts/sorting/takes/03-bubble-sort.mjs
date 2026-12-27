// Scene 3 · bubble sort (plan docs/sorting/plans/01-03-pilot.md v3, the creator's script v4). Flat front view
// throughout, no code card: the rule tag carries the rule. It opens on scene 2's last frame (tick 4: 26 kept, the floor
// mark, the rule tag); the name chip; "Carry the bigger neighbour": the carried number in orange, one more slow tick,
// then pass 1 fast to 32 at the end; the frame steps in a place; the pointers back; passes 2–4; on "If" the rule tag
// becomes the stopping rule and the `swapped` flag shows (down at pass 4's start, up at its first swap); the rest fast
// to 496; the wave, 32 × 31 / 2; then the 64-row under the first, its count to 2,016, and n².
import { readFileSync } from 'node:fs';
import { take } from '../../sff/kit.mjs';
import { P } from '../kit.mjs';
import { FLAT, RX, END as END2 } from './02-the-stage.mjs';
import { chase } from './_row.mjs';
export const BOARD = 'every-sorting-algorithm-raced';
const SIM = new Function(`${readFileSync(new URL('../sim/sorts.js', import.meta.url), 'utf8')}; return { SORT_INPUT, SORT_RUN };`)();
const WIDE = FLAT(RX + 40, 160, 640), WIDE_D = FLAT(RX + 40, 150, 700), BOTH = FLAT(RX + 25, 72, 790);
const RULE1 = 'compare neighbours · swap if left is bigger', RULE2 = 'compare neighbours · stop when a pass swaps nothing';

export function build() {
  const X = take(BOARD, 'bubble-sort'), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const run = SIM.SORT_RUN('bubble', SIM.SORT_INPUT(32, 5, 'shuffled')), run64 = SIM.SORT_RUN('bubble', SIM.SORT_INPUT(64, 5, 'shuffled'));
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: as scene 2 ended, a little wider for the flag; then out to both rows.', at: { x: 0, y: 0, z: 0 }, params: { orbit: END2 } });
  X.node({ id: 'row', type: 'stage', about: 'The 32 shuffled values as scene 2 left them, sorted by bubble sort.', means: 'bubble sort, step by step', at: { x: RX, y: 0, z: 0 }, params: { algo: 'bubble', kind: 'shuffled', n: 32, seed: 5, tall: 8, plane: 'front', verdictAs: 'both' } });
  X.node({ id: 'rule', type: 'pill', about: 'The rule tag above the row, as scene 2 left it.', means: "bubble sort's rule", at: { x: RX - 130, y: 392, z: 0 }, params: { text: RULE1, size: 20, dark: 0 } });
  X.node({ id: 'rule2', type: 'pill', about: 'The rule tag, now with the stopping rule.', means: 'a pass that swaps nothing stops it', at: { x: RX - 130, y: 392, z: 0 }, params: { text: RULE2, size: 20, dark: 0 } });
  X.node({ id: 'row64', type: 'stage', about: 'Sixty-four values, the same width and height as the first row, sorted by bubble sort.', means: 'double the row', at: { x: RX, y: -250, z: 0, sc: 0.5 }, params: { algo: 'bubble', kind: 'shuffled', n: 64, seed: 5, tall: 8, plane: 'front', chips: 2, dropH: 0 } });
  X.node({ id: 'pairs', type: 'pill', about: 'How many pairs 32 numbers make, left of the counter.', means: 'one comparison for every pair', at: { x: RX + 150, y: 322, z: 0 }, params: { text: '32 × 31 / 2', size: 26, dark: 0 } });
  X.node({ id: 'sq', type: 'pill', about: 'n squared, beside the two counters.', means: 'the work grows like n squared', at: { x: RX + 492, y: 78, z: 0 }, params: { text: 'n', sup: '2', size: 40 } });

  // ── the row as scene 2 left it ──
  for (const c of ['in', 'meter', 'values', 'index', 'ptr', 'hot', 'pause', 'verdict', 'floor', 'bracket', 'lift']) k('row', c, 0, 1);
  for (const c of ['follow', 'floorHot', 'carry', 'frame', 'flag', 'flagUp', 'wave', 'loop', 'nlabel']) k('row', c, 0, 0);
  k('row', 'followSc', 0, 1); k('row', 'followAt', 0, 36); k('row', 'followY', 0, 180);
  k('rule', 'in', 0, 1); k('rule2', 'in', 0, 0);
  k('row', 'name', 0, 0); go('row', 'name', 0.1, 0.6, 0, 1);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e), tk = (t, v, e = 'linear') => k('row', 'tick', t, v, e);
  const carry = T('carry'), step = T('step'), bg = T('biggest'), end1 = T('end');
  cam(0, END2); cam(carry + 0.2, END2); cam(step + 0.6, WIDE, 'eio');
  X.beat(0, ['row'], "bubble sort's row as the first moves left it");

  // ── 1 · "Carry the bigger neighbour right each step": 26 kept and carried (orange on it only), one more slow tick,
  // then pass 1 fast: the carried number changes to 29, then 32, which lands at the end on "end" ──
  tk(0, 4.3); tk(carry + 0.05, 4.349); tk(carry + 0.5, 5);
  k('row', 'carry', 0, 0); go('row', 'carry', carry + 0.02, carry + 0.4, 0, 1);
  tk(T('neighbour') + 0.1, 5.09); tk(T('neighbour') + 0.45, 5.149); tk(T('neighbour') + 0.6, 5.3); tk(T('neighbour') + 0.65, 5.349); tk(step + 0.1, 6);
  const ff1 = step + 0.15;
  for (const c of ['bracket', 'verdict', 'lift', 'pause']) { k('row', c, ff1 - 0.05, 1); k('row', c, ff1 + 0.3, 0); }
  P.fastForward(X, 'row', run, ff1, end1, 6, 31);
  X.beat(carry - 0.1, ['row'], 'the bigger neighbour carried right, step by step');
  X.beat(bg - 0.1, ['row'], 'the biggest it meets rises to the end, like a bubble');

  // ── 4 · one pass, one number in place: the frame round the row; the pointers back to the start; one place shorter ──
  const onep = T('pass') - 0.18, starts = T('starts'), shorter = T('shorter');
  k('row', 'frameTo', 0, 32); go('row', 'frame', onep - 0.1, onep + 0.4, 0, 1);
  // the pointers slide back to the start (a slow tick's wash), then pass 2 runs
  k('row', 'lift', end1 - 0.002, 0); k('row', 'lift', end1, 1); tk(starts - 0.75, 31); tk(starts + 0.05, 31.12); k('row', 'lift', starts + 0.05, 1); k('row', 'lift', starts + 0.1, 0);
  const if1 = T('if'), p2 = starts + 0.1, p3 = p2 + 1.2, p4 = Math.max(p3 + 1.0, T('swaps') - 0.25), p5 = p4 + 1.75;
  tk(p2, 31.12); tk(p3, 61); tk(p4, 90);
  // the frame holds the part not yet sorted: in a place at each pass's end (on "final" for pass 1)
  const fin = T('final'); k('row', 'frameTo', fin - 0.1, 32); k('row', 'frameTo', fin + 0.6, 31, 'eio');
  for (const c of ['hot', 'carry']) { k('row', c, fin - 0.05, 1); k('row', c, fin + 0.45, 0); k('row', c, starts + 0.05, 0); k('row', c, starts + 0.15, 1); }
  for (const [t, f] of [[p3, 30], [p4, 29], [p5, 28]]) { k('row', 'frameTo', t - 0.15, f + 1); k('row', 'frameTo', t + 0.05, f, 'eio'); }
  k('row', 'frameTo', p5 + 0.07, 0);
  X.beat(onep - 0.1, ['row'], 'one pass, one number in its final place');
  X.beat(starts - 0.2, ['row'], 'it starts again, one place shorter');

  // ── 5 · "If a pass ever swaps nothing": the rule tag gains the stopping rule; the swapped flag in; pass 4 starts slow
  // (two keeps, the flag down), its first swap raises it; the rest fast, the flag held up ──
  go('row', 'flag', if1 - 0.15, if1 + 0.25, 0, 1);
  go('rule', 'in', if1 - 0.1, if1 + 0.15, 1, 0, 'linear'); go('rule2', 'in', if1 + 0.1, if1 + 0.5, 0, 1, 'linear');
  tk(p4 + 0.7, 92); tk(p4 + 1.05, 93); tk(p5, 118);
  k('row', 'flagUp', p5 - 0.05, 0); k('row', 'flagUp', p5, 1);
  const n96 = T('ninety-six');
  // the later passes quick: done as "Thirty-one passes" starts (about 4 s, the last three at full speed)
  P.fastForward(X, 'row', run, p5, Math.min(n96, T('thirty-one') - 0.1), 118, 496);
  X.beat(if1 - 0.1, ['row', 'rule2'], 'if a pass swaps nothing, it stops; on this shuffle, never');

  // ── 6 · 496 on "ninety-six"; the loop round the count; the wave on "pair" ──
  go('row', 'frame', n96 + 0.05, n96 + 0.4, 1, 0);
  k('row', 'loop', 0, 0); go('row', 'loop', n96 - 0.05, n96 + 0.6, 0, 1);
  go('row', 'wave', T('pair') - 0.25, T('pair') + 1.15, 0, 1, 'linear');
  k('pairs', 'in', 0, 0); go('pairs', 'in', T('comparisons') - 0.1, T('comparisons') + 0.3, 0, 1, 'linear');
  X.beat(T('thirty-one') - 0.1, ['row'], '496 comparisons: one for every pair');

  // ── 7 · double the row: the marks leave; the first row up, the 64-row drops in under it; its count to 2,016; n² ──
  const dbl = T('double'), sf = T('sixty-four'), wk = T('work'), c0 = dbl + 0.35, c1 = Math.max(T('times') - 0.05, c0 + 3);
  const out = dbl - 0.7;
  for (const c of ['ptr', 'hot', 'index', 'flag', 'values', 'floor']) go('row', c, out, out + 0.4, 1, 0);
  go('row', 'loop', out, out + 0.3, 1, 0); go('rule2', 'in', out, out + 0.4, 1, 0, 'linear'); go('pairs', 'in', out, out + 0.4, 1, 0);
  k('row', 'at.y', 0, 0); k('row', 'at.y', out + 0.2, 0); k('row', 'at.y', dbl + 0.6, 90, 'eio');
  cam(out + 0.2, WIDE_D, 'linear'); cam(dbl + 0.6, BOTH, 'eio');
  go('row', 'follow', out + 0.2, dbl + 0.6, 0, 1);
  k('row', 'nlabel', 0, 0); go('row', 'nlabel', dbl - 0.05, dbl + 0.35, 0, 1);
  // the 64-row: drops in on "double", its own counter at the right already, `n = 64` on "sixty-four"
  for (const c of ['name', 'values', 'index', 'ptr', 'bracket', 'verdict', 'lift', 'pause', 'frame', 'flag', 'floor', 'loop', 'carry']) k('row64', c, 0, 0);
  k('row64', 'at.a', 0, 0); k('row64', 'at.a', dbl - 0.3, 0); k('row64', 'at.a', dbl - 0.2, 1);   // its ground line too
  k('row64', 'in', 0, 0); go('row64', 'in', dbl - 0.2, dbl + 1.0, 0, 1, 'linear');
  k('row64', 'hot', 0, 1); k('row64', 'meter', 0, 0); go('row64', 'meter', dbl - 0.05, dbl + 0.35, 0, 1);
  k('row64', 'follow', 0, 1); k('row64', 'followAt', 0, 72.5); k('row64', 'followY', 0, 260); k('row64', 'followSc', 0, 1);
  k('row64', 'nlabel', 0, 0); go('row64', 'nlabel', sf - 0.05, sf + 0.35, 0, 1);
  k('row64', 'tick', 0, 0); P.fastForward(X, 'row64', run64, c0, c1, 0, 2016);
  k('row64', 'loop', c1, 0); go('row64', 'loop', c1, c1 + 0.55, 0, 1);
  // n²: between the two counters on "work" (three seconds and more on screen)
  k('sq', 'in', 0, 0); go('sq', 'in', wk - 0.35, wk + 0.1, 0, 1, 'linear');
  X.beat(dbl - 0.2, ['row', 'row64'], 'double the row: about four times the pairs');
  X.beat(wk - 0.1, ['sq'], 'the work grows like n squared');
  cam(L, [...BOTH.slice(0, 7), +(BOTH[7] * 0.985).toFixed(1)], 'linear');

  const g = X.done('Scene 3 staged by hand from plan docs/sorting/plans/01-03-pilot.md v3 (scripts/sorting/takes/03-bubble-sort.mjs).', { transition: { kind: 'cut', length: 0 } });
  g.dim = '3d';
  for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
  chase(g, { add: 'bubble' });
  return { key: 'bubble-sort@pencil', graph: g };
}
