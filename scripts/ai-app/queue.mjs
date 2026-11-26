// The chapter "queue" (scenes 14–19) as one take, queue@desk, joined to pirates@desk's last frame (stage.mjs carryFrom).
// Times are on this take's clock (0 = the video's 232.68 s). Built 2026-11-26 to the creator's picture
// docs/ai-app-million-users/targets/18-message-queue-stage3.png; plan docs/ai-app-million-users/plans/14-19-queue.md,
// its review renders/ai-app/reviews/queue/merged.md.
//  · Scene 14: USERS 3,000; the phone's spinner and timer, LATENCY 12,000 ms; AI MODEL's chip at work, "8-15 s per
//    image"; the server's slots are its worker threads; one request holds one slot red while a taut line to AI MODEL
//    counts 12 s.
//  · Scene 15: fifty at once: the slots go red one by one, lines fan to AI MODEL, requests wait in a line along the
//    path; GET / · 20 ms waits at its end and times out: 504.
//  · Scene 16: ACCEPT / DO: Postgres and the cup step to the front row, AI MODEL slides to the row's right end, a dotted
//    outline between; Message queue, Background worker; RabbitMQ, Redis, Kafka.
//  · Scene 17: the café in clay at the front left: order slips, a ticket handed out, its twin on the rail, the cups.
//  · Scene 18: the selfie's print into the cup, the belt rises, a ticket onto it, what it says; Got it! in 30 ms.
//  · Scene 19: two GPU WORKERS take tickets, the finished print to the cup, the phone told; the flood packs the belt,
//    QUEUE 9,800, the workers at a steady beat.
import { ROW, RZ, C } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE, AI } from './pirates.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PALE = '#cfe0c4', PENCIL = 'rgba(58,53,48,.8)';
/** where the three pieces stand from scene 16 on, the belt, the second worker */
export const Q = { pg: [640, 430], s3: [940, 430], ai: [1330, 40], belt: [885, 55], w2: [1345, 215] };

export function build(X) {
  const { T, node, key, S0, S1 } = X, t14 = (w, n = 0) => T('frozen-screen', w, n), t15 = (w, n = 0) => T('the-jam', w, n), t16 = (w, n = 0) => T('accept-vs-do', w, n), t17 = (w, n = 0) => T('coffee-shop', w, n), t18 = (w, n = 0) => T('the-ticket', w, n), t19 = (w, n = 0) => T('workers', w, n);
  carryFrom(X, 'pirates@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, bow, hop, show, hide, land, leave, card, L, clay, thud, send, say, unsay, ring, hud, status, note0, shift } = K;
  const END = X.L, ph = X.I.find(n => n.id === 'phone');
  ph.params = { ...ph.params, overlays: [{ kind: 'oauth', logo: 'logo-google' }, { kind: 'spinner', secs: 12, label: 'Applying filter...' }, { kind: 'generating' }] };
  note0([['AI BILL', '$', ''], ['LATENCY', '', ' ms', 5000], ['QUEUE', '', '']], [['SECURED', null, 1], ['SLOW', null, '#a8503c'], ['TIMEOUTS', '#e0775f', '#a8503c'], ['HEALTHY', null, 1]], { users: 500, m1: 2840, m1k: 0, state: 0 });
  const rnd = (() => { let s = 9151; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

  // ── cameras ── (front-on unless a yaw is given; a piece is whole in the frame or out of it)
  // (the final pass, 2026-11-26) WHOCAM, PATH and LEFTQ are measured views now (frame-fit.mjs: 26–30 px clear). The
  // three-quarter views of scenes 18–19 (yaw −22) cut the front row's names and ran the status note off the frame; no
  // gate-out view has more than 5 px, so those beats play on the whole desk front-on (29 px clear), which is closer too
  const WHOCAM = [-179, 40, -77, 0, 40, 1630, 20], PATH = [385, 40, -25, 0, 38, 2690, 20], WHOLE = C(530, 40, 100, 40, 3400), RIGHT = C(1088, 40, 125, 40, 2500), CAFE = C(110, 30, 790, 38, 1180), LEFTQ = [396, 40, 161, 0, 38, 2470, 20], QCAM = [598, 40, 204, 0, 40, 3080, 20], WCAM = [598, 40, 204, 0, 40, 3080, 20], QWIDE = [598, 40, 204, 0, 40, 3080, 20];
  cam(.3, X.valueAt('camera', 'orbit', 0)); cam(1.9, WHOCAM, 'eio'); cam(6.2, [-177, 40, -77, 0, 40, 1606, 20]); cam(7.6, PATH, 'eio'); cam(33.7, [387, 40, -25, 0, 38, 2668, 20]);
  cam(35.0, RIGHT, 'eio'); cam(42.8, C(1090, 40, 125, 40, 2470));
  cam(43.9, CAFE, 'eio'); cam(52.7, C(114, 30, 790, 38, 1150)); cam(54.3, LEFTQ, 'eio'); cam(59.8, [398, 40, 161, 0, 38, 2450, 20]);
  cam(61.0, RIGHT, 'eio'); cam(63.4, C(1086, 40, 125, 40, 2480)); cam(64.7, QCAM, 'eio'); cam(68.2, [600, 40, 204, 0, 40, 3052, 20]); cam(69.5, LEFTQ, 'eio'); cam(72.7, [398, 40, 161, 0, 38, 2450, 20]);
  cam(74.1, WCAM, 'eio'); cam(80.6, [600, 40, 204, 0, 40, 3052, 20]); cam(81.9, LEFTQ, 'eio'); cam(87.7, [398, 40, 161, 0, 38, 2450, 20]); cam(89.0, QWIDE, 'eio'); cam(END, [600, 40, 204, 0, 40, 3052, 20]);

  // ═════════ scene 14 · twelve seconds ═════════
  const tGen = t14('generating'), tSlow = t14('slow'), tEight = t14('eight'), tSync = t14('synchronous'), tClicks = t14('clicks'), tFreezes = t14('freezes'), tReply = t14('sending');
  hud('users', [[.3, 3000, 1.6]]);
  key('phone', 'ov', 0, 0); key('phone', 'ov', tGen - .41, 0); key('phone', 'ov', tGen - .4, 1.01); key('phone', 'ov', tGen - .1, 2); key('phone', 'ovk', 0, 0); key('phone', 'ovk', tGen, 0); key('phone', 'ovk', tReply + .4, 1, 'linear');
  key('phone', 'pick', 0, 0); key('phone', 'pick', tGen - .9, 0); key('phone', 'pick', tGen - .89, 3);
  hud('m1k', [[tSlow - .1, 1, .01]]); key('hud', 'm1', tSlow - .12, 2840); key('hud', 'm1', tSlow - .1, 35); key('hud', 'm1', tSlow + 1.6, 12000, 'eio'); status(tSlow + .9, 1);
  // AI MODEL at work
  key('ai', 'busy', tEight - 1.0, 0); for (let t = tEight - .6; t < 21.0; t += .9) { key('ai', 'busy', t, .35); key('ai', 'busy', t + .45, 1, 'eio'); key('ai', 'busy', t + .88, .35, 'eio'); }
  key('ai', 'busy', 21.6, .35); key('ai', 'busy', 22.2, 0);
  say('gpu', '8-15 s per image', 330, -452, tEight, [420, -430], [512, -372], { bow: -.25, px: 36, w: 380, lag: .6 });
  // synchronous: the slots are the server's worker threads
  say('threads', 'worker threads', 300, 276, tSync - .9, [356, 250], [468, 152], { bow: .25, px: 34, w: 320, lag: .5 });
  card('busy', 'A paper card under the server: THREADS BUSY, counted.', { w: 320, d: 62, color: '#fbfaf6', lines: [L('THREADS BUSY  {N} / 6', 23, .54, { face: 'strong' })] }, 560, 332, tSync - .1, { rot: .015 }); key('busy', 'n', 0, 0);
  unsay('gpu', 12.5);
  // one request: through the gate into the server, a slot red, a taut line to AI MODEL counting to 12
  send('rq', 'A request with its band: Apply Filter.', [[-160, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [334, RZ]], tClicks, 1.5, { col: TEAL, band: BAND, ease: 'eio', r: 12 });
  key('api', 'threads', 0, 0); key('api', 'threads', tClicks + 1.45, 0); key('api', 'threads', tClicks + 1.6, 1);
  ink('wait-1', 'A taut pencil line from the server through the gap to AI MODEL: the request waiting on the model.', [[548, 20], [575, -90], [590, -214]], tFreezes, .5, { w: 2.6, head: 0, col: PENCIL });
  card('clock', 'A small paper tag on the line: seconds waited.', { w: 132, d: 56, color: '#fbfaf6', lines: [L('{N} s', 30, .56, { face: 'strong' })] }, 420, -372, tFreezes + .5, { rot: .04 });
  ink('clock-a', 'A short arrow from the clock tag to the line.', bow([492, -352], [578, -180], -.2), tFreezes + .8, .25, { w: 2.4 });
  key('clock', 'n', 0, 1); key('clock', 'n', tFreezes + .6, 1); key('clock', 'n', t14('twelve') + .3, 12, 'linear');
  key('busy', 'n', tClicks + 1.5, 0); key('busy', 'n', tClicks + 1.51, 1); key('busy', 'n', tReply, 1); key('busy', 'n', tReply + .01, 0);
  send('rp', 'The reply, back to the phone at last.', [[334, RZ], [GATE.allowed, RZ], [GATE.who, RZ], [-160, RZ]], tReply + .1, .9, { col: PALE, ease: 'eio', r: 12 });
  key('api', 'threads', tReply, 1); key('api', 'threads', tReply + .15, 0);
  out('wait-1', 'draw', tReply + .2, tReply + .55); out('clock-a', 'draw', tReply + .2, tReply + .45); leave('clock', tReply + .5, { dz: -500 });
  key('phone', 'ov', tReply + .9, 2); key('phone', 'ov', tReply + 1.1, 0);

  // ═════════ scene 15 · the whole site times out ═════════
  const s15 = S0('the-jam'), tFifty = t15('fifty'), tJam = t15('jammed'), tHome = t15('homepage'), tTwenty = t15('twenty'), tOut = t15('times');
  unsay('threads', s15);
  for (let i = 0; i < 6; i++) {
    const t = tFifty + .2 + i * (tJam - tFifty - .1) / 5.4, id = `in-${i}`;
    send(id, 'A request with its band, into the server.', [[-160, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [334, RZ]], t - .9, .9, { col: TEAL, band: BAND, ease: 'linear', r: 11 });
    key('api', 'threads', t, i); key('api', 'threads', t + .12, i + 1); key('busy', 'n', t + .05, i); key('busy', 'n', t + .06, i + 1);
    ink(`wait-${i + 2}`, 'A taut pencil line from the server to AI MODEL: one more request waiting on the model.', [[546 + i * 2, 30 - i * 9], [570 + i * 5, -90], [566 + i * 12, -214]], t + .1, .3, { w: 2.2, head: 0, col: PENCIL }); out(`wait-${i + 2}`, 'draw', tHome - 1.3, tHome - .9);
  }
  // the ones with no free slot wait in a line along the path, back through the gate
  const lineX = [322, 296, 270, 244, 150, 124, 98, 72, 46, -60, -86, -112];
  lineX.forEach((x, i) => { const t = tJam - .4 + i * .32; send(`wait-b-${i}`, 'A request with no free thread: it waits on the path.', [[-160, RZ], [x, RZ]], t, .25 + (x + 160) / 900, { col: TEAL, band: BAND, keep: 1, ease: 'eout', r: 11 }); });
  // the homepage request: fast work, stuck behind the slow
  const hx = -134, tH = tHome - .9;
  send('home', 'A small request for the homepage.', [[-160, RZ + 40], [hx, RZ + 40]], tH, .5, { col: TEAL, keep: 1, r: 9 });
  card('home-flag', 'A typed flag by it: GET / · 20 ms.', { w: 250, d: 54, color: '#fbfaf6', lines: [L('GET /  ·  20 ms', 23, .55, { face: 'strong' })] }, -30, 262, tH + .3, { rot: -.02 });
  ink('home-a', 'A short arrow from the flag to the small request.', bow([-104, 232], [-130, 112], .2), tH + .7, .25, { w: 2.4 });
  card('home-wait', 'A paper tag: how long the homepage request has waited.', { w: 230, d: 54, color: '#fbfaf6', lines: [L('waited  {N} s', 23, .56, { face: 'strong' })] }, 230, 268, tTwenty + .2, { rot: .02 });
  key('home-wait', 'n', 0, 1); key('home-wait', 'n', tTwenty + .4, 1); key('home-wait', 'n', tOut, 30, 'ein');
  card('t504', 'A red strip: 504 TIMEOUT.', { w: 300, d: 60, color: '#f6e3dc', lines: [L('504 TIMEOUT', 27, .54, { face: 'strong', col: '#a8321f' })] }, 60, 340, tOut - .3, { rot: -.03 });
  key('home', 'at.sc', tOut + .1, 1); key('home', 'at.sc', tOut + .4, .001, 'ein'); hide('home', tOut + .41);
  status(tOut + .15, 2);

  // ═════════ scene 16 · accepting work, doing work ═════════
  const s16 = S0('accept-vs-do'), tSep = t16('separate'), tAcc = t16('accepting'), tDo = t16('doing'), tMQ = t16('message'), tBW = t16('background');
  // the jam clears as the camera pulls back
  const c0 = s16;
  lineX.forEach((x, i) => { const id = `wait-b-${i}`; key(id, 'at.sc', c0 + i * .02, 1); key(id, 'at.sc', c0 + .2 + i * .02, .001, 'ein'); hide(id, c0 + .21 + i * .02); });
  for (const id of ['busy', 'home-flag', 'home-wait', 't504']) leave(id, c0 + .05, { dz: 600 }); out('home-a', 'draw', c0, c0 + .2);
  key('api', 'threads', c0, 6); key('api', 'threads', c0 + .5, 0, 'linear');
  // separate: Postgres and the cup step forward; AI MODEL slides to the row's right end
  const fwd = tAcc - .1, sld = tAcc + .55;
  shift(['pg', 'sq-pg', 'nm-pg'], fwd, fwd + .7, Q.pg[0] - ROW.pg, Q.pg[1] - RZ);
  shift(['s3', 'sq-s3', 'nm-s3', 'tile'], fwd + .2, fwd + .9, Q.s3[0] - ROW.s3, Q.s3[1] - RZ);
  shift(['ai', 'sq-ai'], sld, sld + .9, Q.ai[0] - AI.x, Q.ai[1] - AI.z);
  note('n-accept', 'ACCEPT, by hand, above the server.', 'ACCEPT', 440, -318, tAcc + .1, { px: 44, w: 260, dur: .35 });
  // AI MODEL's printed name goes with it, to the front of its new place (behind it, the three-quarter view hid it)
  out('nm-ai', 'typed', sld - .3, sld); note('nm-ai2', 'AI MODEL, printed in front of its square at the row\'s end.', 'AI MODEL', Q.ai[0], Q.ai[1] + 157, sld + 1.1, { font: 'inter', px: 28, w: 300, dur: .35 });
  note('n-do', 'DO, by hand, above AI MODEL.', 'DO', Q.ai[0], Q.ai[1] - 330, Math.max(tDo, sld + 1.1), { px: 44, w: 160, dur: .25 });
  // the queue's place: a long dotted outline between them
  const bx0 = 606, bx1 = 1164, bz0 = RZ - 78, bz1 = RZ + 78;
  ink('plot-q', 'A long dotted pencil outline between the server and AI MODEL: the queue\'s place.', [[bx0, bz0], [bx1, bz0], [bx1, bz1], [bx0, bz1], [bx0, bz0]], t16('enter') + .2, .7, { dash: [3, 7], w: 2.6, head: 0, col: PENCIL, plain: 1 });
  note('n-mq', 'Message queue, by hand, in the outline.', 'Message queue', 885, RZ + 6, tMQ, { px: 38, w: 420, dur: .5 });
  say('bw', 'Background\nworker', 1570, 60, tBW, [1490, 44], [1424, 44], { bow: .1, px: 32, w: 240, lag: .5 });
  [['logo-rabbitmq', 'RabbitMQ', 700, t16('rabbitmq')], ['logo-redis', 'Redis Streams', 885, t16('redis')], ['logo-kafka', 'Apache Kafka', 1070, t16('apache')]].forEach(([logo, label, x, t], i) => {
    card(`mq-${i}`, `${label}'s card: a real message queue.`, { w: 186, d: 108, logo, logoAt: [.5, .38, .56], lines: [L(label, 16, .82, { face: 'strong' })] }, x, RZ - 250, t - .15, { rot: (i - 1) * .04 });
  });

  // ═════════ scene 17 · the coffee shop ═════════
  const s17 = S0('coffee-shop'), tStand = t17('stand'), tTake = t17('take'), tHand = t17('hand'), tStick = t17('stick'), tBar = t17('baristas');
  [0, 1, 2].forEach(i => leave(`mq-${i}`, s17 + i * .06, { dz: -700 }));
  const CX = 40, CZ = 760, piece = (id, about, params, x, y, z, t, o = {}) => { node({ id, type: 'block', about, at: { x, y: y + 260, z, a: 0, ...(o.rx && { rx: o.rx }) }, params }); show(id, t); key(id, 'at.y', 0, y + 260); key(id, 'at.y', t, y + 260); key(id, 'at.y', t + .28, y, 'ein'); key(id, 'at.y', t + .36, y + 6, 'eout'); key(id, 'at.y', t + .44, y, 'ein'); };
  const d0 = s17 + .85;
  piece('cf-counter', 'A clay counter: the coffee shop.', { w: 440, h: 70, d: 110, color: '#dcd4c3' }, CX, 0, CZ, d0);
  piece('cf-register', 'A small charcoal register on the counter.', { w: 84, h: 56, d: 70, color: '#45454a' }, CX - 150, 70, CZ + 6, d0 + .18);
  piece('cf-post-a', 'A rail post.', { w: 9, h: 96, d: 9, color: '#8f8d88' }, CX - 30, 70, CZ - 42, d0 + .3); piece('cf-post-b', 'A rail post.', { w: 9, h: 96, d: 9, color: '#8f8d88' }, CX + 200, 70, CZ - 42, d0 + .34);
  piece('cf-rail', 'The ticket rail above the counter.', { w: 250, h: 8, d: 8, color: '#8f8d88' }, CX + 85, 164, CZ - 42, d0 + .4);
  [0, 1, 2].forEach(i => { const id = `cf-cup-${i}`; clay(id, 'A small cream mug behind the counter: a barista\'s station.', clayParams('ai-mug', 56), CX + 10 + i * 78, CZ - 128, { a: 0, rot: -.5 }); thud(id, d0 + .5 + i * .08, { h: 200, hop: 5 }); });
  const slips = ['latte', 'mocha', 'flat white'];
  slips.forEach((w, i) => card(`cf-slip-${i}`, `An order slip waiting at the register: ${w}.`, { w: 104, d: 46, color: '#fbfaf6', lines: [L(w, 20, .56, { font: 'pen' })] }, CX - 150, CZ + 96 + i * 54, d0 + .7 + i * .1, { rot: (i - 1) * .05, h: 60 }));
  say('taken', 'order taken', CX + 60, CZ + 118, tTake + .3, [CX - 20, CZ + 110], [CX - 96, CZ + 74], { bow: .2, px: 32, w: 260, lag: .4 });
  // steam over the first mug while the milk is steamed (pencil curls)
  [0, 1, 2].forEach(i => { const x = CX + 2 + i * 9, z = CZ - 128; ink(`steam-${i}`, 'A pencil curl of steam over a mug.', [[x, z + 6], [x + 5, z - 6], [x - 4, z - 18], [x + 4, z - 30]], t17('steam') + i * .12, .4, { w: 2, head: 0, col: 'rgba(58,53,48,.55)', y: 74 + i * 3 }); out(`steam-${i}`, 'draw', tTake + .2, tTake + .6); });
  // each order: the slip into the register, a ticket out to the front, its twin onto the rail, the next slips move up
  const orders = [[tTake, tHand, tStick], [tBar - .2, tBar + .05, tBar + .3], [tBar + .5, tBar + .7, tBar + .9]];
  orders.forEach(([tIn, tOut2, tRail], i) => {
    const sl = `cf-slip-${i}`; key(sl, 'at.z', tIn - .05, CZ + 96); key(sl, 'at.z', tIn + .25, CZ + 44, 'ein'); key(sl, 'at.sc', tIn + .15, 1); key(sl, 'at.sc', tIn + .28, .01, 'ein'); hide(sl, tIn + .29);
    for (let j = i + 1; j < 3; j++) { const z0 = CZ + 96 + (j - i) * 54; key(`cf-slip-${j}`, 'at.z', tIn + .1, z0); key(`cf-slip-${j}`, 'at.z', tIn + .45, z0 - 54, 'eio'); }
    hop('cf-register', tIn + .25, 5, 70);
    const tk = `cf-tk-${i}`, tw = `cf-tw-${i}`, num = `#${41 + i}`;
    node({ id: tk, type: 'ticket', about: `The customer's ticket ${num}, handed out at once.`, at: { x: CX - 150, y: 100, z: CZ + 40, a: 0, sc: .3 }, params: { w: 74, d: 48, lines: [num] } });
    show(tk, tOut2); for (const [t, x, y, z, e] of [[tOut2, CX - 150, 100, CZ + 40], [tOut2 + .16, CX - 100 + i * 40, 150, CZ + 100, 'eout'], [tOut2 + .36, CX + 96 + i * 84, 0, CZ + 196 + (i % 2) * 14, 'ein']]) { key(tk, 'at.x', t, x, e); key(tk, 'at.y', t, y, e); key(tk, 'at.z', t, z, e); }
    key(tk, 'at.sc', tOut2, .3); key(tk, 'at.sc', tOut2 + .16, 1, 'eout');
    // the customer takes it and goes: it slides off toward the viewer
    { const zt = CZ + 196 + (i % 2) * 14; key(tk, 'at.z', tOut2 + 1.1, zt); key(tk, 'at.z', tOut2 + 1.55, zt + 420, 'ein'); hide(tk, tOut2 + 1.56); }
    node({ id: tw, type: 'ticket', about: `Ticket ${num}'s twin, clipped on the rail for the baristas.`, at: { x: CX - 150, y: 100, z: CZ + 20, rx: 0, a: 0, sc: .3 }, params: { w: 56, d: 40, lines: [num] } });
    const rxp = CX + 6 + i * 84;
    show(tw, tRail); for (const [t, x, y, z, e] of [[tRail, CX - 150, 110, CZ + 20], [tRail + .18, (CX - 150 + rxp) / 2, 214, CZ - 20, 'eout'], [tRail + .38, rxp, 128, CZ - 38, 'ein']]) { key(tw, 'at.x', t, x, e); key(tw, 'at.y', t, y, e); key(tw, 'at.z', t, z, e); }
    key(tw, 'at.sc', tRail, .3); key(tw, 'at.sc', tRail + .18, 1, 'eout'); key(tw, 'at.rx', tRail, 0); key(tw, 'at.rx', tRail + .38, 1.25, 'eio');
    hop(`cf-cup-${i}`, tRail + .45, 10);
  });
  // the café leaves the front of the desk
  const s18 = S0('the-ticket'), cafe = ['cf-counter', 'cf-register', 'cf-post-a', 'cf-post-b', 'cf-rail', 'cf-cup-0', 'cf-cup-1', 'cf-cup-2', 'cf-tw-0', 'cf-tw-1', 'cf-tw-2'];
  unsay('taken', s18 - .2); cafe.forEach((id, i) => leave(id, s18 - .1 + (i % 5) * .03, { dz: 700, dur: .5 }));

  // ═════════ scene 18 · a thirty-millisecond reply ═════════
  const tUp = t18('uploads'), tDrops = t18('drops'), tPush = t18('pushes'), tTick = t18('ticket'), tSay = t18('saying'), tReplies = t18('replies'), tGot = t18('got');
  key('phone', 'pick', s18, 3); key('phone', 'pick', s18 + .01, 0);
  // the selfie rides its request to the server, then the print flies to the cup
  send('up', 'A request carrying a selfie.', [[-160, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [334, RZ]], tUp, 1.7, { col: TEAL, band: BAND, ease: 'eio', r: 12 });
  node({ id: 'up-photo', type: 'pcard', about: 'The raw selfie, a small print.', at: { x: -160, y: 26, z: RZ, a: 0 }, params: { photo: 'vibelens-selfie', w: 64 } });
  show('up-photo', tUp + .05); for (const [t, v, e] of X.K.get('up|at.x')) key('up-photo', 'at.x', t, v, e);
  key('up-photo', 'at.y', tUp, 26); key('up-photo', 'at.z', tUp, RZ);
  for (const [t, x, y, z, e] of [[tDrops, 440, 190, RZ], [tDrops + .5, 700, 330, 250, 'eout'], [tDrops + 1.0, Q.s3[0], 150, Q.s3[1], 'ein'], [tDrops + 1.2, Q.s3[0], 60, Q.s3[1], 'ein']]) { key('up-photo', 'at.x', t, x, e); key('up-photo', 'at.y', t, y, e); key('up-photo', 'at.z', t, z, e); }
  key('up-photo', 'at.sc', tDrops + 1.0, 1); key('up-photo', 'at.sc', tDrops + 1.25, .5); hide('up-photo', tDrops + 1.26); hop('s3', tDrops + 1.2, 8);
  hop('api', tDrops - .05, 8);
  // the belt rises on its plot; a ticket onto it
  out('n-mq', 'typed', tPush - .2, tPush + .1); out('plot-q', 'draw', tPush + .5, tPush + .9);
  // ACCEPT, DO and Background worker have been read: they go before the camera comes close
  out('n-accept', 'typed', tPush - .3, tPush); out('n-do', 'typed', tPush - .3, tPush); unsay('bw', tPush - .3);
  clay('belt', 'MESSAGE QUEUE: a long sand clay belt with round ends, between the server and the worker.', clayParams('ai-belt'), Q.belt[0], Q.belt[1]);
  key('belt', 'rise', 0, 0); key('belt', 'rise', tPush, 0); key('belt', 'rise', tPush + .7, 1);
  note('nm-belt', 'MESSAGE QUEUE, printed behind the belt (in front of it the storage cup hides the paper).', 'MESSAGE QUEUE', Q.belt[0], RZ - 168, tPush + .7, { font: 'inter', px: 28, w: 420, dur: .4 });
  const BY = 51.5, tkN = (id, about, lines) => node({ id, type: 'ticket', about, at: { x: 520, y: BY, z: RZ, a: 0, sc: .3 }, params: { w: 100, d: 62, lines } });
  tkN('job', 'A job ticket on the belt: USER 402, CYBERPUNK NOIR, PHOTO 99.', ['USER 402', 'NOIR', 'PHOTO 99']);
  { const tQ = t18('message') + .1; show('job', tQ); key('job', 'at.sc', tQ, .3); key('job', 'at.sc', tQ + .25, 1, 'eout'); key('job', 'at.x', tQ, 540); key('job', 'at.x', tQ + .6, 700, 'eout'); key('job', 'at.x', tReplies, 770, 'linear'); hop('api', tQ - .05, 6); }
  // what it says
  card('says', 'A paper callout above the ticket: its three lines.', { w: 330, d: 150, color: '#fbfaf6', lines: [L('USER 402', 24, .24, { face: 'code' }), L('CYBERPUNK NOIR', 24, .52, { face: 'code' }), L('PHOTO 99', 24, .8, { face: 'code' })] }, 700, -300, tSay - .2, { rot: -.02, typed: 3.2 });
  ink('says-a', 'A curved arrow from the callout to the ticket.', bow([640, -224], [706, 8], .2), tSay + .3, .35, { w: 2.6 });
  // the reply at once
  leave('says', tReplies - .1, { dz: -700 }); out('says-a', 'draw', tReplies - .2, tReplies);
  send('rp2', 'The reply, back to the phone at once.', [[334, RZ], [GATE.allowed, RZ], [GATE.who, RZ], [-160, RZ]], tReplies, .6, { col: PALE, ease: 'eio', r: 12 });
  key('phone', 'ov', tReplies + .5, 0); key('phone', 'ov', tReplies + .51, 2.2); key('phone', 'ov', tReplies + .75, 3); key('phone', 'ovk', tReplies + .4, 1); key('phone', 'ovk', tReplies + .41, 0); key('phone', 'ovk', 82.0, 1, 'linear');
  say('ms30', '30 ms', 100, -250, t18('thirty') - .1, [100, -214], [80, -90], { bow: .2, px: 48, w: 220, lag: .4 });
  card('gotit', 'A paper card by the phone: what the user is told at once.', { w: 300, d: 92, color: '#fbfaf6', lines: [L('Got it!', 28, .32, { face: 'strong' }), L('check back in a moment', 18, .72, { font: 'pen' })] }, -190, 322, tGot - .1, { rot: -.02 });
  leave('gotit', S0('workers') - .2, { dz: 500 });
  key('hud', 'm1', tGot - .5, 12000); key('hud', 'm1', tGot + .3, 32, 'eio'); hud('m1k', [[tGot + .3, 1, .01]]); status(tGot + .5, 3);

  // ═════════ scene 19 · the queue absorbs the shock ═════════
  const s19 = S0('workers'), tGpu = t19('gpu'), tPull = t19('pull'), tRun = t19('run'), tSave = t19('save'), tNotify = t19('notify'), tReady = t19('ready'), tTenK = t19('ten'), tAbs = t19('absorbs'), tChew = t19('chew');
  unsay('ms30', s19 - .3);
  // a second cube: GPU WORKERS
  node({ id: 'sq-w2', type: 'plot', about: 'A thin pencil square: the second worker\'s place.', at: { x: Q.w2[0], y: 0, z: Q.w2[1] }, params: { w: 200, d: 200, bare: 1 } }); show('sq-w2', tGpu - .5); key('sq-w2', 'draw', 0, 0); key('sq-w2', 'draw', tGpu - .5, 0); key('sq-w2', 'draw', tGpu - .1, 1, 'eio'); key('sq-w2', 'solid', 0, 1);
  clay('w2', 'A second GPU worker: a charcoal clay cube with a chip.', clayParams('ai-gpu'), Q.w2[0], Q.w2[1], { a: 0 }); show('w2', tGpu - .12); key('w2', 'rise', 0, 0); key('w2', 'rise', tGpu - .1, 0); key('w2', 'rise', tGpu + .6, 1); key('w2', 'busy', 0, 0);
  out('nm-ai2', 'typed', tGpu - .2, tGpu + .1); note('nm-gpu', 'GPU WORKERS, printed in front of the two cubes.', 'GPU WORKERS', Q.w2[0], Q.w2[1] + 157, tGpu + .1, { font: 'inter', px: 28, w: 340, dur: .4 });
  // the ticket rides to the belt's end and into worker 1; the chip glows; the finished print to the cup; the phone told
  const take1 = (id, t, wx, wz, wid, glow = 1.4) => { const x0 = X.valueAt(id, 'at.x', t) ?? 1100; key(id, 'at.x', t, x0); key(id, 'at.x', t + .35, 1150, 'ein'); key(id, 'at.z', t + .2, RZ); key(id, 'at.x', t + .6, wx - 70, 'eout'); key(id, 'at.z', t + .6, wz + 10, 'eout'); key(id, 'at.y', t + .35, BY); key(id, 'at.y', t + .6, 40, 'eout'); key(id, 'at.sc', t + .5, 1); key(id, 'at.sc', t + .68, .2, 'ein'); hide(id, t + .69);
    key(wid, 'busy', t + .6, 0); key(wid, 'busy', t + .8, 1, 'eout'); key(wid, 'busy', t + .6 + glow, 1); key(wid, 'busy', t + .9 + glow, 0, 'eio'); };
  key('job', 'at.x', tPull - .9, 760); key('job', 'at.x', tPull, 1100, 'eio'); key('job', 'at.z', 0, RZ); key('job', 'at.y', 0, BY);
  take1('job', tPull + .05, Q.ai[0], Q.ai[1], 'ai', tSave - tPull - .6);
  node({ id: 'done', type: 'pcard', about: 'The finished portrait, in neon colours.', at: { x: Q.ai[0] - 60, y: 120, z: Q.ai[1] + 40, a: 0 }, params: { photo: 'vibelens-selfie', w: 70 } }); key('done', 'noir', 0, 1);
  show('done', tSave); for (const [t, x, y, z, e] of [[tSave, Q.ai[0] - 60, 120, Q.ai[1] + 40], [tSave + .5, 1130, 300, 280, 'eout'], [tSave + 1.0, Q.s3[0], 150, Q.s3[1], 'ein'], [tSave + 1.2, Q.s3[0], 60, Q.s3[1], 'ein']]) { key('done', 'at.x', t, x, e); key('done', 'at.y', t, y, e); key('done', 'at.z', t, z, e); }
  hide('done', tSave + 1.22); hop('s3', tSave + 1.2, 8);
  send('told', 'A pale bead from the worker back to the phone: it is ready.', [[Q.ai[0] - 80, Q.ai[1] - 90], [1000, -330], [0, -330], [-240, -200]], tNotify, tReady - tNotify, { col: PALE, ease: 'eio', r: 13 });
  key('phone', 'ov', tReady, 3); key('phone', 'ov', tReady + .2, 0); key('phone', 'noir', 0, 0); key('phone', 'noir', tReady, 0); key('phone', 'noir', tReady + .3, 1);
  // ten thousand at once: requests pour in, tickets pack the belt
  const lapIn = (id, t) => { const za = RZ - 12 + rnd() * 24; key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.x', t, -160); key(id, 'at.x', t + .7, 334, 'linear'); key(id, 'at.z', t, za); key(id, 'at.a', t + .7, 1); key(id, 'at.a', t + .71, 0); };
  for (let i = 0; i < 26; i++) { const id = `rush-${i}`; node({ id, type: 'bead', about: 'A request in the rush.', at: { x: -160, y: 0, z: RZ, a: 0, sc: .001 }, params: { r: 9, color: TEAL, band: BAND } }); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); for (let t = tTenK - .2 + i * .8 / 26; t < END - .9; t += .8) lapIn(id, +t.toFixed(3)); }
  const slots = []; for (let c = 0; c < 5; c++) for (let r = 0; r < 2; r++) slots.push([1106 - c * 106, RZ - 33 + r * 66]);
  hud('users', [[tTenK - .4, 10000, 1.2]]);
  const packed = slots.map(([x, z], i) => { const id = `q-${i}`, t = tTenK + .2 + i * .3; tkN(id, 'A job ticket packed on the belt.', []); show(id, t); key(id, 'at.y', 0, BY); key(id, 'at.z', 0, z); key(id, 'at.sc', t, .3); key(id, 'at.sc', t + .2, 1, 'eout'); key(id, 'at.x', t, 540); key(id, 'at.x', t + .45 + (x - 540) / 1500, x, 'eout'); return id; });
  hud('m1k', [[tTenK + .3, 2, .01]]); key('hud', 'm1', tTenK + .28, 32); key('hud', 'm1', tTenK + .3, 2); key('hud', 'm1', t19('crashes') + .3, 9800, 'eio'); key('hud', 'm1', END, 9640, 'linear');
  say('absorbs', 'Absorbs the spike!', 860, -262, t19('shock') - .2, [700, -236], [680, -44], { bow: .2, px: 40, w: 420, lag: .6 });
  // the workers chew through it, one ticket each in turn
  packed.slice(0, 4).forEach((id, i) => { const t = tAbs - .4 + i * .75; take1(id, t, i % 2 ? Q.w2[0] : Q.ai[0], i % 2 ? Q.w2[1] : Q.ai[1], i % 2 ? 'w2' : 'ai', .45); });
  node({ id: 'n-workers', type: 'note', about: 'Worker 1 / Worker 2, by hand on a sage marker swatch.', at: { x: 1345, y: 0, z: 462 }, params: { text: 'Worker 1\nWorker 2', font: 'pen', px: 34, w: 260, stand: 0, hl: '#b9cbb0' } });
  key('n-workers', 'typed', 0, 0); key('n-workers', 'typed', tChew - .9, 0); key('n-workers', 'typed', tChew - .1, 1);
  ink('a-workers', 'A short arrow from Worker 1 / Worker 2 up to the two cubes.', bow([1300, 420], [1290, 330], .2), tChew, .25, { w: 2.4 });

  holdNote(X, 'hud', 0, END);
  return 'queue@desk (scripts/ai-app/queue.mjs): scenes 14–19: the spinner and LATENCY 12,000 ms, one request holding a server slot while a line to AI MODEL counts 12 s; six slots red, requests waiting along the path, GET / timing out with a 504; ACCEPT / DO with Postgres and the cup stepping to the front row and AI MODEL to the row\'s end; the clay café; the print into the cup, the belt rising, a ticket and what it says, Got it! in 30 ms; two GPU WORKERS, the flood packed on the belt, QUEUE 9,800.';
}
