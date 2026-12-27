// Sample: quick sort through the every-x-item template: fast to a partition of seven places (tick 88), close on it,
// its scan slowly with the two sides bracketed under the row and the pivot landing between them, then the rest fast;
// the wave and the loop.
import { everyXItem } from '../kit.mjs';
export const length = 24;
export function build(S) {
  const run = S.SIM.SORT_RUN('quick', S.SIM.SORT_INPUT(32, 5, 'shuffled'));
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 92, 0, 0, 20, 1260, 24] } });
  S.node({ id: 'row', type: 'stage', params: { algo: 'quick', kind: 'shuffled', n: 32, seed: 5 } });
  S.go('row', 'sides', 5.6, 6.0, 0, 1);
  const r = everyXItem(S, { id: 'row', run, t0: 0, from: 88, lead: 3, slowAt: 6.4, slowEnd: 16, slow: 6, doneAt: 21.6 });
  S.go('row', 'sides', r.slowEnd, r.slowEnd + 0.4, 1, 0);
  S.note(0, 'the row drops in'); S.note(2.2, 'fast to a small partition'); S.note(6.4, 'its scan, slowly: < pivot / > pivot, the pivot lands'); S.note(r.slowEnd, 'the rest fast'); S.note(r.doneAt, 'sorted');
}
