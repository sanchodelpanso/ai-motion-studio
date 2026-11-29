// v3 SC 06 · bell-curve: the coin model's predictions (plan docs/statistics-for-finance/ep1/v3/plans/06-bell-curve.md; review folded: v3/plan-review.md)
import { take } from '../kit.mjs';
import { HALF_LEFT, HALF_RIGHT } from './v3-04-coin-pile.mjs';

const HX = v => 800 + v * 105, MU = 0.0441, SIG = 0.9208;

export function build() {
  const X = take('bell-curve'), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const at = (a, al = 1) => ({ x: a[0], y: a[1], sc: a[2], a: al }), move = (id, t0, t1, a, b) => ['at.x', 'at.y', 'at.sc'].forEach((ch, i) => go(id, ch, t0, t1, a[i], b[i]));
  X.node({ id: 'camera', type: 'camera', about: 'Straight on the pile; a slow push on the crest while finance\'s reason is said.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'hist', type: 'histogram', about: 'The Dow\'s pile, growing back to full size at the centre.', means: 'the Dow\'s ten years', params: { handY: 360, countAt: [1430, 92], outlineCobalt: true, tubes: true }, at: at(HALF_RIGHT) });
  X.node({ id: 'coin', type: 'coindays', about: 'The coin\'s pile from SC 05, leaving; later a small ghost of it with σ = 0.89% at the lower left on "coin model".', params: { ts: 2, demoY: 530, tubes: true }, at: at(HALF_LEFT) });
  X.node({ id: 'dowlabel', type: 'note', about: 'THE DOW · 2,528 DAYS from SC 05, leaving.', params: { text: 'The Dow · 2,528 days', align: 'center', tone: 'ink', size: 22 }, at: { x: 1191, y: 296 } });
  X.node({ id: 'dowsig', type: 'note', about: 'σ = 0.92% from SC 05, leaving.', params: { value: 'σ = 0.92%', text: 'A little under 1% a day', align: 'center', tone: 'cobalt', size: 16, vsize: 30 }, at: { x: 1191, y: 676 } });
  X.node({ id: 'bell', type: 'bell', about: 'The cobalt bell drawn from μ and σ over the pile; its handles; the sigma ruler −3σ … +3σ; the ±1σ fill and share; the σ = 0.92% chip.', means: 'the model', at: { x: 0, y: 0 } });
  X.node({ id: 'tail', type: 'tailinset', about: 'The bell\'s right tail beyond +3σ magnified on a card, the sliver beyond 3σ filled crimson, a leader to the tail on the pile.', means: 'how rare the edges are', params: { to: [HX(MU + 3 * SIG) - 1210, 766 - 470] }, at: { x: 1210, y: 470 } });
  X.node({ id: 'r370', type: 'note', about: '1 DAY IN 370 large over the tail card.', params: { text: 'Beyond 3 sigma, either side', value: '1 day in 370', align: 'center', tone: 'crimson', size: 19, vsize: 54 }, at: { x: 390, y: 370 } });
  X.node({ id: 'r250', type: 'note', about: '≈ 250 TRADING DAYS A YEAR, small, under it.', params: { text: '≈ 250 trading days a year', align: 'center', tone: 'muted', size: 22 }, at: { x: 390, y: 486 } });
  X.node({ id: 'r15', type: 'note', about: '→ ONCE IN 1.5 YEARS, replacing it.', params: { value: '≈ once in 1.5 years', align: 'center', tone: 'ink', size: 1, vsize: 40 }, at: { x: 390, y: 478 } });
  X.node({ id: 'foot', type: 'footloupe', about: 'The bell\'s left foot magnified: the curve almost flat on the axis at −4σ, BEYOND 4σ.', means: 'the tails fall away fast', params: { to: [HX(MU - 4 * SIG) - 520, 770 - 190] }, at: { x: 520, y: 190 } });
  X.node({ id: 'ladder', type: 'ladder', about: 'The waiting-time ladder, large at the right: beyond 2σ once a month … beyond 6σ once in 2,000,000 years, log bars.', means: 'each extra sigma, far rarer', params: { rows: 5, w: 360 }, at: { x: 1000, y: 150, sc: 1.4 } });
  X.node({ id: 'model', type: 'note', about: 'THE STANDARD MODEL over the bell\'s apex.', means: 'the standard way finance measures risk', params: { serif: 'The standard model', align: 'center', tone: 'cobalt', size: 1, vsize: 46 }, at: { x: 800, y: 180 } });

  // SC 05's end
  for (const [ch, v] of [['axis', 1], ['titles', 0], ['sides', 0], ['yaxis', 0], ['mu', 1], ['drop', 2678], ['flight', 150], ['ymax', 650], ['outline', 1], ['band', 1]]) k('hist', ch, 0, v);
  for (const [ch, v] of [['axis', 1], ['drop', 2528], ['bell', 1], ['band', 1], ['sigma', 1]]) k('coin', ch, 0, v);
  k('dowlabel', 'in', 0, 1); k('dowsig', 'in', 0, 1);
  // 1: the Dow's bell from two numbers
  go('coin', 'at.a', .1, .6, 1, 0); go('dowlabel', 'in', .1, .5, 1, 0); go('dowsig', 'in', .1, .5, 1, 0);
  move('hist', .2, 1.4, HALF_RIGHT, [0, 0, 1]);
  go('hist', 'band', .2, .8, 1, 0); go('hist', 'outline', .2, .8, 1, 0);
  const dr = T('draw', 0, 'p0601');
  k('bell', 'draw', dr, 0); k('bell', 'draw', E('bell', 0, 'p0601') + .9, 1, 'eio');
  go('bell', 'handles', T('middle', 0, 'p0601') - .1, T('middle', 0, 'p0601') + .4, 0, 1);
  go('bell', 'handles', E('sigma', 0, 'p0601') + .2, E('sigma', 0, 'p0601') + .7, 1, 0);
  X.beat(S('p0601').t, ['bell', 'hist'], 'the Dow\'s bell: its middle at the average, its width set by sigma');
  const fit = T('fits');
  k('hist', 'mid', fit - .2, 0); k('hist', 'mid', fit + .3, 1); k('hist', 'mid', fit + 1.6, 1); k('hist', 'mid', fit + 2.2, 0);
  X.beat(S('p0602').t, ['bell', 'hist'], 'laid over the real pile, it fits, at first glance');
  // 3: why finance loves it: sigma as a ruler (a slow push on the crest)
  const lv = T('loves');
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', lv - .2, [800, 450, 1]); k('camera', 'view', T('sigma', 0, 'p0603') + 1.2, [800, 430, 1.05], 'eio'); k('camera', 'view', S('p0603').e, [800, 450, 1], 'eio');
  go('bell', 'ticks', lv - .3, T('sigma', 0, 'p0603') + .4, 0, 1, 'linear');
  go('bell', 'chip', T('sigma', 0, 'p0603') - .1, T('sigma', 0, 'p0603') + .4, 0, 1);
  X.beat(S('p0603').t, ['bell'], 'once you know sigma, the bell tells you how often a day of any size comes');
  // 4: within ±1σ two days in three; beyond ±3σ one day in 370, once in 1.5 years
  const wi = T('within', 0, 'p0604');
  go('bell', 'fill', wi + .6, T('down', 0, 'p0604') + .3, 0, 1);
  go('bell', 'share', T('two', 0, 'p0604') - .1, T('two', 0, 'p0604') + .4, 0, 1);
  const by = T('beyond', 0, 'p0604');
  go('bell', 'fill', by - .5, by - .1, 1, 0); go('bell', 'share', by - .5, by - .1, 1, 0);
  go('tail', 'in', by - .1, by + .4, 0, 1); go('bell', 'tailfill', by - .1, by + .5, 0, 1); go('bell', 'tailfill', T('fall', 0, 'p0605') - .3, T('fall', 0, 'p0605') + .2, 1, 0); go('tail', 'fill', T('either') - .1, T('either') + .5, 0, 1);
  go('r370', 'in', T('370') - .2, T('370') + .3, 0, 1);
  go('r250', 'in', T('250') - .2, T('250') + .3, 0, 1);
  go('r250', 'in', T('once', 0, 'p0604') - .2, T('once', 0, 'p0604') + .1, 1, 0); go('r15', 'in', T('once', 0, 'p0604') - .1, T('once', 0, 'p0604') + .4, 0, 1);
  X.beat(S('p0604').t, ['bell', 'tail'], '±1σ: two days in three; beyond ±3σ: 1 day in 370, about once in 1.5 years');
  // 5: the tails fall away fast; the ladder of waits
  const fa = T('fall', 0, 'p0605'), ex = T('extra');
  for (const id of ['tail', 'r370', 'r15']) go(id, 'at.a', fa - .3, fa + .2, 1, 0);
  go('foot', 'in', fa - .2, fa + .6, 0, 1); go('foot', 'in', ex - .5, ex - .1, 1, 0);
  go('ladder', 'in', ex - .3, ex + .2, 0, 1); k('ladder', 'rows', ex - .1, 0); k('ladder', 'rows', T('last', 0, 'p0605') + .2, 5, 'linear');
  for (const id of ['hist', 'bell']) go(id, 'at.a', ex - .3, ex + .2, 1, .6);
  X.beat(S('p0605').t, ['foot', 'ladder'], 'the tails fall away fast: each extra sigma far rarer');
  // 6: the coin model, the standard model; let's test it
  const cn = T('coin', 0, 'p0606'), st = T('standard', 0, 'p0606'), ts = T('test', 0, 'p0606');
  go('ladder', 'in', cn - .5, cn + .1, 1, 0);
  for (const id of ['hist', 'bell']) go(id, 'at.a', cn - .5, cn + .1, .6, 1);
  [['at.x', HALF_LEFT[0], -20], ['at.y', HALF_LEFT[1], 190], ['at.sc', HALF_LEFT[2], .3]].forEach(([ch, a0, v]) => { k('coin', ch, 0, a0); k('coin', ch, cn - .45, a0); k('coin', ch, cn - .4, v); });
  go('coin', 'at.a', cn - .1, cn + .4, 0, .85); go('coin', 'at.a', ts - .1, ts + .4, .85, .3);
  go('model', 'in', st - .1, st + .4, 0, 1);
  X.beat(S('p0606').t, ['model', 'bell'], 'the coin model is the standard model; so let\'s test it');
  return { key: 'bell-curve@sff', graph: X.done('v3 SC 06 staged by hand from v3/plans/06-bell-curve.md with its plan review folded (scripts/sff1/takes/v3-06-bell-curve.mjs).') };
}
