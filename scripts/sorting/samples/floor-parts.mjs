// Sample: the floor chapter's parts: the halving bar, the dot plot, radix and bogo side by side, the structures.
export const length = 10;
const FLAT = (x, y, H) => [x, y, 0, 0, 0, 3000, 24, H];
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: FLAT(0, 200, 900) } });
  S.node({ id: 'hv', type: 'halve', at: { y: 380 }, params: { label: 'every order of 32 numbers' } });
  S.node({ id: 'dt', type: 'dots', at: { y: -60 } });
  S.node({ id: 'rx', type: 'radix', at: { x: -380, y: -60 } });
  S.node({ id: 'bg', type: 'bogo', at: { x: 380, y: -60 } });
  S.node({ id: 'st', type: 'structs', at: { y: 60 } });
  for (const id of ['hv', 'dt', 'rx', 'bg', 'st']) S.key(id, 'in', 0, 0);
  S.key('hv', 'in', 0.1, 1); S.key('hv', 'in', 2.9, 1); S.key('hv', 'in', 3, 0); S.go('hv', 'cut', 0.2, 2.9, 0, 6.6, 'linear');
  S.key('dt', 'in', 3.0, 0); S.key('dt', 'in', 3.1, 1); S.key('dt', 'in', 5.9, 1); S.key('dt', 'in', 6, 0); S.key('dt', 'one', 0, 1); S.key('dt', 'fl', 0, 1); S.go('dt', 'rain', 3.2, 5.0, 0, 1, 'linear'); S.go('dt', 'avg', 5.0, 5.6, 0, 1);
  S.key('rx', 'in', 6.0, 0); S.key('rx', 'in', 6.1, 1); S.key('bg', 'in', 6.0, 0); S.key('bg', 'in', 6.1, 1); S.go('rx', 'pass', 6.2, 8.6, 0, 4, 'linear'); S.go('bg', 'shuf', 6.2, 8.6, 0, 40, 'linear'); S.go('bg', 'bar', 6.3, 7.8, 0, 1); S.go('bg', 'label', 7.8, 8.2, 0, 1);
  S.key('rx', 'in', 8.9, 1); S.key('rx', 'in', 9.0, 0); S.key('bg', 'in', 8.9, 1); S.key('bg', 'in', 9.0, 0);
  S.key('st', 'in', 9.0, 0); S.key('st', 'in', 9.9, 3, 'linear');
}
