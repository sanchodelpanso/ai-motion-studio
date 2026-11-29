// v3 SC 01 · guess: which chart is the market? (plan docs/statistics-for-finance/ep1/v3/plans/01-guess.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';

export function build() {
  const X = take('guess'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the alabaster ground, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'charts', type: 'twocharts', about: 'Two unlabelled 100-day price lines side by side in warm stone, a pale ? behind each; on the answer the coin\'s line turns cobalt and the names come: COIN · 20 FLIPS A DAY (left), MARKET · THE DOW, 100 DAYS (right).', means: 'which one is the market?', params: { blind: true, base: 640, amp: 170, lag: .08, subLate: true, subR: 'The Dow, 100 days' }, at: { x: 0, y: 0 } });
  X.node({ id: 'coin', type: 'coin', about: 'A small coin above the charts flipping on "heads" and "tails".', means: 'heads up, tails down', at: { x: 800, y: 150, sc: .9 } });
  X.node({ id: 'heads', type: 'note', about: 'HEADS · UP beside the coin.', params: { text: 'Heads · up', align: 'left', tone: 'ink', size: 26 }, at: { x: 890, y: 122 } });
  X.node({ id: 'tails', type: 'note', about: 'TAILS · DOWN beside the coin.', params: { text: 'Tails · down', align: 'left', tone: 'ink', size: 26 }, at: { x: 890, y: 166 } });
  X.node({ id: 'odds', type: 'coinodds', about: 'What a coin day predicts, exactly, under the coin\'s chart: down 1% or more 1 day in 8, 2% 1 in 48, 3% 1 in 5,000.', means: 'a coin makes clear predictions', at: { x: 450, y: 772, sc: 1.02 } });
  X.node({ id: 'acoin', type: 'note', about: 'A COIN? in cobalt over the market\'s chart while the voice wonders.', params: { text: 'A coin?', align: 'center', tone: 'cobalt', size: 30 }, at: { x: 1150, y: 318 } });
  X.node({ id: 'monday', type: 'daycard', about: 'MONDAY · 19 OCT 1987, −22.6% IN ONE DAY, on a crimson-edged slip under the market\'s chart.', means: 'the day we will test it against', at: { x: 1150, y: 768, sc: 1.05 } });
  X.node({ id: 'sphere', type: 'sphere', about: 'The matte cobalt signature sphere rolling in along the floor and settling at the right.', means: 'the series\' mark', params: { r: 100 }, at: { x: -140, y: 705 } });
  X.node({ id: 'title', type: 'titlecard', about: 'Is the Stock Market Random? resolving word group by word group, a hairline, STATISTICS FOR FINANCE.', means: 'the episode\'s question', params: { lines: ['Is the Stock', 'Market Random?'] }, at: { x: 150, y: 300 } });

  // 1: two lookalike charts; a coin: heads up, tails down
  const p1 = S('p0101'), hd = T('heads'), tl = T('tails');
  go('charts', 'in', .05, .5, 0, 1);
  k('charts', 'draw', 0, .02); k('charts', 'draw', 1.3, .22, 'eout'); k('charts', 'draw', S('p0102').e - .1, 1, 'linear');
  const cn = T('coin', 0, 'p0101');
  go('coin', 'in', cn - .25, cn + .25, 0, 1);
  k('coin', 'flips', hd - .15, 0); k('coin', 'flips', hd + .35, 2, 'eio'); k('coin', 'flips', tl - .15, 2); k('coin', 'flips', tl + .3, 3, 'eio');
  go('heads', 'in', hd - .1, hd + .3, 0, 1); go('tails', 'in', tl - .1, tl + .3, 0, 1);
  X.beat(p1.t, ['charts', 'coin'], 'one is the market, one is a coin: heads up, tails down');
  // 2: the guess
  const pk = T('pick');
  for (const id of ['coin', 'heads', 'tails']) go(id, 'at.a', pk - .1, pk + .4, 1, 0);
  go('charts', 'ask', T('market', 0, 'p0102') - .15, T('market', 0, 'p0102') + .35, 0, 1);
  X.beat(S('p0102').t, ['charts'], 'which one is the market? pick one');
  // 3: the answer: the coin is the cobalt one
  const rt = T('right');
  go('charts', 'names', rt - .15, rt + .35, 0, 1); go('charts', 'tint', rt - .1, rt + .5, 0, 1);
  go('charts', 'sub', rt + .6, rt + 1.0, 0, 1);
  X.beat(S('p0104').t, ['charts'], 'the market is on the right');
  // 4: maybe the market is just a coin; a coin's predictions
  const so = T('so', 0, 'p0105'), mb = T('maybe'), ts = T('test');
  go('acoin', 'in', T('coin', 0, 'p0105') - .2, T('coin', 0, 'p0105') + .3, 0, 1); go('acoin', 'in', ts - .2, ts + .3, 1, 0);
  go('odds', 'in', T('predictions') - .3, T('predictions') + .3, 0, 1);
  k('odds', 'rows', T('how', 0, 'p0105') - .1, 0); k('odds', 'rows', T('how', 0, 'p0105') + .3, 1, 'eout'); k('odds', 'rows', T('size') + .3, 2, 'eout'); k('odds', 'rows', T('day', 0, 'p0105') + .3, 3, 'eout');
  X.beat(S('p0105').t, ['odds'], 'a coin predicts how often each size of day comes');
  // 5: the Monday, alone at the centre
  const od = T('one', 0, 'p0106'), mo = T('monday'), qu = T('quarter');
  go('charts', 'dimL', od - .1, od + .5, 0, .6); go('odds', 'at.a', od - .1, od + .5, 1, 0);
  go('monday', 'in', mo - .3, mo + .3, 0, 1);
  go('monday', 'fig', T('lost') - .1, T('lost') + .4, 0, 1);
  X.beat(S('p0106').t, ['monday'], 'a Monday when the market lost nearly a quarter of its value');
  // 6: the sting: the page clears, the sphere rolls in, the question resolves and stays
  const e6 = S('p0106').e;
  go('charts', 'out', e6 + .25, e6 + .85, 0, 1); go('monday', 'at.a', e6 + .55, e6 + .9, 1, 0);
  k('sphere', 'in', e6 + .8, 0); k('sphere', 'in', e6 + .85, 1);
  k('sphere', 'at.x', e6 + .85, -140); k('sphere', 'at.x', e6 + 2.2, 1190, 'eout');
  k('sphere', 'spin', e6 + .85, 0); k('sphere', 'spin', e6 + 2.2, 1330 / (2 * Math.PI * 100), 'eout');
  go('sphere', 'settle', e6 + 2.15, e6 + 2.5, 0, 1);
  k('title', 'in', e6 + .85, 0); k('title', 'in', e6 + 1.25, 1); k('title', 'in', e6 + 1.65, 2); k('title', 'in', e6 + 2.05, 3);
  go('title', 'rule', e6 + 1.55, e6 + 1.9, 0, 1);
  X.beat(e6 + .3, ['title', 'sphere'], 'Is the stock market random?');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'guess@sff', graph: X.done('v3 SC 01 staged by hand from v3/plans/01-guess.md with its plan review folded (scripts/sff1/takes/v3-01-guess.mjs).') };
}
