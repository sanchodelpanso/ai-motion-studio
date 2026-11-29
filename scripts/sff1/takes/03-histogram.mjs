// SC 03 · histogram: days pile into bins (plan docs/statistics-for-finance/ep1/plans/03-histogram.md, v2).
import { take } from '../kit.mjs';

const HX = v => 800 + v * 105, HBASE = 770, HH = 500, MU = 0.0441;

export function build() {
  const X = take('histogram'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ruler of returns; pushes in on the first four days and the pile of two, back out for the rain, and in a little on both tails.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s daily returns falling into half-percent bins on a ruler from −5.5% to +5.5% and piling into a histogram; TRADING DAYS counted up the side; the middle, sides and tails counted; the cobalt average line μ; HOW WIDE? above the pile.', means: 'the episode\'s main picture', params: { handY: 360, stripY: 180, countAt: [1430, 92] }, at: { x: 0, y: 0 } });
  X.node({ id: 'strip', type: 'strip', about: 'The band of 2,528 returns from SC 02, stepped back to a quarter at the top; its four dated tiles wait under it and fall first; it empties left to right as the days rain into the bins.', means: 'the returns in order', params: { base: 450 }, at: { x: 0, y: 300 } });
  X.node({ id: 'count', type: 'note', about: '2,528 RETURNS · ONE A DAY, carried from SC 02, leaving.', params: { text: '2,528 returns · one a day', align: 'right', tone: 'stone', size: 16 }, at: { x: 1430, y: 185 } });
  X.node({ id: 'name', type: 'note', about: 'Histogram, in the editorial serif, just above the crest.', means: 'the picture\'s name', params: { serif: 'Histogram', align: 'center', vsize: 46, size: 1 }, at: { x: 800, y: 172 } });
  X.node({ id: 'ledger', type: 'ledger', about: 'The average worked: SUM OF 2,528 RETURNS +111.5%, DIVIDE BY THE DAYS ÷ 2,528, AVERAGE DAY μ +0.04%, then 0.04% × 250 DAYS ≈ +10% A YEAR.', means: 'the average', params: { title: 'Where is the middle?', w: 410, rows: [['Sum of 2,528 returns', '+111.5%'], ['Divide by the days', '÷ 2,528'], ['The average day, μ', '+0.04%', 'rule big cobalt serif'], ['Repeated: 0.04% × 250 trading days', '', ''], ['A year', '≈ +10%', 'big cobalt serif']], grow: true }, at: { x: 460, y: 450 } });
  X.node({ id: 'mag', type: 'muloupe', about: 'The average magnified ×1,000 above the pile: 0% and the cobalt μ 100 px apart, a cobalt arrow between them, +0.04%.', means: 'the small lean to the right', params: { to: [HX(MU) - 1090, HBASE - HH - 6 - 180] }, at: { x: 1090, y: 180 } });

  // the ruler
  const p1 = S('p0301');
  k('strip', 'in', 0, 1); k('strip', 'tiles', 0, 4);
  k('strip', 'scale', 0, 1); k('strip', 'scale', .1, 1); k('strip', 'scale', 1.3, 0); // SC 02's ±1% hairlines step back with the band
  k('strip', 'dim', .1, 0); k('strip', 'dim', 1.3, 1); k('strip', 'at.y', .1, 300); k('strip', 'at.y', 1.3, 180, 'eio');
  k('count', 'in', 0, 1); k('count', 'in', .6, 0);
  X.go('hist', 'axis', T('ruler') - .1, T('returns', 0, 'p0301') + .4, 0, 1, 'eout');
  k('hist', 'sides', 0, 0); k('hist', 'sides', T('right', 0, 'p0301') - .1, 0); k('hist', 'sides', T('right', 0, 'p0301') + .3, .5); k('hist', 'sides', T('left', 0, 'p0301') - .1, .5); k('hist', 'sides', T('left', 0, 'p0301') + .3, 1);
  X.beat(p1.t, ['hist'], 'a ruler of returns');
  X.go('hist', 'bins', T('bins') - .1, T('wide') + .2, 0, 1, 'eout');
  X.beat(S('p0302').t, ['hist'], 'half-percent bins');
  // one day, then three more, close up
  k('hist', 'drop', 0, 0); k('hist', 'flight', 0, 1); k('hist', 'ymax', 0, 12);
  k('strip', 'gone', 0, 2);
  const take1 = T('take');
  k('camera', 'view', take1 - .2, [800, 450, 1]); k('camera', 'view', take1 + 1.1, [760, 600, 1.25], 'eio');
  X.go('hist', 'yaxis', T('one', 0, 'p0303'), T('one', 0, 'p0303') + .8, 0, 1, 'eout');
  const drops = [[T('drops') - .7, 1], [T('minus') + .2, 2], [T('next', 1, 'p0304') - .1, 3], [T('next', 2, 'p0304') - .1, 4]];
  for (const [t, n] of drops) { k('hist', 'drop', t, n - 1); k('hist', 'drop', t + .9, n, 'ein'); k('strip', 'gone', t, n + 1); k('strip', 'gone', t + .05, n + 2); }
  X.beat(S('p0303').t, ['hist', 'strip'], 'one day drops into its bin');
  // height = count
  k('hist', 'pair', T('height') - .2, 0); k('hist', 'pair', T('height') + .4, 1); k('hist', 'pair', E('there') + .1, 1); k('hist', 'pair', E('there') + .5, 0);
  X.beat(S('p0305').t, ['hist'], 'the height of a pile is its days');
  // all ten years fall
  const let_ = T('let'), rainEnd = S('p0308').t - .85;
  k('camera', 'view', T('now', 0, 'p0306') - .1, [760, 600, 1.25]); k('camera', 'view', let_ + .7, [800, 450, 1], 'eio');
  k('hist', 'drop', let_, 4); k('hist', 'drop', let_ + .9, 34, 'linear'); k('hist', 'drop', rainEnd - .2, 2528 + 150, 'ein');
  k('hist', 'flight', let_, 1); k('hist', 'flight', let_ + .3, 6); k('hist', 'flight', let_ + .9, 12); k('hist', 'flight', let_ + 2.0, 150);
  k('hist', 'ymax', let_ + .2, 12); k('hist', 'ymax', let_ + 1.4, 100, 'eio'); k('hist', 'ymax', rainEnd, 650, 'eio');
  k('strip', 'gone', let_, 6); k('strip', 'gone', let_ + .9, 36, 'linear'); k('strip', 'gone', rainEnd - .4, 2530, 'ein');
  k('strip', 'out', rainEnd - .4, 0); k('strip', 'out', rainEnd, 1);
  k('hist', 'count', let_ - .1, 0); k('hist', 'count', let_ + .3, 1);
  X.beat(S('p0306').t, ['hist'], 'all ten years fall');
  // a shape
  k('hist', 'outline', T('shape') - .1, 0); k('hist', 'outline', T('shape', 1) - .2, 1, 'eio'); k('hist', 'outline', T('shape', 1) + .2, 1); k('hist', 'outline', T('shape', 1) + 1.2, 2);
  k('hist', 'bins', T('shape') + .2, 1); k('hist', 'bins', T('shape') + 1.2, 0);
  X.beat(S('p0308').t, ['hist'], 'a shape appears');
  // the middle, the sides, the edges
  k('hist', 'mid', T('tall') - .1, 0); k('hist', 'mid', T('tall') + .5, 1);
  k('hist', 'lab1', T('middle', 0, 'p0309') - .1, 0); k('hist', 'lab1', T('middle', 0, 'p0309') + .5, 1);
  X.beat(S('p0309').t, ['hist'], 'a tall crowd in the middle: 1,942 days');
  const thin = T('thinner');
  k('hist', 'mid', thin - .1, 1); k('hist', 'mid', thin + .4, 0); k('hist', 'two', thin - .1, 0); k('hist', 'two', thin + .5, 1);
  k('hist', 'lab1', thin - .1, 1); k('hist', 'lab1', thin + .3, 0);
  k('hist', 'lab2', thin + .3, 0); k('hist', 'lab2', thin + .9, 1);
  X.beat(S('p0310').t, ['hist'], 'thinner on both sides: 96 days beyond ±2%');
  const edg = T('edges');
  k('hist', 'two', edg - .1, 1); k('hist', 'two', edg + .4, 0); k('hist', 'edge', edg - .1, 0); k('hist', 'edge', edg + .5, 1);
  k('hist', 'lab2', edg - .1, 1); k('hist', 'lab2', edg + .3, 0);
  k('hist', 'lab3', T('3', 0, 'p0311') - .3, 0); k('hist', 'lab3', T('3', 0, 'p0311') + .3, 1);
  k('camera', 'view', edg - .2, [800, 450, 1]); k('camera', 'view', edg + 1.0, [800, 600, 1.2], 'eio');
  X.beat(S('p0311').t, ['hist'], 'the edges: 16 days beyond ±3%');
  // the name
  const hg = T('histogram');
  k('hist', 'edge', hg - .2, 1); k('hist', 'edge', hg + .3, 0); k('hist', 'lab3', hg - .2, 1); k('hist', 'lab3', hg + .3, 0);
  k('camera', 'view', hg - .5, [800, 600, 1.2]); k('camera', 'view', hg + .6, [800, 450, 1], 'eio');
  k('name', 'in', hg - .1, 0); k('name', 'in', hg + .5, 1);
  k('hist', 'count', hg - .1, 1); k('hist', 'count', hg + .5, 0);
  X.beat(S('p0312').t, ['hist', 'name'], 'a histogram');
  // where is its middle?
  const fst = T('first', 0, 'p0313');
  k('hist', 'mu', fst, 0); k('hist', 'mu', fst + 1.5, 1, 'eio');
  X.beat(S('p0313').t, ['hist'], 'where is its middle?');
  k('ledger', 'in', T('returns', 0, 'p0314') - .4, 0); k('ledger', 'in', T('returns', 0, 'p0314') + .1, 1);
  k('ledger', 'rows', T('returns', 0, 'p0314') - .4, 0); k('ledger', 'rows', T('returns', 0, 'p0314') + .2, 1);
  k('ledger', 'rows', T('divide') - .1, 1); k('ledger', 'rows', T('divide') + .4, 2);
  k('ledger', 'rows', T('004') - .2, 2); k('ledger', 'rows', T('004') + .4, 3);
  X.beat(S('p0314').t, ['ledger', 'hist'], 'the average day: +0.04%');
  // the lean, magnified, and a year of it
  const four = T('four');
  k('name', 'in', four - .2, 1); k('name', 'in', four + .2, 0);
  k('mag', 'in', T('hundredths') - .2, 0); k('mag', 'in', T('hundredths') + .4, 1);
  k('mag', 'arrow', T('lean') - .1, 0); k('mag', 'arrow', T('lean') + .7, 1);
  const rep = T('repeated');
  k('mag', 'in', rep + .4, 1); k('mag', 'in', rep + .9, 0);
  k('ledger', 'rows', rep - .1, 3); k('ledger', 'rows', rep + .4, 4); k('ledger', 'rows', T('10', 0, 'p0315') - .1, 4); k('ledger', 'rows', T('10', 0, 'p0315') + .4, 5);
  X.beat(S('p0315').t, ['mag', 'ledger'], 'a small lean to the right, about 10% a year');
  // how wide?
  const sec = T('second');
  k('ledger', 'in', sec - .1, 1); k('ledger', 'in', sec + .5, 0, 'ein');
  k('hist', 'wide', T('question', 0, 'p0316'), 0); k('hist', 'wide', T('question', 0, 'p0316') + .5, .25); k('hist', 'wide', T('wide', 0, 'p0316') - .2, .25); k('hist', 'wide', T('wide', 0, 'p0316') + .6, 1);
  X.beat(S('p0316').t, ['hist'], 'how wide is the pile?');
  k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'histogram@sff', graph: X.done('SC 03 staged by hand from plans/03-histogram.md v2 (scripts/sff1/takes/03-histogram.mjs).') };
}
