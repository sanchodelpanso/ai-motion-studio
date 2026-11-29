// SC 08 · fat-tails: the ordinary decade's own edges, fat tails, nine more falls, the pushes lining up, and the answer (plan docs/statistics-for-finance/ep1/plans/08-fat-tails.md, v2).
import { take } from '../kit.mjs';

export function build() {
  const X = take('fat-tails'), { T, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'On the pile; in a little (1.1) while its edges are counted, back to the full frame for the middle.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'The ground: obsidian dissolving back to sunlit alabaster on "go back".', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'axis', type: 'crashaxis', about: 'SC 07\'s long axis, the pin of 19 Oct 1987 and THE MODEL: IMPOSSIBLE, leaving on "waved away".', params: { zero: 1210, px: 39.9, base: 700, under: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'ledger', type: 'ledger', about: 'SC 07\'s closes, leaving with the pin.', params: { title: 'Dow Jones · close', w: 420, rows: [['Fri 16 Oct 1987', '2,246.74'], ['Mon 19 Oct 1987', '1,738.74'], ['One day', '−508.00 pts', 'rule crimson']] }, at: { x: 1335, y: 170 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile, back at full size; its columns beyond ±2.5% leave as dots; later small at the left.', means: 'the ordinary decade', params: { handY: 360, countAt: [1430, 92] }, at: { x: 906, y: 407, sc: .38 } });
  X.node({ id: 'bell', type: 'bell', about: 'The cobalt bell over the pile.', means: 'the model', at: { x: 906, y: 407, sc: .38 } });
  X.node({ id: 'label', type: 'note', about: 'THE DOW · 17 OCT 1977 – 16 OCT 1987 over the pile.', params: { text: 'The Dow · 17 Oct 1977 – 16 Oct 1987 · ten ordinary years', align: 'center', tone: 'ink', size: 18 }, at: { x: 800, y: 196 } });
  X.node({ id: 'tails', type: 'tails', about: 'The edges as dots, sigma ticks ±3σ/±4σ/±5σ, the bell\'s ~7 against the market\'s 20, 8, 3, the Friday before the crash, the taller middle, fat tails.', means: 'the market against the bell', params: { top: 160 }, at: { x: 0, y: 0 } });
  X.node({ id: 'falls', type: 'falls', about: 'The nine one-day falls of 7% or more since 19 Oct 1987, bars to scale, against 7% = 7.65σ.', means: 'it did not end in 1987', at: { x: 0, y: 0 } });
  X.node({ id: 'lineup', type: 'lineup', about: 'Small pushes on one day\'s return: independent, they cancel; lined up, they drive the day to −22.6%.', means: 'why the bell fails', at: { x: 0, y: 0 } });
  X.node({ id: 'charts', type: 'twocharts', about: 'A coin and the market, 100 days each, alike; pulled back to ten years: only the market has an October 1987.', means: 'the answer', at: { x: 0, y: 0 } });

  // SC 07's end
  for (const [ch, v] of [['axis', 1], ['sticks', 1], ['dot', 1], ['pin', 1], ['fig', 1], ['sig', 1], ['verdict', 1], ['word', 1]]) k('axis', ch, 0, v);
  k('ledger', 'in', 0, 1); k('ledger', 'rows', 0, 3); k('ledger', 'k', 0, 1);
  for (const [ch, v] of [['sides', 0], ['axis', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['titles', 0], ['k', 1]]) k('hist', ch, 0, v);
  for (const [ch, v] of [['draw', 1], ['k', 1]]) k('bell', ch, 0, v);
  // 1: one freak day waved away; back to the decade
  const wv = T('waved');
  go('axis', 'out', wv - .1, T('away') + .5, 0, 1); go('ledger', 'in', wv - .1, T('away') + .4, 1, 0);
  const gb = T('go', 0, 'p0801');
  go('ground', 'dark', gb - .1, gb + 1.8, 1, 0); go('hist', 'k', gb - .1, gb + 1.8, 1, 0); go('bell', 'k', gb - .1, gb + 1.8, 1, 0);
  for (const id of ['hist', 'bell']) for (const [ch, a, b] of [['at.x', 906, 0], ['at.y', 407, 0], ['at.sc', .38, 1]]) go(id, ch, gb, gb + 1.6, a, b);
  go('hist', 'axis', gb + .8, gb + 1.6, 0, 1); go('hist', 'yaxis', gb + .8, gb + 1.6, 0, 1); go('hist', 'titles', gb + .8, gb + 1.6, 0, 1);
  k('label', 'k', 0, 0); go('label', 'in', T('ten', 0, 'p0801') - .2, T('ten', 0, 'p0801') + .3, 0, 1);
  const ed = T('edges');
  go('hist', 'tailOut', ed - .1, ed + .9, 0, 1); go('tails', 'dots', ed - .1, ed + 1.1, 0, 1, 'linear');
  go('camera', 'view', ed - .4, ed + .9, [800, 450, 1], [800, 520, 1.1]);
  X.beat(S('p0801').t, ['hist'], 'back to the ten ordinary years; the edges as dots');
  // 2: the bell's 7
  const b3 = T('three', 0, 'p0802');
  go('label', 'in', b3 - .5, b3, 1, 0);
  go('tails', 't3', b3 - .1, b3 + .5, 0, 1);
  go('hist', 'muA', b3 - .3, b3 + .2, 1, 0); // μ would run into the readout's divider
  go('tails', 'ghost', T('expects') - .1, T('expects') + .9, 0, 1, 'linear');
  go('tails', 'ro', T('7', 0, 'p0802') - .3, T('7', 0, 'p0802') + .1, .5, 1);
  X.beat(S('p0802').t, ['tails'], 'beyond 3σ the bell expects about 7 days');
  // 3: count the real days: 20
  go('tails', 'mk', T('count') - .1, T('count') + .3, 0, 1);
  go('tails', 'crim', T('count'), T('twenty') + .1, 0, 1, 'linear');
  X.beat(S('p0803').t, ['tails'], 'the market: 20');
  // 4: beyond 4σ: 8
  const f4 = T('four', 0, 'p0805');
  go('tails', 'ghost', f4 - .3, f4 + .2, 1, 0); go('tails', 't4', f4 - .1, f4 + .5, 0, 1);
  go('tails', 'ro', f4 - .2, T('allows'), 1, 2, 'linear'); go('tails', 'mk', f4 - .2, f4 + .1, 1, 0);
  const h8 = T('8', 0, 'p0805');
  go('tails', 'mk', h8 - .2, h8 + .2, 0, 1); go('tails', 'n4', h8 - .3, h8 + .4, 0, 1);
  X.beat(S('p0805').t, ['tails'], 'beyond 4σ: the bell allows one day in 63 years; the decade has 8');
  // 5: beyond 5σ: 3; the last of them is the Friday
  const f5 = T('five', 0, 'p0806');
  go('tails', 't5', f5 - .1, f5 + .5, 0, 1); go('tails', 'mk', f5 - .2, f5 + .1, 1, 0);
  go('tails', 'ro', f5, T('one', 0, 'p0806'), 2, 3, 'linear');
  const th = T('three', 0, 'p0806');
  go('tails', 'mk', th - .2, th + .2, 0, 1); go('tails', 'n5', th - .3, th + .4, 0, 1);
  go('tails', 'dates', T('last', 0, 'p0806') - .1, T('them', 0, 'p0806') + .3, 0, 2, 'linear');
  go('tails', 'fri', T('block') - .2, T('block') + .6, 0, 1);
  go('tails', 'pulse', T('before', 0, 'p0806') - .1, T('before', 0, 'p0806') + .7, 0, 1, 'linear');
  X.beat(S('p0806').t, ['tails'], 'beyond 5σ: 3, the last of them Friday 16 Oct 1987, the last trading day before the crash');
  // 6: the middle stands taller
  const lm = T('look', 0, 'p0807');
  for (const ch of ['fri', 'ro', 'mk']) go('tails', ch, lm - .1, lm + .4, ch === 'ro' ? 3 : 1, ch === 'ro' ? 3.5 : 0);
  go('tails', 'dates', lm - .1, lm + .3, 2, 0); go('tails', 'dots', lm, lm + .9, 1, 0); go('hist', 'tailOut', lm + .3, lm + 1.0, 1, 0);
  for (const n of [3, 4, 5]) go('tails', 't' + n, lm, lm + .5, 1, 0);
  go('camera', 'view', lm, lm + 1.6, [800, 520, 1.1], [800, 450, 1]);
  go('hist', 'muA', lm + .8, lm + 1.4, 0, 1);
  const tl = T('taller');
  go('tails', 'mid', tl - .3, tl + .6, 0, 1);
  go('tails', 'ro', tl - .2, tl + .1, 3.5, 4, 'linear'); k('tails', 'mk', tl - .2, 0); k('tails', 'mk', tl + .1, 1);
  go('tails', 'midTag', T('quiet') - .1, T('quiet') + .4, 0, 1);
  go('tails', 'shoulder', T('fewer') - .1, T('fewer') + .6, 0, 1); go('tails', 'shTag', T('fewer') - .1, T('fewer') + .4, 0, 1);
  X.beat(S('p0807').t, ['tails', 'hist'], 'the middle stands taller than the bell: more quiet days, more violent ones, fewer in between');
  // 7: fat tails
  const st = T('statisticians');
  go('tails', 'ro', st - .1, st + .3, 4, 4.5); go('tails', 'midTag', st - .1, st + .3, 1, 0); go('tails', 'shTag', st - .1, st + .3, 1, 0);
  go('tails', 'fat', T('fat') - .3, T('fat') + .4, 0, 1); go('tails', 'fatName', T('fat') - .1, T('fat') + .4, 0, 1);
  X.beat(S('p0808').t, ['tails'], 'fat tails');
  // 8: it did not end in 1987: nine more falls
  const ne = T('it', 0, 'p0809');
  for (const ch of ['mid', 'shoulder', 'fat', 'fatName']) go('tails', ch, ne - .1, ne + .6, 1, 0);
  const mv = T('7', 0, 'p0809') - .9;
  for (const id of ['hist', 'bell']) for (const [ch, a, b] of [['at.x', 0, -51], ['at.y', 0, 335], ['at.sc', 1, .5]]) go(id, ch, mv, mv + 1.2, a, b);
  go('hist', 'axis', mv, mv + .5, 1, 0); go('hist', 'yaxis', mv, mv + .5, 1, 0);
  go('falls', 'in', T('7', 0, 'p0809') - .7, T('7', 0, 'p0809') + .2, 0, 1);
  go('falls', 'seven', T('7', 0, 'p0809') - .1, T('fall', 0, 'p0809') + .3, 0, 1);
  go('falls', 'sig', T('sigma', 0, 'p0809') - .2, T('sigma', 0, 'p0809') + .3, 0, 1);
  go('falls', 'foot', T('billion') - .1, T('billion') + .5, 0, 1);
  go('falls', 'rows', T('monday') - .1, T('more', 1, 'p0809') + .2, 0, 9, 'linear');
  go('falls', 'count', T('nine') - .1, T('nine') + .4, 0, 1);
  X.beat(S('p0809').t, ['falls'], 'since that Monday, nine more falls of 7% or more');
  // 9: why the bell fails: independent pushes
  const why = T('why');
  go('falls', 'in', why - .3, why + .4, 1, 0); go('hist', 'at.a', why - .1, why + .5, 1, .25); go('bell', 'at.a', why - .1, why + .5, 1, .25);
  go('lineup', 'why', why - .1, why + .4, 0, 1); go('lineup', 'why', T('many') - .3, T('many') + .2, 1, 0);
  go('hist', 'at.a', T('many') - .3, T('many') + .3, .25, 0); go('bell', 'at.a', T('many') - .3, T('many') + .3, .25, 0);
  go('lineup', 'in', T('many') - .4, T('many') + .2, 0, 1);
  go('lineup', 'n', T('many') - .1, T('pushes', 0, 'p0810') + .6, 0, 1, 'linear');
  go('lineup', 'jig', T('many'), T('people', 0, 'p0811'), 0, 4, 'linear');
  go('lineup', 'indep', T('independent', 0, 'p0810') - .1, T('independent', 0, 'p0810') + .4, 0, 1);
  X.beat(S('p0810').t, ['lineup'], 'many small pushes, each independent: they cancel');
  // 10: they line up
  go('lineup', 'flip', T('sell') - .1, T('independent', 0, 'p0811') + .2, 0, 1, 'linear');
  go('lineup', 'lined', T('stop') - .1, T('stop') + .4, 0, 1);
  go('lineup', 'sum', T('line', 0, 'p0811') - .1, T('up', 0, 'p0811') + .1, 0, 1);
  X.beat(S('p0811').t, ['lineup'], 'on some days people sell because others sell: they line up');
  // 11: random enough that a coin can pass for it
  const so = T('so', 0, 'p0812');
  go('lineup', 'in', so, so + .5, 1, 0);
  go('charts', 'q', so + .1, so + .6, 0, 1); go('charts', 'in', so + .3, so + .9, 0, 1);
  go('charts', 'draw', T('from', 0, 'p0812'), T('yes') - .2, 0, 1, 'linear');
  go('charts', 'names', T('yes') - .1, T('yes') + .4, 0, 1);
  go('charts', 'pass', T('pass') - .1, T('pass') + .4, 0, 1);
  X.beat(S('p0812').t, ['charts'], 'from one day to the next, yes: a coin can pass for it');
  // 12: not the bell's kind of random
  go('charts', 'q', T('but', 0, 'p0813') - .1, T('but', 0, 'p0813') + .4, 1, 0);
  go('charts', 'pull', T('kind') - .1, T('random', 0, 'p0813') + .7, 0, 1, 'linear');
  go('charts', 'worst', T('coins') - .2, T('coins') + .3, 0, 1);
  go('charts', 'crash', T('october', 0, 'p0813') - .3, T('october', 0, 'p0813') + .3, 0, 1);
  go('charts', 'pulse', T('market', 0, 'p0813') - .1, T('does', 1) + .3, 0, 1, 'linear');
  X.beat(S('p0813').t, ['charts'], 'a thousand independent coins have no October 1987 in them; a market does');
  // hand-off to SC 09: the charts fade, the pile returns small at the left with its ±1σ band
  go('charts', 'out', L - .9, L, 0, 1, 'linear');
  go('hist', 'at.a', L - .9, L, 0, 1); go('bell', 'at.a', L - .9, L, 0, .35); go('hist', 'axis', L - .9, L, 0, 1); go('hist', 'band', L - .9, L, 0, 1);
  k('camera', 'view', L, [800, 450, 1]);
  return { key: 'fat-tails@sff', graph: X.done('SC 08 staged by hand from plans/08-fat-tails.md v2 (scripts/sff1/takes/08-fat-tails.mjs).') };
}
