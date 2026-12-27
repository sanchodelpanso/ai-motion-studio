import { take } from './_kit.mjs';
// Every component at rest, four to a row.
export function build() {
  const X = take('sheet', 'ledger', 8, 'The catalogue: every component of the look at rest.');
  const cells = [['panel', {}, .45], ['headline', { size: 118 }, .3], ['bignum', {}, .55], ['callout', {}, 1.2],
    ['linechart', {}, .5], ['histogram', {}, .52], ['bell', {}, .52], ['spikes', {}, .5],
    ['coin', { tilt: .3 }, 1.1], ['coinstack', { max: 5 }, .55], ['magnifier', {}, .42], ['dotgrid', {}, .32],
    ['table', {}, .44], ['equation', {}, .34], ['wedge', { w: 720, h: 400 }, .45], ['linechart', { kind: 'calmstorm' }, .5]];
  cells.forEach(([type, params, sc], i) => {
    const id = `${type}${i}`; X.node(id, type, `The ${type} at rest.`, { x: 200 + (i % 4) * 400, y: 120 + Math.floor(i / 4) * 220, sc }, params);
    X.go(id, 'in', .2 + i * .08, 1.0 + i * .08);
  });
  return X.done();
}
