// Scene 12, four-errands (ref sheet 4, panel 4; the spinners from sheet 9): first the strip alone: four errands in a
// row (lock the car, hold €18.50 on a card, tell the driver, update the prices), the round request going past each
// one, a rule under them: 400 ms. Then the hall behind it: requests stream in at the near end, cross it and leave at
// the far one: 3,000 a second in, 1,200 inside. The bank slows: the card's errand turns crimson, 3.8 s; the same
// stream keeps coming in, nothing leaves, the hall fills to the walls: 12,000. Last the corner: two phones turning a
// ring, free cars passing. The flow runs along −z (from the lower left of the frame away to the upper right).
import { kit, fit, stood } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(40), Q = Math.PI / 2, HS = 1.8, HX = 594, HZ = 864, WALL = 234, FLOOR = 22;
  const TZ = [2500, 2100, 1700, 1300], TX = -175, LANE = 40, RULE = 265, C = 6400, TS = 2.5;
  const close = fit('hero', [[TX - 60, 0, 2680], [TX - 60, 300, 1180], [TX, 0, 1120], [540, 0, 2660], [540, 0, 1140]], { pad: .065 });
  const wide = fit('hero', [[LANE, 0, 2920], [-1010, 0, 2560], [-1010, 0, 1240], [-HX, WALL, -HZ], [HX, WALL, -HZ], [HX, 0, HZ], [-HX, 0, HZ], [1270, 0, 950], [1270, 360, 450], [560, 0, 2600], [LANE, 0, -1560]], { pad: .04 });
  const corner = fit('hero', [[C - 485, 0, -40], [C - 455, 215, -62], [C, 0, 60], [C - 64, 232, -340], [C + 370, 0, -40], [C + 370, 150, -300], [C - 135, 300, -135], [C + 240, 0, 330]], { pad: .05 });
  K.camera(close, 'Rig 01, the hero 3/4 (50 mm): the strip alone; out to the hall; then across to the corner.');
  K.studio({ rain: true });

  // ── the strip: four errands in a row ──
  const tiles = [['lock', 'CAR 714', 'lock'], ['card', '€18.50', 'hold'], ['steer', 'DRIVER', 'tell'], ['tag', 'PRICES', 'update']];
  tiles.forEach(([icon, text, word], i) => {
    const id = 'e' + i;
    K.put(id, 'slate', { x: TX, z: TZ[i], rot: rad(58), sc: TS }, { src: X.src('tile'), on: 'front', w: 104, d: 104, y: 7, off: 7.4, icon, is: 52, iw: 1.5, icol: 'ink', text, px: 10.5, col: 'inkSoft', altcol: 'crimson', pad: 4, lead: 1.5 }, ['Lock in a car.', 'Hold €18.50 on a card.', 'Tell the driver.', 'Update the prices.'][i]);
    K.land(id, T('errands') - .3 + i * .13, { lift: 130, dur: .4 }); key(id, 'alt', 0, 0);          // four errands: blank tiles; each is named in turn
    key(id, 'in', 0, 0); key(id, 'in', T(word) - .1, 0); key(id, 'in', T(word) + .3, 1, 'linear'); key(id, 'at.y', T(word) - .12, 0); key(id, 'at.y', T(word) + .02, 30, 'eout'); key(id, 'at.y', T(word) + .24, 0, 'ein');
  });
  // the round request: it stands at the first errand, then goes past each one, a rule laid beside them as it goes
  const go0 = T('do'), go1 = T('request') + .7, END = TZ[3] - 160, v = (TZ[0] - END) / (go1 - go0);
  K.prop('req', 'token_round', { x: LANE, z: 3000, sc: 2.5 }, { about: 'One request: rider 4821\'s (round, teal).' });
  key('req', 'at.z', 0, 3000); key('req', 'at.z', .85, TZ[0], 'eout'); key('req', 'at.z', go0, TZ[0]); key('req', 'at.z', go1, END, 'linear');
  K.put('rule', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[RULE, TZ[0] + 150], [RULE, END]]), col: 'teal', lw: 10, dash: 0, head: false }, 'How long the four take, one after another.');
  key('rule', 'draw', 0, 0); key('rule', 'draw', go0, 0); key('rule', 'draw', go1, 1, 'linear'); key('rule', 'march', 0, 0);
  tiles.forEach((_, i) => { const t = go0 + (TZ[0] - TZ[i]) / v, id = 'e' + i; key(id, 'at.y', t - .02, 0); key(id, 'at.y', t + .14, 28, 'eout'); key(id, 'at.y', t + .34, 0, 'ein'); });
  K.ink('ms', '400 ms', [RULE + 185, 1900], { px: 96, rot: Q }); K.ramp('ms', 'in', T('four') - .05, .5, 0, 1, 'linear'); key('ms', 'strike', 0, 0);

  // ── the hall: count the crowd ──
  const out = T('quick') - 1.3;
  K.go(out, out + 1.9, wide);
  K.prop('hall', 'hall3', { x: 0, z: 0, rot: Q, sc: HS }, { about: 'Inside the code: a hall. Requests come in at one end and leave at the other.' }); K.land('hall', out + .1, { lift: 260, dur: .5 });
  K.prop('plug', 'plug', { x: 318 * HS, z: 0, rot: Q, sc: HS }, { about: 'A piece of the hall\'s wall (it opens in the next scene).' }); K.land('plug', out + .1, { lift: 260, dur: .5 });
  // the one request goes in
  key('req', 'at.z', out + .5, END); key('req', 'at.z', out + 1.5, 420, 'eio'); key('req', 'at.y', 0, 0); key('req', 'at.y', out + .9, 0); key('req', 'at.y', out + 1.2, FLOOR, 'eio'); K.leave('req', out + 1.35, .3);
  // three thousand a second come in; each stays four tenths; twelve hundred are inside
  const V1 = 800, V2 = 40, t0 = T('three') - .45, slow0 = T('bank') - .1, slow1 = T('takes', 1);
  K.put('rin', 'crowd', { x: LANE, z: (3100 + HZ) / 2, rot: Q }, { src: X.src('card'), n: 12, mode: 'river', print: 'request', w: 3100 - HZ, d: 10, lanes: 1, sc: 1.1, seed: 3 }, 'Requests coming in: three thousand a second.');
  K.put('rout', 'crowd', { x: LANE, z: -HZ - 480, rot: Q }, { src: X.src('card'), n: 5, mode: 'river', print: 'request', w: 960, d: 10, lanes: 1, sc: 1.1, seed: 5 }, 'Requests leaving, answered.');
  for (const id of ['rin', 'rout']) { key(id, 'flow', 0, 0); key(id, 'flow', t0, 0); key(id, 'flow', L, (L - t0) * V1, 'linear'); key(id, 'in', 0, 0); }
  key('rin', 'in', t0, 0); key('rin', 'in', t0 + .9, 1, 'linear');
  key('rout', 'in', T('each', 1) - .2, 0); key('rout', 'in', T('each', 1) + .7, 1, 'linear'); key('rout', 'in', slow0 + .4, 1); key('rout', 'in', slow1 + .4, 0, 'linear');
  K.ink('rate', '3,000 A SECOND', [-900, 1900], { px: 100, rot: Q }); K.ramp('rate', 'in', T('three') - .05, T('second', 1) + .3 - T('three'), 0, 1, 'linear');
  K.put('in', 'crowd', { x: 0, z: 0, rot: Q }, { src: X.src('slip'), n: 420, mode: 'hall', print: 'slip', w: 2 * HZ - 90, d: 2 * HX - 100, y: FLOOR, sc: 1.3, face: rad(50) - Q, seed: 4 }, 'The requests inside at this moment.');
  key('in', 'fill', 0, 0); key('in', 'fill', t0 + .7, 0); key('in', 'fill', T('staying') + .5, .1, 'linear'); key('in', 'fill', slow0 + .3, .1); key('in', 'fill', T('thousand', 1) + .4, 1, 'linear');
  // they cross at a constant speed; when the bank slows they all but stop
  key('in', 'flow', 0, 0); key('in', 'flow', t0, 0); let f = (slow0 - t0) * V1; key('in', 'flow', slow0, f, 'linear');
  for (let i = 1; i <= 8; i++) { const u = i / 8, d = slow1 - slow0; key('in', 'flow', slow0 + d * u, f + d * (V1 * u - (V1 - V2) * u * u / 2), 'linear'); }
  f += (slow1 - slow0) * (V1 + V2) / 2; key('in', 'flow', L, f + (L - slow1) * V2, 'linear');
  // the count
  K.put('count', 'slate', { x: 1000, y: 176, z: 700, sc: 3, ...stood(58, 78) }, { src: X.src('plaque'), w: 184, d: 104, y: 30.3, fill: 'blackout', round: 9, text: '#', alt: '#', altcol: 'crimsonGlow', col: 'tealGlow', px: 34, emit: 1.15 }, 'How many are inside.');
  K.land('count', T('means') - .1, { lift: 130, dur: .4 });
  key('count', 'value', 0, 0); key('count', 'value', T('means') + .15, 0); key('count', 'value', T('hundred') + .35, 1200, 'eout'); key('count', 'value', slow0 + .3, 1200); key('count', 'value', T('thousand', 1) + .4, 12000, 'linear');
  key('count', 'alt', 0, 0); key('count', 'alt', T('almost'), 0); key('count', 'alt', T('almost') + .02, 1);

  // ── the bank has a slow evening: one hold takes almost four seconds ──
  const one = T('one', 1);
  key('e1', 'alt', slow0, 0); key('e1', 'alt', slow0 + .02, 1); key('e1', 'at.y', slow0 - .02, 0); key('e1', 'at.y', slow0 + .14, 36, 'eout'); key('e1', 'at.y', slow0 + .36, 0, 'ein');
  K.leave('rule', one - .2, .3); key('ms', 'strike', one - .1, 0); key('ms', 'strike', one + .3, 1, 'linear');
  K.put('slow', 'slate', { x: RULE, z: 1900, rot: Q, sc: 2.3 }, { src: X.src('bar'), skin: '{"ceramic":"crimson_solid"}', w: 380, d: 76, y: 14.3, text: '3.8 s', px: 31, col: '#FFF6F2', emit: 1.05 }, 'The bank\'s answer now takes almost four seconds.');
  K.land('slow', one + .05, { lift: 110, dur: .36 }); key('slow', 'in', 0, 0); key('slow', 'in', T('almost') - .05, 0); key('slow', 'in', T('seconds') + .25, 1, 'linear');

  // ── on the corner: people stare at a spinner while free cars drive past ──
  const leave = T('on', 1) - .5;
  K.go(leave, leave + 1.25, corner); key('studio', 'rain', leave, 0); key('studio', 'rain', leave + 1.2, 1, 'linear');
  K.put('corner', 'corner', { x: C, z: 0, sc: .5 }, { src: X.src('corner'), lw: 7 }, 'The corner again.'); key('corner', 'seam', 0, 0);
  K.put('m7103', 'marker', { x: C - 394, z: -62, rot: FACE }, { src: X.src('marker_square'), kind: 'square', text: '7103' }, 'Rider 7103.');
  K.put('m4821', 'marker', { x: C - 198, z: -62, rot: FACE }, { src: X.src('marker_round'), kind: 'round', text: '4821' }, 'Rider 4821.');
  for (const [id, kind, z] of [['p7103', 'square', -150], ['p4821', 'round', -335]]) {
    K.put(id, 'phone', { x: C - 64, z, rot: FACE, sc: 1.35 }, { src: X.src('phone'), kind, id: id.slice(1) }, 'A phone, waiting.');
    key(id, 'press', 0, 1); key(id, 'card', 0, 0); key(id, 'spin', 0, 1); key(id, 'job', 0, 0);
  }
  [['f1', '846', 0], ['f2', '883', 1250]].forEach(([id, text, back]) => {
    K.put(id, 'taxi', { x: C + 240, z: -2000 - back, sc: 1.3 }, { src: X.src('taxi'), text, tone: .9 }, 'A free car, its roof sign lit, driving past.');
    key(id, 'lamp', 0, 1); key(id, 'lock', 0, 0); key(id, 'lock2', 0, 0);
    const ts = leave + .9, z0 = -1250 - back; key(id, 'at.z', 0, z0); key(id, 'at.z', ts, z0); key(id, 'at.z', L, z0 + (L - ts) * 640, 'linear');
  });
  return 'Scene 12 as the creator\'s reference (sheet 4 panel 4, the spinners of sheet 9): the strip and its 400 ms, the hall at 1,200, the slow bank and 12,000, the corner waiting.';
}
