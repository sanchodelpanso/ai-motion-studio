// The chapter "scale" (scenes 28–32) as one take, scale@desk, joined to vector@desk's last frame (stage.mjs carryFrom).
// Times are on this take's clock (0 = the video's 556.98 s). Built 2026-11-26; plan
// docs/ai-app-million-users/plans/28-32-scale.md, its review renders/ai-app/reviews/scale/merged.md. The creator's
// final map gives the two changes: a brushed-metal LOAD BALANCER with a padlock between the phone and the gate, and
// four small server blocks where the one stood. Views are measured (frame-fit.mjs).
//  · Scene 28: ticks for cache, queue and search; USERS 150,000, a stream into the one server, its slots red; one
//    server ringed; check JWT / read Redis / push ticket, API CPU 100%.
//  · Scene 29: the server grows (4, 32, 128 CPU), + 1 WEEK, $9,000 / month; if it dies: grey, a red cross, the phone dark.
//  · Scene 30: four small servers rise in its place, numbered; a request with nowhere decided: four dashed lanes, none
//    taken; the phone makes room and the load balancer lands, NGINX and HAProxy; the request goes in through it.
//  · Scene 31: HTTPS, blocks bad traffic, health checks, deals evenly; server 3 crashes and the stream goes on.
//  · Scene 32: a pencil line across the back of the desk; traffic & data this side; four dashed squares and "people"
//    beyond it.
import { RZ } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE } from './pirates.mjs';
import { Q } from './queue.mjs';
import { R, CDN } from './cache.mjs';
import { E, VDB } from './vector.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PENCIL = 'rgba(58,53,48,.8)', PAPER = '#fbfaf6';
/** the four servers (side by side where the one stood), the load balancer, the phone's place once it has made room */
export const SRV = [325, 403, 481, 559], SW = 62, LB = { x: -215, z: 55 }, PHONE2 = -480;

export function build(X) {
  const { T, node, key, S0 } = X, t28 = (w, n = 0) => T('freezes-again', w, n), t29 = (w, n = 0) => T('one-box', w, n), t30 = (w, n = 0) => T('four-copies', w, n), t31 = (w, n = 0) => T('front-door', w, n), t32 = (w, n = 0) => T('the-line', w, n);
  carryFrom(X, 'vector@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, bow, hop, show, hide, land, leave, card, L, clay, thud, send, say, unsay, ring, hud, status, note0 } = K;
  const END = X.L, e0 = X.end0.hud ?? {}, ph = X.I.find(n => n.id === 'phone');
  ph.params = { ...ph.params, overlays: [...(ph.params.overlays ?? []), { kind: 'blank' }] };
  const BLANK = ph.params.overlays.length;
  note0([['SEARCH', '', ' ms'], ['API CPU', '', '%', 90], ['API CPU', '', '%']], [['HEALTHY', null, 1], ['FROZEN', '#e0775f', '#a8503c'], ['DOWN', '#e0775f', '#a8503c'], ['HEALTHY', null, 1]], { users: e0.users ?? 50000, m1: e0.m1 ?? 18, m1k: 0, state: 0 });
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };
  const rnd = (() => { let s = 3391; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

  // ── cameras, measured: the whole desk as it stands; wider at the left once the phone has made room for the load
  // balancer; deeper at the back for scene 32 ──
  const FRONT = [...D.redis, ...D.pg, ...D.s3, ...D.cdn, ...box(E.x, E.z, 65, 75, 112), ...box(VDB.x, VDB.z, 84, 84, 134), ...D.names, [1100, 0, 620], [1480, 0, 620], [900, 0, 856], [980, 0, 856], [200, 0, 760], [1500, 0, 760]];
  const ROW = [...D.who, ...D.allowed, ...D.dial, ...box(444, 55, 150, 130, 256), ...D.belt, ...D.w1, ...D.w2, [1250, 0, -300], [1410, 0, -300], [300, 0, -360]];
  const V = {
    a: view([...D.phone, ...ROW, ...FRONT], [], { pitch: 40 }),
    b: view([...box(PHONE2, 0, 90, 180, 9), [PHONE2 - 70, 0, 226], ...box(LB.x, LB.z, 75, 59, 114), [-430, 0, 420], ...ROW, ...FRONT], [], { pitch: 40 }),
    c: view([...box(PHONE2, 0, 90, 180, 9), [PHONE2 - 70, 0, 226], ...box(LB.x, LB.z, 75, 59, 114), ...ROW, ...FRONT, [-560, 0, -330], [1120, 0, -330], [-540, 0, -580], [560, 0, -580]], [], { pitch: 40 }),
  };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .99) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  const s30 = S0('four-copies'), s32 = S0('the-line'), tEnter = T('four-copies', 'enter');
  cam(.6, X.valueAt('camera', 'orbit', 0)); cam(2.2, V.a.o, 'eio'); cam(tEnter - 3.4, drift(V.a.o)); cam(tEnter - .6, V.b.o, 'eio'); cam(s32 - .2, drift(V.b.o)); cam(s32 + 1.8, V.c.o, 'eio'); cam(END, drift(V.c.o, .992));

  // the stream: requests from the phone along the path into the server(s); the phone's edge moves when it makes room
  const beadN = (id, about, o = {}) => node({ id, type: 'bead', about, at: { x: -160, y: 0, z: RZ, a: 0, sc: .001 }, params: { r: o.r ?? 13, color: o.col ?? TEAL, ...(o.band !== 0 && { band: BAND }) } });
  const lap = (id, t, pts, dur) => { key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); const n = pts.length - 1, len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key(id, 'at.x', t, pts[0][0]); key(id, 'at.z', t, pts[0][1]); for (let i = 1; i <= n; i++) { acc += len[i - 1]; key(id, 'at.x', t + dur * acc / tot, pts[i][0]); key(id, 'at.z', t + dur * acc / tot, pts[i][1]); } key(id, 'at.a', t + dur, 1); key(id, 'at.a', t + dur + .01, 0); };
  const LANE = (i) => [[262, RZ + 4], [286, 150], [SRV[i], 152], [SRV[i], 98]];
  const P1 = [[-160, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [338, RZ]], P2 = (i) => [[PHONE2 + 100, RZ], [LB.x, RZ], [GATE.who, RZ], [GATE.allowed, RZ], ...LANE(i)];

  // ═════════ scene 28 · one API server ═════════
  const tCached = t28('cached'), tQueued = t28('queued'), tFlying = t28('flying'), tYet = t28('yet'), tFreezes = t28('freezes'), tWhy = t28('why'), tOne = t28('one', 2), tJwt = t28('j-w-ts'), tRedis = t28('redis'), tTickets = t28('tickets'), tMaxes = t28('maxes');
  for (const id of ['truth', 'search']) if (K.has(id)) gone(id, .2); if (K.has('beside')) out('beside', 'draw', .2, .5); if (K.has('n-beside')) out('n-beside', 'typed', .2, .5);
  const tick = (id, x, z, t) => { node({ id, type: 'mark', about: 'A sage disc with a white tick: this one is solved.', at: { x, y: 0, z }, params: { kind: 'tick', size: 84 } }); key(id, 'k', 0, 0); key(id, 'k', t, 0); key(id, 'k', t + .3, 1, 'eout'); };
  tick('ok-redis', R.x, 706, tCached - .1); tick('ok-queue', 885, 172, tQueued - .1); tick('ok-vdb', VDB.x, 716, tFlying - .1);
  hud('users', [[tYet + .4, 150000, 1.6]]);
  for (let i = 0; i < 30; i++) { const id = `st-a-${i}`; beadN(id, 'A request in the stream to the one server.'); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); for (let t = tYet + .2 + i * .9 / 30; t < s30 - 4.4; t += .9) lap(id, +t.toFixed(3), P1, .72); }
  key('api', 'threads', 0, 0); key('api', 'threads', tFreezes - .3, 0); key('api', 'threads', tFreezes + .5, 6, 'linear');
  status(tFreezes + .3, 1);
  ring('one-ring', 'A red marker ring round the one server.', 440, 70, 150, 128, tWhy + .5, { w: 3.4 });
  say('one', 'one server', 440, -340, tOne - .3, [470, -306], [476, -266], { bow: .15, px: 54, w: 340, lag: .5 });
  { const t = tMaxes - .1; hud('m1k', [[t, 1, .01]]); key('hud', 'm1', t - .02, e0.m1 ?? 18); key('hud', 'm1', t, 88); key('hud', 'm1', t28('cpu') + .3, 100, 'eout'); }
  unsay('one', t28('even') - .1); out('one-ring', 'draw', t28('even') - .1, t28('even') + .2);
  [['jwt', 'check JWT', 284, tJwt], ['rd', 'read Redis', 362, tRedis - .7], ['tk', 'push ticket', 440, tTickets - .4]].forEach(([id, text, z, t], n) => {
    card(`task-${id}`, `A paper tag: ${text}, one of the server's light tasks (a list on the open paper before the gate).`, { w: 250, d: 64, color: PAPER, lines: [L(text, 29, .56, { face: 'strong' })] }, 96, z, t - .1, { rot: (n - 1) * .012 });
    ink(`task-${id}-l`, n ? `A pencil tick joining "${text}" to the list.` : 'A pencil leader from the list of light tasks to the server.', n ? [[232, z], [248, z - 30]] : [[228, 268], [300, 214], [352, 176]], t + .2, .25, { w: 2.4, head: n ? 0 : undefined, col: PENCIL }); });

  // ═════════ scene 29 · the biggest box you can rent ═════════
  const s29 = S0('one-box'), tVert = t29('vertical'), tBeef = t29('beefier'), tCores = t29('cores'), tRam = t29('ram'), tWeek = t29('week'), tAfford = t29('afford'), tDies = t29('dies');
  for (const id of ['jwt', 'rd', 'tk']) { gone(`task-${id}`, s29); out(`task-${id}-l`, 'draw', s29 - .1, s29 + .1); }
  say('vert', 'vertical scaling', 890, -372, tVert - .1, [704, -362], [622, -268], { bow: -.15, px: 54, w: 460, lag: .7 });
  for (const [t, a, b] of [[tBeef, 1, 1.22], [tRam - .5, 1.22, 1.45]]) { key('api', 'at.sc', t - .16, a); key('api', 'at.sc', t, a * .97, 'eout'); key('api', 'at.sc', t + .35, b * 1.03, 'eout'); key('api', 'at.sc', t + .5, b, 'eio'); }
  key('api', 'threads', tBeef, 6); key('api', 'threads', tBeef + .5, 2, 'linear'); key('api', 'threads', tWeek + .6, 2); key('api', 'threads', tAfford, 6, 'linear');
  card('cpu', 'A paper tag by the server: how many CPUs it has.', { w: 250, d: 76, color: PAPER, lines: [L('{N} CPU', 36, .56, { face: 'strong' })] }, 440, 300, tBeef - .5, { rot: .015 });
  key('cpu', 'n', 0, 4); key('cpu', 'n', tBeef, 4); key('cpu', 'n', tBeef + .01, 32); key('cpu', 'n', tRam - .5, 32); key('cpu', 'n', tRam - .49, 128);
  key('hud', 'm1', tBeef, 100); key('hud', 'm1', tBeef + .8, 70, 'eio'); key('hud', 'm1', tWeek + .6, 70); key('hud', 'm1', tAfford, 100, 'eio');
  status(tBeef + .7, 3); status(tAfford + .1, 1);
  card('week', 'A paper tag: what the bigger machine buys.', { w: 240, d: 74, color: PAPER, lines: [L('+ 1 WEEK', 34, .56, { face: 'strong' })] }, 150, 300, tWeek - .5, { rot: -.02 });
  card('price', 'A price tag: what the largest machine costs (in plain ink: red is for what fails).', { w: 320, d: 74, color: PAPER, lines: [L('$9,000 / month', 32, .56, { face: 'strong' })] }, 150, 392, tAfford - .3, { rot: .02 });
  // if it dies: grey, a red cross in front of it, every request gone, the phone dark
  const tD = tDies - .1;
  key('api', 'dim', 0, 0); key('api', 'dim', tD, 0); key('api', 'dim', tD + .3, 1); key('api', 'threads', tD, 6); key('api', 'threads', tD + .2, 0);
  ink('dead-a', 'A red marker cross on the dead server\'s top.', [[440 - 84, RZ - 74], [440 + 84, RZ + 74]], tD + .1, .15, { col: RED, w: 11, head: 0, plain: 1, y: 252 }); ink('dead-b', 'The cross\'s other stroke.', [[440 + 84, RZ - 74], [440 - 84, RZ + 74]], tD + .22, .15, { col: RED, w: 11, head: 0, plain: 1, y: 252 });
  gone('cpu', tD - .2);
  key('phone', 'ov', tD, X.valueAt('phone', 'ov', 0) ?? 0); key('phone', 'ov', tD + .01, BLANK - .99); key('phone', 'ov', tD + .3, BLANK);
  status(tD + .3, 2);

  // ═════════ scene 30 · four copies and a dealer ═════════
  const tHoriz = t30('horizontal'), tFour = t30('four'), tTypes = t30('types'), tWhich = t30('which'), tLoad = t30('load'), tNginx = t30('engine-x'), tHa = t30('h-a-proxy'), tSits = t30('sits');
  // the "if" is taken back: the server as it was, the phone lit
  { const t = s30 + .1; out('dead-a', 'draw', t, t + .4); out('dead-b', 'draw', t + .1, t + .5); gone('week', t + .3); gone('price', t + .5); unsay('vert', t + .2);
    key('api', 'dim', t + .3, 1); key('api', 'dim', t + .8, 0, 'eio'); key('api', 'at.sc', t + .4, 1.45); key('api', 'at.sc', t + 1.0, 1, 'eio');
    key('phone', 'ov', tHoriz - .2, BLANK); key('phone', 'ov', tHoriz + .2, BLANK - .99); key('phone', 'ov', tHoriz + .21, 0); status(tHoriz + .2, 1); }
  say('horiz', 'horizontal scaling', 430, -340, tHoriz + .3, [540, -308], [556, -262], { bow: .15, px: 54, w: 500, lag: .8 });
  // four small servers rise where the one stood
  { const t = tFour - .5; key('api', 'rise', t, 1); key('api', 'rise', t + .45, 0, 'ein'); hide('api', t + .46); hide('sq-api', t + .2); out('nm-api', 'typed', t, t + .3); }
  SRV.forEach((x, i) => { const id = `srv-${i + 1}`, t = tFour - .05 + i * .32; clay(id, `API server ${i + 1}: a small sand clay block with two slots, one of four identical copies.`, { ...clayParams('ai-server-mini', SW), dimCol: '#77736c' }, x, RZ, { a: 0 }); show(id, t); key(id, 'rise', 0, 0); key(id, 'rise', t, 0); key(id, 'rise', t + .4, 1); key(id, 'dim', 0, 0); key(id, 'glow', 0, 0);
    node({ id: `srv-n-${i + 1}`, type: 'card', about: `A small paper number on top of server ${i + 1}.`, at: { x, y: 84, z: RZ - 2, a: 0 }, params: { w: 38, d: 32, color: PAPER, lines: [L(String(i + 1), 24, .56, { face: 'strong' })] } }); show(`srv-n-${i + 1}`, t + .42); });
  note('nm-apis', 'API SERVERS, printed in front of the four.', 'API SERVERS', 442, 216, t30('copies') + .2, { font: 'inter', px: 28, w: 320, dur: .4 });
  hud('m1', [[tFour + 1.2, 35, 1.0]]); hud('m1k', [[tFour + 1.2, 2, .01]]); status(tFour + 1.4, 3);
  // a request with four places to go and nothing to decide
  unsay('horiz', tTypes - 1.2);
  beadN('ask', 'A request for vibelens.app: it stops before the four servers.', { r: 19 }); show('ask', tTypes - .4); key('ask', 'at.sc', tTypes - .4, .001); key('ask', 'at.sc', tTypes - .3, 1, 'eout');
  for (const [t, x] of [[tTypes - .4, -160], [tTypes + .3, GATE.who], [tTypes + .9, GATE.allowed], [tWhich - .2, 262]]) key('ask', 'at.x', t, x); key('ask', 'at.z', 0, RZ); key('ask', 'at.z', tWhich - .2, RZ + 4);
  card('ask-flag', 'A paper flag by the request: vibelens.app.', { w: 270, d: 62, color: PAPER, lines: [L('vibelens.app', 27, .56, { face: 'code' })] }, 436, -132, tTypes - .1, { rot: -.02 });
  SRV.forEach((x, i) => ink(`lane-${i + 1}`, `A dashed pencil lane from the gate along the front and up to server ${i + 1}.`, LANE(i), tWhich - .5 + i * .75, .5, { dash: [8, 6], w: 2.6, head: 0, col: PENCIL }));
  // the load balancer: the phone makes room, the box lands at the front
  for (const id of ['phone', 'lbl-phone']) { key(id, 'at.x', tEnter - 2.6, GATE.phone); key(id, 'at.x', tEnter - 1.4, PHONE2, 'eio'); }
  say('rproxy', 'reverse proxy', -215, 330, t30('reverse') - .1, null, null, { px: 40, w: 320, dur: .6 }); unsay('rproxy', tNginx - .5);
  node({ id: 'sq-lb', type: 'plot', about: 'A thin pencil square: the load balancer\'s place, between the phone and the gate.', at: { x: LB.x, y: 0, z: LB.z }, params: { w: 190, d: 170, bare: 1 } }); show('sq-lb', tLoad - .7); key('sq-lb', 'draw', 0, 0); key('sq-lb', 'draw', tLoad - .7, 0); key('sq-lb', 'draw', tLoad - .25, 1, 'eio'); key('sq-lb', 'solid', 0, 1);
  clay('lb', 'LOAD BALANCER: a brushed-metal box with a raised padlock, at the front door.', { ...clayParams('ai-lb'), finish: 'metal' }, LB.x, LB.z, { a: 0 }); thud('lb', tLoad + .3, { h: 260, hop: 8 });
  note('nm-lb', 'LOAD BALANCER, printed in front of its square.', 'LOAD\nBALANCER', LB.x, 222, tLoad + .8, { font: 'inter', px: 28, w: 200, dur: .4 });
  [['logo-nginx', 'NGINX', -400, tNginx], ['logo-haproxy', 'HAProxy', -215, tHa + .2], ['logo-googlecloud', 'cloud LB', -30, t30('cloud')]].forEach(([logo, label, x, t], i) => { card(`lb-${i}`, `${label}'s card: a real load balancer.`, { w: 160, d: 108, logo, logoAt: [.5, .38, .54], lines: [L(label, 18, .82, { face: 'strong' })] }, x, 370, t - .15, { rot: (i - 1) * .03 }); gone(`lb-${i}`, tSits - .3 + i * .05); });
  // the front door: the request is sent again, through the box, and lane 1 takes it
  { const t = tSits; gone('ask', t - .2); gone('ask-flag', t - .15); [2, 3, 4].forEach(i => out(`lane-${i}`, 'draw', t + .1, t + .4));
    beadN('ask2', 'The request again: through the load balancer first.', { r: 19 }); lap('ask2', t + .2, P2(0), 2.4); }

  // ═════════ scene 31 · the front door ═════════
  const s31 = S0('front-door'), tSsl = t31('ssl'), tBlocks = t31('blocks'), tChecks = t31('checks'), tDeals = t31('deals'), tThree = t31('three'), tStops = t31('stops');
  // a steady stream through the box: to server 1 until it deals, then to each in turn; from the crash on, never to 3
  { let n = 0; for (let i = 0; i < 28; i++) { const id = `st-b-${i}`; beadN(id, 'A request through the load balancer.'); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); }
    for (let t = s31 + .05; t < END - 2.6; t += (t < s32 - 1.6 ? .16 : .42)) { const turn = n % 4, live = t > tThree + .3 && t < s32 + .6 ? [0, 1, 3][n % 3] : turn, laneI = t < tDeals ? 0 : live; lap(`st-b-${n % 28}`, +t.toFixed(3), P2(laneI), 2.3); n++; } }
  const job = (id, text, t, t1, w = 300) => { card(id, `A paper tag before the load balancer: ${text}.`, { w, d: 76, color: PAPER, lines: [L(text, 30, .56, { face: 'strong' })] }, LB.x, 360, t - .1, { rot: .012 }); gone(id, t1 - .25); ink(`${id}-l`, 'A short pencil leader from the tag up to the box.', [[LB.x, 318], [LB.x - 6, 262]], t + .2, .2, { w: 2.2, head: 0, col: PENCIL }); out(`${id}-l`, 'draw', t1 - .3, t1 - .1); };
  job('j-https', 'HTTPS', tSsl, tBlocks, 200); job('j-block', 'blocks bad traffic', tBlocks, tChecks, 380); job('j-health', 'health checks', tChecks, tDeals, 320); job('j-deal', 'deals evenly', tDeals, tThree - .4, 300);
  // a bad request turned away at the box
  beadN('bad', 'A malformed request: red, with no band.', { col: RED, band: 0, r: 17 });
  { const t = tBlocks + .2; show('bad', t); key('bad', 'at.sc', t, .001); key('bad', 'at.sc', t + .1, 1, 'eout'); for (const [tt, x, z, y, e] of [[t, PHONE2 + 100, RZ - 30, 0], [t + .45, LB.x - 84, RZ - 20, 0, 'ein'], [t + .62, LB.x - 150, RZ - 120, 70, 'eout'], [t + .9, LB.x - 200, RZ - 220, 0, 'ein']]) { key('bad', 'at.x', tt, x, e); key('bad', 'at.z', tt, z, e); key('bad', 'at.y', tt, y, e); } key('bad', 'at.sc', t + .8, 1); key('bad', 'at.sc', t + 1.0, .001, 'ein'); hide('bad', t + 1.01); hop('lb', t + .45, 4); }
  // health checks: each server answers in turn
  SRV.forEach((x, i) => { const t = tChecks + .5 + i * .42; key(`srv-${i + 1}`, 'glow', t, 0); key(`srv-${i + 1}`, 'glow', t + .15, 1, 'eout'); key(`srv-${i + 1}`, 'glow', t + .5, 0, 'ein'); });
  // deals: the other three lanes again
  [2, 3, 4].forEach((i, k) => { key(`lane-${i}`, 'draw', tDeals - .2 + k * .12, 0); key(`lane-${i}`, 'draw', tDeals + .15 + k * .12, 1, 'eio'); });
  // server three crashes; the stream goes on
  { const t = tThree + .3; key('srv-3', 'dim', t, 0); key('srv-3', 'dim', t + .3, 1); out('lane-3', 'draw', tStops, tStops + .3);
    ink('x3-a', 'A red marker cross on server 3\'s top.', [[SRV[2] - 24, RZ - 23], [SRV[2] + 24, RZ + 23]], t + .2, .15, { col: RED, w: 7, head: 0, plain: 1, y: 84.8 }); ink('x3-b', 'The cross\'s other stroke.', [[SRV[2] + 24, RZ - 23], [SRV[2] - 24, RZ + 23]], t + .32, .15, { col: RED, w: 7, head: 0, plain: 1, y: 84.8 }); }
  key('hud', 'm1', tStops + .8, 35); key('hud', 'm1', tStops + 1.4, 28, 'eio');

  // ═════════ scene 32 · traffic problems, people problems ═════════
  const tLine = t32('line'), tEvery = t32('every'), tTraffic = t32('traffic'), tNext = t32('next'), tFourT = t32('four'), tHumans = t32('humans');
  for (const id of ['ok-redis', 'ok-queue', 'ok-vdb']) { key(id, 'k', s32, 1); key(id, 'k', s32 + .3, 0, 'ein'); }
  out('x3-a', 'draw', s32 + .1, s32 + .35); out('x3-b', 'draw', s32 + .1, s32 + .35); key('srv-3', 'dim', s32 + .2, 1); key('srv-3', 'dim', s32 + .6, 0, 'eio'); key('lane-3', 'draw', s32 + .3, 0); key('lane-3', 'draw', s32 + .7, 1, 'eio');
  ink('the-line', 'A long pencil line ruled across the paper just behind the row.', [[-560, -330], [0, -334], [600, -328], [1120, -332]], tLine - 1.1, 1.0, { w: 6, head: 0, col: 'rgba(48,44,40,.95)', ease: 'linear', plain: 1 });
  note('n-traffic', 'traffic & data, by hand, on the near side of the line (behind the belt).', 'traffic & data', -330, -258, tLine - .9, { px: 62, w: 520, dur: 1.0 });
  // everything built so far answers in turn
  [['phone', 0], ['lb', 0], ['who', 0], ['allowed', 0], ['srv-1', 0], ['srv-2', 0], ['srv-4', 0], ['belt', 0], ['ai', 0], ['w2', 0], ['redis', 0], ['pg', 0], ['s3', 0], ['cdn', 0], ['prism', 0], ['hex', 0]].forEach(([id], i) => { if (K.has(id)) hop(id, t32('up') + i * .37, 14); });
  // four more, of another kind: dashed squares beyond the line, then the word
  // four more, of another kind: four empty squares beyond the line, drawn in a firm pencil stroke one after another
  [-430, -230, -30, 170].forEach((x, i) => { const t = tFourT - .2 + i * .45, h = 72, z = -462, e = 14; ink(`next-${i + 1}`, 'An empty square beyond the line: one of the next four tools.', [[x, z - h], [x + h - e, z - h], [x + h, z - h + e], [x + h, z + h - e], [x + h - e, z + h], [x - h + e, z + h], [x - h, z + h - e], [x - h, z - h + e], [x - h + e, z - h], [x + 4, z - h + 2]], t, .4, { w: 5, head: 0, col: 'rgba(48,44,40,.92)', plain: 1 }); });
  note('n-people', 'people, by hand, beyond the line, beside the four squares.', 'people', 440, -462, tHumans - .2, { px: 84, w: 380, dur: .5 });

  holdNote(X, 'hud', 0, END);
  return 'scale@desk (scripts/ai-app/scale.mjs): scenes 28–32: ticks for cache, queue and search, USERS 150,000 into one server, its slots red, the three light tasks and API CPU 100%; the server grown to 128 CPU, + 1 WEEK, $9,000 / month, and what happens if it dies; four small servers in its place, a request with four lanes and none taken, the phone making room and the load balancer landing (NGINX, HAProxy), the request sent through it; HTTPS, blocks bad traffic, health checks, deals evenly; server 3 crashing with the stream going on, API CPU 28%; the pencil line, traffic & data, four dashed squares and people.';
}
