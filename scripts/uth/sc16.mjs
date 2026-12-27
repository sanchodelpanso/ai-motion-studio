// Scene 16, smaller-gap (ref sheet 5, panel 4): the macro rig, one fix at a time, each alone in the frame. First the
// strip: a second READ just before WRITE; the gap is a sliver, and one small card still slips through it. Then the
// slot of glass: SET lock:714 9042 NX → OK, and the same from the other worker → (nil). Its standby beside it, the
// copy a moment late; the first goes dark, the standby wakes without the lock and answers SET lock:714 9043 NX → OK.
// Last the camera travels on to the heavy block at the far end: Postgres.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 30, pitch: 35 }, A = -3200, BS = 1.9, C = 3400;
  const P = (sx, sd) => [sx * .866 + sd * .5, -sx * .5 + sd * .866];           // a place on the floor from where it sits in the frame (right, toward the viewer)
  const PRI = P(-450, 30), STB = P(560, -190), S1 = 1.8, S2 = 1.6;
  const row = fit('macro', [[A - 1200, 0, -100], [A + 1200, 0, -100], [A - 1200, 0, 100], [A + 1200, 0, 100], [A + 375, 0, -330], [A + 375, 0, 330]], { ...V, pad: .05 });
  const R9 = P(-830, 450), Q9 = P(-120, 570), Q9b = P(640, 330), NAME = P(-480, 490);
  const store = fit('macro', [[PRI[0] - 342, 0, PRI[1] + 279], [PRI[0] - 342, 180, PRI[1] - 279], [STB[0] + 304, 160, STB[1] - 248], [STB[0] + 304, 0, STB[1] + 248], [R9[0] - 110, 0, R9[1] + 110], [Q9b[0] + 110, 0, Q9b[1] + 110], [Q9[0], 0, Q9[1] + 130]], { ...V, pad: .06 });
  const one = fit('macro', [[PRI[0] - 342, 0, PRI[1] + 279], [PRI[0] - 342, 180, PRI[1] - 279], [PRI[0] + 342, 180, PRI[1] - 279], [PRI[0] + 342, 0, PRI[1] + 279], [R9[0] - 110, 0, R9[1] + 110], [Q9[0] + 110, 0, Q9[1] + 110], [Q9[0], 0, Q9[1] + 130]], { ...V, pad: .08 });
  const table = fit('macro', [[C - 520, 0, 380], [C + 520, 0, 380], [C - 520, 420, -380], [C + 520, 420, -380]], { ...V, pad: .16 });
  K.camera(row, 'Rig 02, the macro (85 mm) at the reference panel\'s angle: the strip; the slot and its standby; then on to the heavy table.');
  K.studio({ blur: .2 });

  // ── look again, just before writing: the gap gets thinner; it is still there ──
  const plate = (id, x, text, about) => K.put(id, 'slate', { x, z: 0, sc: BS }, { src: X.src('bar'), w: 380, d: 76, y: 14.3, text, px: 33, col: 'ink' }, about);
  plate('r1', A - 830, 'READ', 'Read: 714 is free.');
  K.put('wide', 'slate', { x: A, z: 0, sc: BS }, { src: X.src('bar'), skin: '{"ceramic":"crimson"}', w: 380, d: 76, y: 14.3, text: '3 ms', px: 35, col: '#FFF1EC', emit: 1.25 }, 'The gap, as it was.');
  K.put('w', 'slate', { x: A + 800, y: 1, z: 0 }, { w: 760, d: 162, frame: 'inkFaint', text: 'WRITE', px: 62, col: 'inkFaint' }, 'The write, not yet made.');
  const again = T('look') - .1;
  K.leave('wide', again, .22); plate('r2', A - 50, 'READ', 'Read again, just before writing.'); K.land('r2', again + .05, { lift: 90, dur: .34 });
  K.prop('sliver', 'rail', { x: A + 375, z: 0, rot: Math.PI / 2, sc: .25 }, { about: 'What is left of the gap: a sliver.' }); K.land('sliver', T('gap') - .2, { lift: 60, dur: .3 });
  K.prop('thin', 'token_square', { x: A + 375, y: 15, z: -330, sc: 1 }, { about: 'One request still slips through.' });
  K.put('trail', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[A + 375, -330], [A + 375, 330]]), col: 'inkSoft', lw: 4, dash: 16, gap: 12, head: false }, 'Its way through the gap.');
  const slip = T('still') - .25;
  K.hidden('thin'); key('thin', 'at.a', slip, 0); key('thin', 'at.a', slip + .12, 1); key('thin', 'at.z', 0, -330); key('thin', 'at.z', slip, -330); key('thin', 'at.z', slip + .95, 330, 'linear');
  key('trail', 'draw', 0, 0); key('trail', 'draw', slip, 0); key('trail', 'draw', slip + .95, 1, 'linear'); key('trail', 'march', 0, 0);

  // ── lock the car in Redis, in one step: set it only if nobody has ──
  const t1 = T('second') - .5;
  K.go(t1, t1 + 1.3, one);
  const LK = { lamp: 'tealGlow', lampK: .22, w: 344, d: 270, y: 100.3, dz: 16, align: 'left', pad: 14, lead: 1.6 };
  K.put('pri', 'slate', { x: PRI[0], z: PRI[1], sc: S1 }, { src: X.src('rslab'), ...LK, text: 'SET lock:714|9042 NX ^→ OK| |SET lock:714|9043 NX ^→ (nil)', px: 27, pxs: '27|27|8|27|27', cols: 'ink|teal|ink|ink|crimson' }, 'Redis: the slot where the car is locked.');
  key('pri', 'lit', 0, 1); key('pri', 'dim', 0, 0);
  const n = 52, step = (t, k, d = .3) => { key('pri', 'in', t, X.valueAt('pri', 'in', t) ?? 0); key('pri', 'in', t + d, k / n, 'linear'); };
  key('pri', 'in', 0, 0); step(T('set') - .1, 20, T('nobody') + .2 - T('set') + .1); step(T('has'), 24); step(T('that') - .1, 45, T('works') + .2 - T('that') + .1); step(T('works') + .35, 52);
  K.ink('name', 'REDIS', NAME, { px: 50, face: 'strong', col: 'inkSoft' }); K.ramp('name', 'in', T('redis') - .05, .4, 0, 1, 'linear');
  const token = (id, model, text, col, at, about) => K.put(id, 'slate', { x: at[0], z: at[1], sc: 2.7 }, { src: X.src(model), w: 70, d: 30, y: 18.3, text, px: 15, col }, about);
  token('t42', 'token_round', '9042', '#F4F2EC', R9, 'The round rider\'s job, 9042.'); K.land('t42', T('lock') - .15, { lift: 80, dur: .34 });
  token('t43', 'token_square', '9043', '#F1EFE8', Q9, 'The square rider\'s job, 9043.'); K.land('t43', T('one') - .15, { lift: 80, dur: .34 });
  const nudge = (id, t) => { key(id, 'at.y', t - .02, 0); key(id, 'at.y', t + .12, 34, 'eout'); key(id, 'at.y', t + .32, 0, 'ein'); };
  nudge('t42', T('set') - .1); nudge('t43', T('that') - .1);

  // ── but Redis copies itself to its standby a moment late ──
  K.go(T('but') - .45, T('but') + .75, store);
  K.put('stb', 'slate', { x: STB[0], z: STB[1], sc: S2 }, { src: X.src('rslab'), ...LK, text: 'STANDBY| |SET lock:714|9043 NX ^→ OK', px: 27, pxs: '24|8|27|27', cols: 'inkSoft|ink|ink|teal', lead: 1.7 }, 'Its standby: a copy, a moment behind.');
  K.land('stb', T('copies') - .2, { lift: 120, dur: .38 }); key('stb', 'lit', 0, 0); key('stb', 'dim', 0, 0); key('stb', 'in', 0, 0); key('stb', 'in', T('standby') - .1, 0); key('stb', 'in', T('standby') + .35, 7 / 32, 'linear');
  const mid = (k) => [PRI[0] + (STB[0] - PRI[0]) * k, PRI[1] + (STB[1] - PRI[1]) * k], from = mid(.4), to = mid(.645), at = (k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
  K.put('copy', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([from, to]), col: 'inkSoft', lw: 5, dash: 20, gap: 14 }, 'The copy on its way.');
  key('copy', 'draw', 0, 0); key('copy', 'draw', T('copies') + .1, 0); key('copy', 'draw', T('itself') + .4, 1, 'linear'); key('copy', 'march', 0, 0); key('copy', 'march', L, L * 30, 'linear');
  K.put('lk', 'slate', { x: from[0], y: 2, z: from[1], sc: .85 }, { src: X.src('chip'), w: 240, d: 84, y: 22.3, text: 'lock:714', px: 26, col: 'ink' }, 'The lock, not yet copied.');
  const c0 = T('itself') + .2, dies = T('dies') - .05;
  K.hidden('lk'); key('lk', 'at.a', c0, 0); key('lk', 'at.a', c0 + .15, 1); for (const [ch, i] of [['at.x', 0], ['at.z', 1]]) { key('lk', ch, 0, at(.1)[i]); key('lk', ch, c0, at(.1)[i]); key('lk', ch, dies + .3, at(.6)[i], 'linear'); }
  // if it dies in that moment
  key('pri', 'lit', dies, 1); key('pri', 'lit', dies + .2, 0, 'linear'); key('pri', 'dim', dies, 0); key('pri', 'dim', dies + .3, 1, 'linear');
  K.leave('lk', dies + .1, .35); K.leave('copy', dies + .1, .35);
  // the standby wakes up without the lock, and hands it out again
  key('stb', 'lit', T('wakes') - .1, 0); key('stb', 'lit', T('wakes') + .35, 1, 'eout');
  const h = T('and') - .15;
  for (const [ch, i] of [['at.x', 0], ['at.z', 1]]) { key('t43', ch, 0, Q9[i]); key('t43', ch, h, Q9[i]); key('t43', ch, h + .6, Q9b[i], 'eio'); }
  key('stb', 'in', T('hands'), 7 / 32); key('stb', 'in', T('out') + .1, 28 / 32, 'linear'); key('stb', 'in', T('again', 1) - .05, 28 / 32); key('stb', 'in', T('again', 1) + .25, 1, 'linear');

  // ── the final answer has to come from something that cannot forget it ──
  const t2 = T('final') - .45;
  K.go(t2, t2 + 1.5, table);
  K.put('pg', 'slate', { x: C, z: 0, sc: 1.5 }, { src: X.src('pgblock'), w: 560, d: 380, y: 270.3, text: 'POSTGRES', px: 46, font: 'strong', col: 'inkSoft' }, 'The heavy table: Postgres.');
  return 'Scene 16 as the creator\'s reference (sheet 5 panel 4): the sliver of a gap, SET … NX → OK and → (nil), the standby that wakes without the lock, on to Postgres.';
}
