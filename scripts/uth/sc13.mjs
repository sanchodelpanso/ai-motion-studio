// Scene 13, the-line (ref sheet 5, panel 1; the answered phone from sheet 9): the same hall, the four errands inside
// it, a phone outside turning its ring. The errands leave the building. A request comes in, is checked, is written
// down as a job slip (9042 · MATCHING); a way out opens in the wall, a tray of glass slides out of it, the slip goes
// into the tray, and an answer runs back to the phone: 202. The tray is the line (Kafka · RabbitMQ): slips join at
// the hall's end, three workers lift them out at the other, the errands beside them. Close on the phone: 28 ms, 202,
// MATCHING, a small car driving in place. Then the count: 3,000 a second in, 84 inside; the bank slows, the line
// gets longer, the hall stays almost bare.
import { kit, fit, stood } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(40), Q = Math.PI / 2, HS = 1.8, HX = 594, HZ = 864, WALL = 234, FLOOR = 22;
  const LANE = 40, PH = [-250, 1580], MID = [LANE, 300], TRAY = 1284, HEAD = TRAY + 620, SF = rad(62), PS = 2.9;
  const box = fit('hero', [[PH[0] - 160, 0, PH[1] + 170], [PH[0], 490, PH[1]], [-HX, WALL, -HZ], [HX, WALL, -HZ], [HX, 0, HZ], [HX + 420, 0, 0], [-HX, 0, HZ]], { pad: .055 });
  const main = fit('hero', [[PH[0] - 160, 0, PH[1] + 170], [PH[0], 490, PH[1]], [LANE, 0, 2050], [-HX, WALL, -HZ], [HX, WALL, -HZ], [2520, 0, 150], [2400, 230, -130], [1160, 0, 960], [1820, 250, -390]], { pad: .04 });
  const ph = fit('hero', [[PH[0] - 150, 0, PH[1] + 130], [PH[0], 490, PH[1]], [LANE, 0, 880], [520, 0, 1420], [520, 0, 960], [300, 0, 1540], [-220, WALL, HZ], [220, WALL, HZ]], { pad: .07 });
  const scr = fit('hero', [[PH[0] - 170, 0, PH[1] + 130], [PH[0] - 120, 495, PH[1]], [PH[0] + 120, 495, PH[1]], [PH[0] + 170, 0, PH[1] - 130]], { pad: .1 });
  K.camera(box, 'Rig 01, the hero 3/4 (50 mm): the hall and the phone; out to the line; close on the phone; the line again.');
  K.studio();

  // ── the hall, the errands inside it, a phone waiting outside ──
  K.prop('hall', 'hall3', { x: 0, z: 0, rot: Q, sc: HS }, { about: 'Inside the code: the hall.' });
  K.prop('plug', 'plug', { x: 318 * HS, z: 0, rot: Q, sc: HS }, { about: 'A piece of the hall\'s wall: the way out.' });
  K.put('phone', 'phone', { x: PH[0], z: PH[1], rot: FACE, sc: PS }, { src: X.src('phone'), kind: 'round', id: '4821' }, 'Rider 4821\'s phone, waiting.');
  key('phone', 'press', 0, 1); key('phone', 'card', 0, 0); key('phone', 'spin', 0, 1); key('phone', 'job', 0, 0);
  const WAY = [[PH[0] + 120, PH[1] - 50], [LANE, 1400], [LANE, HZ + 30]];
  K.put('way', 'route', { x: 0, z: 0 }, { pts: JSON.stringify(WAY), col: 'inkSoft', lw: 5, dash: 22, gap: 16 }, 'From the phone to the code.'); key('way', 'draw', 0, 1); key('way', 'march', 0, 0); key('way', 'march', L, L * 60, 'linear');
  // the errands: inside the building, then out of it
  const tiles = [['lock', 'CAR 714'], ['card', '€18.50'], ['steer', 'DRIVER'], ['tag', 'PRICES']], IN = [-412, -137, 137, 412], OUT = [1010, 1280, 1550, 1820], OZ = -390;
  tiles.forEach(([icon, text], i) => {
    const id = 'e' + i, t0 = T('stop') - .15 + (3 - i) * .14, d = .95;
    K.put(id, 'slate', { x: IN[i], y: FLOOR, z: -330, rot: rad(22), sc: 2.1 }, { src: X.src('tile'), on: 'front', w: 104, d: 104, y: 7, off: 7.4, icon, is: 52, iw: 1.5, icol: 'ink', text, alt: i === 1 ? '3.8 s' : '', px: 10.5, col: 'inkSoft', altcol: 'crimson', pad: 4, lead: 1.5 }, 'One of the four errands.');
    const t1 = T('put') + .15 + i * .09;                                // they wait out of sight, and come to the line's end when it is laid
    key(id, 'alt', 0, 0); key(id, 'at.x', 0, IN[i]); key(id, 'at.x', t0, IN[i]); key(id, 'at.x', t0 + d, OUT[i] + 1700, 'eio'); key(id, 'at.x', t1, OUT[i] + 1700); key(id, 'at.x', t1 + .6, OUT[i], 'expo'); key(id, 'at.z', 0, -330); key(id, 'at.z', t0, -330); key(id, 'at.z', t0 + d, OZ, 'eio');
    key(id, 'at.y', 0, FLOOR); key(id, 'at.y', t0, FLOOR); key(id, 'at.y', t0 + d * .45, 400, 'eout'); key(id, 'at.y', t0 + d, 0, 'ein');
  });

  // ── check the request, write it down ──
  const c0 = T('check') - .6;
  K.prop('req', 'token_round', { x: WAY[0][0], z: WAY[0][1], sc: 2.3 }, { about: 'The request: rider 4821\'s (round, teal).' });
  K.hidden('req'); key('req', 'at.a', c0, 0); key('req', 'at.a', c0 + .12, 1);
  key('req', 'at.x', 0, WAY[0][0]); key('req', 'at.x', c0, WAY[0][0]); key('req', 'at.x', c0 + .2, LANE, 'linear'); key('req', 'at.z', 0, WAY[0][1]); key('req', 'at.z', c0, WAY[0][1]); key('req', 'at.z', c0 + .2, 1400, 'linear'); key('req', 'at.z', c0 + .8, MID[1], 'linear');
  key('req', 'at.y', 0, 0); key('req', 'at.y', c0 + .46, 0); key('req', 'at.y', c0 + .54, FLOOR, 'linear');
  K.put('ok', 'slate', { x: MID[0] + 250, y: FLOOR, z: MID[1] - 40, rot: FACE, sc: 2.3 }, { src: X.src('tick'), on: 'front', kind: 'check', w: 90, d: 108, y: 14, off: 5.6, text: '', emit: 1 }, 'Checked.');
  K.land('ok', T('request') - .15, { lift: 90, dur: .32 }); K.leave('ok', T('write') - .2, .25);
  K.leave('req', T('write') - .12, .2);
  K.put('job', 'slate', { x: MID[0], y: FLOOR, z: MID[1], rot: rad(48), sc: 6.4 }, { src: X.src('slip'), on: 'front', w: 62, d: 80, y: 4, off: 3, text: '9042|MATCHING', px: 11, pxs: '11|6.2', cols: 'ink|teal', lead: 1.9 }, 'The job, written down: 9042, matching.');
  K.land('job', T('write') - .12, { lift: 70, dur: .3 });
  key('job', 'in', 0, 0); key('job', 'in', T('write'), 0); key('job', 'in', T('write') + .3, 4 / 12, 'linear'); key('job', 'in', T('down') - .1, 4 / 12); key('job', 'in', T('down') + .45, 1, 'linear');

  // ── put it in a line: a way out opens, the tray slides out, the slip goes into it ──
  const put = T('put');
  K.go(put - .7, T('line') + .6, main);
  key('plug', 'at.x', 0, 318 * HS); key('plug', 'at.x', put - .55, 318 * HS); key('plug', 'at.x', put - .4, 318 * HS + 50, 'eout'); key('plug', 'at.z', 0, 0); key('plug', 'at.z', put - .4, 0); key('plug', 'at.z', put - .08, -372, 'expo');
  K.prop('tray', 'qtray', { x: TRAY, z: 0, sc: 1.1 }, { about: 'The line: a tray of frosted glass. A message queue.' });
  K.hidden('tray'); key('tray', 'at.a', put - .2, 0); key('tray', 'at.a', put - .08, 1); key('tray', 'at.x', 0, 700); key('tray', 'at.x', put - .2, 700); key('tray', 'at.x', put + .32, TRAY, 'expo');
  const j0 = T('line') - .25;
  for (const [ch, a, b, c] of [['at.x', MID[0], 330, HEAD], ['at.z', MID[1], 0, 0], ['at.sc', 6.4, 2, 2], ['at.rot', rad(48), SF, SF], ['at.y', FLOOR, FLOOR, 20]]) { key('job', ch, 0, a); key('job', ch, j0, a); key('job', ch, j0 + .5, b, 'eio'); key('job', ch, j0 + 1.5, c, 'linear'); }
  // and answer
  const ans = T('answer') - .15;
  K.put('reply', 'slate', { x: LANE, z: HZ + 60, sc: 1.5 }, { src: X.src('chip'), w: 240, d: 84, y: 22.3, text: '202', px: 30, col: 'ink' }, 'The answer: 202, accepted.');
  K.hidden('reply'); key('reply', 'at.a', ans, 0); key('reply', 'at.a', ans + .12, 1); key('reply', 'at.z', 0, HZ + 60); key('reply', 'at.z', ans, HZ + 60); key('reply', 'at.z', ans + .55, 1400, 'linear'); key('reply', 'at.z', ans + .7, WAY[0][1], 'linear');
  key('reply', 'at.x', 0, LANE); key('reply', 'at.x', ans + .55, LANE); key('reply', 'at.x', ans + .7, WAY[0][0], 'linear'); K.leave('reply', ans + .7, .2);
  key('phone', 'job', ans + .7, 0); key('phone', 'job', ans + 1.1, 1, 'linear'); key('phone', 'spin', ans + .7, 1); key('phone', 'spin', ans + .9, 0, 'linear');

  // ── the line is a message queue: Kafka, or RabbitMQ; kept on disk ──
  K.ink('q', 'Kafka · RabbitMQ', [1500, 212], { px: 64 });
  key('q', 'in', 0, 0); key('q', 'in', T('kafka') - .05, 0); key('q', 'in', T('kafka') + .35, 5 / 16, 'linear'); key('q', 'in', T('rabbitmq') - .1, 5 / 16); key('q', 'in', T('rabbitmq') + .6, 1, 'linear');
  K.put('disk', 'slate', { x: 2030, y: 1, z: 345 }, { icon: 'db', w: 170, d: 170, is: 150, icol: 'inkSoft', iw: 1.4, text: '' }, 'It is kept on disk.'); K.land('disk', T('disk') - .2, { lift: 0, dur: .3 });
  // requests join at one end; workers take them off the other
  const N = 27, GAP = 46, join = T('requests') - .1, take = T('take'), slow = T('slows'), S1 = 110, S2 = 24;
  K.put('line', 'crowd', { x: TRAY, z: 0 }, { src: X.src('slip'), n: N, mode: 'queue', print: 'slip', w: 1240, gap: GAP, y: 18, sc: 2, face: SF, seed: 2 }, 'The line: job slips, in the order they came.');
  key('line', 'in', 0, 0); key('line', 'in', join, 0); key('line', 'in', join + .03, 1 / N); key('line', 'in', T('end') + .5, 9 / N, 'linear'); key('line', 'in', slow, 9 / N); key('line', 'in', L - .3, 25 / N, 'linear');
  K.leave('job', join, .04);
  const flowAt = (t) => t <= take ? 0 : t <= slow ? (t - take) * S1 : (slow - take) * S1 + (t - slow) * S2;
  key('line', 'flow', 0, 0); key('line', 'flow', take, 0); key('line', 'flow', slow, flowAt(slow), 'linear'); key('line', 'flow', L, flowAt(L), 'linear');
  K.put('rin', 'crowd', { x: LANE, z: (2250 + HZ) / 2, rot: Q }, { src: X.src('card'), n: 7, mode: 'river', print: 'request', w: 2250 - HZ, d: 10, lanes: 1, sc: 1.1, seed: 3 }, 'Requests coming in: three thousand a second.');
  K.put('hin', 'crowd', { x: LANE, y: FLOOR - 11, z: HZ - 400, rot: Q }, { src: X.src('card'), n: 6, mode: 'river', print: 'request', w: 800, d: 10, lanes: 1, sc: 1.1, seed: 7 }, 'Inside: checked and written down at once.');
  K.put('hout', 'crowd', { x: 360, y: 0, z: 0 }, { src: X.src('slip'), n: 3, mode: 'river', print: 'slip', w: 620, d: 4, lanes: 1, sc: 2, face: SF, seed: 9 }, 'Each one leaves as a job slip.');
  for (const id of ['rin', 'hin', 'hout']) { key(id, 'in', 0, 0); key(id, 'in', join - .3, 0); key(id, 'in', join + .6, 1, 'linear'); key(id, 'flow', 0, 0); key(id, 'flow', join - .3, 0); key(id, 'flow', L, (L - join + .3) * 800, 'linear'); }
  key('hout', 'at.y', 0, FLOOR - 2);
  const W = [[2080, -112, -Q], [2080, 112, -Q], [2290, 0, -Q]];
  W.forEach(([x, z, rot], k) => { K.prop('w' + k, 'worker', { x, z, rot, sc: 2 }, { about: 'A worker: it takes the next slip and does the errands.' }); K.land('w' + k, T('workers') - .15 + k * .12, { lift: 120, dur: .36 }); });
  for (let c = 1; c * GAP < flowAt(L); c++) { const f = c * GAP, t = f <= flowAt(slow) ? take + f / S1 : slow + (f - flowAt(slow)) / S2, id = 'w' + (c % 2); key(id, 'at.y', t - .16, 0); key(id, 'at.y', t, 30, 'eout'); key(id, 'at.y', t + .2, 0, 'ein'); }

  // ── the phone gets its answer in twenty-eight milliseconds: 202, accepted, not finished ──
  K.go(T('phone') - .7, T('phone') + .5, ph);
  K.put('rule', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[265, HZ + 40], [265, 1480]]), col: 'teal', lw: 10, dash: 0, head: false }, 'How long the phone waited.');
  key('rule', 'draw', 0, 0); key('rule', 'draw', T('answer', 1) - .1, 0); key('rule', 'draw', T('twenty-eight') + .1, 1, 'linear'); key('rule', 'march', 0, 0);
  K.ink('ms', '28 ms', [445, 1180], { px: 92, rot: Q }); K.ramp('ms', 'in', T('twenty-eight') - .05, .5, 0, 1, 'linear');
  K.go(T('two-oh-two') - .6, T('two-oh-two') + .4, scr);
  const back = T('three') - 1.0;
  K.go(back, back + 1.3, main); K.leave('rule', back, .3); K.leave('ms', back, .3);

  // ── three thousand a second, each staying 28 ms, makes eighty-four inside ──
  K.ink('rate', '3,000 A SECOND', [300, 1290], { px: 60, rot: Q }); K.ramp('rate', 'in', T('three') - .05, T('second') + .3 - T('three'), 0, 1, 'linear');
  K.put('count', 'slate', { x: 1287, y: 176, z: 1042, sc: 3, ...stood(58, 78) }, { src: X.src('plaque'), w: 184, d: 104, y: 30.3, fill: 'blackout', round: 9, text: '#', col: 'tealGlow', px: 34, emit: 1.15 }, 'How many are inside.');
  K.land('count', T('makes') - .1, { lift: 130, dur: .4 }); key('count', 'value', 0, 0); key('count', 'value', T('makes') + .15, 0); key('count', 'value', T('eighty-four') + .5, 84, 'eout');
  // if the bank slows down now, the line gets longer, and the building stays almost empty
  const bank = T('bank') - .05;
  key('e1', 'alt', bank, 0); key('e1', 'alt', bank + .02, 1); key('e1', 'at.y', bank - .02, 0); key('e1', 'at.y', bank + .14, 36, 'eout'); key('e1', 'at.y', bank + .36, 0, 'ein');
  return 'Scene 13 as the creator\'s reference (sheet 5 panel 1, the 202 of sheet 9): the errands leave the hall, the slip 9042, the tray and its workers, 28 ms and 202 on the phone, 84 inside while the line grows.';
}
