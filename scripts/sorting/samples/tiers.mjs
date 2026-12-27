// Sample: merge sort's tiers: the split, a slow take, the rounds fast, the ghost row.
export const length = 12;
const FLAT = (x, y, H) => [x, y, 0, 0, 0, 3000, 24, H];
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: FLAT(0, -260, 980) } });
  S.node({ id: 'm', type: 'tiers', params: { memo: '*? 114' } });
  S.go('m', 'split', 0.2, 3, 0, 5, 'linear');
  S.key('m', 'tick', 0, 0); S.key('m', 'tick', 3.2, 0); S.key('m', 'tick', 6, 70, 'linear'); S.key('m', 'tick', 8, 72, 'linear'); S.key('m', 'tick', 10.5, 160, 'linear');
  S.key('m', 'hot', 0, 1); S.key('m', 'bracket', 0, 1); S.key('m', 'rounds', 0, 1); S.key('m', 'm1', 0, 0.4);
  S.go('m', 'ghost', 10.8, 11.8, 0, 1);
  S.note(0, 'split'); S.note(6, 'slow take'); S.note(11, 'ghost row');
}
