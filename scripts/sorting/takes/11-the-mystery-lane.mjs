// Scene 11 · the mystery lane (the creator's script v4, chapter 11). Flat front view. "Timsort": the row's `?` chip flips
// over to `tim`; `a.sort()` on a card over it, `2002` beside; "Python's sort is Timsort. So is Java's … Android's …
// Chrome's": their logos hop in one by one. "it grabs the first run": close on the left end, slow ticks (21, 17, 2
// falling, the run ends, it flips); "inserts the rest one at a time"; "It finds each spot by halving": slow ticks, the
// frame on the range still searched (`left half`, `right half`); "Mostly four or five questions a number": fast to 114;
// "edged out merge sort": `merge: 122` darkens. "why it dropped to fifth in the rematch": race 2's row under it runs to
// 118, `insertion: 69` beside. "It hunts for runs already in order, and merges them": a 1,000-value skyline with runs,
// bracketed, merged. "On a thousand shuffled numbers, it ties merge sort": two skylines, 8,632 and 8,661. "Reverse the
// thousand": two falling skylines on one clock, tim done at 999, merge on to 5,044.
import { start, finish, run, ROW, WIDE, BOTH, CLOSE, FLAT, P, SLOW } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('the-mystery-lane');
  const RT = run('tim'), RA = run('tim', 'almost'), OPEN = FLAT(10, 250, 790), SKY1 = FLAT(0, 150, 880), SKY2 = FLAT(0, 165, 1000);
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view: the row under the card and logos; close on its left end; both rows; the skylines.', at: { x: 0, y: 0, z: 0 }, params: { orbit: OPEN } });
  X.node({ id: 'row', type: 'stage', about: 'The race\'s 32 shuffled values, sorted by Timsort (the ? lane).', means: 'the ? lane was Timsort', params: ROW('tim', { name: '?', name2: 'tim', memo: 'merge: 122|race 2 · insertion: 69' }) });
  X.node({ id: 'row2', type: 'stage', about: 'Race 2\'s almost-sorted row, sorted by Timsort: 118.', means: 'Timsort asks about four questions a number, even for numbers in place', at: { x: 0, y: -300, z: 0, sc: 0.5 }, params: ROW('tim', { kind: 'almost', chips: 2, dropH: 0, name: 'tim · race 2' }) });
  X.node({ id: 'code', type: 'code', about: 'The one line that calls Timsort in Python.', means: 'a.sort() is Timsort', at: { x: -60, y: 390, z: 0 }, params: { lines: 'a.sort()', size: 30 } });
  X.node({ id: 'y2002', type: 'pill', about: 'The year Tim Peters wrote Timsort for Python.', means: 'Timsort is from 2002', at: { x: 150, y: 430, z: 0 }, params: { text: '2002', size: 22, dark: 0 } });
  X.node({ id: 'logos', type: 'logos', about: 'Python, Java, Android and Chrome: their sorts are Timsort.', means: 'Timsort sorts inside Python, Java, Android and Chrome', at: { x: 0, y: 420, z: 0 }, params: { ids: 'python-logo,java-logo,android-logo,google-chrome-logo', size: 130, gap: 34 } });
  X.node({ id: 'mode1', type: 'pill', about: 'Timsort on a small row: binary insertion.', means: 'under 64 numbers Timsort is binary insertion sort', at: { x: 10, y: -100, z: 0 }, params: { text: 'under 64 numbers · binary insertion', size: 30, dark: 0 } });
  X.node({ id: 'mode2', type: 'pill', about: 'Timsort on a big row: it finds the runs and merges them.', means: 'from 64 numbers up Timsort merges runs', at: { x: 0, y: 420, z: 0 }, params: { text: '64 numbers and up · find runs, merge them', size: 32, dark: 0 } });
  X.node({ id: 'skyR', type: 'skyline', about: 'A thousand values in stretches already in order, sorted by Timsort.', means: 'Timsort finds the runs and merges them', params: { algo: 'tim', kind: 'runs', name: 'tim · runs', w: 1000 } });
  const SK = [['skTs', 'tim', 'shuffled', 200], ['skMs', 'merge', 'shuffled', -150], ['skTr', 'tim', 'reversed', 200], ['skMr', 'merge', 'reversed', -150]];
  for (const [id, algo, kind, y] of SK) X.node({ id, type: 'skyline', about: `A thousand ${kind} values, sorted by ${algo} sort.`, means: kind === 'shuffled' ? 'on a thousand shuffled values Timsort ties merge sort' : 'reversed, Timsort needs 999 comparisons, merge sort 5,044', at: { x: 0, y, z: 0 }, params: { algo, kind, name: `${algo} · ${kind}`, w: 1000 } });
  init('row', { name: 1 }); init('row2', { in: 0, meter: 0 }); k('row2', 'at.a', 0, 0);
  for (const id of ['code', 'y2002', 'logos', 'mode1', 'mode2']) k(id, 'in', 0, 0);
  for (const id of ['skyR', ...SK.map(s => s[0])]) { for (const [c, v] of Object.entries({ in: 0, tick: 0, runs: 0, name: 0, meter: 0, loop: 0, hot: 0 })) k(id, c, 0, v); k(id, 'at.a', 0, 0); }
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e), tk = (t, v, e = 'linear') => k('row', 'tick', t, v, e);
  cam(0, OPEN);

  // ── "Timsort—written by Tim Peters for Python in two thousand and two": ? flips to tim; a.sort(); 2002 ──
  to('row', 'rename', 0.25, 0.85, 0, 1);
  const tim = T('tim'), y02 = T('thousand');
  to('code', 'in', tim - 0.3, tim + 0.2, 0, 1); to('y2002', 'in', y02 - 0.1, y02 + 0.3, 0, 1, 'linear');
  X.beat(0, ['row', 'code'], 'the ? lane is Timsort: a.sort() in Python since 2002');

  // ── "Python's sort is Timsort. So is Java's … and Android's, and since twenty eighteen, Chrome's." ──
  const py = T("python's"), jv = T("java's"), an = T("android's"), ch = T("chrome's");
  to('code', 'in', py - 0.4, py - 0.1, 1, 0, 'linear'); to('y2002', 'in', py - 0.4, py - 0.1, 1, 0, 'linear');
  [py, jv, an, ch].forEach((t, i) => { k('logos', 'in', t - 0.15, i); k('logos', 'in', t + 0.3, i + 1, 'eio'); });
  X.beat(py, ['logos'], 'Python, Java, Android, Chrome: all Timsort');

  // ── "On thirty-two numbers it barely uses its real trick. Below sixty-four numbers, it grabs the first run…": the
  // logos go; close on the left end; slow ticks over the first run (21, 17, 2 falling; 10 ends it; it flips) ──
  const on = T('on'), grabs = T('grabs'), ins = T('inserts');
  to('logos', 'in', on - 0.4, on, 4, 0, 'linear'); to('row', 'm1', on, on + 0.5, 0, 0.42);
  // the small-row mode named under the row while the shot is wide (3 s), then the close on the first run
  to('mode1', 'in', on + 0.3, on + 0.7, 0, 1, 'linear'); to('mode1', 'in', grabs + 0.45, grabs + 0.8, 1, 0, 'linear');
  cam(on - 0.4, OPEN); cam(on + 0.5, WIDE, 'eio'); cam(grabs + 0.4, WIDE); cam(grabs + 1.3, CLOSE(0, 9), 'eio');
  to('row', 'follow', grabs + 0.4, grabs + 1.3, 0, 1); k('row', 'followAt', 0, 10.5); k('row', 'followY', 0, 318); k('row', 'followSc', 0, 0.78);
  to('row', 'm1', grabs - 0.6, grabs - 0.2, 0.42, 0);
  for (const c of ['hot', ...SLOW]) to('row', c, grabs + 0.5, grabs + 0.8, 0, 1);
  to('row', 'frame', grabs + 0.5, grabs + 0.8, 0, 1);
  tk(0, 0); tk(grabs + 1.0, 0); tk(ins - 0.3, 3);
  X.beat(grabs, ['row'], 'the first run: 21, 17, 2, falling; flipped');

  // ── "and inserts the rest one at a time, like insertion sort. But it doesn't slide them. It finds each spot by
  // halving: left half, or right?" ──
  const but = T('but'), finds = T('finds'), most = T('mostly');
  tk(but - 0.2, 9); tk(finds, 9); tk(most - 0.4, 15);
  X.beat(ins, ['row'], 'the rest inserted one at a time');
  X.beat(finds, ['row'], 'each spot found by halving: left half or right');

  // ── "Mostly four or five questions a number. That's how it edged out merge sort in race one" ──
  const edged = T('edged'), merge = T('merge');
  for (const c of ['bracket', 'verdict', 'pause', 'values', 'index', 'lift']) to('row', c, most - 0.4, most - 0.1, 1, 0);
  cam(most - 0.4, CLOSE(0, 9)); cam(most + 0.6, WIDE, 'eio'); to('row', 'follow', most - 0.4, most + 0.6, 1, 0);
  tk(most - 0.3, 15); tk(most + 0.8, 40, 'eio'); tk(edged - 0.1, RT.ticks);
  to('row', 'frame', edged - 0.3, edged, 1, 0); to('row', 'hot', edged - 0.2, edged, 1, 0); to('row', 'loop', edged - 0.1, edged + 0.4, 0, 1);
  to('row', 'm1', merge - 0.2, merge + 0.3, 0, 1);
  X.beat(most, ['row'], 'four or five questions a number: 114');
  X.beat(merge - 0.2, ['row'], 'edged out merge sort\'s 122');

  // ── "And it's why it dropped to fifth in the rematch: about four questions a number, even for one that's already
  // in place." ──
  const why = T('why'), about = T('about'), even = T('even');
  cam(why - 0.6, WIDE); cam(why + 0.4, BOTH, 'eio'); to('row', 'loop', why - 0.5, why - 0.2, 1, 0);
  to('row2', 'at.a', why - 0.5, why - 0.4, 0, 1, 'linear'); to('row2', 'in', why - 0.4, why + 0.4, 0, 1, 'linear');
  to('row2', 'meter', why, why + 0.4, 0, 1); to('row2', 'name', why, why + 0.4, 0, 1); 
  k('row2', 'follow', 0, 1); k('row2', 'followAt', 0, 37.5); k('row2', 'followY', 0, 150); k('row2', 'followSc', 0, 1);
  to('row2', 'hot', about - 0.3, about, 0, 1);
  P.fastForward(X, 'row2', RA, about, Math.max(about + 3, even + 0.6), 0, RA.ticks);
  const done2 = Math.max(about + 3, even + 0.6);
  to('row2', 'hot', done2 - 0.1, done2 + 0.15, 1, 0); to('row2', 'loop', done2, done2 + 0.45, 0, 1); to('row', 'm2', done2, done2 + 0.5, 0, 1);
  X.beat(why, ['row2'], 'the rematch: 118, beside insertion sort\'s 69');

  // ── "Its real trick needs a bigger row. It hunts for runs already in order, and merges them": a thousand values ──
  const trick = T('trick', 1), runs = T('runs'), merges = T('merges'), sorted = T('sorted');
  for (const id of ['row', 'row2']) to(id, 'at.a', trick - 0.6, trick - 0.2, 1, 0, 'linear');
  cam(trick - 0.6, BOTH); cam(trick + 0.2, SKY1, 'eio');
  k('skyR', 'at.a', trick - 0.4, 0); k('skyR', 'at.a', trick - 0.35, 1);
  to('skyR', 'in', trick - 0.3, trick + 0.9, 0, 1, 'linear'); to('skyR', 'name', trick, trick + 0.4, 0, 1); to('skyR', 'meter', trick + 0.2, trick + 0.6, 0, 1);
  to('skyR', 'runs', runs - 0.2, runs + 0.4, 0, 1);
  k('skyR', 'tick', merges - 0.1, 0); k('skyR', 'tick', sorted + 0.1, 5690, 'linear'); to('skyR', 'loop', sorted + 0.1, sorted + 0.5, 0, 1);
  to('mode2', 'in', trick + 0.1, trick + 0.5, 0, 1, 'linear');
  X.beat(trick - 0.3, ['skyR'], 'a thousand values with runs already in order');
  X.beat(merges - 0.1, ['skyR'], 'the runs merged: like merge sort, from what is already sorted');

  // ── "On a thousand shuffled numbers, it ties merge sort." ──
  const on2 = T('on', 1), ties = T('ties');
  to('skyR', 'at.a', on2 - 0.5, on2 - 0.2, 1, 0, 'linear'); to('mode2', 'in', on2 - 0.5, on2 - 0.2, 1, 0, 'linear'); cam(on2 - 0.5, SKY1); cam(on2 + 0.2, SKY2, 'eio');
  for (const id of ['skTs', 'skMs']) { k(id, 'at.a', on2 - 0.35, 0); k(id, 'at.a', on2 - 0.3, 1); to(id, 'in', on2 - 0.3, on2 + 0.4, 0, 1, 'linear'); to(id, 'name', on2 - 0.1, on2 + 0.3, 0, 1); to(id, 'meter', on2, on2 + 0.3, 0, 1); }
  const r1 = 8661 / Math.max(2.2, T('sort', 5) + 0.1 - (on2 + 0.5));
  k('skTs', 'tick', on2 + 0.5, 0); k('skTs', 'tick', on2 + 0.5 + 8632 / r1, 8632, 'linear');
  k('skMs', 'tick', on2 + 0.5, 0); k('skMs', 'tick', on2 + 0.5 + 8661 / r1, 8661, 'linear');
  for (const id of ['skTs', 'skMs']) to(id, 'loop', ties + 0.4, ties + 0.8, 0, 1);
  X.beat(on2, ['skTs', 'skMs'], 'a thousand shuffled: tim 8,632, merge 8,661');

  // ── "Reverse the thousand, and Timsort needs nine hundred and ninety-nine comparisons. Merge sort still burns
  // through five thousand." ──
  const rev = T('reverse'), five = T('five', 1);
  for (const id of ['skTs', 'skMs']) to(id, 'at.a', rev - 0.4, rev - 0.1, 1, 0, 'linear');
  for (const id of ['skTr', 'skMr']) { k(id, 'at.a', rev - 0.25, 0); k(id, 'at.a', rev - 0.2, 1); to(id, 'in', rev - 0.2, rev + 0.5, 0, 1, 'linear'); to(id, 'name', rev - 0.2, rev + 0.2, 0, 1); to(id, 'meter', rev - 0.1, rev + 0.3, 0, 1); }
  const c0 = rev + 0.6, r2 = 5044 / (five + 0.2 - c0);
  k('skTr', 'tick', c0, 0); k('skTr', 'tick', c0 + 999 / r2, 999, 'linear'); to('skTr', 'loop', c0 + 999 / r2, c0 + 999 / r2 + 0.45, 0, 1);
  k('skMr', 'tick', c0, 0); k('skMr', 'tick', five + 0.2, 5044, 'linear'); to('skMr', 'loop', five + 0.2, five + 0.6, 0, 1);
  X.beat(rev, ['skTr', 'skMr'], 'reversed: tim done at 999; merge sort on to 5,044');
  cam(L, FLAT(SKY2[0], SKY2[1] + 4, SKY2[7] * 0.97), 'linear');
  return finish(X, 'the-mystery-lane@pencil', 'Scene 11 staged by hand from the creator\'s script v4 (scripts/sorting/takes/11-the-mystery-lane.mjs).');
}
