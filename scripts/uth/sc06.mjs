// Scene 6, who-are-you (ref sheet 3, panel 2; the seal from sheet 7): the auth gate, a slab of frosted glass with three
// ways in. Two cards that both say rider 4821 wait at it; one carries a token, sealed (sub: 4821, role: rider), the
// other's place for it is empty; the typed number is ruled out on both; the empty one is thrown back, 401; a third with
// a whole seal asks for /driver/accept, passes the glass and is stopped by a padlock, 403. Only the gate, the three
// cards and the two answers stand on the sheet.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 38, pitch: 40 }, S = 2, GS = 1.6, LANE = 228 * GS;
  const GZ = -40, GF = GZ + 125 * GS, GB = GZ - 125 * GS, GH = 50 * GS, HW = 80 * S + 8, HD = 50 * S + 8;
  const Z0 = GF + 46 + HD, ZC = GB - 104 - HD;                          // where cards wait; where the third one stops, clear of the gate
  const gate = [[-330 * GS, 0, GB], [330 * GS, 0, GB], [-330 * GS, 0, GF], [330 * GS, 0, GF], [-330 * GS, GH, GB], [330 * GS, GH, GB]];
  const two = fit('macro', [...gate, [-LANE - HW, 0, Z0 + HD], [LANE, 0, Z0 + HD + 40]], { ...V, pad: .09 });
  const seal = fit('macro', [[-LANE - HW, 0, Z0 - HD], [-LANE + HW, 0, Z0 - HD], [-LANE - HW, 0, Z0 + HD], [-LANE + HW, 0, Z0 + HD]], { ...V, pad: .16 });
  const all = fit('macro', [...gate, [-LANE - HW, 0, Z0 + HD + 110], [-150, 0, Z0 + HD + 222], [150, 0, Z0 + HD + 222], [LANE + HW, 0, Z0 + HD], [LANE - HW, 0, ZC - HD - 105], [LANE + HW, 0, ZC - HD - 105], [LANE, GH + 240, GZ]], { ...V, pad: .05 });
  K.camera(two, 'Rig 02, the macro (85 mm), at the reference panel\'s angle: the gate and the cards waiting at it.');
  K.studio({ blur: .3 });

  K.put('gate', 'slate', { x: 0, z: GZ, sc: GS }, { src: X.src('gate'), w: 330, d: 60, y: 50.4, dx: -120, dz: 20, text: 'AUTH_GATE', px: 31, font: 'strong', col: 'inkSoft', lamp: 'tealGlow', lampK: .22 }, 'The auth gate: a slab of frosted glass across the way, three ways in.');
  key('gate', 'lit', 0, 0);

  // ── two cards, both saying rider 4821 ──
  const card = (id, x, text, o = {}) => K.put(id, 'slate', { x, z: Z0, sc: S }, { src: X.src('ticket'), w: 160, d: 100, y: 10.3, text, px: 7, pxs: '7.6|7', cols: 'inkSoft|ink', align: 'left', pad: 11, lead: 2.3, sl: 1, ss: 78, sx: 40, sz: 3, ...o }, o.about);
  card('a', -LANE, 'POST /rides|rider: 4821', { seal: 'sub: 4821|role: rider', about: 'The round rider\'s request: it carries a token.' });
  card('b', 0, 'POST /rides|rider: 4821', { ghost: true, about: 'Another request with the same number typed on it: no token.' });
  const tIn = T('message') - .25;
  for (const [id, dt] of [['a', 0], ['b', .16]]) {
    K.hidden(id); key(id, 'at.a', tIn + dt, 0); key(id, 'at.a', tIn + dt + .18, 1);
    key(id, 'at.z', 0, Z0 + 330); key(id, 'at.z', tIn + dt, Z0 + 330); key(id, 'at.z', tIn + dt + .55, Z0, 'expo');
    for (const ch of ['seal', 'lit', 'strike', 'drop', 'alt']) key(id, ch, 0, 0);
  }
  // anyone can type a number: the second card's is typed as it is said
  const half = 'POST /rides'.length / 'POST /ridesrider: 4821'.length;
  key('b', 'in', 0, half); key('b', 'in', T('anyone') - .05, half); key('b', 'in', T('number') + .3, 1, 'linear');

  // ── the token: your number and your role, sealed ──
  K.cam(T('so') - .35, two); K.go(T('so') - .35, T('signed') + .5, seal);
  key('a', 'seal', T('token') - .12, 0); key('a', 'seal', T('token') + .28, 1, 'linear');
  key('a', 'lit', T('sealed') - .05, 0); key('a', 'lit', T('sealed') + .4, 1, 'eout');
  K.cam(T('from') - .45, seal); K.go(T('from') - .45, T('here') + .55, all);
  key('b', 'seal', T('here') + .3, 0); key('b', 'seal', T('here') + .35, 1);         // the other's place for a token: empty
  // from here on only the sealed number counts: the typed line is ruled out and falls away; what the seal says is the request's name now
  for (const id of ['a', 'b']) { key(id, 'strike', T('only', 1) - .1, 0); key(id, 'strike', T('only', 1) + .4, 1, 'linear'); key(id, 'drop', T('counts') + .3, 0); key(id, 'drop', T('counts') + .7, 1, 'linear'); }
  K.ink('sub', 'sub: 4821', [-LANE, Z0 + HD + 46], { px: 24, col: 'teal' }); K.ramp('sub', 'in', T('sealed', 1) - .1, .45, 0, 1, 'linear');
  K.ink('role', 'role: rider', [-LANE, Z0 + HD + 92], { px: 19, col: 'inkSoft' }); K.ramp('role', 'in', T('sealed', 1) + .2, .45, 0, 1, 'linear');

  // ── no token: 401 ──
  const push = T('no') - .1, hit = T('four-oh-one') - .12, ZB = Z0 + 66;
  key('b', 'at.z', push, Z0); key('b', 'at.z', push + .5, GF + HD - 22, 'eio'); key('b', 'at.z', hit, GF + HD - 22); key('b', 'at.z', hit + .42, ZB, 'expo');
  key('b', 'at.rot', 0, 0); key('b', 'at.rot', hit, 0); key('b', 'at.rot', hit + .42, -.13, 'expo');
  key('b', 'at.y', 0, 0); key('b', 'at.y', hit, 0); key('b', 'at.y', hit + .16, 42, 'eout'); key('b', 'at.y', hit + .42, 0, 'ein');
  K.ink('e401', '401_UNAUTHORIZED', [0, ZB + HD + 56], { px: 24, col: 'crimson' }); K.ramp('e401', 'in', hit + .1, .45, 0, 1, 'linear');

  // ── a whole seal, the wrong role: 403 ──
  card('c', LANE, 'POST|/driver/accept', { seal: 'sub: 4821|role: rider', pxs: '7|6.4', cols: 'inkSoft|ink', alt: 'POST|/driver/accept', sl: 9, about: 'A rider with a whole seal asks to accept trips as a driver.' });
  const tc = T('rider', 1) - .2, go = T('asks') - .1, there = T('driver') + .35, no = T('four-oh-three') - .15;
  K.hidden('c'); key('c', 'at.a', tc, 0); key('c', 'at.a', tc + .18, 1); key('c', 'seal', 0, 1); key('c', 'lit', 0, 1); key('c', 'alt', 0, 0);
  key('c', 'at.z', 0, Z0 + 330); key('c', 'at.z', tc, Z0 + 330); key('c', 'at.z', tc + .55, Z0, 'expo'); key('c', 'at.z', go, Z0); key('c', 'at.z', there, ZC, 'eio');
  // the gate knows who it is: its lights come on as the card passes
  key('gate', 'lit', go + .3, 0); key('gate', 'lit', go + .8, 1, 'eout'); key('gate', 'lit', there + .1, 1); key('gate', 'lit', there + .7, 0, 'eio');
  K.prop('lock', 'padlock', { x: LANE, y: GH, z: GZ, rot: .3, sc: 2.4 }, { about: 'The padlock: this seal may not do that.' }); K.land('lock', no, { lift: 170, dur: .4 });
  key('c', 'alt', no + .3, 0); key('c', 'alt', no + .32, 1);
  K.ink('e403', '403_FORBIDDEN', [LANE, ZC - HD - 88], { px: 24, col: 'crimson' }); K.ramp('e403', 'in', no + .35, .45, 0, 1, 'linear');

  // ── the two questions, named ──
  K.ink('authn', 'authentication', [0, ZB + HD + 102], { px: 19, col: 'inkSoft' }); K.ramp('authn', 'in', T('authentication') - .05, .6, 0, 1, 'linear');
  K.ink('authz', 'authorization', [LANE, ZC - HD - 42], { px: 19, col: 'inkSoft' }); K.ramp('authz', 'in', T('authorization') - .05, .6, 0, 1, 'linear');
  return 'Scene 6 as the creator\'s reference (sheet 3 panel 2): the gate of glass, the sealed card, the empty one and 401, the padlock and 403.';
}
