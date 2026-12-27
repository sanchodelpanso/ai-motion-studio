// Scene 9, three-seconds (ref sheet 4, panel 1; the two shelves from sheet 8): first one report alone, 714 · FREE ·
// 17:59:27, its three seconds running down, the next one written over it. Then two shelves: a ride and a payment,
// heavy, bolted down; and one slot of glass that is wiped and written again. Then the stores themselves: Postgres
// under the rain at 98%, the rack of glass (Redis / Valkey) beside it; the rain swings over, the heap drains, the
// gauge drops to 14%, and the cars on the street move again.
import { kit, fit } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(40), S = 1.3, TOP = 270 * S, RS = 1.6;
  const A = [-2700, 100], SH = [-3430, 100], PG = [-430, -150], RK = [560, -150];
  const DX = Math.cos(FACE), DZ = -Math.sin(FACE), HEAD = Math.atan2(DX, DZ), lane = (s) => [s * DX, 700 + s * DZ];
  const one = fit('hero', [[A[0] - 175, 0, A[1] - 175], [A[0] + 175, 0, A[1] - 175], [A[0] - 175, 0, A[1] + 175], [A[0] + 175, 0, A[1] + 175]], { pad: .12 });
  const two = fit('hero', [[SH[0] - 340, 0, SH[1] + 170], [SH[0] - 340, 430, SH[1] - 170], [A[0] + 250, 0, A[1] + 200], [A[0] + 250, 150, A[1] - 200], [SH[0] + 340, 0, SH[1] + 320]], { pad: .08 });
  const all = fit('hero', [[PG[0] - 442, 0, PG[1] + 325], [PG[0] - 442, TOP, PG[1] - 325], [PG[0], TOP + 470, PG[1]], [RK[0] + 170, 0, RK[1] + 170], [RK[0] + 170, 640, RK[1] - 170], [lane(-90)[0] + 100, 0, lane(-90)[1] + 130], [lane(1300)[0] + 100, 0, lane(1300)[1] + 130], [PG[0] - 230, 0, PG[1] + 560]], { pad: .045 });
  K.camera(one, 'Rig 01, the hero 3/4 (50 mm): one report alone; then the two shelves; then the two stores.');
  K.studio();

  // ── one report: worth something for three seconds ──
  const ring = (id, time, t, about, run = t + .25) => { K.put(id, 'ring', { x: A[0], z: A[1] }, { text: `714 · FREE|${time}`, r: 150, px: 30, col: 'teal' }, about); K.hidden(id); key(id, 'at.a', t, 0); key(id, 'at.a', t + .2, 1); key(id, 'run', 0, 0); key(id, 'run', run, 0); key(id, 'run', run + 3, 1, 'linear'); };
  ring('r1', '17:59:27', .15, 'One report: car 714 is free, at 17:59:27.', T('report') - .25);   // it is on the sheet from the first word K.leave('r1', T('another') - .3, .25);
  ring('r2', '17:59:30', T('another') - .1, 'The next report, written over it.'); K.leave('r2', T('nobody') + .45, .3);

  // ── two shelves: what has to last, and what is written over ──
  K.go(T('nobody') - .2, T('needs') + .7, two);
  K.prop('shelf', 'shelf', { x: SH[0], z: SH[1], sc: 1.25 }, { about: 'A shelf of stone, bolted down: what has to last.' }); K.land('shelf', T('kept') - .15, { lift: 170, dur: .42 });
  [['b1', 'RIDE', -142], ['b2', 'PAYMENT', 142]].forEach(([id, text, dx], i) => { K.put(id, 'slate', { x: SH[0] + dx, y: 277.5, z: SH[1], sc: 1.25 }, { src: X.src('brick'), w: 160, d: 60, y: 120.3, text, px: 21, font: 'strong', col: 'inkSoft' }, 'It is kept: safe from a crash.'); K.land(id, T('safe') - .15 + i * .22, { lift: 150, dur: .4 }); });
  K.put('slot', 'slate', { x: A[0], z: A[1], sc: 1.2 }, { src: X.src('rslab'), text: '', lamp: 'tealGlow', lampK: .25 }, 'One slot of glass.'); K.land('slot', T('fast') - .12, { lift: 110, dur: .32 }); key('slot', 'lit', 0, 1);
  K.put('chip', 'slate', { x: A[0], y: 120, z: A[1] + 20, sc: 1.45 }, { src: X.src('chip'), w: 240, d: 84, y: 22.3, text: '714 · FREE|17:59:30', alt: '714 · FREE|17:59:33', altcol: 'ink', px: 17, pxs: '19|13', cols: 'ink|inkSoft', lead: 1.6 }, 'What is in the slot: wiped, and written again.');
  K.land('chip', T('fast') + .1, { lift: 60, dur: .3 });
  key('chip', 'in', 0, 1); key('chip', 'in', T('overwritten') - .2, 1); key('chip', 'in', T('overwritten'), 0, 'linear'); key('chip', 'in', T('overwritten') + .45, 1, 'linear'); key('chip', 'alt', 0, 0); key('chip', 'alt', T('overwritten'), 0); key('chip', 'alt', T('overwritten') + .02, 1);
  for (const id of ['shelf', 'b1', 'b2', 'slot', 'chip']) K.leave(id, T('so', 1) + .15, .35);

  // ── the stores: Postgres under the rain, the rack of glass beside it ──
  K.go(T('so', 1) - .15, T('reports') + .75, all);
  K.put('pg', 'slate', { x: PG[0], z: PG[1], sc: S }, { src: X.src('pgblock'), on: 'front', w: 600, d: 56, y: 62, off: 230.6, text: 'riders · cars · rides · payments', px: 21, col: 'inkSoft' }, 'Postgres: the heavy block.');
  K.ink('name', 'POSTGRES // RELATIONAL_DB', [PG[0] - 384, PG[1] + 230 * S + 1.2], { px: 37, face: 'strong', stand: true, y: 236, align: 'left' });
  K.put('rain', 'rain', { x: PG[0], z: PG[1] }, { n: 520, w: 640, d: 440, h: 470, top: TOP, top2: 390 * RS, w2: 250, dx: RK[0] - PG[0], dz: 0, size: 7.5, col: 'ink', heap: 520, hr: 310, hh: 120, heapAt: 'start', seed: 3 }, 'The reports of fifty thousand cars.');
  key('rain', 'in', 0, 1); key('rain', 'fall', 0, 0); key('rain', 'fall', L, L * 820, 'linear'); key('rain', 'heap', 0, 1); key('rain', 'swing', 0, 0);
  K.put('cpu', 'gauge', { x: PG[0] - 230, z: PG[1] + 470 }, { text: 'CPU #%', w: 330, px: 40 }, 'How busy Postgres is.'); key('cpu', 'value', 0, 98);
  // the street in front: the cars stand where they stopped
  const cars = [100, 600, 1100];
  cars.forEach((s, i) => { const id = 'car' + i, p = lane(s), e = lane(s + 150 * (L - T('move', 1))); K.put(id, 'taxi', { x: p[0], z: p[1], rot: HEAD, sc: 1.15 }, { src: X.src('taxi'), text: ['846', '714', '883'][i] }, 'A car on the street.'); key(id, 'lamp', 0, 1); key(id, 'lock', 0, 0); key(id, 'lock2', 0, 0);
    key(id, 'at.x', 0, p[0]); key(id, 'at.x', T('move', 1), p[0]); key(id, 'at.x', L, e[0], 'ein'); key(id, 'at.z', 0, p[1]); key(id, 'at.z', T('move', 1), p[1]); key(id, 'at.z', L, e[1], 'ein');
    K.ink('p' + i, 'PAUSED', p, { px: 27, col: 'crimson', stand: true, rot: FACE, y: 212 }); K.leave('p' + i, T('cars') - .25 + i * .05, .25); });

  // so the reports move into memory: Redis, or its fork, Valkey
  K.put('rack', 'slate', { x: RK[0], z: RK[1], sc: RS }, { src: X.src('rack'), on: 'front', w: 190, d: 30, y: 344, off: 105.6, text: 'REDIS / VALKEY', px: 15.5, font: 'strong', col: 'inkSoft', lamp: 'tealGlow', lampK: .55, glassK: .05 }, 'Memory: a rack of frosted glass, one slot a car.');
  K.land('rack', T('memory') - .2, { lift: 150, dur: .36 }); key('rack', 'in', 0, 0); key('rack', 'in', T('redis') - .08, 0); key('rack', 'in', T('redis') + .3, 5 / 14, 'linear'); key('rack', 'in', T('valkey') - .08, 5 / 14); key('rack', 'in', T('valkey') + .35, 1, 'linear');
  key('rain', 'swing', T('into', 1) - .1, 0); key('rain', 'swing', T('redis') + .6, 1, 'eio'); key('rack', 'lit', 0, 0); key('rack', 'lit', T('redis') + .3, 0); key('rack', 'lit', T('or') + .5, 1, 'eout');
  // Postgres keeps what has to last, and drops to fourteen percent
  key('rain', 'heap', T('redis') + .5, 1); key('rain', 'heap', T('last') + .3, 0, 'linear');
  key('cpu', 'value', T('drops') - .1, 98); key('cpu', 'value', T('percent') + .1, 14, 'eout');
  return 'Scene 9 as the creator\'s reference (sheet 4 panel 1): one report and its three seconds, the two shelves, the rain swinging over to the rack, 98% → 14%.';
}
