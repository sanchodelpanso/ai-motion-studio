// SC 06 · bell-curve: the bell and the ruler (plan docs/statistics-for-finance/ep1/plans/06-bell-curve.md, v2).
import { take } from '../kit.mjs';

const HX = v => 800 + v * 105, MU = 0.0441, SIG = 0.9208;

export function build() {
  const X = take('bell-curve'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e);
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the ground at the frame\'s centre, creeping in slowly; no push.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'ground', type: 'ground', about: 'The ground: sunlit alabaster, beginning its dissolve to obsidian on "the standard model".', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s histogram at full size, its μ line.', means: 'the Dow\'s ten years', params: { handY: 360, countAt: [1430, 92] }, at: { x: 0, y: 0 } });
  X.node({ id: 'bell', type: 'bell', about: 'The cobalt bell over the pile, drawn from μ and σ; its handles, its sigma ruler, its fills and shares, the σ = 0.92% chip.', means: 'the normal model', at: { x: 0, y: 0 } });
  X.node({ id: 'card', type: 'bellcard', about: 'A small card: a cobalt bell drawing itself, NORMAL DISTRIBUTION · THE BELL CURVE.', means: 'the bell\'s name', at: { x: 1290, y: 240 } });
  X.node({ id: 'ladder', type: 'ladder', about: 'The waiting-time ladder at the top right: beyond 2σ once a month … beyond 6σ once in 2,000,000 years, log bars, writing ≈ 5,000 years; THE STANDARD MODEL.', means: 'how rare the bell says big days are', params: { rows: 5 }, at: { x: 1230, y: 70 } });
  X.node({ id: 'foot', type: 'footloupe', about: 'The bell\'s left foot magnified: the curve almost flat on the axis at −4σ, BEYOND 4σ.', means: 'the feet fall away', params: { to: [HX(MU - 4 * SIG) - 520, 770 - 190] }, at: { x: 520, y: 190 } });

  for (const [ch, v] of [['axis', 1], ['yaxis', 1], ['mu', 1], ['band', 1], ['drop', 2678], ['flight', 150], ['ymax', 650]]) k('hist', ch, 0, v);
  // 1: there is a curve for this shape
  k('hist', 'band', .1, 1); k('hist', 'band', .7, 0);
  const crv = T('curve', 0, 'p0601');
  k('card', 'in', crv - .3, 0); k('card', 'in', crv + .2, 1);
  k('card', 'draw', crv, 0); k('card', 'draw', crv + 1.6, 1, 'eio');
  k('card', 'name', T('normal') - .1, 0); k('card', 'name', T('normal') + .5, 1);
  X.beat(S('p0601').t, ['card'], 'the normal distribution: the bell curve');
  // 2: laid over the pile
  const lay = T('lay');
  k('card', 'in', lay - .1, 1); k('card', 'in', lay + .5, 0, 'ein');
  k('bell', 'draw', lay, 0); k('bell', 'draw', lay + 1.5, 1, 'eio');
  X.beat(S('p0602').t, ['bell', 'hist'], 'laid over the pile, it fits');
  // 3: two numbers draw it
  k('bell', 'handles', T('two', 0, 'p0603') - .1, 0); k('bell', 'handles', T('two', 0, 'p0603') + .5, 1);
  const av = T('average', 0, 'p0603'), sg = T('sigma', 0, 'p0603'), nt = T('nothing', 0, 'p0603');
  k('bell', 'mu', av - .1, 0); k('bell', 'mu', av + .5, 1, 'eio'); k('bell', 'mu', T('goes') + .1, 1); k('bell', 'mu', T('goes') + .7, 0, 'eio');
  k('bell', 'sig', sg - .1, SIG); k('bell', 'sig', sg + .7, 2.0, 'eio'); k('bell', 'sig', nt - .1, 2.0); k('bell', 'sig', nt + .7, SIG, 'eio');
  k('bell', 'handles', S('p0603').e + .2, 1); k('bell', 'handles', S('p0603').e + .8, 0);
  k('bell', 'chip', S('p0603').e + .5, 0); k('bell', 'chip', S('p0603').e + 1.1, 1);
  X.beat(S('p0603').t, ['bell'], 'two numbers draw all of it: μ and σ');
  // 4: sigma becomes a ruler
  k('hist', 'titles', T('turns') - .3, 1); k('hist', 'titles', T('turns') + .1, 0);
  k('bell', 'ticks', T('turns') - .1, 0); k('bell', 'ticks', T('ruler') + .3, 1);
  X.beat(S('p0605').t, ['bell'], 'sigma as a ruler');
  // 5–7: the fills and the first rungs
  const hl = T('holds');
  k('bell', 'fill', hl - .2, 0); k('bell', 'fill', hl + .7, 1, 'eio');
  k('bell', 'share', T('68') - .2, 0); k('bell', 'share', T('68') + .3, 1);
  k('bell', 'pulse', T('two', 0, 'p0606') - .1, 0); k('bell', 'pulse', T('two', 0, 'p0606') + .6, 1);
  const two2 = T('two', 0, 'p0607');
  k('bell', 'fill', two2 - .1, 1); k('bell', 'fill', two2 + .6, 2, 'eio');
  k('bell', 'share', T('95') - .3, 1); k('bell', 'share', T('95') + .2, 2);
  k('ladder', 'in', T('outside') - .5, 0); k('ladder', 'in', T('outside'), 1);
  k('ladder', 'rows', T('outside') - .1, 0); k('ladder', 'rows', T('outside') + .5, 1);
  X.beat(S('p0606').t, ['bell'], '±1σ: 68%; ±2σ: 95%');
  const thr = T('three', 0, 'p0608');
  k('bell', 'fill', thr - .1, 2); k('bell', 'fill', thr + .6, 3, 'eio');
  k('bell', 'share', thr - .1, 2); k('bell', 'share', thr + .4, 3);
  k('ladder', 'rows', thr - .1, 1); k('ladder', 'rows', thr + .5, 2);
  X.beat(S('p0607').t, ['ladder'], 'beyond 2σ once a month; beyond 3σ once in 1.5 years');
  // 8–10: the feet fall away
  const ft = T('feet');
  k('foot', 'in', ft - .2, 0); k('foot', 'in', ft + .5, 1);
  k('ladder', 'rows', T('four', 0, 'p0609') - .1, 2); k('ladder', 'rows', T('four', 0, 'p0609') + .5, 3);
  const fv = T('five', 0, 'p0610');
  k('foot', 'in', fv - .2, 1); k('foot', 'in', fv + .3, 0);
  k('ladder', 'rows', fv - .1, 3); k('ladder', 'rows', T('sigma', 0, 'p0610') + .5, 4);
  k('ladder', 'writing', T('writing') - .1, 0); k('ladder', 'writing', T('writing') + .5, 1);
  k('ladder', 'rows', T('six') - .1, 4); k('ladder', 'rows', T('six') + .5, 5);
  X.beat(S('p0609').t, ['foot', 'ladder'], 'the feet fall away: 4σ once in 63 years, 5σ 7,000 years, 6σ 2 million years');
  // 11: one number gives the odds of any day
  const aft = T('after', 0, 'p0609');
  k('bell', 'fill', aft - .1, 3); k('bell', 'fill', aft + .6, 0); k('bell', 'share', aft - .1, 3); k('bell', 'share', aft + .3, 0);
  k('bell', 'link', T('measure') - .1, 0); k('bell', 'link', T('measure') + 1.2, 1, 'eio');
  X.beat(S('p0612').t, ['bell', 'ladder'], 'one number tells you how often to expect a day of any size');
  // 12: the standard model; the ground begins to darken
  const std = T('standard', 0, 'p0613');
  k('ladder', 'model', std - .1, 0); k('ladder', 'model', std + .5, 1);
  k('bell', 'link', T('that', 0, 'p0613') - .3, 1); k('bell', 'link', T('that', 0, 'p0613') + .2, 0);
  for (const [id, ch] of [['ground', 'dark'], ['bell', 'k'], ['hist', 'k'], ['ladder', 'k']]) { k(id, ch, std - .1, 0); k(id, ch, L, .4, 'linear'); }
  X.beat(S('p0613').t, ['ladder'], 'that is the standard model');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', L, [800, 448, 1.012], 'linear');
  return { key: 'bell-curve@sff', graph: X.done('SC 06 staged by hand from plans/06-bell-curve.md v2 (scripts/sff1/takes/06-bell-curve.mjs).') };
}
