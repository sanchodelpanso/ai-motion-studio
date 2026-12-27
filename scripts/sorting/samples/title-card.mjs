// Sample: the title card standing up and pencilling in, its hero word orange, the caption.
export const length = 4;
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 150, 0, 0, 6, 1250, 24] } });
  S.node({ id: 't', type: 'title', params: { title: 'Every sorting\nalgorithm, raced', hero: 'RACED', sub: 'the same 32 numbers', size: 96 } });
  S.go('t', 'in', 0, 0.6, 0, 1); S.go('t', 'p', 0.5, 2.2, 0, 1, 'linear'); S.go('t', 'sub', 2.3, 2.7, 0, 1);
  S.note(0, 'stands up'); S.note(0.5, 'pencils in'); S.note(2.3, 'the caption');
}
