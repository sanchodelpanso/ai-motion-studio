// v3 SC 04 · coin-pile: the coin's ten years pile into the same shape; why; plant "independent" (plan docs/statistics-for-finance/ep1/v3/plans/04-coin-pile.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';

export const HALF_LEFT = [-79, 193, .58], HALF_RIGHT = [727, 193, .58], BIG = [80, 67, .9];

export function build() {
  const X = take('coin-pile'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const at = (a) => ({ x: a[0], y: a[1], sc: a[2] }), move = (id, t0, t1, a, b) => ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go(id, ch, t0, t1, a[i], b[i]));
  X.node({ id: 'camera', type: 'camera', about: 'In close on the coin\'s axis for one flip and one coin day, then the whole frame for the two piles.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile at half size on the right, its cobalt outline; it fades when the bell takes the frame.', means: 'the market\'s ten years', params: { handY: 360, countAt: [1430, 92], outlineCobalt: true }, at: at(HALF_RIGHT) });
  X.node({ id: 'ghost', type: 'histogram', about: 'A dashed warm-stone ghost of the Dow\'s outline laid over the coin\'s pile: the same shape.', means: 'the same shape', params: { outlineOnly: true }, at: at(HALF_LEFT) });
  X.node({ id: 'coin', type: 'coindays', about: 'The coin on the Dow\'s own axis at half size on the left: one flip lands in only two places (±0.2%); one coin day is twenty flips added; 2,528 coin days pile up; its cobalt outline; then the bell it comes close to, large at the centre, with MIDDLE and HOW WIDE?', means: 'the coin\'s ten years', params: { ts: 2, demoY: 530, dropFrom: 300 }, at: at(HALF_LEFT) });
  X.node({ id: 'pushrow', type: 'coindays', about: 'A row of twenty pushes above the coin\'s pile summing to one day\'s total, under the CLT line.', means: 'many small pushes, added', params: { ts: 1.1, demoY: 300 }, at: { x: -322, y: -20, sc: .9 } });
  X.node({ id: 'dowlabel', type: 'note', about: 'THE DOW · 2,528 DAYS over the right pile.', params: { text: 'The Dow · 2,528 days', align: 'center', tone: 'ink', size: 22 }, at: { x: 1191, y: 296 } });
  X.node({ id: 'clt', type: 'note', about: 'MANY SMALL PUSHES, ADDED, MAKE THIS SHAPE in serif, CENTRAL LIMIT THEOREM in small caps over it, above the coin\'s pile.', means: 'the name of why', params: { text: 'Central limit theorem', serif: 'Many small pushes, added, make this shape', align: 'center', tone: 'muted', size: 16, vsize: 34 }, at: { x: 420, y: 70 } });
  X.node({ id: 'pushes', type: 'pushes', about: 'Buyers (up) and sellers (down) as small arrows in a band above the Dow\'s pile: a market day as a total of many small pushes.', means: 'a market day is such a total', at: { x: 232, y: -40, sc: 1.2 } });
  X.node({ id: 'indep', type: 'note', about: 'INDEPENDENT in serif at the top: the assumption planted.', means: 'hold on to this', params: { serif: 'Independent', align: 'center', vsize: 64, size: 1 }, at: { x: 420, y: 170 } });
  X.node({ id: 'bellname', type: 'note', about: 'THE BELL CURVE in serif at the top, NORMAL DISTRIBUTION in small caps.', params: { text: 'Normal distribution', serif: 'The bell curve', align: 'center', tone: 'muted', size: 16, vsize: 44 }, at: { x: 800, y: 60 } });

  // SC 03's end
  for (const [ch, v] of [['axis', 1], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650]]) k('hist', ch, 0, v);
  // 1: one flip, two places; one coin day, twenty flips added (close in on the coin's axis)
  const p1 = S('p0401');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', .9, [385, 512, 2.2], 'eio');
  go('coin', 'axis', .1, .8, 0, 1); go('coin', 'label', .1, .6, 0, 1);
  k('coin', 'single', .6, 0); k('coin', 'single', T('places') + .3, 12, 'linear');
  const tw = T('twenty', 0, 'p0401');
  go('coin', 'stacks', tw - .3, tw + .1, 1, 0);
  k('coin', 'demo', tw - .1, 0); k('coin', 'demo', E('up', 1, 'p0401') + .3, 1, 'linear');
  X.beat(p1.t, ['coin'], 'one flip lands in two places; a coin day is twenty flips added');
  // 2: ten years of coin days fall
  const tn = T('ten', 0, 'p0402'), fl = T('fall'), rainEnd = S('p0404').t - .2;
  k('camera', 'view', tn - .2, [385, 512, 2.2]); k('camera', 'view', tn + .8, [800, 450, 1], 'eio');
  go('coin', 'demo', tn - .1, tn + .3, 1, 0);
  k('coin', 'drop', tn + .6, 0); k('coin', 'drop', rainEnd, 2528, 'linear');
  X.beat(S('p0402').t, ['coin'], 'ten years of coin days fall');
  // 3: the same shape: the Dow's outline laid over the coin's pile
  const sm = T('same', 0, 'p0404'), sh = T('shape', 0, 'p0404');
  go('dowlabel', 'in', sm - .2, sm + .3, 0, 1);
  go('coin', 'outline', sh - .1, sh + .7, 0, 1); go('hist', 'outline', sh - .1, sh + .7, 0, 1);
  go('ghost', 'outline', sm - .1, sm + .5, 0, 1); go('ghost', 'outline', T('why') + .3, T('why') + .8, 1, 0);
  X.beat(S('p0404').t, ['coin', 'hist'], 'the same shape. why?');
  // 4: many small pushes, added
  const ps = T('pushes', 0, 'p0405'), ad = T('add', 0, 'p0405');
  go('clt', 'in', T('each', 0, 'p0405') - .1, T('each', 0, 'p0405') + .4, 0, 1);
  k('pushrow', 'demo', ps - .2, 0); k('pushrow', 'demo', ad + .6, 1, 'linear');
  go('pushrow', 'demo', T('this', 0, 'p0405') + .2, T('this', 0, 'p0405') + .6, 1, 0);
  X.beat(S('p0405').t, ['pushrow', 'coin'], 'many small pushes, added, come out close to this shape');
  // 5: a market day is such a total
  const th = T('thousands');
  go('clt', 'in', T('if', 0, 'p0406') - .1, T('if', 0, 'p0406') + .4, 1, 0);
  k('pushes', 'n', th - .2, 0); k('pushes', 'n', T('nudging', 0, 'p0406') + .3, 1, 'linear');
  go('pushes', 'split', T('buyers') + .2, T('sellers') + .5, 0, 1);
  const dz = T('does');
  go('ghost', 'outline', dz - .2, dz + .3, 0, 1); go('ghost', 'outline', dz + 1.0, dz + 1.4, 1, 0);
  X.beat(S('p0406').t, ['pushes', 'hist'], 'a market day: thousands of buyers and sellers each nudging the price');
  // 6: plant: independent
  const ind = T('independent', 0, 'p0407');
  go('indep', 'in', ind - .2, ind + .4, 0, 1); go('pushes', 'ring', ind - .1, T('none') + .6, 0, 1, 'linear');
  go('pushes', 'out', E('did', 0, 'p0407') - .2, E('did', 0, 'p0407') + .4, 0, 1); go('indep', 'in', E('did', 0, 'p0407') - .2, E('did', 0, 'p0407') + .3, 1, 0);
  X.beat(S('p0407').t, ['indep'], 'the pushes are independent: none knows what the others did');
  // 7: the bell curve, large at the centre, and its two numbers
  const bl = T('bell', 0, 'p0408');
  go('coin', 'outline', bl - .3, bl + .2, 1, 0); go('coin', 'label', bl - .3, bl + .1, 1, 0);
  for (const id of ['hist', 'dowlabel']) go(id, 'at.a', bl - .3, bl + .4, 1, 0);
  move('coin', bl - .2, bl + .9, HALF_LEFT, BIG);
  go('coin', 'bell', bl - .2, bl + 1.0, 0, 1, 'eio'); go('bellname', 'in', bl, bl + .5, 0, 1);
  go('coin', 'mid', T('middle', 0, 'p0408') - .1, T('middle', 0, 'p0408') + .5, 0, 1);
  go('coin', 'wide', T('wide', 0, 'p0408') - .1, T('wide', 0, 'p0408') + .6, 0, 1);
  X.beat(S('p0408').t, ['coin', 'bellname'], 'the bell curve: a middle and a width');
  k('camera', 'view', L, [800, 450, 1], 'linear');
  return { key: 'coin-pile@sff', graph: X.done('v3 SC 04 staged by hand from v3/plans/04-coin-pile.md with its plan review folded (scripts/sff1/takes/v3-04-coin-pile.mjs).') };
}
