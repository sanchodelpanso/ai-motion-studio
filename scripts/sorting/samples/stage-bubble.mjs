// Sample: the stage with bubble sort through the every-x-item template: the row drops in with its name and counter,
// the camera goes close on the first pair with the counter brought over it, six comparisons slowly with every mark on
// (pointers, bracket, verdict, lift-swap), then back out and the rest fast to the end; the wave and the loop.
import { everyXItem } from '../kit.mjs';
export const length = 22;
export function build(S) {
  const run = S.SIM.SORT_RUN('bubble', S.SIM.SORT_INPUT(32, 5, 'shuffled'));
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 92, 0, 0, 20, 1260, 24] } });
  S.node({ id: 'row', type: 'stage', params: { algo: 'bubble', kind: 'shuffled', n: 32, seed: 5 } });
  const r = everyXItem(S, { id: 'row', run, t0: 0, slowAt: 3.2, slowEnd: 12.8, slow: 6, doneAt: 19.4 });
  S.note(0, 'the row drops in'); S.note(2.1, 'close, the counter over the pair'); S.note(3.2, 'six comparisons, 1.6 s each');
  S.note(r.slowEnd, 'back out, the rest fast'); S.note(r.doneAt, 'sorted: the wave, the count');
}
