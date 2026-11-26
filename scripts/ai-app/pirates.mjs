// The chapter "pirates" (scenes 9–13) as one take, pirates@desk, joined to launch@desk's last frame as it is on disk
// (stage.mjs carryFrom). Times are on this take's clock (0 = the video's 141.63 s). Built 2026-11-26 to the creator's
// sheets docs/ai-app-million-users/targets/09-two-nightmares.png and 10-who-are-you.png; plan
// docs/ai-app-million-users/plans/09-13-pirates.md, its review renders/ai-app/reviews/pirates/merged.md.
//  · Scene 9: the spike's beads were users (they turn the request colour and are served); NO LOCK: a paper bubble with
//    the request, a red open padlock; the id ticks 107 → 108, an unauthorized request runs through the server to the
//    cup and three prints fly back to the thief; the bot: a code bubble, AI MODEL rises beside the server, a red
//    stream phone → server → AI MODEL, 10,000 / HR, the note's AI BILL; the bill card counting to $2,840, the chart.
//  · Scene 10: the phone makes room, WHO? and ALLOWED? drop onto the path pressed together and split; WHO? glows, a
//    request waits under it; Continue with Google on the phone, OK, the request gets its band and passes; the server
//    hands back proof: the Session Cookie tag (a lookup in Postgres each time) or the JWT wristband.
//  · Scene 11: the wristband stamped; banded requests pass WHO? without stopping; the lookup arrow rubbed out.
//  · Scene 12: ALLOWED? glows; ALEX's request asks to delete JORDAN's photo and is stopped with a 403; so is the thief.
//  · Scene 13: the dial lands by the gate, five renders step its needle; the bot flood breaks on the gate in 429s; the
//    bill stops, SECURED.
import { ROW, RZ, SQ, C } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2, NOTE } from './stage.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6';
/** the gate's places on the path, and the phone's once it has made room; AI MODEL beside the server, one step back */
export const GATE = { who: -12, allowed: 186, rot: .87, phone: -260, w: 168 };
export const AI = { x: 602, z: -300 };
/** the dial's place by ALLOWED?'s front leg */
export const DIAL = { x: 148, z: 178 };

export function build(X) {
  const { T, node, key, S0, S1 } = X, t9 = (w, n = 0) => T('two-nightmares', w, n), t10 = (w, n = 0) => T('who-are-you', w, n), t11 = (w, n = 0) => T('the-wristband', w, n), t12 = (w, n = 0) => T('allowed', w, n), t13 = (w, n = 0) => T('rate-limit', w, n);
  carryFrom(X, 'launch@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, bow, hop, show, hide, land, leave, card, L, clay, thud, send, say, unsay, ring, hud, status, named } = K;
  const END = X.L;

  // ── the status note: the launch's, row for row, then its second row becomes the bill ──
  node({ id: 'hud', type: 'hud', about: 'The status note pinned at the top right: USERS, a second row (SERVED, then AI BILL), STATUS with its clay drop.', at: { x: 0, y: 0, z: 0 }, params: NOTE([['SERVED', '', '/500'], ['AI BILL', '$', '', 400], ['AI BILL', '$', '']], [['HEALTHY', null, 1], ['EXPOSED', null, '#a8503c'], ['DATA LEAK', null, '#a8503c'], ['BOT FLOOD', null, '#a8503c'], ['CRITICAL', '#e0775f', '#a8503c'], ['SECURED', null, 1]]) });
  for (const [ch, v] of [['rows', 3], ['users', 500], ['m1', 500], ['m1k', 0], ['state', 0], ['pin', 1], ['drop', 1], ['flat', 1]]) key('hud', ch, 0, v);

  // ── cameras ──
  // (the final pass, 2026-11-26) PATH, WHOCAM and ALLOW are measured views now (scripts/ai-app/frame-fit.mjs: 29–30 px clear,
  // PATH with the cards that lie in front of the row to z 420); by eye PATH cut 69 px off AI MODEL's top and WHOCAM 34
  const NINE = C(512, 40, -90, 38, 2480), BOT = [530, 40, -123, 0, 38, 2290, 20], BILL = C(405, 45, -215, 40, 1900), PATH = [385, 40, -25, 0, 38, 2690, 20], WHOCAM = [-179, 40, -77, 0, 40, 1630, 20], BANDCAM = C(322, 8, 664, 50, 1000), ALLOW = [-179, 40, -77, 0, 40, 1630, 20], WIDE = C(390, 40, -40, 38, 2850), DIALCAM = C(246, 40, -22, 38, 2080);
  cam(.3, X.valueAt('camera', 'orbit', 0)); cam(2.4, NINE, 'eio'); cam(12.1, C(514, 40, -90, 38, 2460));
  cam(13.4, BOT, 'eio'); cam(18.9, [532, 40, -123, 0, 38, 2268, 20]); cam(20.3, BILL, 'eio'); cam(25.6, C(407, 45, -215, 40, 1870));
  cam(27.0, PATH, 'eio'); cam(32.3, [387, 40, -25, 0, 38, 2668, 20]); cam(33.5, WHOCAM, 'eio'); cam(41.2, [-177, 40, -77, 0, 40, 1606, 20]);
  cam(42.6, PATH, 'eio'); cam(49.9, [387, 40, -25, 0, 38, 2668, 20]); cam(51.1, BANDCAM, 'eio'); cam(58.4, C(330, 8, 662, 50, 960));
  cam(59.8, PATH, 'eio'); cam(66.8, [387, 40, -25, 0, 38, 2668, 20]); cam(68.0, ALLOW, 'eio'); cam(69.9, [-177, 40, -77, 0, 40, 1606, 20]);
  cam(71.2, PATH, 'eio'); cam(80.3, [387, 40, -25, 0, 38, 2668, 20]); cam(81.4, DIALCAM, 'eio'); cam(84.5, C(246, 40, -22, 38, 2060));
  cam(85.5, PATH, 'eio'); cam(88.9, [387, 40, -25, 0, 38, 2668, 20]); cam(90.6, WIDE, 'eio'); cam(END, WIDE);

  // ═════════ scene 9 · two nightmares ═════════
  // beat A: the spike was real users. Their beads take the request colour and are served, one after another
  for (const id of ['reddit']) leave(id, .25, { dz: -700, dur: .5 });
  out('n-monday', 'typed', .2, .6); for (const id of ['a-monday', 'cone-top', 'cone-bot', 'red-db', 'red-s3']) out(id, 'draw', .2, .6);
  const spikes = X.I.filter(n => /^spike-\d+$/.test(n.id));
  spikes.forEach((n, i) => {
    n.params = { ...n.params, to: TEAL }; key(n.id, 'to', 0, 0); key(n.id, 'to', .25 + i * .008, 0); key(n.id, 'to', .7 + i * .008, 1, 'eio');
    const t = .95 + i * .03, x = X.valueAt(n.id, 'at.x', 0);
    key(n.id, 'at.x', t, x); key(n.id, 'at.x', t + .3, 350, 'ein'); key(n.id, 'at.sc', t + .18, 1); key(n.id, 'at.sc', t + .32, .001, 'ein'); hide(n.id, t + .33);
  });
  key('api', 'leds', .9, 0); key('api', 'leds', 2.5, 1, 'linear'); key('api', 'leds', 2.6, 0);

  // beat B: no lock on the door
  const tEnd = t9('endpoint'), tNo = t9('no'), tChange = t9('change'), tStart = t9('start'), tOther = t9('other');
  ink('path9', 'A dashed pencil path from the phone to the server: where requests travel.', [[104, 22], [212, 14], [322, 30]], tEnd - 1.1, .5, { dash: [9, 6], w: 2.4 });
  card('req', 'A paper strip, the request as it is sent: GET /photos?user_id=107, the number ticking to 108.', { w: 520, d: 88, color: '#fbfaf6', lines: [L('GET /photos?user_id={N}', 23, .52, { face: 'code' })] }, 200, -306, tEnd - .25, { rot: -.015, typed: .5 });
  key('req', 'n', 0, 107);
  ink('a-req', 'A curved arrow from the request strip down to the path.', bow([150, -252], [205, -6], .16), tEnd + .35, .35, { w: 2.6 });
  // the padlock: open, drawn in red at the server's door
  const PX = 268, PZ = 118;
  ink('lock-body', 'A small padlock drawn in red marker by the path: its body.', [[PX - 15, PZ - 9], [PX + 15, PZ - 9], [PX + 15, PZ + 13], [PX - 15, PZ + 13], [PX - 15, PZ - 9]], tNo, .25, { col: RED, w: 3, head: 0, plain: 1 });
  ink('lock-bow', 'The padlock\'s shackle, swung open.', [[PX - 9, PZ - 9], [PX - 10, PZ - 24], [PX - 1, PZ - 33], [PX + 9, PZ - 27], [PX + 11, PZ - 19]], tNo + .2, .25, { col: RED, w: 3, head: 0, plain: 1 });
  say('nolock', 'No lock', 150, 126, tNo + .1, [206, 122], [246, 120], { bow: -.3, px: 36, w: 200, lag: .5 });
  status(t9('lock') + .1, 1);

  // beat C: the id changed, other people's photos out
  key('req', 'n', tChange + .05, 107); key('req', 'n', tChange + .06, 108);
  ring('req-ring', 'A red marker ring round the changed number.', 392, -305, 40, 28, tChange + .15, { y: 2.6 });
  say('unauth', 'Unauthorized\nrequest', 228, -150, tStart - .1, [196, -92], [176, 2], { bow: .2, px: 32, w: 300 });
  const thiefEnd = send('thief', 'A red bead: the thief\'s request.', [[110, 20], [215, 14], [332, 34]], tStart, .55, { col: RED, r: 11, ease: 'ein' });
  ink('leak-out', 'A red dashed line from the server round the front of Postgres to the cup: the request reaches the photos.', [[535, 150], [740, 176], [950, 152], [1002, 132]], thiefEnd + .05, .5, { col: RED, dash: [9, 6], w: 2.6 });
  send('thief2', 'The thief\'s request, on to the cup.', [[540, 150], [740, 176], [950, 152], [1000, 132]], thiefEnd + .05, .5, { col: RED, r: 11 });
  ink('leak-back', 'A red dashed arc from the cup back to the phone: the photos leaving.', [[1010, 150], [760, 300], [330, 345], [120, 300]], tOther - .15, .8, { col: RED, dash: [10, 7], w: 2.8 });
  ['vibelens-photo', 'vibelens-selfie', 'vibelens-photo'].forEach((photo, i) => {
    const id = `leak-${i}`, t = tOther + .05 + i * .32, ex = 95 + i * 74, ez = 300 - i * 6;
    node({ id, type: 'pcard', about: 'A small portrait print: someone else\'s private photo, pulled out of storage.', at: { x: ROW.s3, y: 70, z: RZ + 6, rot: 0, a: 0, sc: .5 }, params: { photo, w: 86 } });
    show(id, t);
    for (const [tt, x, y, z, e] of [[t, ROW.s3, 70, RZ + 6], [t + .22, ROW.s3 - 30, 190, RZ + 60, 'eout'], [t + .62, 520, 150, 330], [t + .95, ex, 2, ez, 'ein']]) { key(id, 'at.x', tt, x, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, z, e); }
    key(id, 'at.sc', t, .5); key(id, 'at.sc', t + .22, 1.05, 'eout'); key(id, 'at.sc', t + .95, 1.05);
    key(id, 'at.rot', t, 0); key(id, 'at.rot', t + .95, -.22 + i * .2, 'eio');
  });
  card('ok200', 'A paper strip: PRIVATE PHOTOS · 200 OK, the server\'s answer.', { w: 400, d: 70, color: '#fbfaf6', lines: [L('PRIVATE PHOTOS · 200 OK', 25, .52, { face: 'strong' })] }, 1015, -250, t9('private') - .1, { rot: .02 });
  ink('ok200-u', 'A red underline under 200 OK.', [[1108, -226], [1150, -224], [1198, -227]], t9('photos') + .1, .25, { col: RED, w: 3.4, head: 0, y: 2.6, plain: 1 });
  status(t9('private') + .1, 2);

  // beat D: the bot. The first nightmare clears as the camera moves
  const c1 = 12.0;
  leave('req', c1, { dz: -600 }); out('req-ring', 'draw', c1, c1 + .2); out('a-req', 'draw', c1, c1 + .25); unsay('nolock', c1); unsay('unauth', c1);
  for (const id of ['lock-body', 'lock-bow', 'leak-out', 'leak-back', 'ok200-u', 'path9']) out(id, 'draw', c1, c1 + .3);
  leave('ok200', c1 + .05, { dx: 700, dz: 0 }); [0, 1, 2].forEach(i => leave(`leak-${i}`, c1 + .1 + i * .06, { dx: -700, dz: 0 }));
  const tWrites = t9('writes'), tSpams = t9('spams'), tTenK = t9('ten'), tReal = t9('real'), tForty = t9('forty');
  card('bot', 'A paper strip with the bot\'s two lines of code.', { w: 470, d: 132, color: '#fbfaf6', lines: [L('for i in range(10000):', 23, .32, { face: 'code', x: .06, align: 'left' }), L('  post("/generate")', 23, .7, { face: 'code', x: .06, align: 'left' })] }, 120, -340, tWrites - .45, { rot: -.02, typed: .7 });
  say('botscript', 'BOT SCRIPT', -30, -232, t9('bot') - .1, [-70, -252], [-110, -300], { bow: -.3, px: 30, w: 240, lag: .3 });
  // AI MODEL rises on its square beside the server, named
  node({ id: 'sq-ai', type: 'plot', about: 'A thin pencil square: AI MODEL\'s place, beside the server.', at: { x: AI.x, y: 0, z: AI.z }, params: { w: 200, d: 200, bare: 1 } });
  key('sq-ai', 'draw', 0, 0); key('sq-ai', 'draw', tWrites - .2, 0); key('sq-ai', 'draw', tWrites + .25, 1, 'eio'); key('sq-ai', 'solid', 0, 1);
  clay('ai', 'AI MODEL: a charcoal clay cube with a chip on top, the model that renders every filter (paid by the image).', clayParams('ai-gpu'), AI.x, AI.z);
  key('ai', 'rise', 0, 0); key('ai', 'rise', tWrites + .15, 0); key('ai', 'rise', tWrites + .85, 1); key('ai', 'busy', 0, 0); key('ai', 'hot', 0, 0);
  note('nm-ai', 'AI MODEL, printed behind its square.', 'AI MODEL', AI.x, AI.z - 128, tWrites + .7, { font: 'inter', px: 28, w: 300, dur: .35 });
  // the flood: red beads phone → server, out of the server's back into AI MODEL, round and round
  const rnd = (() => { let s = 4243; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const flood = (pre, n, t0, t1, period, lap, band) => { for (let i = 0; i < n; i++) { const id = `${pre}-${i}`; node({ id, type: 'bead', about: 'A red bead: one request from the bot.', at: { x: 104, y: 0, z: 20, a: 0, sc: .001 }, params: { r: 8.5, color: RED, ...(band && { band }) } }); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); for (let t = t0 + i * period / n; t < t1 - .2; t += period) lap(id, +t.toFixed(3)); } };
  const lapBot = (id, t) => {
    const za = 20 + (rnd() - .5) * 70, zb = 50 + (rnd() - .5) * 120, d1 = .42 + rnd() * .1, zo = 5 + rnd() * 50, xm = 572 + rnd() * 60, xe = AI.x - 50 + rnd() * 100, t2 = t + d1 + .1, d2 = .36;
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout');
    key(id, 'at.x', t, 104); key(id, 'at.x', t + d1, 338, 'ein'); key(id, 'at.z', t, za); key(id, 'at.z', t + d1, zb);
    key(id, 'at.a', t + d1, 1); key(id, 'at.a', t + d1 + .01, 0);
    key(id, 'at.x', t2 - .01, 540); key(id, 'at.z', t2 - .01, zo); key(id, 'at.a', t2 - .01, 0); key(id, 'at.a', t2, 1);
    key(id, 'at.x', t2 + d2 * .4, xm, 'eout'); key(id, 'at.z', t2 + d2 * .4, -60); key(id, 'at.x', t2 + d2, xe); key(id, 'at.z', t2 + d2, AI.z + 84, 'ein'); key(id, 'at.sc', t2 + d2 - .05, 1); key(id, 'at.sc', t2 + d2 + .04, .001); key(id, 'at.a', t2 + d2 + .04, 1); key(id, 'at.a', t2 + d2 + .05, 0);
  };
  flood('bot', 64, tSpams, 25.3, 1.0, lapBot);
  ink('bot-top', 'A dashed arrow over the stream.', [[106, -52], [212, -100], [318, -82]], tSpams + .1, .35, { dash: [8, 6], w: 2.4, col: RED });
  ink('bot-bot', 'A dashed arrow under the stream.', [[106, 102], [212, 150], [318, 144]], tSpams + .15, .35, { dash: [8, 6], w: 2.4, col: RED });
  // the phone's Generate pill, pressed again and again
  key('phone', 'gen', tSpams - .3, 0); for (let t = tSpams - .1; t < 25.2; t += .38) { key('phone', 'gen', t, .15); key('phone', 'gen', t + .2, 1, 'eout'); key('phone', 'gen', t + .36, .15, 'ein'); }
  key('phone', 'gen', 25.6, .15); key('phone', 'gen', 25.9, 0);
  card('tenk', 'A paper strip: 10,000 / HR, how often the bot presses Generate.', { w: 250, d: 62, color: '#fbfaf6', lines: [L('10,000 / HR', 30, .52, { face: 'strong' })] }, 215, 262, tTenK - .05, { rot: .025 });
  ink('tenk-u', 'A red underline under 10,000 / HR.', [[118, 286], [215, 289], [312, 285]], t9('thousand') + .2, .25, { col: RED, w: 3.4, head: 0, y: 2.6, plain: 1 });
  key('ai', 'busy', tSpams + .5, 0); key('ai', 'busy', tSpams + 1.0, 1);
  hud('m1k', [[tSpams, 1, .01]]); key('hud', 'm1', tSpams - .02, 500); key('hud', 'm1', tSpams, 12); key('hud', 'm1', tTenK, 12); key('hud', 'm1', 18.8, 480, 'eio');
  status(t9('button'), 3);

  // beat E: the bill
  unsay('botscript', 18.9); leave('bot', 18.9, { dx: -700, dz: 0 }); leave('tenk', 19.0, { dx: -700, dz: 0 }); out('tenk-u', 'draw', 18.9, 19.1);
  key('ai', 'hot', 19.4, 0); key('ai', 'hot', 21.2, 1, 'eio');
  // the jam: beads that do not get through, piled between the server and the cube
  for (let i = 0; i < 26; i++) { const id = `jam-${i}`, t = 19.3 + i * .09, x = 568 + rnd() * 68, z = AI.z + 96 + i * 8.5 + rnd() * 10; node({ id, type: 'bead', about: 'A red bead stuck in the jam before AI MODEL.', at: { x, y: 0, z, a: 0, sc: .001 }, params: { r: 8.5, color: RED } }); show(id, t); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .12, 1, 'eout'); key(id, 'at.y', t, 0); }
  card('bill', 'A white card: AI BILL, the money spent on renders, counting up.', { w: 300, d: 170, color: '#fbfaf6', lines: [L('AI BILL', 27, .26, { face: 'strong' }), L('${N}', 62, .66, { face: 'strong', col: '#b23a28' })] }, 318, -330, tReal - .15, { rot: -.03 });
  key('bill', 'n', 0, 480); key('bill', 'n', tReal + .2, 480); key('bill', 'n', 24.0, 2840, 'eio');
  card('chart', 'A white card: a red line climbing, 40 MINS.', { w: 280, d: 160, color: '#fbfaf6', lines: [L('40 MINS', 26, .8, { face: 'strong' })] }, 322, -512, tForty - .1, { rot: .03 });
  ink('chart-line', 'The chart\'s red line, climbing.', [[222, -486], [260, -500], [290, -492], [330, -526], [364, -518], [416, -568]], tForty + .25, .5, { col: RED, w: 3.6, y: 2.8, plain: 1 });
  key('hud', 'm1', tReal + .2, 480); key('hud', 'm1', 24.0, 2840, 'eio'); status(t9('credit'), 4);

  // ═════════ scene 10 · who are you? ═════════
  // the flood stops; what belonged to the bill clears; the phone makes room for the gate
  const s10 = S0('who-are-you'), tAuthN = t10('authentication'), tAuthZ = t10('authorization'), tRate = t10('rate'), tSplit = t10('split');
  for (let i = 0; i < 26; i++) { const id = `jam-${i}`, t = s10 + .2 + i * .02; key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .2, .001, 'ein'); hide(id, t + .21); }
  leave('bill', s10 + .3, { dx: -800, dz: 0 }); leave('chart', s10 + .36, { dx: -800, dz: 0 }); out('chart-line', 'draw', s10 + .2, s10 + .4);
  out('bot-top', 'draw', s10, s10 + .3); out('bot-bot', 'draw', s10, s10 + .3);
  key('ai', 'hot', s10 + .2, 1); key('ai', 'hot', s10 + 1.4, 0, 'eio'); key('ai', 'busy', s10 + .2, 1); key('ai', 'busy', s10 + 1.4, 0, 'eio');
  for (const id of ['phone', 'lbl-phone']) { key(id, 'at.x', s10 + .45, ROW.phone); key(id, 'at.x', tAuthN - .05, GATE.phone, 'eio'); }
  // the two arches: they land pressed together, then split to their places
  const LUMP = { who: 30, allowed: 150 };
  clay('who', 'WHO?: a terracotta clay arch on the path, the first gate (authentication).', { ...clayParams('ai-arch-who', GATE.w), tintTo: '#b4b2ac', glowCol: '#ff8a3a' }, LUMP.who, RZ, { rot: GATE.rot, a: 0 });
  clay('allowed', 'ALLOWED?: a terracotta clay arch on the path, the second gate (authorization).', { ...clayParams('ai-arch-allowed', GATE.w), tintTo: '#b4b2ac', glowCol: '#ff8a3a' }, LUMP.allowed, RZ, { rot: GATE.rot, a: 0 });
  for (const id of ['who', 'allowed']) { key(id, 'glow', 0, 0); key(id, 'tint', 0, 0); }
  const lw = thud('who', tAuthN), la = thud('allowed', tAuthZ);
  hop('api', lw + .02, 4); hop('api', la + .02, 4);
  note('click-1', 'click, by hand, where the arch lands.', 'click', LUMP.who - 78, 150, lw, { px: 28, w: 140, dur: .2 }); note('click-2', 'click, by hand.', 'click', LUMP.allowed + 96, 150, la, { px: 28, w: 140, dur: .2 });
  out('click-1', 'typed', lw + 1.2, lw + 1.5); out('click-2', 'typed', la + 1.0, la + 1.3);
  say('authn', 'Authentication', -90, -296, lw - .25, [-30, -258], [10, -80], { bow: .2, px: 34, w: 320, dur: .55 });
  say('authz', 'Authorization', 240, -296, la - .25, [200, -258], [170, -80], { bow: -.2, px: 34, w: 320, dur: .55 });
  say('rate0', 'Rate limiting', 120, 268, tRate, [150, 236], [150, 190], { bow: .1, px: 32, w: 300, lag: .5 });
  ring('rate-ring', 'A dashed pencil circle by the gate: where the rate limiter will stand.', 150, 152, 34, 30, tRate + .15, { col: 'rgba(58,53,48,.8)', w: 2.2 });
  unsay('rate0', 29.2); out('rate-ring', 'draw', 29.2, 29.45);
  for (const [id, a, b] of [['who', LUMP.who, GATE.who], ['allowed', LUMP.allowed, GATE.allowed]]) { key(id, 'at.x', tSplit - .12, a); key(id, 'at.x', tSplit - .02, a + (b > a ? -5 : 5), 'eout'); key(id, 'at.x', tSplit + .4, b, 'eio'); }
  ink('path', 'The dashed path from the phone through both arches to the server.', [[-162, RZ], [-60, RZ - 1], [90, RZ + 1], [255, RZ], [334, RZ]], tSplit + .45, .55, { dash: [9, 6], w: 2.4, head: 0 });

  // authentication: who are you?
  const tWho = t10('who'), tCont = t10('continue'), tGoogle = t10('google'), tPass = t10('passwords'), tOnce = t10('once');
  unsay('authz', 32.3); unsay('authn', 35.0);
  key('who', 'glow', tWho, 0); key('who', 'glow', tWho + .35, .75, 'eout');
  send('u1', 'A request from the phone: it stops under WHO?.', [[-160, RZ], [-70, RZ], [GATE.who - 6, RZ]], tWho - .7, .8, { col: TEAL, keep: 1 });
  note('n-oauth', 'OAuth, by hand, between the phone and the gate.', 'OAuth', -132, -252, t10('oh-auth') - .05, { px: 46, w: 240, dur: .4 });
  ink('a-oauth-1', 'A curved arrow from OAuth to the phone.', bow([-176, -226], [-200, -186], -.3), t10('oh-auth') + .4, .3, { w: 2.6 });
  ink('a-oauth-2', 'A curved arrow from OAuth to the WHO? arch.', bow([-86, -232], [-46, -150], .3), t10('oh-auth') + .5, .3, { w: 2.6 });
  const ph = X.I.find(n => n.id === 'phone'); ph.params = { ...ph.params, overlays: [{ kind: 'oauth', logo: 'logo-google' }] };
  key('phone', 'ov', 0, 0); key('phone', 'ov', tCont - .45, 0); key('phone', 'ov', tCont - .1, 1); key('phone', 'ovk', 0, 0); key('phone', 'ovk', tGoogle - .1, .35); key('phone', 'ovk', tGoogle + .35, .7, 'eout'); key('phone', 'ovk', tGoogle + .6, 1);
  note('n-ok', 'OK, by hand, circled.', 'OK', -110, 168, tGoogle + .55, { px: 40, w: 120, dur: .2 }); ring('ok-ring', 'A pen circle round OK.', -110, 170, 44, 30, tGoogle + .7, { col: 'rgba(58,53,48,.9)', w: 2.4 });
  // verified: the request gets its band (a pale cloth band) and the arch lets it through
  node({ id: 'u1b', type: 'bead', about: 'The same request, verified: it wears a pale cloth band now.', at: { x: GATE.who - 6, y: 0, z: RZ, a: 0 }, params: { r: 10, color: TEAL, band: BAND } });
  const tBand = tGoogle + .7; hide('u1', tBand); show('u1b', tBand); hop('u1b', tBand, 12);
  card('pw', 'A typed strip: password: ********, struck through (none is stored).', { w: 280, d: 50, color: '#fbfaf6', lines: [L('password: ********', 16, .54, { face: 'code' })] }, 72, 158, tPass - .7, { rot: .02 });
  ink('pw-x', 'A red line through the password strip.', [[-40, 162], [72, 155], [186, 160]], tPass, .3, { col: RED, w: 3.4, head: 0, y: 2.6, plain: 1 });
  // once verified: back to the path; the request reaches the server, which hands back proof
  const c2 = 41.2;
  out('n-oauth', 'typed', c2, c2 + .3); for (const id of ['a-oauth-1', 'a-oauth-2', 'ok-ring', 'pw-x']) out(id, 'draw', c2, c2 + .25); out('n-ok', 'typed', c2, c2 + .25); leave('pw', c2, { dz: 500 });
  key('phone', 'ov', c2 + .2, 1); key('phone', 'ov', c2 + .5, 0);
  key('who', 'glow', c2, .75); key('who', 'glow', c2 + .6, 0, 'eio');
  key('u1b', 'at.x', tOnce + .3, GATE.who - 6); key('u1b', 'at.x', tOnce + 1.2, 332, 'eio'); key('u1b', 'at.sc', tOnce + 1.1, 1); key('u1b', 'at.sc', tOnce + 1.25, .001, 'ein'); hide('u1b', tOnce + 1.26);
  hop('api', t10('hands'), 12); key('api', 'leds', t10('hands') - .3, 0); key('api', 'leds', t10('hands') + .5, 1, 'linear'); key('api', 'leds', t10('hands') + .6, 0);
  // the proof flies back to the phone: a small tag
  node({ id: 'proof', type: 'card', about: 'A small paper tag flying from the server to the phone: proof of identity.', at: { x: 330, y: 60, z: RZ, a: 0 }, params: { w: 78, d: 40, lines: [L('ID', 20, .54, { face: 'strong' })] } });
  { const t = t10('proof') - .1; show('proof', t); for (const [tt, x, y, z, e] of [[t, 330, 120, RZ], [t + .45, 40, 230, 130, 'eout'], [t + .9, -200, 30, 200, 'ein']]) { key('proof', 'at.x', tt, x, e); key('proof', 'at.y', tt, y, e); key('proof', 'at.z', tt, z, e); } hide('proof', t + .92); }
  // either a session cookie: a coat-check ticket the server looks up in the database
  const tCookie = t10('session'), tLooks = t10('looks'), tJwt = t10('j-w-t');
  node({ id: 'cookie', type: 'ltag', about: 'A luggage tag on a string: Session Cookie, a coat-check number.', at: { x: -40, y: 90, z: 312, rot: .1, a: 0 }, params: { w: 300, d: 140, title: 'Session Cookie', box: 'No. 27' } });
  land('cookie', tCookie - .1, { rot: -.03 }); key('cookie', 'typed', 0, 1);
  ink('lookup', 'A dashed arrow from the tag round the front of the row to Postgres: the server looks the number up.', [[118, 322], [300, 358], [500, 336], [612, 252], [664, 152]], tLooks - .1, .8, { dash: [9, 6], w: 2.4 });
  hop('pg', t10('database'), 12);
  card('lookups', 'A paper card under Postgres: DATABASE LOOKUPS, counted each time the server asks the database.', { w: 204, d: 84, color: '#fbfaf6', lines: [L('DATABASE', 16, .28, { face: 'strong' }), L('LOOKUPS  {N}', 24, .66, { face: 'strong' })] }, 748, 316, tLooks + .5, { rot: .02 });
  key('lookups', 'n', 0, 1); for (const [t, v] of [[49.0, 2], [49.5, 3]]) { key('lookups', 'n', t - .01, v - 1); key('lookups', 'n', t, v); hop('pg', t, 6); }
  // or a JWT: the wristband unrolls in front of the row
  const BX = 330, BZ = 640;
  node({ id: 'band', type: 'band', about: 'A fabric wristband lying on the paper: a black end JWT, then HEADER, PAYLOAD, SIGNATURE, a metal clasp.', at: { x: BX, y: 0, z: BZ, rot: .03 }, params: { len: 480, w: 54 } });
  key('band', 'roll', 0, 0); key('band', 'roll', tJwt, 0); key('band', 'roll', tJwt + 1.0, 1, 'eio'); key('band', 'seal', 0, 0);

  // ═════════ scene 11 · the signed wristband ═════════
  const tSigned = t11('signed'), tStamp = t11('stamp'), tFlash = t11('flash'), tWithout = t11('without');
  const SX = BX + 157, SZ = BZ + 2;
  node({ id: 'stamp', type: 'stamp', about: 'A rubber stamp that comes down on the wristband by itself.', at: { x: SX, y: 70, z: SZ + 300, a: 0 }, params: {} });
  show('stamp', tSigned - 1.5);
  for (const [t, y, e] of [[tSigned - 1.5, 70], [tSigned - .6, 70], [tSigned - .28, 92, 'eio'], [tSigned, 3, 'ein'], [tStamp, 3], [tStamp + .2, 80, 'eout'], [tStamp + .6, 80]]) key('stamp', 'at.y', t, y, e);
  for (const [t, z, e] of [[tSigned - 1.5, SZ + 300], [tSigned - .6, SZ, 'eout'], [tStamp + .2, SZ], [tStamp + .6, SZ + 300, 'ein']]) key('stamp', 'at.z', t, z, e);
  key('stamp', 'at.rz', tSigned - 1.5, .0); key('stamp', 'at.rz', tSigned - .28, -.08, 'eio'); key('stamp', 'at.rz', tSigned, 0, 'ein'); hide('stamp', tStamp + .6);
  key('band', 'seal', tSigned, 0); key('band', 'seal', tSigned + .05, 1);
  // every request flashes it: banded beads pass WHO? without stopping
  say('carried', 'carried by\nthe request', 226, 268, tFlash - 1.0, [196, 226], [140, 86], { bow: -.2, px: 32, w: 240 });
  const passes = [59.6, 60.5, 61.3, 62.1, 62.9, 63.7, 64.5, 65.3];
  passes.forEach((t, i) => {
    send(`jw-${i}`, 'A request wearing its band: it passes WHO? without stopping.', [[-160, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [334, RZ]], t, 1.05, { col: TEAL, band: BAND, ease: 'linear', r: 12 });
    key('who', 'glow', t + .3, 0); key('who', 'glow', t + .42, .9, 'eout'); key('who', 'glow', t + .7, 0, 'ein');
    key('api', 'leds', t + .95, 0); key('api', 'leds', t + 1.35, 1, 'linear'); key('api', 'leds', t + 1.4, 0);
  });
  // without checking the database: the lookup arrow rubbed out, the cookie goes, the count to 0 and away
  out('lookup', 'draw', tWithout, tWithout + .45); leave('cookie', tWithout + .15, { dx: -700, dz: 0 });
  key('lookups', 'n', t11('database') - .01, 3); key('lookups', 'n', t11('database'), 0); leave('lookups', 66.5, { dz: 500, dx: 0 });
  unsay('carried', 66.3);
  key('band', 'roll', 66.4, 1); key('band', 'roll', 66.9, 0, 'eio');

  // ═════════ scene 12 · are you allowed? ═════════
  const tAllowed = t12('allowed'), tAlex = t12('alex'), tDelete = t12('delete'), tJordan = t12("jordan's"), tChecks = t12('checks');
  say('authz2', 'Authorization', 200, -300, t12('authorization'), [176, -262], [180, -86], { bow: -.15, px: 34, w: 320 });
  key('allowed', 'glow', tAllowed, 0); key('allowed', 'glow', tAllowed + .35, 1, 'eout'); key('allowed', 'glow', 77.6, 1); key('allowed', 'glow', 78.2, 0, 'eio');
  unsay('authz2', 70.0);
  // Alex's request, with its flag; it passes WHO?, stops under ALLOWED?
  const A0 = tAlex - .8, AX = GATE.allowed - 8;
  send('alex', 'ALEX\'s request, wearing its band.', [[-160, RZ], [GATE.who, RZ], [AX, RZ]], A0, 1.3, { col: TEAL, band: BAND, keep: 1, ease: 'eout' });
  key('who', 'glow', A0 + .5, 0); key('who', 'glow', A0 + .62, .9, 'eout'); key('who', 'glow', A0 + .9, 0, 'ein');
  const ride = (cid, bid, dx, dz) => { for (const [t, v, e] of X.K.get(`${bid}|at.x`)) key(cid, 'at.x', t, v + dx, e); key(cid, 'at.z', 0, RZ + dz); };
  node({ id: 'flag-alex', type: 'card', about: 'A small name flag riding with the request: ALEX.', at: { x: -160, y: 0, z: RZ + 84, rot: -.04, a: 0 }, params: { w: 96, d: 38, lines: [L('ALEX', 20, .55, { face: 'strong' })] } });
  show('flag-alex', A0 + .1); ride('flag-alex', 'alex', 0, 84);
  card('del', 'A typed strip by the request: DELETE jordan/photo_7.', { w: 320, d: 54, color: '#fbfaf6', lines: [L('DELETE jordan/photo_7', 16, .54, { face: 'code' })] }, 120, 322, tDelete - .1, { rot: -.02 });
  // Jordan's photo stands out of the cup, named
  node({ id: 'jordan', type: 'pcard', about: 'JORDAN\'s photo, the one the request wants to delete.', at: { x: 392, y: 90, z: 318, rot: .19, a: 0 }, params: { photo: 'vibelens-photo', w: 104 } });
  land('jordan', tJordan - .15, { rot: .06 });
  card('flag-jordan', 'A small name strip by the photo: JORDAN.', { w: 124, d: 40, lines: [L('JORDAN', 20, .55, { face: 'strong' })] }, 516, 330, tJordan + .1, { rot: .04 });
  ink('del-to', 'A short arrow from the DELETE strip to the photo it names.', [[286, 320], [308, 318], [330, 319]], tJordan + .2, .2, { w: 2.4 });
  // the check: the owner is not the asker. The request is thrown back and crumbles; one 403
  card('owner', 'A paper card above the gate: the photo\'s owner against who asks.', { w: 330, d: 96, color: '#fbfaf6', lines: [L('owner:  JORDAN', 20, .3, { face: 'code' }), L('asked by:  ALEX', 20, .72, { face: 'code' })] }, 190, -322, tChecks - .15, { rot: .02 });
  ink('owner-x', 'A red cross beside the two names: they do not match.', [[336, -350], [368, -294]], t12('ownership'), .15, { col: RED, w: 4, head: 0, y: 2.8, plain: 1 });
  ink('owner-y', 'The cross\'s other stroke.', [[368, -350], [336, -294]], t12('ownership') + .12, .15, { col: RED, w: 4, head: 0, y: 2.8, plain: 1 });
  const tStop = t12('ownership') + .2;
  for (const id of ['alex', 'flag-alex']) { key(id, 'at.x', tStop, AX); key(id, 'at.x', tStop + .22, AX - 86, 'eout'); }
  key('alex', 'at.sc', tStop + .25, 1); key('alex', 'at.sc', tStop + .5, .001, 'ein'); hide('alex', tStop + .51); hide('flag-alex', tStop + .51);
  card('f403', 'A red strip on the path: 403 FORBIDDEN.', { w: 290, d: 58, color: '#f6e3dc', lines: [L('403 FORBIDDEN', 26, .54, { face: 'strong', col: '#a8321f' })] }, 196, 250, tStop + .3, { rot: -.03 });
  leave('del', tStop + .3, { dz: 500 });
  // the thief from scene 9 hits the same arch
  const t8 = tStop + .9;
  send('thief3', 'The thief\'s request from before (user_id=108): it has a band, but the photos are not its own.', [[-160, RZ], [GATE.who, RZ], [AX, RZ], [AX - 80, RZ]], t8, .95, { col: RED, band: BAND, ease: 'eout' });
  node({ id: 'flag-thief', type: 'card', about: 'A small typed strip riding with it: user_id=108.', at: { x: -160, y: 0, z: RZ + 84, rot: .03, a: 0 }, params: { w: 170, d: 36, color: '#fbfaf6', lines: [L('user_id=108', 15, .55, { face: 'code' })] } });
  show('flag-thief', t8 + .05); ride('flag-thief', 'thief3', 0, 84); hide('flag-thief', t8 + 1.05);
  say('same', 'same theft,\nnow stopped', -250, 318, t8 + .25, null, null, { px: 30, w: 300, dur: .6 });

  // ═════════ scene 13 · five an hour ═════════
  const s13 = S0('rate-limit'), tLim = t13('rate'), tFree = t13('free'), tSlam = t13('slam'), t429 = t13('four-twenty-nine'), tWallet = t13('wallet');
  leave('f403', s13, { dz: 500 }); leave('owner', s13, { dz: -600 }); for (const id of ['owner-x', 'owner-y']) out(id, 'draw', s13 - .1, s13 + .1); leave('flag-jordan', s13 + .05, { dz: 500 }); leave('jordan', s13, { dz: 500 }); out('del-to', 'draw', s13 - .1, s13 + .1); unsay('same', s13 + .5);
  // the dial lands by the gate, on its pencil circle
  hop('allowed', t13('bouncer'), 8);
  ring('rate-ring2', 'The pencil circle by the gate again: the rate limiter\'s place.', DIAL.x, DIAL.z, 44, 34, t13('beside'), { col: 'rgba(58,53,48,.8)', w: 2.2 });
  node({ id: 'dial', type: 'dial', about: 'The rate limiter: a small dial by the gate, 5 / HOUR, its needle counting renders.', at: { x: DIAL.x, y: 240, z: DIAL.z, a: 0 }, params: { r: 46, max: 5, label: '5 / HOUR' } });
  const ld = thud('dial', tLim, { h: 240, hop: 6 }); key('dial', 'v', 0, 0); key('dial', 'over', 0, 0);
  say('rate', 'Rate limiter', -10, 250, tLim + .1, [48, 232], [96, 200], { bow: -.2, px: 34, w: 300, dur: .5 });
  card('free', 'A paper strip: FREE · 5 AI RENDERS / HOUR, the rule.', { w: 390, d: 58, color: '#fbfaf6', lines: [L('FREE · 5 AI RENDERS / HOUR', 23, .54, { face: 'strong' })] }, 340, 306, tFree - .1, { rot: .015 });
  card('count', 'A paper card: renders counted this hour, 1 to 5.', { w: 250, d: 58, color: '#fbfaf6', lines: [L('THIS HOUR:  {N} / 5', 23, .54, { face: 'strong' })] }, 20, 372, tFree + .3, { rot: -.02 }); key('count', 'n', 0, 0);
  [0, 1, 2, 3, 4].forEach(i => { const t = tFree + .55 + i * .42; send(`r-${i}`, 'A render request with its band: counted by the dial as it passes.', [[-160, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [334, RZ]], t, .9, { col: TEAL, band: BAND, ease: 'linear' }); key('dial', 'v', t + .55, i); key('dial', 'v', t + .68, i + 1, 'eout'); key('count', 'n', t + .6, i); key('count', 'n', t + .61, i + 1); });
  // the bots slam into the gate: 429s
  unsay('rate', 84.5); leave('free', 84.5, { dz: 500 }); leave('count', 84.55, { dz: 500 });
  const lapSlam = (id, t) => {
    const za = RZ - 16 + rnd() * 32, d1 = .42 + rnd() * .08, bx = 40 + rnd() * 70, bz = RZ + (rnd() < .5 ? -1 : 1) * (70 + rnd() * 120), by = 30 + rnd() * 60;
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .06, 1, 'eout');
    key(id, 'at.x', t, -168); key(id, 'at.x', t + d1, 112, 'ein'); key(id, 'at.z', t, za); key(id, 'at.z', t + d1, za);
    key(id, 'at.y', t, 0); key(id, 'at.y', t + d1, 0); key(id, 'at.y', t + d1 + .14, by, 'eout'); key(id, 'at.y', t + d1 + .34, 0, 'ein');
    key(id, 'at.x', t + d1 + .34, bx, 'eout'); key(id, 'at.z', t + d1 + .34, bz, 'eout');
    key(id, 'at.sc', t + d1 + .3, 1); key(id, 'at.sc', t + d1 + .5, .001, 'ein'); key(id, 'at.a', t + d1 + .5, 1); key(id, 'at.a', t + d1 + .51, 0);
  };
  flood('slam', 34, tSlam, 88.7, 1.0, lapSlam, BAND);
  key('dial', 'over', tSlam, 0); key('dial', 'over', tSlam + .25, 1); key('dial', 'over', 88.9, 1); key('dial', 'over', 89.5, 0, 'eio');
  
  for (let i = 0; i < 7; i++) { const id = `chip-${i}`, t = tSlam + .35 + i * .22, a = -2.4 + i * .52, [ex, ez] = [[-70, 250], [60, 330], [190, 262], [300, 322], [-120, 340], [420, 268], [-176, 268]][i];
    node({ id, type: 'card', about: 'A paper chip thrown off the gate: 429.', at: { x: 110, y: 40, z: RZ + 60, rot: a, a: 0 }, params: { w: 100, d: 46, color: '#f6e3dc', lines: [L('429', 27, .56, { face: 'strong', col: '#a8321f' })] } });
    show(id, t); for (const [tt, x, y, z, e] of [[t, 110, 50, RZ + 60], [t + .2, (ex + 110) / 2, 110, (ez + RZ + 60) / 2, 'eout'], [t + .42, ex, 0, ez, 'ein']]) { key(id, 'at.x', tt, x, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, z, e); }
    key(id, 'at.rot', t, a); key(id, 'at.rot', t + .42, a * .25, 'eout'); leave(id, 88.9 + i * .04, { dx: -500, dz: 0, dur: .35 }); }
  card('s429', 'A red strip above the gate: 429 TOO MANY REQUESTS.', { w: 470, d: 66, color: '#f6e3dc', lines: [L('429 TOO MANY REQUESTS', 27, .54, { face: 'strong', col: '#a8321f' })] }, 90, -318, t429 - .05, { rot: -.015 });
  leave('s429', 89.6, { dz: -600 });
  // the wallet stops burning: the bill stands still, in plain ink; SECURED
  hud('m1k', [[tWallet + .3, 2, .01]]); status(tWallet + .35, 5);
  out('rate-ring2', 'draw', 89.2, 89.5);

  holdNote(X, 'hud', 0, END);
  return 'pirates@desk (scripts/ai-app/pirates.mjs): scenes 9–13 to the creator\'s sheets 09 and 10: the leak (request strip, red padlock, prints out of the cup), the bot flood into AI MODEL and the bill; the phone makes room, WHO? and ALLOWED? land and split; Continue with Google, the band; Session Cookie tag with its lookup, the JWT wristband stamped; ALEX\'s delete stopped with a 403; the dial, the 429s, SECURED.';
}
