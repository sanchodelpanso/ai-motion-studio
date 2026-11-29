// SC 04 · standard-deviation: the one formula, built from five days and fed ten years (plan docs/statistics-for-finance/ep1/plans/04-standard-deviation.md, v2).
import { take } from '../kit.mjs';

export function build() {
  const X = take('standard-deviation'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground at the frame\'s centre, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s histogram from SC 03: it steps left for CALM and ROUGH, waits as a small thumbnail top left while five days are worked, then returns large centre-left where its ±1σ band opens: σ = 0.92%, −0.88% to +0.96%.', means: 'the Dow\'s ten years', params: { handY: 360, countAt: [1430, 92] }, at: { x: 0, y: 0 } });
  X.node({ id: 'thumbname', type: 'note', about: 'THE DOW, 1977–87 under the thumbnail.', params: { text: 'The Dow, 1977–87', align: 'left', tone: 'muted', size: 13 }, at: { x: 62, y: 284 } });
  X.node({ id: 'piles', type: 'twopiles', about: 'Two outline piles with one middle: a narrow tall one CALM, a wide low one ROUGH with a crimson far day that hurts.', means: 'width is risk', at: { x: 1180, y: 520 } });
  X.node({ id: 'work', type: 'sdslip', about: 'The five-day working on one slip: tiles, dots, the average, distances, squares, the root, the band, one ledger line at a time.', means: 'standard deviation from five days', at: { x: 970, y: 450 } });
  X.node({ id: 'card', type: 'formula', about: 'The formula card: σ = √( Σ (x − μ)² ÷ N ), terms lit in spoken order, N = 5 → 2,528 DAYS, σ = 0.92%, VOLATILITY (STANDARD DEVIATION).', means: 'the formula and its answer', params: { from: [-720, 310], size: 40 }, at: { x: 1320, y: 290 } });
  X.node({ id: 'money', type: 'moneyslip', about: '$10,000 × 0.92% = $92: an ordinary day, about ±$90.', means: 'sigma in money', at: { x: 1310, y: 560 } });

  // start where SC 03 ends: the histogram at full size with μ and HOW WIDE?
  for (const [ch, v] of [['axis', 1], ['yaxis', 1], ['mu', 1], ['wide', 1], ['count', 0], ['drop', 2528 + 150], ['flight', 150], ['ymax', 650], ['strata', 1]]) k('hist', ch, 0, v);
  const set = (t, x, y, sc, e = 'eio') => { k('hist', 'at.x', t, x, e); k('hist', 'at.y', t, y, e); k('hist', 'at.sc', t, sc, e); };
  set(0, 0, 0, 1);
  // 1: width is risk
  k('hist', 'wide', .1, 1); k('hist', 'wide', .5, 0);
  set(.3, 0, 0, 1); set(1.3, -73, 298, .6);
  k('piles', 'calm', T('narrow') - .2, 0); k('piles', 'calm', T('narrow') + .5, 1);
  k('piles', 'rough', T('wide', 0, 'p0401') - .2, 0); k('piles', 'rough', T('wide', 0, 'p0401') + .5, 1);
  k('piles', 'tick', T('hurt') - .1, 0); k('piles', 'tick', T('hurt') + .4, 1);
  X.beat(S('p0401').t, ['piles'], 'width is risk: calm against rough');
  // 2: one number for the width: the histogram waits small, the slip slides in over the outlines
  const sg = T('single');
  set(sg, -73, 298, .6); set(sg + 1.0, -7, 19, .3);
  k('thumbname', 'in', sg + .6, 0); k('thumbname', 'in', sg + 1.1, 1);
  k('work', 'in', T('let') - .3, 0); k('work', 'in', T('build') + .3, 1);
  k('piles', 'out', T('let'), 0); k('piles', 'out', T('build') + .5, 1);
  X.beat(S('p0402').t, ['work'], 'build it from five days');
  // 3: the five days
  const days = [T('2', 0, 'p0403'), T('zero'), T('4', 0, 'p0403'), T('2', 1, 'p0403'), T('1', 0, 'p0403')];
  days.forEach((t, i) => { k('work', 'tiles', t - .15, i); k('work', 'tiles', t + .2, i + 1); });
  // 4: the average
  const avg = T('average', 0, 'p0404');
  k('work', 'mean', avg - .1, 0); k('work', 'mean', avg + .5, 1);
  k('work', 'lines', avg - .1, 0); k('work', 'lines', T('1', 0, 'p0404') + .2, 1);
  X.beat(S('p0403').t, ['work'], 'five days and their average');
  // 5: each day's distance
  k('work', 'dist', T('measure') - .1, 0); k('work', 'dist', T('far', 0, 'p0405') + .4, 1);
  X.beat(S('p0405').t, ['work'], 'distances from the average');
  // 6: they cancel
  k('work', 'cancel', T('try') - .1, 0); k('work', 'cancel', T('zero', 0, 'p0406'), 1);
  k('work', 'lines', T('zero', 0, 'p0406') - .2, 1); k('work', 'lines', T('zero', 0, 'p0406') + .3, 2);
  k('work', 'cancel', T('always') - .2, 1); k('work', 'cancel', T('will') + .3, 2);
  X.beat(S('p0406').t, ['work'], 'the distances cancel to zero');
  // 7–9: squares, their average, the root
  k('work', 'square', T('square', 0, 'p0407') - .1, 0); k('work', 'square', T('distance', 0, 'p0407') + .4, 1);
  X.beat(S('p0407').t, ['work'], 'square each distance: the far days count more');
  k('work', 'lines', T('squares', 0, 'p0408') - .1, 2); k('work', 'lines', T('squares', 0, 'p0408') + .3, 3);
  k('work', 'lines', T('4', 0, 'p0408') - .1, 3); k('work', 'lines', T('4', 0, 'p0408') + .3, 4);
  X.beat(S('p0408').t, ['work'], '20 ÷ 5 = 4');
  k('work', 'root', T('root', 0, 'p0409') - .1, 0); k('work', 'root', T('root', 0, 'p0409') + .6, 1);
  k('work', 'lines', T('two', 0, 'p0409') - .1, 4); k('work', 'lines', T('two', 0, 'p0409') + .3, 5);
  X.beat(S('p0409').t, ['work'], 'the square root: 2');
  // 10–11: the meaning and the name
  k('work', 'band', T('2', 0, 'p0410') - .1, 0); k('work', 'band', T('2', 0, 'p0410') + .8, 1);
  k('work', 'name', T('standard', 0, 'p0411') - .1, 0); k('work', 'name', T('standard', 0, 'p0411') + .5, 1);
  X.beat(S('p0410').t, ['work'], 'σ = 2%: the typical distance');
  // 12: the formula, its terms lit in spoken order
  const fm = T('formula');
  k('work', 'fold', fm - .1, 0); k('work', 'fold', fm + .6, 1); k('work', 'in', fm + .5, 1); k('work', 'in', fm + .7, 0);
  k('card', 'in', fm + .1, 0); k('card', 'in', fm + .6, 1);
  for (const [ch, a, b] of [['at.x', 800, 1320], ['at.y', 430, 290], ['at.sc', 1.7, 1]]) { k('card', ch, 0, a); k('card', ch, T('feed') - .1, a); k('card', ch, T('feed') + .8, b, 'eio'); }
  const lit = [[T('distance', 0, 'p0412'), 1], [T('squared', 0, 'p0412'), 2], [T('added'), 3], [T('divided'), 4], [T('root', 0, 'p0412'), 5]];
  k('card', 'lit', lit[0][0] - .3, 0);
  for (const [t, n] of lit) { k('card', 'lit', t - .05, n - 1 + (n === 1 ? 0 : 0)); k('card', 'lit', t + .05, n); }
  k('card', 'lit', E('root', 0, 'p0412') + .3, 5); k('card', 'lit', E('root', 0, 'p0412') + .5, 0);
  X.beat(S('p0412').t, ['card'], 'the formula, read in the order we built it');
  // 13: feed it ten years: the histogram comes back large; blocks stream into Σ; N counts
  const feed = T('feed');
  set(feed - .1, -7, 19, .3); set(feed + .8, -20, 150, .8);
  k('thumbname', 'in', feed - .1, 1); k('thumbname', 'in', feed + .3, 0);
  k('card', 'nshow', feed - .1, 0); k('card', 'nshow', feed + .3, 1);
  k('card', 'stream', feed, 0); k('card', 'stream', T('092') - .1, 1, 'linear');
  k('card', 'n', feed + .2, 0); k('card', 'n', T('092'), 1);
  X.beat(S('p0413').t, ['card', 'hist'], 'ten years of the Dow into the formula');
  // 14: 0.92%, on the band itself
  const r = T('092');
  k('card', 'result', r - .1, 0); k('card', 'result', r + .5, 1);
  k('hist', 'band', r, 0); k('hist', 'band', r + .9, 1);
  k('hist', 'bandLabel', r + .3, 0); k('hist', 'bandLabel', r + .9, 1);
  k('hist', 'samples', T('typical', 0, 'p0414') - .1, 0); k('hist', 'samples', T('down', 0, 'p0414') + .2, 1);
  X.beat(S('p0414').t, ['hist', 'card'], 'σ = 0.92%: a typical day ends about that far from its average');
  // 15: volatility
  const vol = T('volatility', 0, 'p0415');
  k('card', 'footer', vol - .1, 0); k('card', 'footer', vol + .6, 1);
  k('hist', 'samples', vol - .2, 1); k('hist', 'samples', vol + .4, 0);
  k('hist', 'breath', T('more', 0, 'p0415') - .1, 0); k('hist', 'breath', T('volatile', 0, 'p0415') + 1.0, 1);
  X.beat(S('p0415').t, ['card', 'hist'], 'its name: volatility');
  // 16: in money
  k('money', 'in', T('money') - .2, 0); k('money', 'in', T('money') + .3, 1);
  k('money', 'count', T('ten', 0, 'p0416') - .1, 0); k('money', 'count', E('dollars', 0, 'p0416'), 1); k('money', 'sub', T('90', 0, 'p0416') - .2, 0); k('money', 'sub', T('90', 0, 'p0416') + .3, 1);
  X.beat(S('p0416').t, ['money'], 'about ±$90 on $10,000');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.015], 'linear');
  return { key: 'standard-deviation@sff', graph: X.done('SC 04 staged by hand from plans/04-standard-deviation.md v2 (scripts/sff1/takes/04-standard-deviation.mjs).') };
}
