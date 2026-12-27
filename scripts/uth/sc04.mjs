// Scene 4, the-request (ref sheet 2, panel 4): the round rider's phone, the tap, and what leaves it: one card of glass,
// POST /rides, from, rider, each line written as it is said. Then it runs off to join the river of everything else
// sent in that moment. Only the phone, the card and the river.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, V = { yaw: 26, pitch: 32 };
  const close = fit('macro', [[-400, 0, 40], [-400, 370, -40], [-230, 370, -40], [270, 0, -100], [270, 0, 215], [-190, 0, 215]], { ...V, pad: .09 });
  const wide = fit('macro', [[330, 0, -270], [1090, 0, -270], [1090, 0, 270], [330, 0, 270]], { ...V, pad: .04 });   // the river runs past the frame's edges
  K.camera(close, 'Rig 02, the macro (85 mm): the phone and the card that leaves it.');
  K.studio({ blur: .32 });

  K.put('phone', 'phone', { x: -315, z: -20, rot: .28, sc: 2.2 }, { src: X.src('phone'), kind: 'round', id: '4821' }, 'The round rider\'s phone.');
  key('phone', 'press', 0, 0); key('phone', 'press', T('tap') - .05, 0); key('phone', 'press', T('tap') + .32, 1, 'linear'); key('phone', 'card', 0, 0);

  // the card: out of the button, down onto the sheet, large enough to read every line
  const CH = 'POST /rides|from: 52.517, 13.389|rider: 4821', n = CH.replace(/\|/g, '').length, share = (k) => CH.split('|').slice(0, k).join('').length / n;
  K.put('req', 'slate', { x: -315, y: 105, z: 0, sc: .2 }, { src: X.src('ticket'), skin: '{"ceramic":"glass"}', w: 160, d: 100, y: 10.3, text: CH, px: 8, pxs: '11.5|8|8', cols: 'ink|inkSoft|ink', align: 'left', pad: 13, lead: 2.3 }, 'The request: a few hundred bytes.');
  const t0 = T('leaves') - .05;
  K.hidden('req'); key('req', 'at.a', t0, 0); key('req', 'at.a', t0 + .15, 1);
  for (const [ch, a, b] of [['at.x', -315, 40], ['at.z', 0, 60], ['at.sc', .2, 2.5]]) { key('req', ch, 0, a); key('req', ch, t0, a); key('req', ch, t0 + .75, b, 'eout'); }
  key('req', 'at.y', 0, 105); key('req', 'at.y', t0, 105); key('req', 'at.y', t0 + .35, 150, 'eout'); key('req', 'at.y', t0 + .75, 0, 'ein');
  key('req', 'in', 0, 0); key('req', 'in', T('few') - .1, 0); key('req', 'in', T('bytes') + .3, share(1), 'linear');
  key('req', 'in', T('from') - .1, share(1)); key('req', 'in', T('corner') + .45, share(2), 'linear');
  key('req', 'in', T('for') - .1, share(2)); key('req', 'in', T('one') + .35, 1, 'linear');

  // ── a few milliseconds later: the river of everything else sent in that moment ──
  const SPEED = 250, tGo = T('milliseconds') - .1, tJoin = T('arrives') + .1;
  const LANES = [-270, -135, 0, 135, 270];
  LANES.forEach((z, i) => { K.put(`lane${i}`, 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[190, z], [1230, z]]), col: 'inkFaint', lw: 2.2, dash: 12, gap: 12, head: false }, 'A lane of the river.'); key(`lane${i}`, 'draw', 0, 0); key(`lane${i}`, 'draw', tGo, 0); key(`lane${i}`, 'draw', tGo + 1.1, 1, 'linear'); key(`lane${i}`, 'march', 0, 0); key(`lane${i}`, 'march', L, L * SPEED, 'linear'); });
  for (const [id, z, seed] of [['riverA', -202.5, 6], ['riverB', 202.5, 9]]) {
    K.put(id, 'crowd', { x: 710, z }, { src: X.src('card'), n: 14, mode: 'river', print: 'request', w: 1040, d: 270, lanes: 2, seed }, 'Everything else anyone sent in that moment.');
    key(id, 'in', 0, 0); key(id, 'in', tGo + .2, 0); key(id, 'in', tJoin + .6, 1, 'linear'); key(id, 'flow', 0, 0); key(id, 'flow', L, L * SPEED, 'linear');
  }
  K.cam(tGo - .2, close); K.go(tGo - .2, tJoin + .4, wide);
  K.leave('phone', tGo + .25, .45);                     // the camera leaves it behind: nothing of it stays at the frame's edge
  // our card shrinks to the others' size, takes a lane and runs with them
  key('req', 'at.sc', tGo, 2.5); key('req', 'at.sc', tJoin, 1.0, 'eio'); key('req', 'at.x', tGo, 40); key('req', 'at.x', tJoin, 330, 'eio'); key('req', 'at.x', L, 330 + (L - tJoin) * SPEED * .62, 'linear');
  key('req', 'at.z', tGo, 60); key('req', 'at.z', tJoin, 0, 'eio');
  return 'Scene 4 as the creator\'s reference (sheet 2 panel 4): the phone, the card of glass with its three lines, the river of cards.';
}
