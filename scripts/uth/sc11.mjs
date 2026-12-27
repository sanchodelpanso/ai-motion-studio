// Scene 11, everyone-reads (ref sheet 4, panel 3; the blackout from sheet 8): one slot of the light store, close:
// a slab of frosted glass, its chip reading 714 · FREE. The plug is pulled: the lights go, the chip is blank. A ring
// of three seconds fills, reports rain back in as points of light, and the chip reads again. Then a crowd of requests
// comes to it from every side at once and leaves again; the slot has not changed. Two of them stay, a round one and a
// square one, each with the same copy.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 30, pitch: 34 }, S = 1.5, TOP = 100 * S;
  const P = (sx, sd) => [sx * .866 + sd * .5, -sx * .5 + sd * .866];          // a place on the floor from where it sits in the frame (right, toward the viewer)
  const RING = P(0, 500), R1 = P(-400, 548), R2 = P(400, 548), C1 = P(-400, 334), C2 = P(400, 334);
  const slab = [[-285, 0, -232], [285, 0, -232], [-285, 0, 232], [285, 0, 232], [-285, TOP + 30, -232], [285, TOP + 30, -232]];
  const close = fit('macro', [...slab, [RING[0] - 135, 0, RING[1] + 100], [RING[0] + 135, 0, RING[1] + 100]], { ...V, pad: .09 });
  const wide = fit('macro', [[P(-1010, 0)[0], 0, P(-1010, 0)[1]], [P(1010, 0)[0], 0, P(1010, 0)[1]], [P(0, -640)[0], 0, P(0, -640)[1]], [P(0, 700)[0], 0, P(0, 700)[1]]], { ...V, pad: .0 });
  const two = fit('macro', [...slab, [R1[0] - 110, 0, R1[1] + 90], [R2[0] + 110, 0, R2[1] + 90], [C1[0] - 180, 0, C1[1]], [C2[0] + 180, 0, C2[1]]], { ...V, pad: .08 });
  const near = fit('macro', slab, { ...V, pad: .13 });                                   // a slow push while nothing else moves
  K.camera(close, 'Rig 02, the macro (85 mm): one slot, close; out for the crowd; in again for the two that stay.');
  K.studio({ blur: .2 });

  // ── one slot of the light store ──
  K.put('slab', 'slate', { x: 0, z: 0, sc: S }, { src: X.src('rslab'), w: 300, d: 40, y: 100.3, dz: 118, text: 'REDIS / VALKEY', px: 15, font: 'strong', col: 'inkSoft', lamp: 'tealGlow', lampK: .2, glassK: 1 }, 'Memory: a slab of frosted glass.');
  key('slab', 'lit', 0, 1); key('slab', 'dim', 0, 0);
  K.put('chip', 'slate', { x: 0, y: TOP, z: -18, sc: S }, { src: X.src('chip'), w: 240, d: 84, y: 22.3, text: '714 · FREE', px: 23, col: 'ink', lamp: 'tealGlow', lampK: .7, glassK: 1 }, 'One slot: car 714 is free.');
  key('chip', 'lit', 0, 1); key('chip', 'in', 0, 1); key('chip', 'dim', 0, 0);

  // ── pull the plug: every report is gone ──
  const cut = T('plug') + .05, back = T('whole') - .15;
  key('studio', 'dark', cut, 0); key('studio', 'dark', cut + .25, 1, 'linear'); key('studio', 'dark', back + .3, 1); key('studio', 'dark', back + .8, 0, 'eio');
  for (const id of ['slab', 'chip']) { key(id, 'lit', cut, 1); key(id, 'lit', cut + .2, 0, 'linear'); key(id, 'dim', cut, 0); key(id, 'dim', cut + .25, 1, 'linear'); key(id, 'dim', back, 1); key(id, 'dim', back + .4, 0, 'linear'); key(id, 'lit', back, 0); key(id, 'lit', back + .4, 1, 'eout'); }
  key('chip', 'in', T('gone') - .25, 1); key('chip', 'in', T('gone') + .05, 0, 'linear');

  // ── three seconds later every car has reported again ──
  K.put('ring', 'ring', { x: RING[0], z: RING[1] }, { text: '3 s', r: 92, px: 34, col: 'teal' }, 'Three seconds.');
  K.hidden('ring'); key('ring', 'at.a', T('three') - .25, 0); key('ring', 'at.a', T('three') - .05, 1); key('ring', 'glow', 0, 1); key('ring', 'run', 0, 0); key('ring', 'run', T('three') - .05, 0); key('ring', 'run', T('three') + 2.95, 1, 'linear');
  K.leave('ring', back + .25, .35);
  K.put('rain', 'rain', { x: 0, z: 0 }, { n: 150, w: 500, d: 400, h: 520, top: TOP + 6, size: 6, col: 'tealGlow', glow: 1.7, seed: 5 }, 'Every car reports again: points of light.');
  key('rain', 'in', 0, 0); key('rain', 'in', T('every', 1) - .2, 0); key('rain', 'in', T('reported') + .2, 1, 'linear'); key('rain', 'in', back + .1, 1); key('rain', 'in', back + .8, .3, 'linear'); key('rain', 'in', T('reading') - .2, .3); key('rain', 'in', T('away') + .2, 0, 'linear');   // reports keep coming: forgetting costs nothing key('rain', 'fall', 0, 0); key('rain', 'fall', L, L * 620, 'linear'); key('rain', 'swing', 0, 0); key('rain', 'heap', 0, 0);
  key('chip', 'in', back - .1, 0); key('chip', 'in', back + .4, 1, 'linear');

  // ── a thousand riders ask about the same car in the same instant ──
  const tIn = T('thousand') - .25, tOut = T('told') - .1;
  K.go(back + .9, tIn - .1, near, 'linear'); K.go(tIn - .1, T('riders') + .8, wide);
  K.put('crowd', 'crowd', { x: 0, z: 0 }, { src: X.src('card'), n: 54, mode: 'radial', print: 'request', r0: 640, r1: 1750, band: 520, sc: 1.25, seed: 6 }, 'A thousand requests, from every side at once.');
  key('crowd', 'in', 0, 0); key('crowd', 'in', tIn, 0); key('crowd', 'in', T('ask') + .7, 1, 'linear'); key('crowd', 'out', 0, 0); key('crowd', 'out', tOut, 0); key('crowd', 'out', T('thing') + .8, 1, 'linear');
  // two of them: a round one and a square one
  for (const [id, name, at, from] of [['round', 'token_round', R1, P(-1250, 900)], ['square', 'token_square', R2, P(1250, 900)]]) {
    K.prop(id, name, { x: from[0], z: from[1], sc: 2.5 }, { about: id === 'round' ? 'Rider 4821\'s request.' : 'Rider 7103\'s request.' });
    K.hidden(id); key(id, 'at.a', tIn + .1, 0); key(id, 'at.a', tIn + .3, 1); key(id, 'at.x', 0, from[0]); key(id, 'at.x', tIn + .1, from[0]); key(id, 'at.x', tIn + 1.7, at[0], 'eio'); key(id, 'at.z', 0, from[1]); key(id, 'at.z', tIn + .1, from[1]); key(id, 'at.z', tIn + 1.7, at[1], 'eio');
  }
  // every one of them is told the same thing: each of the two holds its own copy
  [['c1', C1, T('seven-fourteen') - .1], ['c2', C2, T('seven-fourteen') + .25]].forEach(([id, at, t]) => {
    K.put(id, 'slate', { x: 0, y: TOP, z: -18, sc: S }, { src: X.src('chip'), w: 240, d: 84, y: 22.3, text: '714 · FREE', px: 23, col: 'ink', lamp: 'tealGlow', lampK: .7, glassK: 1 }, 'A copy of what the slot says.');
    K.hidden(id); key(id, 'lit', 0, 1); key(id, 'at.a', t, 0); key(id, 'at.a', t + .12, 1);
    for (const [ch, a, b] of [['at.x', 0, at[0]], ['at.y', TOP, 0], ['at.z', -18, at[1]], ['at.sc', S, 1.05]]) { key(id, ch, 0, a); key(id, ch, t, a); key(id, ch, t + .6, b, 'eio'); }
  });
  // the crowd is gone; the two stay
  K.go(T('free') + .1, T('before') + .9, two);
  return 'Scene 11 as the creator\'s reference (sheet 4 panel 3): one slot, the blackout and the three seconds, the crowd from every side, two copies left.';
}
