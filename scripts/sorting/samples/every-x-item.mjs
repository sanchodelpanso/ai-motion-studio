// Sample: the every-x-item template (scripts/sorting/kit.mjs) with insertion sort: the stage drops in, the name, six
// comparisons slowly close up, the rest fast, the wave and the loop.
import { everyXItem, SHOT } from '../kit.mjs';
export const length = 14;
export function build(S) {
  const run = S.SIM.SORT_RUN('insertion', S.SIM.SORT_INPUT(32, 5, 'shuffled'));
  S.node({ id: 'camera', type: 'camera', params: { orbit: SHOT.row() } });
  S.key('camera', 'orbit', 0, SHOT.row());
  S.node({ id: 'row', type: 'stage', params: { algo: 'insertion', kind: 'shuffled', n: 32, seed: 5 } });
  const b = everyXItem(S, { id: 'row', run, t0: 0, name: 1, slowAt: 3, slowEnd: 9, slow: 6, doneAt: 12.4 });
  S.note(0, 'drops in, the name'); S.note(b.slowAt, 'six comparisons, close'); S.note(b.slowEnd, 'the rest fast'); S.note(b.doneAt, 'done: wave, loop');
}
