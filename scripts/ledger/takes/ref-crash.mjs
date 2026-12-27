import { take } from './_kit.mjs';
// Sheet 3, frame 09: the dark wedge, the fall, the figure.
export function build() {
  const X = take('ref-crash', 'ledger', 6, 'Reference rebuild from components: wedge, linechart (crash), bignum.');
  X.node('wedge', 'wedge', 'The dark ground sweeping in.', { x: 800, y: 450 }, { head: .0, foot: .52 });
  X.node('fall', 'linechart', 'The day’s fall.', { x: 720, y: 440 }, { kind: 'crash', seed: 9, n: 38, w: 820, h: 800, tone: 'crimson', night: 'yes', rules: 0, axis: 'no' });
  X.node('figure', 'bignum', 'The day’s loss.', { x: 1210, y: 230 }, { text: '−22.6%', size: 190, night: 'yes' });
  X.go('wedge', 'in', .2, 1.2);
  X.key('fall', 'in', .9, 0); X.key('fall', 'in', 1.0, 1); X.go('fall', 'draw', 1.0, 3.2, 0, 1, 'ein');
  X.go('figure', 'in', 3.2, 3.8);
  return X.done();
}
