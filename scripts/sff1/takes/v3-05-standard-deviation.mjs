// v3.2 SC 05 · standard-deviation: one number for the spread; the design logic said, the formula's terms lit as they are said, five example
// days worked silently beside it (plan docs/statistics-for-finance/ep1/v3/plans/05-standard-deviation.md; narration tightened 2026-11-30)
import { take } from '../kit.mjs';
import { HALF_LEFT, HALF_RIGHT, BIG } from './v3-04-coin-pile.mjs';

const SLIP = [1010, 452, .78], CARD0 = [296, 452, 1.12], CARD1 = [800, 195, .82];

export function build() {
  const X = take('standard-deviation'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const at = (a, al = 1) => ({ x: a[0], y: a[1], sc: a[2], a: al }), move = (id, t0, t1, a, b) => ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go(id, ch, t0, t1, a[i], b[i]));
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground at the frame\'s centre, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile on the right; later its pale cobalt ±1σ band.', means: 'the market\'s ten years', params: { handY: 360, countAt: [1430, 92], outlineCobalt: true, tubes: true }, at: at(HALF_RIGHT, 0) });
  X.node({ id: 'coin', type: 'coindays', about: 'The coin\'s pile with its bell, MIDDLE and HOW WIDE?, large from SC 04, stepping back to the left; later its ±σ band and σ = 0.89%.', means: 'the coin\'s ten years', params: { ts: 2, demoY: 530, dropFrom: 300, tubes: true }, at: at(BIG) });
  X.node({ id: 'dowlabel', type: 'note', about: 'THE DOW · 2,528 DAYS over the right pile.', params: { text: 'The Dow · 2,528 days', align: 'center', tone: 'ink', size: 22 }, at: { x: 1191, y: 296 } });
  X.node({ id: 'bellname', type: 'note', about: 'NORMAL DISTRIBUTION at the top, from SC 04, leaving.', params: { text: 'Normal distribution', align: 'center', tone: 'muted', size: 20 }, at: { x: 800, y: 76 } });
  X.node({ id: 'work', type: 'sdslip', about: 'A silent example at the right, five days worked on one slip: +2, 0, +4, −2, +1; the average +1; the distances; their cancelling to 0; the squares 1, 1, 9, 9, 0; 20 ÷ 5 = 4; √4 = 2; σ = 2%, STANDARD DEVIATION.', means: 'a width from five days', at: { x: SLIP[0], y: SLIP[1], sc: SLIP[2] } });
  X.node({ id: 'card', type: 'formula', about: 'σ = √( Σ (x − μ)² ÷ N ) on a card at the left, each term lit as it is said; then at the top, N = 2,528 DAYS fed from the Dow\'s pile; σ = 0.92%.', means: 'the formula, term by term', params: { from: [390, 330], size: 40 }, at: { x: CARD0[0], y: CARD0[1], sc: CARD0[2] } });
  X.node({ id: 'dowsig', type: 'note', about: 'σ = 0.92% under the Dow\'s pile.', means: 'the Dow\'s width', params: { value: 'σ = 0.92%', align: 'center', tone: 'cobalt', size: 16, vsize: 30 }, at: { x: 1191, y: 676 } });

  // SC 04's end: the coin's bell large at the centre
  for (const [ch, v] of [['axis', 1], ['drop', 2528], ['bell', 1], ['mid', 1], ['wide', 1]]) k('coin', ch, 0, v);
  for (const [ch, v] of [['axis', 1], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['outline', 1]]) k('hist', ch, 0, v);
  k('bellname', 'in', 0, 1); k('dowlabel', 'in', 0, 0);
  // 1: we have the center; a number for the spread: both piles side by side again
  const ea = T('already');
  go('bellname', 'in', ea - .4, ea, 1, 0);
  move('coin', ea - .3, ea + .7, BIG, HALF_LEFT); k('coin', 'glass', 0, .25); go('coin', 'glass', ea - .3, ea + .7, .25, 1);
  go('hist', 'at.a', ea - .1, ea + .6, 0, 1); go('dowlabel', 'in', ea + .1, ea + .6, 0, 1);
  X.beat(S('p0501').t, ['hist', 'coin'], 'the center is the mean; one number for the spread');
  // 2: the gaps from the average, added up, cancel: the card lights (x − μ), then Σ; five example days show it
  const fv = T('if', 0, 'p0504'), hw = T('how', 0, 'p0504'), av = T('average', 0, 'p0504'), ad = T('add', 0, 'p0504'), zr = T('zero', 0, 'p0504');
  go('work', 'in', fv - .4, fv + .2, 0, 1); go('card', 'in', fv - .2, fv + .4, 0, 1);
  for (const id of ['hist', 'coin', 'dowlabel']) go(id, 'at.a', fv - .4, fv, 1, 0);
  go('coin', 'wide', fv, fv + .1, 1, 0);   // HOW WIDE? stays on the coin's bell (the Dow's label has the room over its pile) and is gone when the piles return
  k('work', 'tiles', fv - .1, 0); k('work', 'tiles', hw - .1, 5, 'linear');
  go('work', 'mean', hw - .1, hw + .5, 0, 1); k('work', 'lines', hw - .1, 0); k('work', 'lines', hw + .5, 1);
  k('card', 'lit', 0, 0); k('card', 'lit', hw - .15, 0); k('card', 'lit', hw - .1, 1);
  go('work', 'dist', T('lands') - .2, av + .2, 0, 1);
  k('card', 'lit', ad - .15, 1); k('card', 'lit', ad - .1, 3);
  k('work', 'cancel', ad, 0); k('work', 'cancel', T('cancel', 0, 'p0504') + .5, 1, 'eio');
  k('work', 'lines', zr - .3, 1); k('work', 'lines', zr + .1, 2);
  X.beat(S('p0504').t, ['work', 'card'], 'the gaps above and below the average cancel: zero every time');
  // 3: squares: every gap positive, the outliers weighing most
  const sq = T('squares', 0, 'p0507');
  go('work', 'cancel', T('absolute') - .2, sq - .2, 1, 2);
  k('card', 'lit', sq - .15, 3); k('card', 'lit', sq - .1, 2);
  k('work', 'square', sq - .1, 0); k('work', 'square', sq + 1.7, 1, 'linear');
  k('work', 'lines', sq + 1.7, 2); k('work', 'lines', sq + 2.2, 3);   // the squares' own sum replaces the zero sum as soon as they stand
  X.beat(S('p0507').t, ['work', 'card'], 'square each gap: 1, 1, 9, 9, 0: one violent day outweighs the quiet ones');
  // 4: average the squares, take the root: sigma
  const a8 = T('average', 0, 'p0508'), rt = T('root', 0, 'p0508'), sd = T('standard', 0, 'p0508');
  k('card', 'lit', a8 - .15, 2); k('card', 'lit', a8 - .1, 4);
  k('work', 'lines', a8 + .1, 3); k('work', 'lines', a8 + .6, 4);
  k('card', 'lit', rt - .15, 4); k('card', 'lit', rt - .1, 5);
  go('work', 'root', rt - .1, rt + .6, 0, 1);
  k('work', 'lines', rt + .2, 4); k('work', 'lines', rt + .6, 5);
  go('work', 'name', sd - .1, sd + .5, 0, 1);
  k('card', 'lit', sd - .15, 5); k('card', 'lit', sd - .1, 0);
  X.beat(S('p0508').t, ['work', 'card'], '20 ÷ 5 = 4, √4 = 2: the standard deviation, sigma');
  // 5: the Dow through the formula: the slip folds, the card rises to the top and is fed by the pile; 0.92%
  const rn = T('run'), n28 = T('two', 0, 'p0510'), r = T('092', 0, 'p0510');
  go('work', 'fold', rn - .5, rn + .3, 0, 1); go('work', 'in', rn + .2, rn + .4, 1, 0);
  ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go('card', ch, rn - .4, rn + .5, CARD0[i], CARD1[i]));
  for (const id of ['hist', 'coin', 'dowlabel']) go(id, 'at.a', rn, rn + .6, 0, 1);
  go('coin', 'mid', rn, rn + .3, 1, 0);
  go('card', 'nshow', n28 - .2, n28 + .2, 0, 1);
  k('card', 'stream', n28, 0); k('card', 'stream', r - .1, 1, 'linear');
  go('card', 'n', n28 - .1, E('twenty-eight', 0, 'p0510'), 0, 1); go('dowlabel', 'in', n28 - .3, n28 + .1, 1, 0); go('dowlabel', 'in', r + .4, r + .9, 0, 1);
  k('card', 'lit', T('formula') - .3, 0); k('card', 'lit', T('formula') + .5, 5, 'linear'); k('card', 'lit', r - .2, 5); k('card', 'lit', r - .15, 0);
  go('card', 'result', r - .1, r + .5, 0, 1);
  const ty = T('typical', 0, 'p0510'), dn = E('day', 0, 'p0510');
  go('card', 'in', ty - .2, ty + .4, 1, 0);
  go('hist', 'band', ty - .1, dn + .2, 0, 1); go('dowsig', 'in', ty, ty + .6, 0, 1);
  X.beat(S('p0510').t, ['card', 'hist', 'dowsig'], 'the Dow: σ = 0.92%, just under 1% a day');
  // 9: the coin's sigma, the same kind of band
  const c89 = T('089');
  go('coin', 'band', T('coin', 0, 'p0511') - .1, c89, 0, 1); go('coin', 'sigma', c89 - .1, c89 + .5, 0, 1);
  X.beat(S('p0511').t, ['coin'], 'the coin: σ = 0.89%; calibrated to match');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'standard-deviation@sff', graph: X.done('v3.2 SC 05 staged by hand on the tightened narration: the formula card lit term by term at the left, five example days worked silently at the right (scripts/sff1/takes/v3-05-standard-deviation.mjs).') };
}
