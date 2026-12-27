// Sample: two skylines racing (tim over merge), then a runs skyline.
export const length = 8;
const FLAT = (x, y, H) => [x, y, 0, 0, 0, 3000, 24, H];
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: FLAT(0, 150, 900) } });
  S.node({ id: 't', type: 'skyline', at: { y: 200 }, params: { algo: 'tim' } });
  S.node({ id: 'm', type: 'skyline', at: { y: -150 }, params: { algo: 'merge' } });
  S.go('t', 'in', 0, 0.8, 0, 1, 'linear'); S.go('m', 'in', 0.2, 1.0, 0, 1, 'linear');
  S.go('t', 'tick', 1.2, 6, 0, 8632, 'linear'); S.go('m', 'tick', 1.2, 6.03, 0, 8661, 'linear'); S.key('t', 'runs', 0, 1);
  S.go('t', 'loop', 6.1, 6.7, 0, 1);
}
