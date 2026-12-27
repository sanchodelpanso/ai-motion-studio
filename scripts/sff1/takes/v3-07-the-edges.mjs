// v3 SC 07 · the-edges: the test: 7 expected, 20 found; 8; 3, the last of them the Friday (plan docs/statistics-for-finance/ep1/v3/plans/07-the-edges.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';

export function build() {
  const X = take('the-edges'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the pile, creeping in slowly.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'Sunlit alabaster, beginning its dissolve to obsidian on "Monday".', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile; its columns beyond ±2.5% leave as dots on the axis.', means: 'the ordinary decade', params: { handY: 360, countAt: [1430, 92], tubes: true }, at: { x: 0, y: 0 } });
  X.node({ id: 'bell', type: 'bell', about: 'The cobalt bell over the pile.', means: 'the model', at: { x: 0, y: 0 } });
  X.node({ id: 'coin', type: 'coindays', about: 'SC 06\'s small coin ghost, leaving.', params: { ts: 2, demoY: 530, tubes: true }, at: { x: -20, y: 190, sc: .3, a: .3 } });
  X.node({ id: 'model', type: 'note', about: 'THE STANDARD MODEL from SC 06, leaving.', params: { serif: 'The standard model', align: 'center', tone: 'cobalt', size: 1, vsize: 46 }, at: { x: 800, y: 180 } });
  X.node({ id: 'tails', type: 'tails', about: 'The edges as dots; sigma ticks ±3σ/±4σ/±5σ; the bell\'s 7 outlines; big numerals at the top right, THE BELL over THE MARKET HAD: ~7 / 20, 0 / 8 (1 in 63 years), 0 / 3 (1 in 7,000 years); the Friday ringed: LAST DAY OF OUR DATA, then FRI 16 OCT 1987 · −4.6%; an empty dashed ring for MON 19 OCT.', means: 'the test of the model', params: { top: 160, rx: 1335 }, at: { x: 0, y: 0 } });

  // SC 06's end
  for (const [ch, v] of [['axis', 1], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650]]) k('hist', ch, 0, v);
  for (const [ch, v] of [['draw', 1], ['ticks', 1], ['chip', 1]]) k('bell', ch, 0, v);
  for (const [ch, v] of [['axis', 1], ['drop', 2528], ['bell', 1], ['band', 1], ['sigma', 1]]) k('coin', ch, 0, v);
  k('model', 'in', 0, 1);
  go('model', 'in', .1, .6, 1, 0); go('coin', 'at.a', .1, .6, .3, 0); go('bell', 'ticks', .3, .9, 1, 0); go('bell', 'chip', .3, .9, 1, 0);
  // 1: look at the edges: the tail days slide down as dots
  const ed = T('tails', 0, 'p0701');
  go('hist', 'tailOut', ed - .1, ed + .9, 0, 1); go('tails', 'dots', ed - .1, ed + 1.1, 0, 1, 'linear');
  X.beat(S('p0701').t, ['tails', 'hist'], 'the outer tails, where the bell says extreme days almost vanish');
  // 2: beyond 3σ the bell expects about 7; how many were there?
  const b3 = T('three', 0, 'p0702');
  go('tails', 't3', b3 - .1, b3 + .5, 0, 1);
  go('tails', 'ghost', T('expects', 0, 'p0702') - .1, T('expects', 0, 'p0702') + .9, 0, 1, 'linear');
  go('tails', 'ro', T('seven', 0, 'p0702') - .3, T('seven', 0, 'p0702') + .1, .5, 1);
  go('tails', 'ask', E('decade', 0, 'p0702') - .1, E('decade', 0, 'p0702') + .3, 0, 1);
  X.beat(S('p0702').t, ['tails'], 'beyond 3σ the bell expects about 7 in a decade');
  // 3: the count, at once: twenty
  const tw = T('twenty', 0, 'p0702'), c0 = T('had', 0, 'p0702') - .25;
  k('tails', 'mk', c0, 0); k('tails', 'mk', c0 + .05, 1);
  go('tails', 'crim', c0, tw + .25, 0, 1, 'linear');
  X.beat(c0, ['tails'], 'the Dow had 20');
  // 4: beyond 4σ the bell expects one day in 63 years; these ten years had eight
  const f4 = T('four', 0, 'p0705'), h8 = T('had', 0, 'p0705'), e8 = T('eight');
  go('tails', 'ghost', f4 - .3, f4 + .2, 1, 0); go('tails', 't4', f4 - .1, f4 + .5, 0, 1);
  go('tails', 'ro', f4 + .4, f4 + .9, 1, 2, 'linear'); go('tails', 'mk', f4 + .4, f4 + .6, 1, 0);
  go('tails', 'mk', h8 - .15, e8, 0, 1); go('tails', 'n4', h8 - .3, e8 + .1, 0, 1);
  X.beat(S('p0705').t, ['tails'], 'beyond 4σ: the bell, once in 63 years; these ten years had 8');
  // 5: beyond 5σ once in 7,000 years; three; the last of them the very last day of our data: Friday 16 Oct 1987
  const f5 = T('five', 0, 'p0706'), th = T('three', 0, 'p0706');
  go('tails', 't5', f5 - .1, f5 + .5, 0, 1); go('tails', 'mk', f5 - .2, f5 + .1, 1, 0);
  go('tails', 'ro', f5, f5 + .5, 2, 3, 'linear');
  go('tails', 'mk', th - .2, th + .2, 0, 1); go('tails', 'n5', th - .3, th + .4, 0, 1);
  go('tails', 'fri', T('third', 0, 'p0706') - .1, T('third', 0, 'p0706') + .5, 0, 1);
  const fr = T('friday', 0, 'p0706'), fn = T('final');
  go('tails', 'date', fn - .1, fn + .4, 0, 1);   // the date itself on "the final day": no LAST DAY OF OUR DATA caption before it
  go('tails', 'ro', fr + .2, fr + .7, 3, 3.5);
  X.beat(S('p0706').t, ['tails'], 'beyond 5σ: 3; the last of them Friday 16 Oct 1987, the last day of our data');
  // 6: the next trading day was Monday
  const mo = T('monday');
  go('tails', 'mon', mo - .2, mo + .4, 0, 1);
  const nx = S('p0707').t;
  for (const [id, ch] of [['ground', 'dark'], ['hist', 'k'], ['bell', 'k']]) go(id, ch, nx, L, 0, .3, 'linear');
  X.beat(nx, ['tails'], 'the next trading day was Monday');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'the-edges@sff', graph: X.done('v3 SC 07 staged by hand from v3/plans/07-the-edges.md with its plan review folded (scripts/sff1/takes/v3-07-the-edges.mjs).') };
}
