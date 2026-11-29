// v3 SC 05 · standard-deviation: the viewer invents the width (plan docs/statistics-for-finance/ep1/v3/plans/05-standard-deviation.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';
import { HALF_LEFT, HALF_RIGHT, BIG } from './v3-04-coin-pile.mjs';

export function build() {
  const X = take('standard-deviation'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const at = (a, al = 1) => ({ x: a[0], y: a[1], sc: a[2], a: al }), move = (id, t0, t1, a, b) => ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go(id, ch, t0, t1, a[i], b[i]));
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground at the frame\'s centre, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile on the right; HOW WIDE?; later its pale cobalt ±1σ band.', means: 'the market\'s ten years', params: { handY: 360, countAt: [1430, 92], outlineCobalt: true, tubes: true }, at: at(HALF_RIGHT, 0) });
  X.node({ id: 'coin', type: 'coindays', about: 'The coin\'s pile with its bell, MIDDLE and HOW WIDE?, large from SC 04, stepping back to the left; later its ±σ band and σ = 0.89%.', means: 'the coin\'s ten years', params: { ts: 2, demoY: 530, dropFrom: 300, tubes: true }, at: at(BIG) });
  X.node({ id: 'dowlabel', type: 'note', about: 'THE DOW · 2,528 DAYS over the right pile.', params: { text: 'The Dow · 2,528 days', align: 'center', tone: 'ink', size: 22 }, at: { x: 1191, y: 296 } });
  X.node({ id: 'bellname', type: 'note', about: 'THE BELL CURVE at the top, from SC 04, leaving.', params: { text: 'Normal distribution', serif: 'The bell curve', align: 'center', tone: 'muted', size: 16, vsize: 44 }, at: { x: 800, y: 60 } });
  X.node({ id: 'work', type: 'sdslip', about: 'Five days worked on one slip: +2, 0, +4, −2, +1; the average +1; the distances; their cancelling to 0; the squares 1, 1, 9, 9, 0; 20 ÷ 5 = 4; √4 = 2; σ = 2%, STANDARD DEVIATION.', means: 'a width from five days', at: { x: 800, y: 450, sc: .89 } });
  X.node({ id: 'card', type: 'formula', about: 'σ = √( Σ (x − μ)² ÷ N ), its terms lit in order; N = 2,528 DAYS fed from the Dow\'s pile; σ = 0.92%.', means: 'the same steps as a formula', params: { from: [390, 330], size: 40 }, at: { x: 800, y: 195, sc: .82 } });
  X.node({ id: 'dowsig', type: 'note', about: 'σ = 0.92% · A LITTLE UNDER 1% A DAY under the Dow\'s pile.', means: 'the Dow\'s width', params: { value: 'σ = 0.92%', text: 'A little under 1% a day', align: 'center', tone: 'cobalt', size: 16, vsize: 30 }, at: { x: 1191, y: 676 } });

  // SC 04's end: the coin's bell large at the centre
  for (const [ch, v] of [['axis', 1], ['drop', 2528], ['bell', 1], ['mid', 1], ['wide', 1]]) k('coin', ch, 0, v);
  for (const [ch, v] of [['axis', 1], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['outline', 1]]) k('hist', ch, 0, v);
  k('bellname', 'in', 0, 1); k('dowlabel', 'in', 0, 0);
  // 1: how wide is each pile? both piles side by side again
  const ea = T('each', 0, 'p0501');
  go('bellname', 'in', ea - .4, ea, 1, 0);
  move('coin', ea - .3, ea + .7, BIG, HALF_LEFT); k('coin', 'glass', 0, .25); go('coin', 'glass', ea - .3, ea + .7, .25, 1);
  go('hist', 'at.a', ea - .1, ea + .6, 0, 1); go('dowlabel', 'in', ea + .1, ea + .6, 0, 1);
  go('hist', 'wide', T('number', 0, 'p0501') - .3, T('number', 0, 'p0501') + .3, 0, 1);
  X.beat(S('p0501').t, ['hist', 'coin'], 'how wide is each pile?');
  // 2: five days and their average, alone on the slip
  const fv = T('five', 0, 'p0503');
  go('work', 'in', fv - .4, fv + .2, 0, 1);
  for (const id of ['hist', 'coin', 'dowlabel']) go(id, 'at.a', fv - .4, fv, 1, 0);
  const days = [T('2', 0, 'p0503'), T('zero', 0, 'p0503'), T('4', 0, 'p0503'), T('2', 1, 'p0503'), T('1', 0, 'p0503')];
  k('work', 'tiles', fv - .2, 0); k('work', 'tiles', fv + .8, 5, 'linear');
  const av = T('average', 0, 'p0503');
  go('work', 'mean', av - .1, av + .5, 0, 1); k('work', 'lines', av - .1, 0); k('work', 'lines', T('1', 1, 'p0503') + .2, 1);
  X.beat(S('p0503').t, ['work'], 'five days; their average is +1%');
  // 3: the distances, added up: what do you get? (they slide together only at the end of the pause)
  go('work', 'dist', T('far', 0, 'p0504') - .2, T('far', 0, 'p0504') + .6, 0, 1);
  const zr = T('zero', 0, 'p0506');
  k('work', 'cancel', zr - .6, 0); k('work', 'cancel', zr + .1, 1, 'eio');
  X.beat(S('p0504').t, ['work'], 'add the distances up');
  // 4: zero, always
  k('work', 'lines', zr - .1, 1); k('work', 'lines', zr + .3, 2);
  go('work', 'cancel', T('above', 0, 'p0506') - .1, T('cancel', 0, 'p0506') + .3, 1, 2);
  X.beat(S('p0506').t, ['work'], 'zero: the days above cancel the days below');
  // 5: squares, one at a time
  const sq = T('square', 0, 'p0507');
  k('work', 'square', sq - .1, 0); k('work', 'square', sq + 1.7, 1, 'linear');
  X.beat(S('p0507').t, ['work'], 'square each distance: 1, 1, 9, 9, 0');
  // 6: average the squares, take the root: 2%
  k('work', 'lines', T('average', 0, 'p0508') - .3, 2); k('work', 'lines', T('squares', 0, 'p0508') + .2, 3);
  go('work', 'root', T('root', 0, 'p0508') - .1, T('root', 0, 'p0508') + .6, 0, 1);
  k('work', 'lines', T('root', 0, 'p0508'), 3); k('work', 'lines', T('root', 0, 'p0508') + .4, 4);
  k('work', 'lines', T('2', 0, 'p0508') - .1, 4); k('work', 'lines', T('2', 0, 'p0508') + .3, 5);
  X.beat(S('p0508').t, ['work'], '20 ÷ 5 = 4, √4 = 2');
  // 7: the standard deviation, sigma
  go('work', 'name', T('standard', 0, 'p0509') - .1, T('standard', 0, 'p0509') + .5, 0, 1);
    X.beat(S('p0509').t, ['work'], 'σ = 2%: the standard deviation');
  // 8: the same steps for the Dow: the slip folds, the card is fed by its pile; 0.92%
  const rn = T('run'), n28 = T('two', 0, 'p0510'), r = T('092', 0, 'p0510');
  go('work', 'fold', rn - .5, rn + .3, 0, 1); go('work', 'in', rn + .2, rn + .4, 1, 0);
  for (const id of ['hist', 'coin', 'dowlabel']) go(id, 'at.a', rn, rn + .6, 0, 1);
  go('coin', 'wide', rn, rn + .3, 1, 0); go('coin', 'mid', rn, rn + .3, 1, 0); go('hist', 'wide', rn - .4, rn, 1, 0);
  go('card', 'in', rn + .3, rn + .8, 0, 1);
  k('card', 'lit', rn + .3, 0); k('card', 'lit', T('steps') + .3, 5, 'linear');
  go('card', 'nshow', n28 - .2, n28 + .2, 0, 1);
  k('card', 'stream', n28, 0); k('card', 'stream', r - .1, 1, 'linear');
  go('card', 'n', n28 - .1, E('twenty-eight', 0, 'p0510'), 0, 1); go('dowlabel', 'in', n28 - .3, n28 + .1, 1, 0); go('dowlabel', 'in', r + .4, r + .9, 0, 1);
  go('card', 'result', r - .1, r + .5, 0, 1);
  const ty = T('typical', 0, 'p0510'), dn = T('down', 0, 'p0510');
  go('card', 'in', ty - .2, ty + .4, 1, 0);
  go('hist', 'band', ty - .1, dn + .2, 0, 1); go('dowsig', 'in', ty, ty + .6, 0, 1);
  X.beat(S('p0510').t, ['card', 'hist', 'dowsig'], 'the Dow: σ = 0.92%, a little under 1% a day');
  // 9: the coin's sigma, the same kind of band
  const c89 = T('089');
  go('coin', 'band', T('coin', 0, 'p0511') - .1, c89, 0, 1); go('coin', 'sigma', c89 - .1, c89 + .5, 0, 1);
  X.beat(S('p0511').t, ['coin'], 'the coin: σ = 0.89%; built to match');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'standard-deviation@sff', graph: X.done('v3 SC 05 staged by hand from v3/plans/05-standard-deviation.md with its plan review folded (scripts/sff1/takes/v3-05-standard-deviation.mjs).') };
}
