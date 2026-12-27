// Sample: the side-by-side template (scripts/sorting/kit.mjs): bubble (front) and insertion (behind) on the rematch's
// row, almost in order, one comparison a tick on both; the winner's wave and loop.
import { sideBySide } from '../kit.mjs';
export const length = 9;
export function build(S) {
  const inp = S.SIM.SORT_INPUT(32, 5, 'almost'), ra = S.SIM.SORT_RUN('bubble', inp), rb = S.SIM.SORT_RUN('insertion', inp);
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 110, -150, 0, 36, 1420, 24] } });
  S.node({ id: 'a', type: 'stage', params: { algo: 'bubble', kind: 'almost' }, at: { x: 0, y: 0, z: 0 } });
  S.node({ id: 'b', type: 'stage', params: { algo: 'insertion', kind: 'almost' }, at: { x: 0, y: 0, z: -300 } });
  for (const id of ['a', 'b']) { S.go(id, 'in', 0, 1, 0, 1, 'linear'); S.key(id, 'meter', 0, 1); }
  const r = sideBySide(S, { a: 'a', b: 'b', runs: [ra, rb], go: 1.8, end: 7.2 });
  S.note(0, 'two rows, the same almost-sorted numbers'); S.note(1.8, 'go: one comparison a tick on both'); S.note(r.winAt, `${r.winner === 'a' ? 'bubble' : 'insertion'} done first`);
}
