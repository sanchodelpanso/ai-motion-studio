import { take } from './_kit.mjs';
// Sheet 2, frames 05 to 07: the counted days, the bell laid on them, the 68% and 95% bands.
export function build() {
  const X = take('ref-bell', 'ledger', 8, 'Reference rebuild from components: histogram and bell on one geometry.');
  const G = { w: 1280, h: 700, span: 3.3 };
  X.node('days', 'histogram', 'The counted days.', { x: 800, y: 460 }, { ...G, bins: 11, ticks: 'none', seed: 5 });
  X.node('bell', 'bell', 'The model laid over them.', { x: 800, y: 460 }, { ...G, sigmas: 2 });
  X.go('days', 'in', .1, .7); X.go('days', 'grow', .3, 2.2);
  X.key('bell', 'in', 2.4, 0); X.key('bell', 'in', 2.6, 1); X.go('bell', 'draw', 2.6, 4.2, 0, 1, 'eio'); X.go('bell', 'fill', 3.4, 4.4); X.go('days', 'back', 2.8, 3.8);
  X.go('bell', 'sig', 2.6, 5.0); X.go('bell', 'b68', 5.1, 5.9); X.go('bell', 'b95', 6.2, 7.0);
  return X.done();
}
