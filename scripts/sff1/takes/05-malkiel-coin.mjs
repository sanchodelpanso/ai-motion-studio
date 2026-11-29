// SC 05 · malkiel-coin: a chart drawn by a coin, and where a bell-like pile comes from (plan docs/statistics-for-finance/ep1/plans/05-malkiel-coin.md, v2).
import { take } from '../kit.mjs';

export function build() {
  const X = take('malkiel-coin'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground at the frame\'s centre, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s histogram from SC 04: it shrinks away top right and slides off while the coin story runs; it returns beside the coin\'s pile with a cobalt outline, then grows back to full size for SC 06.', means: 'the Dow\'s ten years', params: { handY: 360, countAt: [1430, 92], outlineCobalt: true }, at: { x: -20, y: 150, sc: .8 } });
  X.node({ id: 'card', type: 'formula', about: 'The formula card from SC 04, leaving.', params: { from: [-720, 310], size: 40 }, at: { x: 1320, y: 290 } });
  X.node({ id: 'money', type: 'moneyslip', about: 'The money slip from SC 04, leaving.', at: { x: 1310, y: 560 } });
  X.node({ id: 'tag', type: 'eventtag', about: 'B. MALKIEL · PRINCETON over the coin chart.', means: 'who', params: { text: 'B. Malkiel · Princeton' }, at: { x: 660, y: 118 } });
  X.node({ id: 'chart', type: 'coinchart', about: 'The coin\'s stock: price $40–$60, a day a flip, a jagged path of ±½ steps from $50; the chartist\'s pencil marks and his ink BUY stamp; a second run of the same coin with FREE FALL and RALLY.', means: 'a stock drawn by chance', params: { seed1: 1, seed2: 5 }, at: { x: 0, y: 0 } });
  X.node({ id: 'coin', type: 'coin', about: 'The matte warm-stone coin, H or T, flipping, with its rule slip H +½ · T −½.', means: 'the coin that draws the stock', at: { x: 1330, y: 400 } });
  X.node({ id: 'pile', type: 'coinpile', about: 'One flip lands in only two piles; twenty flips a day, added, pile into a bell-like shape (600 coin-days), traced in cobalt.', means: 'many small pushes added', params: { seed: 77 }, at: { x: 0, y: 0 } });
  X.node({ id: 'thumbname', type: 'note', about: 'THE DOW, 1977–87 under the thumbnail.', params: { text: 'The Dow, 1977–87', align: 'left', tone: 'muted', size: 13 }, at: { x: 1100, y: 286 } });
  X.node({ id: 'downame', type: 'note', about: 'THE DOW · 2,528 DAYS under the Dow\'s pile beside the coin\'s.', params: { text: 'The Dow · 2,528 days', align: 'center', tone: 'ink', size: 17 }, at: { x: 1167, y: 400 } });
  X.node({ id: 'pushes', type: 'pushes', about: 'One market day as many small pushes over the middle of the Dow\'s pile: buyers right, sellers left, adding up into one short arrow and one block.', means: 'a market day is a total of many pushes', at: { x: 0, y: 0 } });

  // start where SC 04 ends
  for (const [ch, v] of [['axis', 1], ['yaxis', 1], ['mu', 1], ['band', 1], ['bandLabel', 1], ['drop', 2678], ['flight', 150], ['ymax', 650]]) k('hist', ch, 0, v);
  k('card', 'in', 0, 1); k('card', 'nshow', 0, 1); k('card', 'n', 0, 1); k('card', 'result', 0, 1); k('card', 'footer', 0, 1);
  k('money', 'in', 0, 1); k('money', 'count', 0, 1); k('money', 'sub', 0, 1);
  const set = (t, x, y, sc, e = 'eio') => { k('hist', 'at.x', t, x, e); k('hist', 'at.y', t, y, e); k('hist', 'at.sc', t, sc, e); };
  // 1: where could the shape come from?
  for (const id of ['card', 'money']) { k(id, 'in', .1, 1); k(id, 'in', .6, 0, 'ein'); }
  k('hist', 'band', .1, 1); k('hist', 'band', .7, 0); k('hist', 'bandLabel', .1, 1); k('hist', 'bandLabel', .5, 0); k('hist', 'muA', .3, 1); k('hist', 'muA', .9, 0);
  k('hist', 'outline', T('shape') - .3, 0); k('hist', 'outline', T('shape') + .8, 1); k('hist', 'outline', T('come') - .2, 1); k('hist', 'outline', T('from', 0, 'p0501') + .3, 2);
  set(0, -20, 150, .8); set(T('ask', 0, 'p0501') - .2, -20, 150, .8); set(T('from', 0, 'p0501') + .4, 1033, 19, .3);
  X.beat(S('p0501').t, ['hist'], 'where could this shape come from?');
  // 2: Malkiel; the thumbnail slides off
  const bm = T('burton');
  set(bm - .1, 1033, 19, .3); set(bm + .6, 1700, 19, .3, 'ein');
  k('thumbname', 'in', T('from', 0, 'p0501') + .2, 0); k('thumbname', 'in', T('from', 0, 'p0501') + .6, 1); k('thumbname', 'in', bm - .1, 1); k('thumbname', 'in', bm + .3, 0);
  k('tag', 'in', bm, 0); k('tag', 'in', bm + .8, 1);
  X.go('chart', 'axes', T('princeton') - .2, T('task') + .2, 0, 1, 'eout');
  X.beat(S('p0502').t, ['tag', 'chart'], 'Burton Malkiel, Princeton');
  // 3: the rule
  k('chart', 'start', T('50', 0, 'p0503') - .2, 0); k('chart', 'start', T('50', 0, 'p0503') + .4, 1);
  k('coin', 'in', T('flip', 0, 'p0503') - .3, 0); k('coin', 'in', T('flip', 0, 'p0503') + .2, 1);
  k('coin', 'rule', T('heads', 0, 'p0503') - .1, 0); k('coin', 'rule', T('heads', 0, 'p0503') + .4, 1);
  k('coin', 'flips', T('heads', 0, 'p0503') - .5, 0); k('coin', 'flips', T('tails', 0, 'p0503') - .3, 0); k('coin', 'flips', T('tails', 0, 'p0503') + .2, 1);
  X.beat(S('p0503').t, ['chart', 'coin'], 'start at $50; heads +½, tails −½');
  // 4: flip, step
  const f1 = T('flip', 0, 'p0504'), s1 = T('step', 0, 'p0504'), f2 = T('flip', 1, 'p0504'), s2 = T('step', 1, 'p0504');
  k('coin', 'flips', f1 - .05, 1); k('coin', 'flips', f1 + .4, 2); k('coin', 'flips', f2 - .05, 2); k('coin', 'flips', f2 + .4, 3);
  k('chart', 'draw', s1 - .05, 0); k('chart', 'draw', s1 + .25, 1); k('chart', 'draw', s2 - .05, 1); k('chart', 'draw', s2 + .25, 2);
  k('chart', 'draw', s2 + .5, 2); k('chart', 'draw', T('chance') - .4, 100, 'eio');
  k('coin', 'flips', s2 + .5, 3); k('coin', 'flips', T('chance') - .4, 41, 'eio');
  X.beat(S('p0504').t, ['coin', 'chart'], 'one flip, one step');
  // 5: pure chance; the coin steps aside
  k('chart', 'count', T('chance') - .4, 0); k('chart', 'count', T('chance'), 1);
  k('coin', 'in', T('chance') + .1, 1); k('coin', 'in', T('chance') + .6, 0, 'ein');
  X.beat(S('p0505').t, ['chart'], 'a stock chart with no company behind it: pure chance');
  // 6–7: to the chartist, unlabelled; his reading and his verdict
  const mk = T('malkiel', 0, 'p0506');
  k('chart', 'start', mk - .1, 1); k('chart', 'start', mk + .4, 0); k('chart', 'count', mk - .1, 1); k('chart', 'count', mk + .4, 0);
  k('tag', 'in', mk - .1, 1); k('tag', 'in', mk + .5, 0);
  k('chart', 'marks', T('patterns') - .2, 0); k('chart', 'marks', T('living') - .1, .6); k('chart', 'marks', T('chartist') + .4, 1);
  k('chart', 'stamp', T('buy') - .1, 0); k('chart', 'stamp', T('buy') + .35, 1);
  X.beat(S('p0506').t, ['chart'], 'a chartist reads it: trend, breakout, buy');
  // 8: it was a coin
  const cn = T('coin', 0, 'p0508');
  k('chart', 'stamp', T('it', 0, 'p0508') - .05, 1); k('chart', 'stamp', cn + .5, 0); k('chart', 'marks', T('it', 0, 'p0508') - .05, 1); k('chart', 'marks', cn + .5, 0);
  k('coin', 'in', T('it', 0, 'p0508') - .1, 0); k('coin', 'in', cn + .1, 1); k('coin', 'flips', cn - .2, 41); k('coin', 'flips', cn + .3, 42);
  X.beat(S('p0508').t, ['coin', 'chart'], 'it was a coin');
  // 9: a second run of the same coin
  const ag = T('again', 0, 'p0509');
  k('chart', 'fade1', ag - .1, 0); k('chart', 'fade1', ag + .5, 1);
  k('chart', 'label2', T('second') - .1, 0); k('chart', 'label2', T('second') + .4, 1);
  k('chart', 'draw2', ag + .3, 0); k('chart', 'draw2', T('fall', 0, 'p0509') + .2, 58, 'eio'); k('chart', 'draw2', T('rally') - .1, 64); k('chart', 'draw2', T('rally') + .7, 92, 'eio'); k('chart', 'draw2', T('rally') + 1.2, 100);
  k('coin', 'flips', ag + .3, 42); k('coin', 'flips', T('rally') + .9, 70, 'eio');
  k('chart', 'tags2', T('fall', 0, 'p0509') - .1, 0); k('chart', 'tags2', T('fall', 0, 'p0509') + .4, 1); k('chart', 'tags2', T('rally') - .1, 1); k('chart', 'tags2', T('rally') + .4, 2);
  k('chart', 'trend2', T('stories') - .1, 0); k('chart', 'trend2', T('stories') + .8, 1); k('chart', 'trend2', E('noise', 0, 'p0509'), 1); k('chart', 'trend2', E('noise', 0, 'p0509') + .5, 2);
  X.beat(S('p0509').t, ['chart'], 'the same coin: a free fall and a rally from pure chance');
  // 10: one flip, two piles
  const now = T('now', 0, 'p0510');
  k('chart', 'out', now - .05, 0); k('chart', 'out', now + .6, 1);
  for (const [ch, a, b] of [['at.x', 1330, 1350], ['at.y', 400, 330]]) { k('coin', ch, now, a); k('coin', ch, now + .8, b); }
  k('pile', 'axis', T('ask', 0, 'p0510') - .2, 0); k('pile', 'axis', T('ask', 0, 'p0510') + .5, 1);
  k('pile', 'single', T('lands') - .1, 0); k('pile', 'single', E('half', 1, 'p0510') + .3, 24, 'eio');
  k('coin', 'flips', T('plus', 0, 'p0510') - .3, 70); k('coin', 'flips', E('half', 1, 'p0510') + .3, 94, 'eio');
  X.beat(S('p0510').t, ['pile'], 'one flip lands in only two places');
  // 11: twenty flips a day; the days rain in
  k('pile', 'demo', T('twenty', 0, 'p0511') - .1, 0); k('pile', 'demo', T('pushes', 0, 'p0511') + .4, 1);
  const dr = T('drop', 0, 'p0511');
  k('pile', 'stacks', dr - .2, 1); k('pile', 'stacks', dr + .4, 0);
  k('coin', 'in', T('instead') - .2, 1); k('coin', 'in', T('instead') + .4, 0);
  k('pile', 'drop', dr, 0); k('pile', 'drop', T('bin') + .2, 1); k('pile', 'drop', T('bin') + 1.2, 12, 'ein'); k('pile', 'drop', S('p0513').t + .3, 600, 'ein');
  k('pile', 'demo', T('bin') + .3, 1); k('pile', 'demo', T('bin') + .8, 0);
  k('pile', 'label', S('p0513').t - .3, 0); k('pile', 'label', S('p0513').t + .2, 1);
  X.beat(S('p0511').t, ['pile'], 'one day = 20 flips; the days pile up');
  // 12: the same shape: the coin's pile beside the Dow's, one cobalt outline
  const same = T('same', 0, 'p0513');
  k('pile', 'outline', same - .1, 0); k('pile', 'outline', same + 1.0, 1); k('pile', 'drop', T('independent'), 600); k('pile', 'drop', T('up', 0, 'p0513'), 640);
  for (const [ch, a, b] of [['at.x', 0, -82], ['at.y', 0, 259], ['at.sc', 1, .64]]) { k('pile', ch, same - .1, a); k('pile', ch, same + .9, b, 'eio'); }
  for (const [ch, v] of [['band', 0], ['bandLabel', 0]]) k('hist', ch, same, v);
  set(same - .1, 1700, 258, .6); set(same + .9, 687, 258, .6, 'eout');
  k('hist', 'outline', same - .1, 0); k('hist', 'outline', same + .1, 0); k('hist', 'outline', same + 1.4, 1);
  k('downame', 'in', same + .5, 0); k('downame', 'in', same + 1.0, 1);
  X.beat(S('p0513').t, ['pile', 'hist'], 'the same shape: many small independent pushes, added');
  // 13: a market day is that kind of total: the Dow grows back, the pushes add up
  const rm = T('and', 0, 'p0514');
  k('pile', 'out', rm - .05, 0); k('pile', 'out', rm + .5, 1); k('downame', 'in', rm - .05, 1); k('downame', 'in', rm + .4, 0);
  set(rm, 687, 258, .6); set(rm + 1.2, 0, 0, 1);
  k('hist', 'outline', rm, 1); k('hist', 'outline', rm + .6, 2);
  k('pushes', 'n', T('market', 0, 'p0514') - .1, 0); k('pushes', 'n', T('thousands') - .1, .3); k('pushes', 'n', T('thousands') + .5, 1);
  k('pushes', 'label', T('market', 0, 'p0514'), 0); k('pushes', 'label', T('thousands') + .4, 1);
  k('pushes', 'split', T('buyers') - .3, 0); k('pushes', 'split', T('buyers') + .4, 1);
  k('pushes', 'fold', T('price', 0, 'p0514') - .2, 0); k('pushes', 'fold', T('price', 0, 'p0514') + .6, 1);
  // hand over to SC 06: the pushes go; μ and the ±1σ band return
  k('pushes', 'out', L - .9, 0); k('pushes', 'out', L - .2, 1);
  k('hist', 'muA', L - .9, 0); k('hist', 'muA', L - .3, 1); k('hist', 'band', L - .9, 0); k('hist', 'band', L - .2, 1);
  X.beat(S('p0514').t, ['pushes', 'hist'], 'a market day: thousands of small pushes');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'malkiel-coin@sff', graph: X.done('SC 05 staged by hand from plans/05-malkiel-coin.md v2 (scripts/sff1/takes/05-malkiel-coin.mjs).') };
}
