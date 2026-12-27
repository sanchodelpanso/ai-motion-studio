// Sample: the box mascot's moves and poses, one after another.
export const length = 10;
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 115, 0, 14, 12, 820, 24] } });
  S.node({ id: 'm', type: 'mascot', params: { sc: 1 } });
  S.go('m', 'in', 0, 0.9, 0, 1, 'linear'); S.note(0, 'drops in');
  S.go('m', 'blink', 1.3, 1.5, 0, 1, 'linear'); S.note(1.2, 'blinks, looks left, right, up');
  S.key('m', 'look', 1.6, 0); S.key('m', 'look', 1.9, -1); S.key('m', 'look', 2.5, -1); S.key('m', 'look', 2.8, 1); S.key('m', 'look', 3.3, 1); S.key('m', 'look', 3.5, 0);
  S.go('m', 'up', 3.4, 3.7, 0, 1); S.go('m', 'up', 4.1, 4.3, 1, 0);
  S.go('m', 'glad', 4.4, 4.7, 0, 1); S.go('m', 'hop', 4.6, 5.1, 0, 1, 'linear'); S.go('m', 'glad', 5.6, 5.9, 1, 0); S.note(4.4, 'glad: arms up, a hop');
  S.go('m', 'puzzled', 6, 6.4, 0, 1); S.go('m', 'puzzled', 7.2, 7.5, 1, 0); S.note(6, 'puzzled');
  S.go('m', 'tired', 7.6, 8.1, 0, 1); S.note(7.6, 'tired');
  S.go('m', 'squash', 9, 9.4, 0, 1, 'linear'); S.note(9, 'a squash');
}
