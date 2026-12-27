// Scene 8, seventeen-thousand (ref sheet 3, panel 4; the frozen street from sheet 8): the low rig on one heavy block.
// A car reports every three seconds; fifty thousand of them make a rain of reports, 16,667 a second; the block that
// already keeps riders, cars, rides and payments lands under it: Postgres. One lookup runs in and comes straight back.
// Then the writing: every report logged, indexed, kept; the heap grows, the gauge climbs to 98%; the cars on the
// street stop where they were, and a payment waits at the same block.
import { kit, fit } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(35), S = 1.3, TOP = 270 * S, FZ = 230 * S, RX = 320 * S, V = 40;
  // the street: a lane across the frame in front of the block (along the screen's right), s mm along it
  const DX = Math.cos(FACE), DZ = -Math.sin(FACE), HEAD = Math.atan2(DX, DZ), at = (s) => [s * DX + 60, 985 + s * DZ];
  const c0 = at(-112), first = fit('low', [[c0[0] - 330, 0, c0[1] + 190], [c0[0] + 330, 0, c0[1] - 190], [c0[0], 350, c0[1]], [c0[0] - 150, 0, c0[1] - 260], [c0[0] + 150, 0, c0[1] + 260]], { pad: .1 });
  const all = fit('low', [[at(-520)[0], 0, at(-520)[1]], [at(1500)[0], 0, at(1500)[1]], [-442, 0, -325], [0, 770, 0], [1010, 0, 60], [945, 625, -385], [-760, 300, 250]], { pad: .035 });
  K.camera(first, 'Rig 04, the low angle (35 mm): one car first, then the block under the rain.');
  K.studio();

  // ── every three seconds every car reports ──
  const tGo = T('fifty') - .2, tStop = T('freezes') - .05, X0 = [-112, -632, -1152, -1672];
  X0.forEach((x0, i) => {
    const id = 'car' + i; K.put(id, 'taxi', { x: at(x0)[0], z: at(x0)[1], rot: HEAD, sc: 1.15 }, { src: X.src('taxi'), text: i ? String(809 + i * 37) : '714' }, i ? 'Another car on the street.' : 'Car 714, on the street.');
    key(id, 'lamp', 0, 1); key(id, 'lock', 0, 0); key(id, 'lock2', 0, 0);
    const e = at(x0 + V * (tStop - tGo)); key(id, 'at.x', 0, at(x0)[0]); key(id, 'at.x', tGo, at(x0)[0]); key(id, 'at.x', tStop, e[0], 'linear'); key(id, 'at.z', 0, at(x0)[1]); key(id, 'at.z', tGo, at(x0)[1]); key(id, 'at.z', tStop, e[1], 'linear');
  });
  K.put('every', 'ring', { x: c0[0], z: c0[1] }, { text: '', r: 215, col: 'teal' }, 'Three seconds, running down round the car.');
  const t0 = T('three') - .3; key('every', 'run', 0, 0); for (let i = 0; i < 2; i++) { key('every', 'run', t0 + i * 3, 0); key('every', 'run', t0 + i * 3 + 2.98, 1, 'linear'); }
  K.ink('every3', '3 s', c0, { px: 23, stand: true, rot: FACE, y: 305 }); K.ramp('every3', 'in', T('three') - .1, .5, 0, 1, 'linear');
  K.ink('rep', '714 · FREE', c0, { px: 31, col: 'teal', stand: true, rot: FACE, y: 232 });
  key('rep', 'in', 0, 0); key('rep', 'in', T('reports') - .1, 0); key('rep', 'in', T('reports') + .35, 1, 'linear'); key('rep', 'in', t0 + 2.9, 1); key('rep', 'in', t0 + 3, 0); key('rep', 'in', t0 + 3.4, 1, 'linear');
  for (const id of ['every', 'every3', 'rep']) K.leave(id, tGo - .1, .3);

  // ── fifty thousand cars: a rain of reports ──
  K.cam(tGo - .2, first); K.go(tGo - .2, T('cars') + .7, all);
  K.put('rain', 'rain', { x: 0, z: 0 }, { n: 560, w: 640, d: 440, h: 540, top: 0, top2: TOP, size: 7.5, col: 'ink', heap: 320, hr: 330, hh: 175, seed: 3 }, 'The reports of fifty thousand cars.');
  key('rain', 'in', 0, 0); key('rain', 'in', T('cars') - .2, 0); key('rain', 'in', T('reports', 1) + .4, 1, 'linear'); key('rain', 'fall', 0, 0); key('rain', 'fall', L, L * 820, 'linear'); key('rain', 'swing', 0, 0); key('rain', 'heap', 0, 0);
  K.ink('rate', '16,667 A SECOND', [470, -60], { px: 46, stand: true, rot: FACE, y: 590, align: 'left' }); K.ramp('rate', 'in', T('seventeen') - .1, .8, 0, 1, 'linear');

  // ── the obvious home for them: the database that already keeps the rest ──
  const tPg = T('database') - .25, items = 'riders · cars · rides · payments', part = (w) => (items.indexOf(w) + w.length) / items.length;
  K.put('pg', 'slate', { x: 0, z: 0, sc: S }, { src: X.src('pgblock'), on: 'front', w: 600, d: 56, y: 62, off: 230.6, text: items, px: 21, col: 'inkSoft' }, 'The database: one heavy block.');
  K.land('pg', tPg, { lift: 190, dur: .42 }); key('rain', 'swing', tPg, 0); key('rain', 'swing', tPg + .3, 1, 'linear');
  key('pg', 'in', 0, 0); [['riders', T('riders')], ['cars', T('cars', 1)], ['rides', T('rides')], ['payments', T('payments')]].forEach(([w, t]) => { key('pg', 'in', t - .08, X.valueAt('pg', 'in', t - .08) ?? 0); key('pg', 'in', t + .3, part(w), 'linear'); });
  K.ink('name', 'POSTGRES // RELATIONAL_DB', [-384, FZ + 1.2], { px: 37, face: 'strong', stand: true, y: 236, align: 'left' }); K.ramp('name', 'in', T('postgres') - .1, .7, 0, 1, 'linear');

  // ── finding a car is not the problem: one lookup, straight back ──
  K.put('look', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[930, 300], [700, 330], [RX + 30, 210]]), col: 'teal', lw: 4.2, dash: 17, gap: 12, glow: 1.2 }, 'One lookup, through the index.');
  key('look', 'draw', 0, 0); key('look', 'draw', T('finding') - .1, 0); key('look', 'draw', T('car', 1) + .1, 1, 'linear'); key('look', 'march', 0, 0); key('look', 'march', L, L * 150, 'linear');
  K.ink('found', '714', [960, 300], { px: 44, col: 'teal', stand: true, rot: FACE, y: 70 }); K.ramp('found', 'in', T('answers') - .05, .3, 0, 1, 'linear');
  K.leave('look', T('what') - .3, .3); K.leave('found', T('what') - .3, .3);

  // ── what wears it out is the writing: logged, indexed, kept ──
  [['w1', 'LOG', T('logged'), 272], ['w2', 'INDEX', T('indexed'), 190], ['w3', 'TABLE', T('safe'), 108]].forEach(([id, text, t, y]) => { K.ink(id, text, [RX + 1.2, 0], { px: 46, face: 'strong', col: 'inkSoft', stand: true, rot: Math.PI / 2, y }); K.ramp(id, 'in', t - .08, .35, 0, 1, 'linear'); });
  key('rain', 'heap', T('writing') - .1, 0); key('rain', 'heap', T('crash') + .3, .5, 'linear'); key('rain', 'heap', T('busy') + .3, 1, 'linear');
  K.put('cpu', 'gauge', { x: 640, y: 215, z: 130, rot: FACE }, { text: 'CPU #%', w: 330, px: 44, stand: true }, 'How busy the block is.');
  K.hidden('cpu'); key('cpu', 'at.a', T('writing') - .2, 0); key('cpu', 'at.a', T('writing') + .1, 1);
  key('cpu', 'value', 0, 12); key('cpu', 'value', T('writing'), 12); key('cpu', 'value', T('crash') + .3, 61, 'linear'); key('cpu', 'value', T('seventeen', 1), 74, 'linear'); key('cpu', 'value', T('ninety-eight') + .5, 98, 'eout');

  // ── on the street every car stops where it was ──
  X0.forEach((x0, i) => { const e = at(x0 + V * (tStop - tGo)); K.ink('p' + i, 'PAUSED', e, { px: 29, col: 'crimson', stand: true, rot: FACE, y: 212 }); K.ramp('p' + i, 'in', T('freezes') + i * .07, .3, 0, 1, 'linear'); });

  // ── and a payment waits at the same block ──
  K.put('pay', 'slate', { x: -700, z: 190, rot: FACE, sc: 2.7 }, { src: X.src('tile'), on: 'front', w: 104, d: 104, y: 7, off: 7.4, text: 'PAYMENT', px: 10.5, valign: 'top', pad: 14, col: 'inkSoft', kind: 'spin', spinr: .17, spiny: 14, spincol: 'crimson' }, 'A payment, waiting for the same machine.');
  K.land('pay', T('payments', 1) - .2, { lift: 90, dur: .4 });
  return 'Scene 8 as the creator\'s reference (sheet 3 panel 4): the block under the rain, the heap, CPU 98%, the street stopped, a payment waiting.';
}
