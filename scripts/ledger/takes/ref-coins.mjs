import { take } from './_kit.mjs';
// Sheet 1, frame 01: coins dropping onto a stack on a pale crimson block, beside a crimson price line.
export function build() {
  const X = take('ref-coins', 'ledger', 6, 'Reference rebuild from components: panel, coinstack, coin × 4, linechart.');
  X.node('panel', 'panel', 'The frame, its left half a pale crimson block.', { x: 800, y: 450 }, { w: 1400, h: 760, fill: 'crimson', share: .5 });
  X.node('stack', 'coinstack', 'The stack the coins land on.', { x: 330, y: 560 }, { max: 7, r: 84 });
  X.node('line', 'linechart', 'The price: a crimson walk.', { x: 1150, y: 450 }, { kind: 'walk', seed: 11, n: 40, w: 640, h: 560, tone: 'crimson', rules: 7 });
  [['$', 330, 130, .55, -8], ['€', 300, 235, .5, 6], ['¢', 470, 300, .45, -4], ['£', 310, 390, .5, 10]].forEach(([g, x, y, tilt, turn], i) => {
    X.node(`coin${i}`, 'coin', 'A coin in the air above the stack.', { x, y }, { glyph: g, tilt, turn, r: 66 });
    X.go(`coin${i}`, 'in', 2.6 + i * .28, 3.0 + i * .28); X.go(`coin${i}`, 'fall', 2.6 + i * .28, 3.3 + i * .28, 0, 1, 'eout');
  });
  X.go('panel', 'draw', .1, 1.0, 0, 1, 'eio');
  X.go('stack', 'n', .5, 2.8, 0, 7);
  X.go('line', 'in', .4, 1.0); X.go('line', 'draw', .9, 3.6, 0, 1, 'eio');
  return X.done();
}
