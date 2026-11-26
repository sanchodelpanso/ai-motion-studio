// docker@desk: scenes 33–35 (my-machine, containers, one-image), the Docker chapter, on the desk as scale@desk left it.
// Plan: docs/ai-app-million-users/plans/33-35-docker.md (reviews in renders/ai-app/reviews/docker/).
//
//  · Scene 33: three laptops (the team) at the front left; a change sent from laptop 2 breaks server 2 ("it works on my
//    machine"); a tag of what runs on each machine (macOS · Python 3.12, Windows, Python 3.9, Ubuntu 22.04, libvips /
//    CUDA); a set-up checklist ticked by hand, SETUP 3 h, red crosses along the path.
//  · Scene 34: a cobalt crate; Docker's logo into the first roadmap square; the ship, loose cargo of three shapes, the
//    same three in three identical crates, a crate onto the truck.
//  · Scene 35: the Dockerfile, three things into the crate, the crate sealed into an image; copies to the laptops, a
//    crate round each server, the cobalt frame round the workers; SETUP 40 s.
import { RZ } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE } from './pirates.mjs';
import { E, VDB } from './vector.mjs';
import { SRV, SW, LB, PHONE2 } from './scale.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PENCIL = 'rgba(58,53,48,.8)', PAPER = '#fbfaf6', OCHRE = '#d9a441', SAGE = '#8fa385';
/** the team's laptops (200 wide), the place things are built at in their corner, the frame round the workers */
export const LAP = [-460, -250, -40], LAPZ = 480, LW = 180, BUILD = { x: -30, z: 794 }, CAGE = { x: 1338, z: 128 }, CRATE = 73;

export function build(X) {
  const { T, node, key, S0 } = X, t33 = (w, n = 0) => T('my-machine', w, n), t34 = (w, n = 0) => T('containers', w, n), t35 = (w, n = 0) => T('one-image', w, n);
  carryFrom(X, 'scale@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, hop, show, hide, card, L, clay, thud, hud, status, note0, has } = K;
  const END = X.L, e0 = X.end0.hud ?? {};
  note0([['API CPU', '', '%'], ['SETUP', '', ' h', 2], ['SETUP', '', ' s']], [['HEALTHY', null, 1], ['MISMATCH', '#e0775f', '#a8503c'], ['HEALTHY', null, 1]], { users: e0.users ?? 150000, m1: e0.m1 ?? 28, m1k: 0, state: 0 });
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };
  // where a thing is now, so the next move starts from there
  const P = new Map();
  const put = (id, x, y, z) => P.set(id, [x, y, z]);
  const arc = (id, t, x, y, z, dur = .5, h = 110) => { const [x0, y0, z0] = P.get(id); key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x, 'eio'); key(id, 'at.z', t, z0); key(id, 'at.z', t + dur, z, 'eio'); key(id, 'at.y', t, y0); key(id, 'at.y', t + dur / 2, Math.max(y0, y) + h, 'eout'); key(id, 'at.y', t + dur, y, 'ein'); put(id, x, y, z); return t + dur; };
  const slide = (id, t, x, z, dur = .5) => { const [x0, y0, z0] = P.get(id); key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x, 'eio'); key(id, 'at.z', t, z0); key(id, 'at.z', t + dur, z, 'eio'); put(id, x, y0, z); };
  /** a piece drops at t onto a base height (the paper or a deck) */
  const drop = (id, t, base = 0, h = 220, hp = 7) => { const d = .28; show(id, t); key(id, 'at.y', 0, base + h); key(id, 'at.y', t, base + h); key(id, 'at.y', t + d, base, 'ein'); key(id, 'at.y', t + d + .1, base + hp, 'eout'); key(id, 'at.y', t + d + .2, base, 'ein'); const q = P.get(id); if (q) q[1] = base; return t + d; };
  const piece = (id, type, about, params, x, z, o = {}) => { node({ id, type, about, at: { x, y: o.y ?? 0, z, rot: o.rot ?? 0, a: 0 }, params }); put(id, x, o.y ?? 0, z); };
  const printed = (id, text, x, z, t, o = {}) => note(id, `${text.replace(/\n/g, ' ')}, printed on the paper.`, text, x, z, t, { font: 'inter', px: o.px ?? 28, w: o.w ?? 300, dur: .4 });
  const tick = (id, x, y, z, t, size = 54) => { node({ id, type: 'mark', about: 'A sage disc with a white tick: it runs here.', at: { x, y, z }, params: { kind: 'tick', size } }); key(id, 'k', 0, 0); key(id, 'k', t, 0); key(id, 'k', t + .3, 1, 'eout'); };
  const cross = (id, cx, cz, r, t, o = {}) => { ink(`${id}-a`, 'A red marker cross.', [[cx - r, cz - r], [cx + r, cz + r]], t, .15, { col: RED, w: o.w ?? 6, head: 0, plain: 1, ...(o.y && { y: o.y }) }); ink(`${id}-b`, 'The cross\'s other stroke.', [[cx + r, cz - r], [cx - r, cz + r]], t + .12, .15, { col: RED, w: o.w ?? 6, head: 0, plain: 1, ...(o.y && { y: o.y }) }); };
  const uncross = (id, t) => { out(`${id}-a`, 'draw', t, t + .25); out(`${id}-b`, 'draw', t + .05, t + .3); };

  // ── the camera, measured: the whole desk with the team's corner at the front left, the roadmap squares at the back
  // and the frame round the workers. (The plan review asked for a closer view on the corner for the analogy: measured,
  // none exists: every one cuts a laptop, Redis or the phone, −31 … −106 px. The corner's pieces are built large instead.) ──
  const FRONT = [...D.redis, ...D.pg, ...D.s3, ...D.cdn, ...box(E.x, E.z, 65, 75, 112), ...box(VDB.x, VDB.z, 84, 84, 134), ...D.names, [1100, 0, 620], [1480, 0, 620], [900, 0, 856], [980, 0, 856], [200, 0, 760], [1500, 0, 760]];
  const ROW = [...D.who, ...D.allowed, ...D.dial, ...box(442, 55, 150, 40, 90), ...D.belt, ...D.w1, ...D.w2, [1250, 0, -300], [1410, 0, -300]];
  const BACK = [[-560, 0, -330], [1120, 0, -330], [-540, 0, -580], [560, 0, -580]];
  const TEAM = [...box(-250, LAPZ, 305, 64, 126), [-575, 0, 600], [-575, 0, 948], [285, 0, 948]];
  const V = { w: view([...box(PHONE2, 0, 90, 180, 9), [PHONE2 - 70, 0, 226], ...box(LB.x, LB.z, 75, 59, 114), ...ROW, ...FRONT, ...BACK, ...TEAM, ...box(CAGE.x, CAGE.z, 125, 215, 205)], [], { pitch: 40 }) };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .99) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  cam(.4, X.valueAt('camera', 'orbit', 0)); cam(2.2, V.w.o, 'eio'); cam(END, drift(V.w.o, .985));

  // ── the stream of requests goes on all chapter (through the box, the gate, dealt to the four) ──
  const beadN = (id, about, o = {}) => node({ id, type: 'bead', about, at: { x: -160, y: 0, z: RZ, a: 0, sc: .001 }, params: { r: o.r ?? 13, color: o.col ?? TEAL, ...(o.band !== 0 && { band: BAND }) } });
  const lap = (id, t, pts, dur) => { key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); const n = pts.length - 1, len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key(id, 'at.x', t, pts[0][0]); key(id, 'at.z', t, pts[0][1]); for (let i = 1; i <= n; i++) { acc += len[i - 1]; key(id, 'at.x', t + dur * acc / tot, pts[i][0]); key(id, 'at.z', t + dur * acc / tot, pts[i][1]); } key(id, 'at.a', t + dur, 1); key(id, 'at.a', t + dur + .01, 0); };
  const LANE = (i) => [[262, RZ + 4], [286, 150], [SRV[i], 152], [SRV[i], 98]], P2 = (i) => [[PHONE2 + 100, RZ], [LB.x, RZ], [GATE.who, RZ], [GATE.allowed, RZ], ...LANE(i)];
  const s34 = S0('containers'), s35 = S0('one-image');
  const tWeird = t33('weird'), tFix = t35('four') + .55;
  { let n = 0; for (let i = 0; i < 12; i++) { const id = `rq-${i}`; beadN(id, 'A request through the load balancer to one of the four servers.'); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); }
    for (let t = .3; t < END - 2.5; t += .42) { const dead = t > tWeird - 2 && t < tFix - 1.6, lane = dead ? [0, 2, 3][n % 3] : n % 4; lap(`rq-${n % 12}`, +t.toFixed(3), P2(lane), 2.3); n++; } }

  // ═════════ scene 33 · it works on my machine ═════════
  const tHire = t33('hire'), tWithin = t33('within'), tWorks = t33('works'), tOne = t33('one'), tMac = t33('macos'), tWin = t33('windows'), tProd = t33('production'), tUbu = t33('ubuntu'), tWorkers = t33('workers'), tLibs = t33('image-processing'), tEveryT = t33('every'), tSpend = t33('spending'), tHours = t33('hours'), tMine = t33('minefield');
  hud('users', [[t33('money') - .2, 250000, 1.4]]);
  // the team: three laptops
  const DECKY = 11.4;
  LAP.forEach((x, i) => { const id = `lap-${i + 1}`; clay(id, `Laptop ${i + 1}: an open laptop in charcoal clay with a pale screen, one engineer's machine (nobody at it).`, clayParams('ai-laptop', LW), x, LAPZ, { a: 0 }); put(id, x, 0, LAPZ); thud(id, tHire + .2 + i * .3, { h: 240, hop: 7 }); });
  // the path a change takes from the laptops to the servers
  const WAY = [[-460, 566], [-200, 568], [40, 564], [116, 520], [178, 420], [240, 320], [290, 216], [300, 178]];
  ink('way', 'A dashed pencil path from the laptops round to the servers: where a change is sent.', WAY, tWithin - .1, 1.0, { dash: [9, 7], w: 2.6, col: PENCIL });
  const wayFrom = (x) => [[x, 552], [x + 50, 567], ...WAY.filter(q => q[0] > x + 60)];
  // a change: a white paper chip (not a request bead). It ran on laptop 2 (a tick on the laptop); it breaks server 2
  const chip = (id, about) => node({ id, type: 'card', about, at: { x: LAP[1], y: 2.5, z: 552, rot: 0, a: 0, sc: .01 }, params: { w: 104, d: 66, color: PAPER, lines: [L('v2', 36, .56, { face: 'strong' })] } });
  const sendChip = (id, t, pts, dur) => { key(id, 'at.a', 0, 0); key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .01); key(id, 'at.sc', t + .15, 1, 'eout'); const len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key(id, 'at.x', t, pts[0][0]); key(id, 'at.z', t, pts[0][1]); pts.slice(1).forEach((q, i) => { acc += len[i]; key(id, 'at.x', t + dur * acc / tot, q[0]); key(id, 'at.z', t + dur * acc / tot, q[1]); }); key(id, 'at.sc', t + dur, 1); key(id, 'at.sc', t + dur + .15, .01, 'ein'); key(id, 'at.a', t + dur + .15, 1); key(id, 'at.a', t + dur + .16, 0); };
  const TO2 = [...wayFrom(LAP[1]), [SRV[1], 152], [SRV[1], 100]];
  chip('chg-1', 'A change sent from laptop 2: a white paper chip, v2.');
  { const t = t33('hear') - .1; sendChip('chg-1', t, TO2, tWeird - t - .1); tick('ok-lap2', LAP[1], DECKY + .6, LAPZ + 26, t - .5, 54);
    key('srv-2', 'dim', 0, 0); key('srv-2', 'dim', tWeird, 0); key('srv-2', 'dim', tWeird + .3, 1); cross('m2', SRV[1], RZ, 23, tWeird + .1, { y: 84.8, w: 7 }); status(tWeird + .3, 1); }
  card('quote', 'A paper card before laptop 2 with the words in pen, in quotes: "it works on my machine".', { w: 560, d: 96, color: PAPER, lines: [L('“it works on my machine”', 36, .54, { font: 'pen' })] }, LAP[1], 652, tWorks - .5, { rot: -.015 }); gone('quote', tOne - .25);
  // what runs on each machine: one helper, a logo tile at the left and the words
  const tag = (id, about, logo, l1, l2, x, z, t, o = {}) => card(id, about, { w: o.w ?? 196, d: o.d ?? (l2 ? 100 : 88), color: PAPER, logo, logoAt: [o.lx ?? .16, .5, l2 ? .44 : .5], lines: l2 ? [L(l1, o.px ?? 27, .3, { face: 'strong', x: o.tx ?? .62 }), L(l2, (o.px ?? 27) - 4, .71, { x: o.tx ?? .62 })] : [L(l1, o.px ?? 27, .54, { face: 'strong', x: o.tx ?? .62 })] }, x, z, t - .15, { rot: o.rot ?? 0 });
  tag('tag-1', 'Laptop 1\'s tag: the Apple logo, macOS, Python 3.12.', 'logo-apple', 'macOS', 'Python 3.12', LAP[0], 634, tMac, { rot: -.012 });
  tag('tag-2', 'Laptop 2\'s tag: the Windows logo, Windows.', 'logo-windows', 'Windows', null, LAP[1], 634, tWin, { rot: .01 });
  tag('tag-3', 'Laptop 3\'s tag: the Python logo, Python 3.9.', 'logo-python', 'Python 3.9', null, LAP[2], 634, tWin + .7, { rot: -.008, tx: .63, px: 25 });
  tag('tag-u', 'The servers\' tag, behind the four: the Ubuntu logo, Ubuntu 22.04.', 'logo-ubuntu', 'Ubuntu 22.04', null, 442, -176, tUbu, { w: 290, d: 84, lx: .13, tx: .6, px: 28 });
  SRV.forEach((x, i) => { if (i !== 1) hop(`srv-${i + 1}`, tProd + .4 + i * .12, 10); });
  tag('tag-g', 'The workers\' tag, behind the belt beside them: the NVIDIA logo, libvips 8.15.2, CUDA 12.4.', 'logo-nvidia', 'libvips 8.15.2', 'CUDA 12.4', 1000, -240, tLibs, { w: 320, d: 112, lx: .14, tx: .61, px: 28 });
  for (const [id, d] of [['ai', 0], ['w2', .14]]) if (has(id)) hop(id, tWorkers + d, 12);
  // three hours by hand: the set-up list written and ticked line by line, the note counting; the last line fails
  const LIST = { x: -250, z: 814, w: 530, lines: ['install Python 3.12', 'build libvips 8.15.2', 'match the CUDA driver', 'set env vars'], px: 33 };
  node({ id: 'setup', type: 'checks', about: 'A set-up list written in ink below the laptops: four lines, ticked one by one by hand.', at: { x: LIST.x, y: 0, z: LIST.z }, params: { lines: LIST.lines, px: LIST.px, w: LIST.w, stand: 0 } });
  key('setup', 'n', 0, 0); key('setup', 't', 0, 0); key('setup', 'n', tEveryT + .1, 0); key('setup', 'n', tEveryT + 2.6, 4, 'linear');
  [[t33('feature') + .6, 1], [tSpend + .2, 2], [tHours + .7, 3]].forEach(([t, v]) => { key('setup', 't', t, v - 1); key('setup', 't', t + .35, v, 'eout'); });
  hud('m1k', [[tSpend - .1, 1, .01]]); key('hud', 'm1', tSpend - .12, e0.m1 ?? 28); key('hud', 'm1', tSpend - .1, 0); key('hud', 'm1', tHours + .9, 3, 'linear');
  { const D4 = LIST.lines.length * LIST.px * 1.7 + 20, step = (D4 - 20) / 4; cross('mine', LIST.x - LIST.w / 2 + 8 + LIST.px * .45, LIST.z - D4 / 2 + 10 + step * 3.5, 15, tMine - .1, { w: 5 }); }

  // ═════════ scene 34 · the shipping container ═════════
  const tCont = t34('containers'), tDocker = t34('docker'), tBefore = t34('before'), tFifties = t34('nineteen-fifties'), tCrates = t34('crates'), tBarrels = t34('barrels'), tSacks = t34('sacks'), tShapes = t34('shapes'), tChanged = t34('changed'), tCranes = t34('cranes'), tEvery = t34('every'), tFit = t34('fit'), tTruck = t34('truck');
  // the list is put away line by line (the server keeps its cross until the fix arrives, the note its 3 h)
  { const t = s34 + .05; uncross('mine', t); key('setup', 't', t + .1, 3); key('setup', 't', t + .3, 0); key('setup', 'n', t + .15, 4); key('setup', 'n', t + .7, 0, 'eio'); }
  // the container: a cobalt crate, open at the top
  const DECK = 30, CW = 130, SHIP = { x: -300, z: 794 }, TRUCK = { x: 120, z: 794 }, SLOT = [-450, -300, -150];
  clay('box-a', 'A cobalt clay crate, open at the top: a container.', clayParams('ai-crate', CW), 172, 808, { a: 0 }); put('box-a', 172, 0, 808); drop('box-a', tCont - .05, 0, 260, 9);
  card('rm-docker', 'Docker\'s card in the first roadmap square behind the line: the whale logo, Docker.', { w: 134, d: 134, color: PAPER, logo: 'logo-docker', logoAt: [.5, .42, .56], lines: [L('Docker', 22, .84, { face: 'strong' })] }, -430, -462, tDocker - .15, { rot: .02 });
  // 1950s: a ship, loose cargo of three shapes (cream, grey-blue, ochre-brown: none of the desk's own colours)
  gone('box-a', tBefore - .1);
  card('y1950', 'A paper tag: 1950s.', { w: 210, d: 76, color: PAPER, lines: [L('1950s', 38, .56, { face: 'strong' })] }, 150, 770, tFifties - .2, { rot: -.02 }); gone('y1950', tEvery - .7);
  // the laptops' tags are put away for the analogy (the crates on the deck would stand in front of them)
  ['tag-1', 'tag-2', 'tag-3'].forEach((id, k) => gone(id, tBefore - .3 + k * .1));
  piece('ship', 'block', 'SHIP: a long low concrete-grey clay slab, a cargo ship\'s deck.', { w: 500, h: DECK, d: 152, color: '#a3a29c' }, SHIP.x, SHIP.z); drop('ship', t34('cargo') - .3, 0, 200, 5); printed('nm-ship', 'SHIP', SHIP.x, 910, t34('cargo') + .2, { px: 34 });
  piece('c1', 'block', 'A loose crate: a cream clay block.', { w: 94, h: 78, d: 94, color: '#ece6d8' }, -424, 784, { rot: .32 }); drop('c1', tCrates - .15, DECK, 200, 5);
  piece('c2', 'cylinder', 'A barrel: a grey-blue clay cylinder.', { r: 45, h: 94, color: '#8fa0b3' }, -292, 804); drop('c2', tBarrels - .15, DECK, 200, 5);
  piece('c3', 'block', 'A sack: a low rounded ochre-brown clay block.', { w: 104, h: 54, d: 82, color: '#b08a4e' }, -186, 772, { rot: -.42 }); drop('c3', tSacks - .15, DECK, 200, 5);
  // different shapes: nothing stacks; the barrel slides off the deck's end
  { const t = tShapes - .2; key('c2', 'at.x', t, -292); key('c2', 'at.x', t + .55, -4, 'ein'); key('c2', 'at.y', t + .4, DECK); key('c2', 'at.y', t + .55, 0, 'ein'); put('c2', -4, 0, 804); hop('c1', t + .1, 6, DECK); key('c3', 'at.rot', t, -.42); key('c3', 'at.rot', t + .4, -.9, 'eio'); }
  // containers: the three line up, three identical crates over them
  { const t = t34('containers', 1) - .15; arc('c2', t, SLOT[1], DECK, SHIP.z, .5, 90); slide('c1', t + .12, SLOT[0], SHIP.z, .4); slide('c3', t + .24, SLOT[2], SHIP.z, .4); for (const [id, r, d] of [['c1', .32, .12], ['c3', -.9, .24]]) { key(id, 'at.rot', t + d, r); key(id, 'at.rot', t + d + .4, 0, 'eio'); } }
  for (const [id, i] of [['box-b', 0], ['box-c', 1]]) { clay(id, 'A cobalt clay crate, the same as the first: a container.', clayParams('ai-crate', CW), SLOT[i], SHIP.z, { a: 0, y: DECK }); put(id, SLOT[i], DECK, SHIP.z); drop(id, tChanged - .2 + i * .3, DECK, 220, 6); }
  { const t = tChanged + .4; key('box-a', 'at.a', t - .01, 0); key('box-a', 'at.a', t, 1); key('box-a', 'at.sc', t - .02, .01); key('box-a', 'at.sc', t - .01, 1); key('box-a', 'at.x', t - .02, 172); key('box-a', 'at.x', t - .01, SLOT[2]); key('box-a', 'at.z', t - .02, 808); key('box-a', 'at.z', t - .01, SHIP.z); key('box-a', 'at.y', t - .01, DECK + 220); key('box-a', 'at.y', t + .28, DECK, 'ein'); key('box-a', 'at.y', t + .38, DECK + 6, 'eout'); key('box-a', 'at.y', t + .48, DECK, 'ein'); put('box-a', SLOT[2], DECK, SHIP.z); }
  // cranes didn't care what was inside: each box lifted and set down, whatever is in it
  ['box-b', 'box-c', 'box-a'].forEach((id, i) => { hop(id, tCranes - .05 + i * .12, 8, DECK); const t = t34('care') + .05 + i * .2; key(id, 'at.y', t, DECK); key(id, 'at.y', t + .28, DECK + 128, 'eout'); key(id, 'at.y', t + .95, DECK + 128); key(id, 'at.y', t + 1.2, DECK, 'ein'); });
  // every ship and every truck
  piece('truck', 'block', 'TRUCK: a short low concrete-grey clay slab, a truck\'s bed.', { w: 186, h: 26, d: 142, color: '#a3a29c' }, TRUCK.x, TRUCK.z); drop('truck', tEvery - .3, 0, 200, 5);
  piece('cab', 'block', 'The truck\'s cab: a charcoal clay block at the bed\'s end.', { w: 58, h: 66, d: 126, color: '#8f8e89' }, TRUCK.x + 126, TRUCK.z); drop('cab', tEvery - .15, 0, 200, 5); printed('nm-truck', 'TRUCK', TRUCK.x + 30, 910, tEvery + .2, { px: 34 });
  ['box-b', 'box-c', 'box-a'].forEach((id, i) => hop(id, tFit - .1 + i * .12, 9, DECK));
  { const t = tTruck - .7; for (const id of ['box-a', 'c3']) arc(id, t, TRUCK.x, 26, TRUCK.z, .6, 140); }

  // ═════════ scene 35 · the image ═════════
  const tWrite = t35('write'), tCode = t35('code'), tRuntime = t35('runtime'), tLib = t35('library'), tSealed = t35('sealed'), tImage = t35('image'), tLaptop = t35('laptop'), tWarsaw = t35('warsaw'), tWill = t35('will'), tSrv1 = t35('one', 1), tFour = t35('four'), tGpu = t35('gpu'), tWorker = t35('worker');
  // the analogy is put away piece by piece; one crate stays, emptied, at the building place
  { const t = s35 + .1; gone('c3', t + .15); arc('box-a', t + .15, BUILD.x, 0, BUILD.z, .7, 130); for (const id of ['truck', 'cab']) gone(id, t + .45); out('nm-truck', 'typed', t + .4, t + .7); for (const id of ['c1', 'box-b']) gone(id, t + .65); for (const id of ['c2', 'box-c']) gone(id, t + .85); gone('ship', t + 1.05); out('nm-ship', 'typed', t + 1.0, t + 1.3); }
  card('dockerfile', 'A paper code card left of the crate: a Dockerfile, three lines.', { w: 440, d: 214, color: PAPER, lines: [L('Dockerfile', 26, .16, { face: 'strong' }), L('FROM python:3.12', 20, .43, { face: 'code', align: 'left', x: .05 }), L('RUN apt install libvips', 20, .63, { face: 'code', align: 'left', x: .05 }), L('COPY . /app', 20, .83, { face: 'code', align: 'left', x: .05 })] }, -352, BUILD.z, tWrite - .2, { rot: -.012, typed: 1.3 });
  // what goes in the box: three chips from the recipe into the crate
  [['code', 'your code', tCode], ['rt', 'Python 3.12', tRuntime], ['lib', 'libvips 8.15.2', tLib]].forEach(([k, text, t], i) => { const id = `chip-${k}`, x0 = 178, z0 = BUILD.z - 54 + i * 54, ta = t35('bundles') - .25 + i * .4;
    node({ id, type: 'card', about: `A paper chip beside the crate: ${text}, one of the three things the recipe puts in the box.`, at: { x: x0, y: 3, z: z0, rot: (i - 1) * .02, a: 0 }, params: { w: 224, d: 48, color: PAPER, lines: [L(text, 26, .56, { face: 'strong' })] } }); put(id, x0, 3, z0);
    show(id, ta); key(id, 'at.sc', 0, .3); key(id, 'at.sc', ta, .3); key(id, 'at.sc', ta + .15, 1, 'eout'); arc(id, t - .2, BUILD.x, 130, BUILD.z, .4, 50);
    key(id, 'at.sc', t + .5, 1); key(id, 'at.sc', t + .75, .1, 'ein'); key(id, 'at.y', t + .5, 130); key(id, 'at.y', t + .75, 40, 'ein'); hide(id, t + .76); hop('box-a', t + .74, 8); });
  // sealed: a lid comes down onto the crate and presses; under it the crate is the image, the whale raised on its lid
  piece('lid', 'block', 'The crate\'s lid: a flat cobalt clay slab coming down onto it.', { w: CW, h: 13, d: CW * 100 / 104, color: '#31549c' }, BUILD.x, BUILD.z, { y: 300 });
  clay('image', 'IMAGE: a sealed cobalt clay box with a seam round it and Docker\'s whale raised on its lid.', clayParams('ai-image', 152), BUILD.x, BUILD.z, { a: 0 }); put('image', BUILD.x, 0, BUILD.z);
  node({ id: 'image-lbl', type: 'card', about: 'A pale label on the image\'s lid with Docker\'s whale.', at: { x: BUILD.x, y: 62 * 152 / 104 + 1.2, z: BUILD.z, rot: 0, a: 0 }, params: { w: 92, d: 62, color: PAPER, logo: 'logo-docker', logoAt: [.5, .5, .8], lines: [] } });
  { const t = tSealed - .45, top = 62 * CW / 104; show('lid', t); key('lid', 'at.y', 0, 300); key('lid', 'at.y', t, 300); key('lid', 'at.y', t + .4, top, 'ein'); hide('lid', t + .46); hide('box-a', t + .46); show('image', t + .45); key('image', 'at.sc', 0, 1); key('image', 'at.sc', t + .45, .96); key('image', 'at.sc', t + .62, 1.05, 'eout'); key('image', 'at.sc', t + .8, 1, 'eio'); show('image-lbl', t + .8); key('image-lbl', 'at.sc', 0, .3); key('image-lbl', 'at.sc', t + .8, .3); key('image-lbl', 'at.sc', t + 1.0, 1, 'eout'); }
  printed('nm-image', 'IMAGE', BUILD.x, 908, tImage - .1, { px: 30 });
  gone('dockerfile', tLaptop - 1.3);
  // the same box everywhere: copies to the laptops, the servers, the workers
  const copy = (id, about, t, x, y, z, o = {}) => { clay(id, about, clayParams('ai-image', o.w ?? 58), BUILD.x, BUILD.z, { a: 0, y: 96 }); put(id, BUILD.x, 96, BUILD.z); show(id, t); key(id, 'at.sc', 0, .3); key(id, 'at.sc', t, .3); key(id, 'at.sc', t + .12, 1, 'eout'); arc(id, t + .05, x, y, z, o.dur ?? .6, o.h ?? 170); if (!o.keep) { key(id, 'at.sc', t + .05 + (o.dur ?? .6), 1); key(id, 'at.sc', t + .2 + (o.dur ?? .6), .05, 'ein'); hide(id, t + .21 + (o.dur ?? .6)); } return t + .05 + (o.dur ?? .6); };
  copy('cp-l1', 'A copy of the image on laptop 1.', tLaptop - .6, LAP[0], DECKY, LAPZ + 26, { keep: 1, w: 72 });
  card('tag-w', 'A tag under laptop 1: Warsaw.', { w: 208, d: 88, color: PAPER, lines: [L('Warsaw', 30, .54, { face: 'strong', x: .4 })] }, LAP[0], 634, tWarsaw - .2, { rot: -.012 }); tick('ok-w', LAP[0] + 66, 2.4, 634, tWarsaw + .15, 50);
  { const a = copy('cp-l2', 'A copy of the image on laptop 2.', tWill - .2, LAP[1], DECKY, LAPZ + 26, { keep: 1, w: 72, h: 150 }); out('ok-lap2', 'k', a - .3, a - .1);
    copy('cp-l3', 'A copy of the image on laptop 3.', tWill + .25, LAP[2], DECKY, LAPZ + 26, { keep: 1, w: 72, h: 130 }); }
  const crate = (i, t) => { const id = `crate-${i + 1}`; clay(id, `Server ${i + 1}'s container: a cobalt clay crate round it, a pale label on its front.`, clayParams('ai-crate', CRATE), SRV[i], RZ, { a: 0 }); show(id, t); key(id, 'rise', 0, 0); key(id, 'rise', t, 0); key(id, 'rise', t + .35, 1, 'eout'); hop(`srv-${i + 1}`, t + .3, 7); };
  [[0, tSrv1 - .1, 230], [3, tFour - .1, 260], [1, tFour + .2, 200], [2, tFour + .4, 170]].forEach(([i, t, h], n) => { const a = copy(`cp-s${i + 1}`, `A copy of the image going to server ${i + 1}.`, t - .7, SRV[i], 100, RZ, { dur: .55, h }); crate(i, a - .05); if (!n) gone('tag-u', a + .3); });
  { const a = copy('cp-g', 'A copy of the image going to the GPU workers.', tGpu - .95, CAGE.x - 20, 180, CAGE.z, { dur: .6, h: 190, w: 74 });
    clay('cage', 'The workers\' container: a cobalt open frame round the two GPU workers.', clayParams('ai-cage'), CAGE.x, CAGE.z, { a: 0 }); const b = a + .3; show('cage', a - .05); key('cage', 'rise', 0, 0); key('cage', 'rise', a - .05, 0); key('cage', 'rise', a + .4, 1, 'eout'); for (const [id, d] of [['ai', 0], ['w2', .1]]) if (has(id)) hop(id, a + .35 + d, 7); gone('tag-g', b + .3); if (has('nm-gpu2')) { key('nm-gpu2', 'at.z', b - .5, -290); key('nm-gpu2', 'at.z', b - .1, -412, 'eio'); } }
  // the fix shown as a result: the same change again from laptop 2, and this time server 2 takes it
  chip('chg-2', 'The same change sent again from laptop 2, now inside the image: a white paper chip, v2.');
  { const t0 = tFix - 2.1; sendChip('chg-2', t0, TO2, tFix - t0); uncross('m2', tFix); key('srv-2', 'dim', tFix, 1); key('srv-2', 'dim', tFix + .3, 0, 'eio'); hop('srv-2', tFix + .05, 9); tick('ok-srv2', SRV[1], 0, 128, tFix + .1, 50); status(tFix + .15, 2);
    key('hud', 'm1k', tFix + .099, 1); key('hud', 'm1k', tFix + .1, 2); key('hud', 'm1', tFix + .099, 3); key('hud', 'm1', tFix + .1, 40); }

  holdNote(X, 'hud', 0, END);
  return 'docker@desk (scripts/ai-app/docker.mjs): scenes 33–35: three laptops at the front left, a change (a paper chip, v2) from laptop 2 breaking server 2 and "it works on my machine"; a tag of what runs on each machine (macOS · Python 3.12, Windows, Python 3.9, Ubuntu 22.04, libvips / CUDA); the set-up list ticked by hand, SETUP 3 h, its last line crossed; a cobalt crate, Docker into the first roadmap square; the ship, loose cargo of three shapes, three identical crates over them, each lifted in turn, a crate onto the truck; the Dockerfile, three chips into the crate, a lid pressed on: the image; copies to the three laptops (Warsaw), a crate round each server, the cobalt frame round the workers; the same change sent again and taken, SETUP 40 s, HEALTHY.';
}
