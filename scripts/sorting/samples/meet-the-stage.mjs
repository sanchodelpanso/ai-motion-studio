// Sample: the meet-the-stage template (scripts/sorting/kit.mjs): the row drops in, its places and values show, the
// camera goes close as the counter card arrives over the first pair, one comparison is done slowly (the count goes
// up as the bracket closes, the verdict shows, the values lift and swap), then back out to the whole row.
import { meetTheStage } from '../kit.mjs';
export const length = 9;
export function build(S) {
  const run = S.SIM.SORT_RUN('bubble', S.SIM.SORT_INPUT(32, 5, 'shuffled'));
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 55, 0, 0, 20, 1600, 24] } });
  S.node({ id: 'row', type: 'stage', params: { algo: 'bubble', kind: 'shuffled', n: 32, seed: 5 } });
  meetTheStage(S, { id: 'row', row: 0, places: 1.6, counter: 3.0, tick: 4.0, run });
  S.note(0, 'the row drops in'); S.note(1.6, 'places and values'); S.note(3.0, 'close: the counter, at 0'); S.note(4.0, 'one comparison: counted, then the swap'); S.note(6.2, 'back to the row');
}
