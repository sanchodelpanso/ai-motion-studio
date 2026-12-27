// Scene 2 · ten. Ten names in one block; mia found by looking; slot seven by one sum (the first trick); the
// neighbourhood of sixty-four bytes fetched together.
import { scene } from '../kit.mjs';
const TEN = ['ana', 'ben', 'eli', 'ida', 'kai', 'lea', 'max', 'mia', 'noa', 'zoe'];
export function build() {
  const S = scene('ten');
  S.chip('N = 10').dial(0);
  const cells = (o = {}) => TEN.map((t, i) => ({ key: i, t: o.names === false ? '' : t, hot: (o.hot ?? []).includes(i) ? 1 : 0 }));
  let g = S.strip('m:', cells({ names: false }), { x0: 330 });
  S.snap(0);
  g = S.strip('m:', cells(), { x0: 330 }); S.snap(S.w('names'), 0.9);
  // the textbook picture: the same ten as a numbered row
  const row = (hot = -1) => TEN.forEach((t, i) => S.put({ id: `r:${i}`, k: 'box', x: 395 + i * 82, y: 330, w: 74, h: 70, t, s: 22, hot: i === hot ? 1 : 0 }, { id: `ri:${i}`, k: 'txt', x: 432 + i * 82, y: 308, t: String(i), s: 16, col: 'muted' }));
  row(); S.snap(S.w('block'), 0.9);
  S.tags('mia'); S.snap(S.w('mia'), 0.4);
  const step = (i, t) => { S.strip('m:', cells({ hot: [i] }), { x0: 330 }); row(i); S.snap(t, 0.25); };
  step(0, S.w('first')); step(1, S.w('next')); step(2, S.w('next'));
  const t3 = S.w('ten'); [3, 4, 5, 6, 7].forEach((i, k) => step(i, t3 + k * 0.32));
  S.tags('mia', 'taken').lat(1e-8); S.snap(S.w('nanoseconds'), 0.5);
  S.strip('m:', cells(), { x0: 330 }); row(); S.tags(null); S.snap(S.w('seven'), 0.5);
  S.put({ id: 'start', k: 'txt', x: g.x(0), y: g.bot + 62, t: 'start', s: 18, face: 'strong' }, { id: 'start:l', k: 'line', x0: g.x(0), y0: g.bot + 46, x1: g.x(0), y1: g.bot + 30, head: true, hs: 8, lw: 2.2 });
  S.snap(S.w('starts'));
  S.strip('m:', cells({ hot: [7] }), { x0: 330 }); row(7); S.leap('jump', g, 0, 7, { t: 'start + 7', col: 'hero', lw: 3 }); S.snap(S.w('add'), 1.0);
  S.chip('N = 10 | ARRAY'); S.snap(S.w('array'), 0.5);
  S.del('jump', 'start', 'start:l').strip('m:', cells(), { x0: 330 }); row();
  S.put({ id: 'cpu', k: 'box', x: 1180, y: 520, w: 150, h: 70, t: 'CPU', s: 26, fill: 'cream' }); S.snap(S.w('processor'), 0.6);
  S.put({ id: 'one', k: 'line', x0: 1180, y0: 560, x1: g.x(3) + 20, y1: g.top - 8, head: true, dash: [6, 5], lw: 2.2, col: 'muted' }); S.snap(S.w('single'), 0.6);
  S.del('one'); S.put({ id: 'nb', k: 'bracket', x0: g.x(0) - 44, x1: g.x(7) + 44, y: g.bot + 40, below: true, col: 'hero' }, { id: 'many', k: 'line', x0: 1180, y0: 560, x1: g.x(7) + 30, y1: g.top - 8, head: true, lw: 2.6, col: 'hero' }); S.snap(S.w('neighbourhood'), 0.8);
  S.set('nb', { t: '64 B', col: 'line' }); S.snap(S.w('sixty-four'), 0.6);
  S.del('many'); S.strip('m:', cells({ hot: [3] }), { x0: 330 }); row(3); S.snap(S.w('read'), 0.3);
  S.strip('m:', cells({ hot: [0, 1, 2, 3, 4, 5, 6, 7] }), { x0: 330 }); row(); S.snap(S.w('arrive'), 0.6);
  return S.done('ten names; looking for mia; start + 7; the 64-byte neighbourhood');
}
