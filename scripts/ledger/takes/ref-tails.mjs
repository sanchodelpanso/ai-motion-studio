import { take } from './_kit.mjs';
// Sheet 5: the bell at the left, the magnifier over the far days, the outliers figure.
export function build() {
  const X = take('ref-tails', 'ledger', 6, 'Reference rebuild from components: bell, histogram (tail), magnifier, callout.');
  X.node('bell', 'bell', 'The model.', { x: 330, y: 480 }, { w: 900, h: 640, span: 3.3, sigmas: 0, ticks: 'none' });
  X.node('far', 'histogram', 'The far days, enlarged.', { x: 960, y: 546 }, { shape: 'tail', bins: 26, tone: 'crimson', tails: 26, w: 760, h: 508, ticks: 'none', seed: 8 });
  X.node('glass', 'magnifier', 'The magnifier over the tail.', { x: 880, y: 470 }, { r: 270, handle: 210, angle: 44 });
  X.node('tag', 'callout', 'How rare the model says they are.', { x: 1370, y: 250 }, { value: '0.01%', label: 'OUTLIERS', tone: 'crimson', size: 92, from: 'right', chip: 'no' });
  X.go('bell', 'in', .1, .6); X.go('bell', 'draw', .3, 1.6, 0, 1, 'eio'); X.go('bell', 'fill', 1.0, 1.8);
  X.go('glass', 'in', 1.8, 2.5);
  X.key('far', 'in', 2.3, 0); X.key('far', 'in', 2.5, 1); X.go('far', 'grow', 2.5, 4.0);
  X.go('tag', 'in', 4.0, 4.6);
  return X.done();
}
