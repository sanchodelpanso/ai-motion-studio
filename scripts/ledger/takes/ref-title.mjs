import { take } from './_kit.mjs';
// Sheet 1, frame 02: the episode's question over its thick crimson rule, a walk under it.
export function build() {
  const X = take('ref-title', 'ledger', 6, 'Reference rebuild from components: headline, linechart.');
  X.node('title', 'headline', 'The question.', { x: 800, y: 310 }, { text: 'Is the Stock\nMarket Random?', size: 170, w: 1340, bar: 'crimson' });
  X.node('line', 'linechart', 'A walk under the title.', { x: 800, y: 700 }, { kind: 'walk', seed: 4, n: 70, w: 1340, h: 230, tone: 'cobalt', rules: 4, axis: 'no' });
  X.go('title', 'in', .2, 1.3); X.go('title', 'bar', 1.1, 1.9);
  X.go('line', 'in', 1.6, 2.2); X.go('line', 'draw', 2.0, 5.2, 0, 1, 'eio');
  return X.done();
}
