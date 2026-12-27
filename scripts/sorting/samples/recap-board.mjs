// Sample: the recap board: the eight results ranked, the winner's star, then the rematch's counts re-sort the rows.
export const length = 10;
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: [-55, 0, 10, 0, 52, 1290, 24] } });
  S.node({ id: 'rc', type: 'recap' });
  S.go('rc', 'in', 0, 1.4, 0, 1, 'linear'); S.key('rc', 'grow', 0, 0); S.go('rc', 'grow', 1.0, 2.4, 0, 1); S.note(0, 'the rows, the bars grow');
  S.key('rc', 'hot', 2.6, 0); S.key('rc', 'hot', 2.7, 8); S.go('rc', 'star', 2.7, 2.8, 0, 1); S.note(2.6, 'the winner');
  S.key('rc', 'hot', 4.4, 8); S.key('rc', 'hot', 4.5, 0);
  S.go('rc', 'race', 4.8, 8, 0, 1, 'linear'); S.note(4.8, 'the rematch: the rows re-sort');
  S.key('rc', 'hot', 8.2, 0); S.key('rc', 'hot', 8.3, 1); S.note(8.2, 'bubble, second');
}
