// Scene 12 · the curves (the creator's script v4, chapter 12). Flat front view. "Now zoom out from thirty-two numbers":
// the chart stands, race 1's eight results plotted at n = 32. "Bubble, selection and insertion grow like n squared":
// the n² curve draws on, orange; "Merge, heap and Timsort grow like n log n": the n log n curve, graphite; "Shell sort
// lands in between": its dot between them. "At a thousand numbers": the x axis stretches to 1,000, the marker reads
// 499,500 and 9,966; "Fifty times more": the gap braced. "At a million flights": the chart goes; scene 1's flight list
// greyed under its spinner and the two stopwatches: one running to 8:00 on "eight-minute", the other stopped at 0.02 s
// on "hundredths".
import { start, finish, FLAT } from './_row.mjs';

export function build() {
  const { X, T, L, k, init, to } = start('the-curves');
  const CH = FLAT(0, 225, 560), END = FLAT(-125, 38, 830);   // END: the split, the chart left, the flight list and its stopwatches right
  X.node({ id: 'camera', type: 'camera', about: 'Flat front view of the chart; then the flight list and its stopwatches.', at: { x: 0, y: 0, z: 0 }, params: { orbit: CH } });
  X.node({ id: 'chart', type: 'chart', about: 'Comparisons against the number of values: n² and n log n, race 1\'s results at n = 32, then out to 1,000.', means: 'slow sorts grow like n², fast ones like n log n' });
  X.node({ id: 'fl', type: 'flights', about: 'Scene 1\'s flight list, frozen under its spinner.', means: 'a million flights: the wrong sort is an eight-minute spinner', at: { x: 200, y: 172, z: 0, sc: 0.42 } });
  X.node({ id: 'sw2', type: 'stopwatch', about: 'Bubble sort on a million flights: 8:00.', means: 'bubble sort: eight minutes', at: { x: 98, y: -192, z: 0, sc: 0.95 }, params: { fmt: 'mmss', hero: 1 } });
  X.node({ id: 'sw1', type: 'stopwatch', about: 'Merge sort on a million flights: 0.02 s.', means: 'merge sort: two hundredths of a second', at: { x: 302, y: -192, z: 0, sc: 0.95 }, params: { fmt: 's2' } });
  for (const [c, v] of Object.entries({ in: 0, axes: 0, c1: 0, c2: 0, hot: 0, dots: 0, xmax: 32, at: 32, atK: 0, gap: 0 })) k('chart', c, 0, v);
  k('chart', 'at.a', 0, 1);
  for (const [c, v] of Object.entries({ in: 0, ptr: 0, glide: 0, hover: 0, press: 0, on: 0, sorted: 0, count: 1, frozen: 1, spin: 0, fold: 0 })) k('fl', c, 0, v);
  for (const id of ['sw1', 'sw2']) for (const [c, v] of Object.entries({ in: 0, run: 0, hot: 0, press: 0, read: 0, secs: 0 })) k(id, c, 0, v);
  const cam = (t, v, e) => k('camera', 'orbit', t, v, e);
  cam(0, CH);

  // ── "Now zoom out from thirty-two numbers to that million-flight price list.": the chart; the eight dots at 32 ──
  to('chart', 'in', 0.05, 0.6, 0, 1); to('chart', 'axes', 0.4, 1.2, 0, 1, 'linear');
  const n32 = T('thirty-two'); to('chart', 'dots', n32 - 0.1, n32 + 0.8, 0, 1, 'linear');
  X.beat(0, ['chart'], 'race 1\'s eight results at n = 32');

  // ── "Bubble, selection and insertion grow like n squared: double the list, four times the work." ──
  const bub = T('bubble'); to('chart', 'c1', bub - 0.1, T('squared') + 0.4, 0, 1, 'linear'); to('chart', 'hot', bub - 0.1, bub + 0.3, 0, 1, 'linear');
  X.beat(bub - 0.1, ['chart'], 'bubble, selection, insertion: n²');

  // ── "Merge, heap and Timsort grow like n log n, and so does quick sort on most rows. Shell sort lands in between." ──
  const mg = T('merge'); to('chart', 'c2', mg - 0.1, T('log') + 0.6, 0, 1, 'linear');
  X.beat(mg - 0.1, ['chart'], 'merge, heap, Timsort, quick: n log n; shell between');

  // ── "At a thousand numbers, that's half a million comparisons against ten thousand. Fifty times more." ──
  const at = T('at'), half = T('half'), fifty = T('fifty');
  k('chart', 'xmax', at - 0.1, 32); k('chart', 'xmax', at + 1.3, 1000, 'eio');
  k('chart', 'at', at - 0.1, 1000); to('chart', 'atK', half - 0.2, half + 0.3, 0, 1, 'linear');
  to('chart', 'gap', fifty - 0.15, fifty + 0.4, 0, 1, 'linear');
  X.beat(at - 0.1, ['chart'], 'at 1,000: 499,500 against 9,966; fifty times more');

  // ── "At a million flights, on a computer asking a billion questions a second, bubble sort is your eight-minute
  // loading spinner. Merge sort finishes in two hundredths of a second." ──
  const at2 = T('at', 1), eight = T('eight-minute'), spinner = T('spinner'), mg2 = T('merge', 1), hund = T('hundredths');
  // the split: the chart steps left and small, the curves stay; the flight list comes in on the right
  for (const [c, a, b] of [['at.x', 0, -405], ['at.y', 0, -140], ['at.sc', 1, 0.8]]) { k('chart', c, 0, a); k('chart', c, at2 + 0.1, a); k('chart', c, at2 + 1.0, b, 'eio'); }
  cam(at2 + 0.1, CH); cam(at2 + 1.0, END, 'eio');
  to('fl', 'in', at2 + 0.8, at2 + 1.3, 0, 1, 'linear');
  k('fl', 'spin', at2 - 0.2, 0); k('fl', 'spin', L, +((L - at2) * 1.1).toFixed(2), 'linear');
  to('sw2', 'in', T('bubble', 1) - 0.4, T('bubble', 1), 0, 1, 'linear'); to('sw2', 'read', T('bubble', 1) - 0.2, T('bubble', 1) + 0.1, 0, 1, 'linear');
  k('sw2', 'secs', T('bubble', 1), 0); k('sw2', 'secs', spinner, 480, 'eio'); k('sw2', 'run', T('bubble', 1), 0); k('sw2', 'run', spinner, 5, 'eio');
  to('sw2', 'hot', spinner, spinner + 0.3, 0, 1, 'linear');
  to('sw1', 'in', mg2 - 0.35, mg2, 0, 1, 'linear'); to('sw1', 'read', mg2 - 0.2, mg2 + 0.1, 0, 1, 'linear');
  k('sw1', 'secs', T('finishes') - 0.1, 0); k('sw1', 'secs', T('finishes') + 0.4, 0.02, 'linear'); k('sw1', 'run', T('finishes') - 0.1, 0); k('sw1', 'run', T('finishes') + 0.4, 0.02, 'linear');
  to('sw1', 'press', hund - 0.1, hund + 0.25, 0, 1, 'linear');
  X.beat(at2, ['fl'], 'a million flights');
  X.beat(T('bubble', 1) - 0.4, ['sw2'], 'bubble sort: an eight-minute spinner');
  X.beat(mg2 - 0.35, ['sw1'], 'merge sort: 0.02 s');
  cam(L, FLAT(END[0], END[1] + 3, END[7] * 0.97), 'linear');
  return finish(X, 'the-curves@pencil', 'Scene 12 staged by hand from the creator\'s script v4 (scripts/sorting/takes/12-the-curves.mjs).');
}
