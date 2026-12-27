// Scene 14, double-tap (ref sheet 5, panel 2): the macro rig. Another rider's phone turns its ring; one request
// already lies on the glass rail. They tap again: a second, identical request. Close on the two: the phone stamps a
// key on the ride, Idempotency-Key: b20d, and the second tap carries the same key. The server has seen that key
// (b20d → 9042): the two slide together and become one, in the middle of the frame. Then, further on: the round rider
// and its line to car 714; the square rider lands beside it, its own line reaching for the same car.
import { kit, fit } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 30, pitch: 35 }, FACE = rad(30), S = 3.4, TOP = 91, Z0 = 80;
  const A = [330, Z0], B = [-330, Z0], PHX = -1000, G = [1750, -1650];
  const P = (sx, sd) => [G[0] + sx * .866 + sd * .5, G[1] - sx * .5 + sd * .866];      // a place in the last view, from where it sits in the frame
  const a = fit('macro', [[PHX - 150, 0, 60], [PHX, 520, -40], [A[0] + 300, TOP, Z0 - 190], [A[0] + 300, TOP, Z0 + 190], [B[0] - 290, TOP, Z0 + 190]], { ...V, pad: .08 });
  const b = fit('macro', [[B[0] - 290, TOP, Z0 + 190], [A[0] + 290, TOP, Z0 + 190], [B[0] - 290, TOP, Z0 - 190], [A[0] + 290, TOP, Z0 - 190], [-420, 0, -560], [420, 130, -560]], { ...V, pad: .075 });
  const RND = P(-560, 120), SQ = P(-380, -250), CAR = P(400, -40), HEADING = rad(142), DOOR = [CAR[0] + 86, CAR[1] + 236];
  const c = fit('macro', [[RND[0] - 150, 0, RND[1] + 130], [SQ[0] - 130, 0, SQ[1] - 150], [CAR[0] + 330, 0, CAR[1] - 150], [CAR[0] + 190, 330, CAR[1] - 240], [CAR[0] - 190, 0, CAR[1] + 340], [CAR[0] + 150, 0, CAR[1] + 330]], { ...V, pad: .09 });
  K.camera(a, 'Rig 02, the macro (85 mm) at the reference panel\'s angle: the phone and its requests; the two cards; then the two riders and one car.');
  K.studio({ blur: .22 });

  // ── people don't trust a spinner: they tap again ──
  K.prop('rail', 'bar', { x: 0, z: Z0, sc: 6.5 }, { skin: '{"ceramic":"clear_glass"}', shadow: 'no', about: 'The way in: a rail of frosted glass.' });
  K.put('phone', 'phone', { x: PHX, z: 20, rot: FACE, sc: 3.2 }, { src: X.src('phone'), kind: 'plain', id: '2096' }, 'Another rider\'s phone, turning its ring.');
  key('phone', 'card', 0, 0); key('phone', 'spin', 0, 1); key('phone', 'job', 0, 0); key('phone', 'press', 0, 0); key('phone', 'press', T('tap'), 0); key('phone', 'press', T('tap') + .42, 1, 'linear');
  const card = (id, about) => K.put(id, 'slate', { x: PHX + 330, y: TOP, z: Z0, sc: S }, { src: X.src('ticket'), w: 160, d: 100, y: 10.3, text: 'REQUEST|POST /rides|Idempotency-Key: b20d', px: 8.4, pxs: '7|9.4|8.4', cols: 'inkSoft|ink|teal', align: 'left', pad: 11, lead: 2.1, ml: 2 }, about);
  const SHOWN = 18 / 39;
  card('c1', 'The ride, as it was first sent.'); card('c2', 'The second tap: the same ride again.');
  key('c1', 'at.x', 0, PHX + 520); key('c1', 'at.x', 1.5, A[0], 'linear'); key('c1', 'in', 0, SHOWN); key('c1', 'mark', 0, 0);
  const t2 = T('again') - .15;
  K.hidden('c2'); key('c2', 'at.a', t2, 0); key('c2', 'at.a', t2 + .12, 1); key('c2', 'at.x', 0, PHX + 330); key('c2', 'at.x', t2, PHX + 330); key('c2', 'at.x', t2 + .75, B[0], 'linear'); key('c2', 'in', 0, SHOWN); key('c2', 'mark', 0, 0);

  // ── the phone stamps a key on the ride; a second tap carries the same key ──
  K.go(T('so') - .35, T('before') + .75, b); K.leave('phone', T('so') - .2, .4);     // the phone is not in the next view: no corner of it left at the frame's edge
  key('c1', 'in', T('stamps') - .05, SHOWN); key('c1', 'in', T('key') + .35, 1, 'linear');
  key('c2', 'in', T('same') - .1, SHOWN); key('c2', 'in', T('key', 1) + .3, 1, 'linear');
  // the server has seen that key
  K.put('seen', 'slate', { x: 0, z: -470, sc: 4.2 }, { src: X.src('plaque'), skin: '{"ceramic":"stone"}', w: 184, d: 104, y: 30.3, text: 'b20d → 9042', px: 17.5, col: 'ink', ml: 0 }, 'What the server keeps: the key, and the job it made.');
  K.land('seen', T('server') - .2, { lift: 110, dur: .38 }); key('seen', 'in', 0, 0); key('seen', 'in', T('server'), 0); key('seen', 'in', T('seen') + .3, 1, 'linear');
  for (const id of ['seen', 'c1', 'c2']) { key(id, 'mark', T('key', 2) - .1, 0); key(id, 'mark', T('key', 2) - .08, 1); }
  // same ride, no second car: the two become one
  const m = T('same', 1) - .15;
  for (const [id, x] of [['c1', A[0]], ['c2', B[0]]]) { key(id, 'at.x', m, x); key(id, 'at.x', m + .5, 0, 'expo'); }
  key('c2', 'at.y', 0, TOP); key('c2', 'at.y', m, TOP); key('c2', 'at.y', m + .25, TOP + 46, 'eout'); key('c2', 'at.y', m + .5, TOP + 4, 'ein'); K.leave('c2', m + .46, .12);

  // ── that stops one rider from booking two cars; it does nothing about two riders booking one ──
  const t3 = T('that', 1) - .55;
  K.go(t3, t3 + 1.25, c);
  K.put('car', 'taxi', { x: CAR[0], z: CAR[1], rot: HEADING, sc: 2.4 }, { src: X.src('taxi'), text: '714', tone: .86 }, 'Car 714.'); key('car', 'lamp', 0, .5); key('car', 'lock', 0, 0); key('car', 'lock2', 0, 0);
  K.prop('round', 'token_round', { x: RND[0], z: RND[1], sc: 3.6 }, { about: 'Rider 4821 (round, teal): one ride, however often they tap.' });
  K.prop('square', 'token_square', { x: SQ[0], z: SQ[1], sc: 3.4 }, { about: 'Rider 7103 (square, dark): another rider, another key.' });
  const mid = (p, q, k, off) => [p[0] + (q[0] - p[0]) * k + off[0], p[1] + (q[1] - p[1]) * k + off[1]];
  K.put('l1', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[RND[0] + 150, RND[1] + 20], mid(RND, DOOR, .45, [40, 170]), mid(RND, DOOR, .82, [-30, 110]), DOOR]), col: 'teal', lw: 8, dash: 34, gap: 24 }, 'Rider 4821\'s ride, to car 714.');
  K.put('l2', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[SQ[0] + 140, SQ[1]], mid(SQ, DOOR, .4, [150, 30]), mid(SQ, DOOR, .8, [-150, 20]), [DOOR[0] - 26, DOOR[1] - 6]]), col: 'ink', lw: 8, dash: 34, gap: 24 }, 'Rider 7103\'s ride, reaching for the same car.');
  const r1 = T('one') - .15, r2 = T('riders') - .1;
  for (const [id, t0, t1] of [['l1', r1, T('booking') + .15], ['l2', r2, T('one', 1) + .2]]) { key(id, 'draw', 0, 0); key(id, 'draw', t0, 0); key(id, 'draw', t1, 1, 'linear'); key(id, 'march', 0, 0); key(id, 'march', t0, 0); key(id, 'march', L, (L - t0) * 60, 'linear'); }
  key('car', 'lock', T('booking') + .1, 0); key('car', 'lock', T('booking') + .45, 1, 'linear');
  K.land('square', T('two', 1) - .2, { lift: 90, dur: .36 });
  key('car', 'lock2', T('one', 1) + .15, 0); key('car', 'lock2', L - .05, 1, 'linear');
  return 'Scene 14 as the creator\'s reference (sheet 5 panel 2): the second tap, the same key on both cards, the two become one; then two riders and one car.';
}
