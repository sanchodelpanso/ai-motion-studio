// Scene 7 · shell sort (the creator's script v4, chapter 7). Flat front view. Insertion sort's row as scene 5 left it,
// one key short of done: the `1` at place 31 washes orange on "weak spot"; "goes one place at a time": it inches 31
// places left, one comparison each, its arc spanning the row (247 → 278). "Shell sort, from nineteen fifty-nine": the
// shuffled row back under a `shell` chip, `1959` beside it, the rule tag; the gap groups link by arcs as the voice
// names them (23, 10, 4, 1), a `gap` chip saying which; gap 23's pass runs. "Small numbers jump left in long strides":
// slow ticks at gap 10. "By the last pass": fast to gap 1's start (the row nearly sorted), then gap 1 zips through to
// 149. "found by experiment, in two thousand and one": `2001` beside the rule tag. "nearly half of insertion sort … 35
// short of the question mark": the memo `insertion: 278 | ? 114` darkens line by line.
import { start, finish, rule, run, ROW, WIDE, FLAT, P, SLOW } from './_row.mjs';

const GAPS = [[23, 0], [10, 9], [4, 40], [1, 90]];
export function build() {
  const { X, T, L, k, init, to } = start('shell-sort');
  const RI = run('insertion'), RS = run('shell'), LOW = FLAT(10, 118, 690);
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view of the row; a little lower for insertion\'s long arc.', at: { x: 0, y: 0, z: 0 }, params: { orbit: WIDE } });
  X.node({ id: 'ins', type: 'stage', about: 'Insertion sort\'s row one key short of done: the 1 still at place 31.', means: 'insertion sort\'s weak spot: a far number moves one place at a time', params: ROW('insertion', { mark: '1', travelOnly: '1' }) });
  X.node({ id: 'row', type: 'stage', about: 'The race\'s 32 shuffled values, sorted by shell sort (gaps 23, 10, 4, 1).', means: 'shell sort, step by step', params: ROW('shell', { memo: 'insertion: 278|? 114' }) });
  rule(X, 'rule', 'insertion sort across shrinking gaps: 23 · 10 · 4 · 1', { x: 0 });
  X.node({ id: 'y1959', type: 'pill', about: 'The year shell sort was published.', means: 'shell sort is from 1959', at: { x: -226, y: 300, z: 0 }, params: { text: '1959', size: 20, dark: 0 } });
  X.node({ id: 'y2001', type: 'pill', about: 'The year these gaps were found by experiment.', means: 'the gaps 23, 10, 4, 1 date from 2001', at: { x: 398, y: 392, z: 0 }, params: { text: '2001', size: 20, dark: 0 } });
  GAPS.forEach(([g]) => X.node({ id: `g${g}`, type: 'pill', about: `The gap shell sort is using: ${g}.`, means: `values ${g} places apart are insertion-sorted`, at: { x: -318, y: 246, z: 0 }, params: { text: `gap ${g}`, size: 20, dark: 1 } }));
  init('ins', { name: 1 }); init('row', { in: 1, meter: 0 }); k('row', 'at.a', 0, 0);
  for (const id of ['rule', 'y1959', 'y2001', ...GAPS.map(([g]) => `g${g}`)]) k(id, 'in', 0, 0);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e);
  cam(0, WIDE); 

  // ── "start by fixing insertion sort's weak spot": insertion's row one key short; the 1 at place 31 washes orange ──
  k('ins', 'tick', 0, 247); const weak = T('weak'); to('ins', 'marked', 0.4, 0.9, 0, 1); to('ins', 'hot', weak - 0.2, weak + 0.1, 0, 1);
  X.beat(0, ['ins'], 'insertion sort\'s weak spot: the 1, far from home');

  // ── "On a shuffle, a number that has to travel far goes one place at a time": 1 inches 31 places left ──
  const on = T('on'), time = T('time'), s0 = on + 0.2, s1 = time + 0.3;
  to('ins', 'ptr', on - 0.2, on + 0.1, 0, 1);
  k('ins', 'tick', s0, 247); k('ins', 'tick', s1, 278, 'linear'); to('ins', 'travel', s0, s1, 0, 1, 'linear');
  cam(on - 0.3, FLAT(110, 190, 560), 'linear'); cam(on + 0.6, LOW, 'eio');
  X.beat(on, ['ins'], 'the 1 slides 31 places, one comparison each');

  // ── "Shell sort, from nineteen fifty-nine": the shuffled row back under the shell chip; 1959; the rule tag ──
  const shell = T('shell'), y59 = T('nineteen');
  to('ins', 'at.a', shell - 0.6, shell - 0.1, 1, 0, 'linear'); to('row', 'at.a', shell - 0.5, shell, 0, 1, 'linear');
  cam(shell - 0.6, LOW); cam(shell + 0.3, WIDE, 'eio');
  to('row', 'meter', shell - 0.2, shell + 0.2, 0, 1); to('row', 'name', shell - 0.1, shell + 0.3, 0, 1);
  to('y1959', 'in', y59 - 0.1, y59 + 0.3, 0, 1, 'linear'); to('rule', 'in', y59 + 0.6, y59 + 1.0, 0, 1, 'linear');
  to('row', 'm1', shell + 0.3, shell + 0.8, 0, 0.42); to('row', 'm2', shell + 0.5, shell + 1.0, 0, 0.42);
  X.beat(shell - 0.1, ['row', 'y1959', 'rule'], 'shell sort, 1959: insertion sort across shrinking gaps');

  // ── "insertion-sorts numbers twenty-three apart first, then ten apart, then four, and finally one": each gap group
  // linked as it's named; the gap chip; gap 23's pass runs (9 comparisons) ──
  const said = [T('twenty-three'), T('ten'), T('four'), T('one', 1)];
  k('row', 'gap', 0, 0); k('row', 'gapAt', 0, 0);
  GAPS.forEach(([g], i) => {
    const t = said[i];
    k('row', 'gap', t - 0.02, i ? GAPS[i - 1][0] : 0); k('row', 'gap', t, g); k('row', 'gapAt', t, 0);
    to(`g${g}`, 'in', t - 0.1, t + 0.15, 0, 1, 'linear');
    if (i) to(`g${GAPS[i - 1][0]}`, 'in', t - 0.1, t + 0.05, 1, 0, 'linear');
  });
  to('row', 'links', said[0] - 0.15, said[0] + 0.2, 0, 1); to('y1959', 'in', said[0] - 0.3, said[0], 1, 0, 'linear');
  to('row', 'hot', said[0], said[0] + 0.2, 0, 1); k('row', 'tick', 0, 0); k('row', 'tick', said[0] + 0.1, 0); k('row', 'tick', said[1] - 0.2, 9, 'linear');
  X.beat(said[0], ['row'], 'numbers 23 apart first, then 10, 4, and 1');

  // ── "Small numbers jump left in long strides": back to gap 10; slow ticks with their marks ──
  const small = T('small'), b0 = small + 0.25, b1 = T('by', 1) - 0.3;
  k('row', 'gap', small - 0.22, 1); k('row', 'gap', small - 0.2, 10); k('row', 'gapAt', small - 0.2, 0);
  to('g1', 'in', small - 0.3, small - 0.1, 1, 0, 'linear'); to('g10', 'in', small - 0.2, small, 0, 1, 'linear');
  for (const c of SLOW) to('row', c, small - 0.1, small + 0.2, 0, 1);
  k('row', 'tick', b0, 9); k('row', 'tick', b1, 15, 'linear');
  X.beat(small - 0.1, ['row'], 'gap 10: small numbers jump left in long strides');

  // ── "By the last pass, with a gap of one, the row is nearly sorted": fast to gap 1's start; "and we just saw how fast
  // insertion sort is on that": gap 1 zips through to 149 ──
  const by = T('by', 1), nearly = T('nearly'), we = T('we');
  for (const c of [...SLOW, 'links']) to('row', c, by - 0.3, by, 1, 0);
  P.fastForward(X, 'row', RS, by, Math.max(by + 3, nearly - 0.2), 15, 90);
  // the gap chip follows the run: 4 at tick 40, 1 at tick 90
  const tAt = (tick) => by + (Math.max(by + 3, nearly - 0.2) - by) * Math.min(1, (tick - 15) / 75) ** 0.8;
  to('g10', 'in', tAt(40) - 0.1, tAt(40) + 0.05, 1, 0, 'linear'); to('g4', 'in', tAt(40) - 0.05, tAt(40) + 0.1, 0, 1, 'linear');
  to('g4', 'in', nearly - 0.3, nearly - 0.15, 1, 0, 'linear'); to('g1', 'in', nearly - 0.2, nearly, 0, 1, 'linear');
  P.fastForward(X, 'row', RS, we, we + 3.0, 90, RS.ticks);
  to('row', 'hot', we + 2.9, we + 3.1, 1, 0); to('row', 'loop', we + 3.0, we + 3.5, 0, 1);
  X.beat(by, ['row'], 'by gap 1 the row is nearly sorted');
  X.beat(we, ['row'], 'gap 1 zips through: insertion sort on a nearly sorted row');

  // ── "Which gaps are best is still an open question … found by experiment, in two thousand and one": 2001 ──
  const which = T('which'), y01 = T('thousand') - 0.3;
  to('row', 'loop', which + 0.35, which + 0.7, 1, 0); to('g1', 'in', which - 0.2, which + 0.1, 1, 0, 'linear');
  to('y2001', 'in', y01 - 0.1, y01 + 0.3, 0, 1, 'linear');
  X.beat(which, ['rule', 'y2001'], 'the gaps: found by experiment, 2001');

  // ── "One hundred and forty-nine comparisons—nearly half of insertion sort, but still thirty-five short of the question
  // mark": the loop again; insertion: 278 darkens, then ? 114 ──
  const one = T('one', 3), half = T('half'), qm = T('question', 1);
  to('row', 'loop', one - 0.1, one + 0.4, 0, 1);
  to('row', 'm1', half - 0.2, half + 0.3, 0.42, 1); to('row', 'm2', qm - 0.2, qm + 0.3, 0.42, 1);
  X.beat(one - 0.1, ['row'], '149: nearly half of insertion\'s 278, still 35 short of 114');
  cam(L, FLAT(WIDE[0], WIDE[1] + 4, WIDE[7] * 0.97), 'linear');
  X.chase = { add: 'shell' };
  return finish(X, 'shell-sort@pencil', 'Scene 7 staged by hand from the creator\'s script v4 (scripts/sorting/takes/07-shell-sort.mjs).');
}
