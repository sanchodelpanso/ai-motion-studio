// Sample: heap sort's tree: the lift, the build, an extraction, fast to the end.
export const length = 12;
const FLAT = (x, y, H) => [x, y, 0, 0, 0, 3000, 24, H];
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: FLAT(0, 390, 960) } });
  S.node({ id: 'h', type: 'heap', params: { memo: 'quick 138|merge 122' } });
  S.go('h', 'tree', 0.2, 2.2, 0, 1, 'linear'); S.go('h', 'lines', 1.6, 2.4, 0, 1);
  S.key('h', 'tick', 0, 0); S.key('h', 'tick', 2.6, 0); S.key('h', 'tick', 6, 8, 'linear'); S.key('h', 'tick', 9, 60, 'linear'); S.key('h', 'tick', 11.5, 224, 'linear');
  for (const c of ['hot', 'ptr', 'values', 'm1', 'm2']) S.key('h', c, 0, 1);
}
