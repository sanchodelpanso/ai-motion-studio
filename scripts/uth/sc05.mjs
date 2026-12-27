// Scene 5, one-door (ref sheet 3, panel 1, and the master frame, sheet 1): the hero rig (turned to 22°, as the ref's
// floor type runs). The riders' swarm streams to three request cards; a cluster of bots floods the same stream and the
// real requests stall; nothing reaches the servers directly any more, and the glass door drops across the flow
// (NGINX · ENVOY · KONG); a sealed request opens at the door and is sent by its address (/rides, /payments, /map); the
// door counts, and the crimson 429 block lands on the bots' flood; the bots go out. Only these things stand on the sheet.
import { kit, fit } from './stage.mjs';

export function build(X) {
  const K = kit(X), { T, key, L } = X, YAW = { yaw: 22 };
  const J = (p) => JSON.stringify(p);
  const base = [[-830, 0, -210], [-830, 0, 210], [-700, 0, -330], [-700, 0, 330], [-812, 0, 374], [-562, 0, 652], [-250, 0, 612], [-370, 0, 656], [470, 0, -290], [470, 0, 290]], top = [[0, 402, -244], [0, 402, 244]];
  const open = fit('hero', base, { ...YAW, pad: .06 });
  const door = fit('hero', [...base, ...top], { ...YAW, pad: .055 });
  const whole = fit('hero', [...base, ...top, [690, 0, -200], [690, 0, 0], [660, 0, 200], [320, 0, 620], [-110, 0, 668], [140, 0, 668]], { ...YAW, pad: .05 });
  K.camera(open, 'Rig 01, the hero three-quarter view (50 mm, 34° down), turned so the flow reads left to right.');
  K.studio({});

  // ── the moments ──
  const tBots = T('script') - .1, tFlood = T('asking'), tStall = T('fake'), tCut = T('nothing'), tDoor = T('one', 1) - .12, tOpen = T('door', 1), tCount = T('counts'), t429 = T('four') - .15, tGone = T('crowd');

  // ── the riders, streaming to the servers' three request cards ──
  K.put('riders', 'swarm', { x: -130, z: 0 }, { n: 4200, len: 700, wide: 640, size: 1.05, seed: 3 }, 'The riders: 180,000 of them.');
  key('riders', 'in', 0, 1);
  K.ink('ridersName', '180K_RIDERS // SOURCE', [-806, 358], { px: 16, align: 'left' });
  const IN = { i1: [[-430, -190], [-240, -96], [-30, -44]], i2: [[-450, 0], [-30, 0]], i3: [[-430, 190], [-240, 96], [-30, 44]] };
  const OUT = { o1: [[32, -44], [170, -110], [326, -200]], o2: [[32, 0], [326, 0]], o3: [[32, 44], [170, 110], [326, 200]] };
  const COL = { i1: 'teal', o1: 'teal', i2: 'inkSoft', o2: 'inkSoft', i3: 'teal', o3: 'teal' };
  for (const [id, pts] of Object.entries(IN)) K.put(id, 'route', {}, { pts: J(pts), col: COL[id], lw: 3.6, dash: 16, gap: 12, head: false }, 'Riders\' requests on their way in.');
  for (const [id, pts] of Object.entries(OUT)) K.put(id, 'route', {}, { pts: J(pts), col: COL[id], lw: 3.6, dash: 16, gap: 12 }, 'Requests on their way to the servers.');
  const CARDS = { rides: [400, -200], payments: [400, 0], map: [400, 200] };
  for (const [id, [x, z]] of Object.entries(CARDS)) { K.put(`c_${id}`, 'card', { x, z, sc: 1.25 }, { src: X.src('card') }, `A request arriving at the servers (/${id}).`); for (const ch of ['sealed', 'lit', 'alt']) key(`c_${id}`, ch, 0, 0); }
  K.ink('plot', '', [250, -430], { kind: 'spark', w: 200, px: 20, col: 'inkFaint', seed: 6 });
  K.ink('ruler', '', [-250, -350], { kind: 'ticks', w: 180, px: 20, col: 'inkFaint' }); K.leave('ruler', tDoor - .5, .3);   // it would show through the door's glass

  // the riders' stream: full speed, stalled while the flood has the turn, held at the gap until the door stands, then through it
  const flow = [[0, 1], [tStall, 1], [tStall + .8, .12], [tDoor + .5, .12], [tDoor + 1.2, 1], [L, 1]];
  const integ = (id, ch, speed) => { let v = 0; key(id, ch, 0, 0); for (let i = 1; i < flow.length; i++) { const [t0, k0] = flow[i - 1], [t1, k1] = flow[i]; v += (t1 - t0) * (k0 + k1) / 2 * speed; key(id, ch, t1, +v.toFixed(1), 'linear'); } };
  integ('riders', 'flow', 46);
  const march = (id, t0) => { key(id, 'march', 0, 0); key(id, 'march', t0, 0); key(id, 'march', L, (L - t0) * 330, 'linear'); };
  // the riders' own lines are held back from the merge while the flood has the turn
  for (const id of Object.keys(IN)) { integ(id, 'march', 95); key(id, 'draw', 0, 1); key(id, 'draw', tStall + .3, 1); key(id, 'draw', tStall + 1.0, .7, 'eio'); key(id, 'draw', tDoor + .5, .7); key(id, 'draw', tDoor + 1.1, 1, 'eio'); }
  for (const [id, pts] of Object.entries(OUT)) {
    integ(id, 'march', 95);
    key(id, 'draw', 0, 1); key(id, 'draw', tStall + .1, 1); key(id, 'draw', tStall + .75, 0, 'eio');   // the real requests lose their turn
    key(id, 'draw', tDoor + .55, 0); key(id, 'draw', tDoor + 1.5, 1, 'linear');                           // all of it through the one door
    // the lanes to the servers run crimson: every turn is a fake request's, until nothing reaches the servers directly
    const c = id + 'x'; K.put(c, 'route', {}, { pts: J(pts), col: 'crimson', lw: 3.6, dash: 13, gap: 8 }, 'The fake requests, taking the riders\' turns.');
    key(c, 'draw', 0, 0); key(c, 'draw', tStall + .15, 0); key(c, 'draw', tStall + .85, 1, 'linear'); key(c, 'draw', tCut, 1); key(c, 'draw', tCut + .9, 0, 'eio'); march(c, tStall);
  }

  // ── a script on a rented machine: the bots and their flood, pushing into the riders' stream ──
  K.put('bots', 'bots', { x: -400, z: 478 }, { src: X.src('bot'), n: 10, r: 90, face: 1.9, seed: 5 }, 'A script on a rented machine: bots.');
  key('bots', 'in', 0, 0); key('bots', 'in', tBots, 0); key('bots', 'in', tBots + 1.3, 1, 'linear'); key('bots', 'out', 0, 0);
  K.ink('botsName', 'BOTS // UNAUTHORIZED', [-556, 590], { px: 18, align: 'left' }); K.ramp('botsName', 'in', T('rented'), .7, 0, 1, 'linear');
  K.ink('rate', '# REQ/S', [-556, 634], { px: 18, align: 'left', col: 'crimson' });
  key('rate', 'in', 0, 0); key('rate', 'in', T('thousands') - .1, 0); key('rate', 'in', T('thousands') + .15, 1); key('rate', 'value', 0, 0); key('rate', 'value', T('thousands'), 0); key('rate', 'value', T('second') + .4, 2800, 'eout');
  // the flood runs along the front (a), then turns up into the stream (b): the block will land on the turn
  const FA = { a1: [[-302, 463], [-122, 463]], a2: [[-302, 478], [-122, 478]], a3: [[-302, 493], [-122, 493]] };
  const FB = { b1: [[-122, 463], [-98, 428], [-98, 220], [-84, 138], [-32, 72]], b2: [[-122, 478], [-82, 440], [-82, 234], [-70, 156], [-32, 88]], b3: [[-122, 493], [-66, 452], [-66, 248], [-56, 174], [-32, 104]] };
  for (const [id, pts] of Object.entries(FA)) {
    K.put(id, 'route', {}, { pts: J(pts), col: 'crimson', lw: 3.6, dash: 13, gap: 8, head: false }, 'The bots\' flood.');
    key(id, 'draw', 0, 0); key(id, 'draw', tFlood, 0); key(id, 'draw', tFlood + .35, 1, 'linear'); march(id, tFlood);
    key(id, 'draw', tGone + .3, 1); key(id, 'draw', tGone + .9, 0, 'eio');                                // the crowd that was never there
  }
  for (const [id, pts] of Object.entries(FB)) {
    K.put(id, 'route', {}, { pts: J(pts), col: 'crimson', lw: 3.6, dash: 13, gap: 8, head: true }, 'The bots\' flood, pushing into the riders\' stream.');
    key(id, 'draw', 0, 0); key(id, 'draw', tFlood + .35, 0); key(id, 'draw', tFlood + 1.3, 1, 'linear'); march(id, tFlood);
    key(id, 'draw', t429 + .2, 1); key(id, 'draw', t429 + .5, 0, 'eout');                                 // cut where the block lands
  }
  // every fake request takes a turn a real one was waiting for: the cards at the servers turn crimson
  Object.keys(CARDS).forEach((id, i) => { key(`c_${id}`, 'alt', tStall + .85 + i * .12, 0); key(`c_${id}`, 'alt', tStall + .87 + i * .12, 1); key(`c_${id}`, 'alt', tCut + .5, 1); key(`c_${id}`, 'alt', tCut + .52, 0); });

  // ── one door ──
  K.cam(tDoor - .6, open); K.go(tDoor - .6, tDoor + .9, door);
  K.prop('door', 'door', { x: 0, z: 0, sc: 1.15 }, { about: 'The one door: a reverse proxy, in glass the lines show through.', shadow: 'no', skin: '{"glass":"clear_glass"}' }); K.land('door', tDoor, { lift: 300, dur: .45 });
  K.ink('proxies', 'NGINX · ENVOY · KONG', [52, 252], { px: 15, align: 'left' }); for (const [t, v] of [[0, 0], [T('engine-x') - .05, 0], [T('engine-x') + .4, .25], [T('envoy') - .05, .25], [T('envoy') + .4, .65], [T('kong') - .05, .65], [T('kong') + .35, 1]]) key('proxies', 'in', t, v, 'linear');   // each name on its word

  // ── the door opens each request and sends it by its address (one request, large enough to read) ──
  const NAME = { rides: [486, -200], payments: [486, 0], map: [486, 200] };
  const send = (id, text, t0, tOpenIt, tRead, tGo, tArrive, to, undo = .9) => {
    const [cx, cz] = CARDS[to], out = [170, -40];
    K.put(id, 'card', { x: 104, z: out[1], y: 2, sc: 2 }, { src: X.src('card'), text, px: 12 }, 'One request: sealed until the door opens it, then sent by its address.');
    K.hidden(id); key(id, 'at.a', t0, 0); key(id, 'at.a', t0 + .25, 1); key(id, 'sealed', 0, 1); key(id, 'lit', 0, 0); key(id, 'alt', 0, 0);
    key(id, 'at.x', 0, 104); key(id, 'at.x', t0, 104); key(id, 'at.x', t0 + .5, out[0], 'eout'); key(id, 'at.z', 0, out[1]); key(id, 'at.sc', 0, 2);
    key(id, 'sealed', tOpenIt, 1); key(id, 'sealed', tOpenIt + undo, 0, 'linear'); key(id, 'lit', tRead, 0); key(id, 'lit', tRead + .02, 1);
    key(id, 'at.x', tGo, out[0]); key(id, 'at.z', tGo, out[1]); key(id, 'at.sc', tGo, 2);
    key(id, 'at.x', tArrive, cx, 'eio'); key(id, 'at.z', tArrive, cz, 'eio'); key(id, 'at.sc', tArrive, 1.25, 'eio');
    K.leave(id, tArrive - .1, .22); key(`c_${to}`, 'lit', tArrive - .05, 0); key(`c_${to}`, 'lit', tArrive - .03, 1);
  };
  send('req1', '/rides|POST', tOpen - .25, T('undoes') + .25, T('reads') + .3, T('sends') - .05, T('rides', 1) + .4, 'rides');
  send('req2', '/payments|POST', T('rides', 1) + .1, T('rides', 1) + .55, T('rides', 1) + 1.05, T('payments') - .2, T('payments') + .5, 'payments', .45);
  K.cam(T('sends') - .3, door); K.go(T('sends') - .3, T('rides', 1) + .5, whole);
  for (const [id, t] of [['rides', T('rides', 1) + .3], ['payments', T('payments') + .4], ['map', T('another') + .5]]) { K.ink(`n_${id}`, `/${id}`, NAME[id], { px: 24, align: 'left' }); key(`n_${id}`, 'in', 0, 0); key(`n_${id}`, 'in', t, 0); key(`n_${id}`, 'in', t + .4, 1, 'linear'); }
  key('c_map', 'lit', T('another') + .5, 0); key('c_map', 'lit', T('another') + .52, 1);

  // ── it also counts: the 429 block lands on the flood's turn ──
  K.ink('limit', 'RATE_LIMIT: 5 req/s', [-112, 646], { px: 16, align: 'left', col: 'inkSoft' }); key('limit', 'in', 0, 0); key('limit', 'in', tCount + .2, 0); key('limit', 'in', tCount + .9, 1, 'linear');
  K.put('wall', 'barrier', { x: 95, z: 514, sc: 1.12 }, { src: X.src('barrier') }, 'Too many requests: the flood breaks on 429.'); K.land('wall', t429, { lift: 200, dur: .42 });
  key('wall', 'hit', 0, 0); key('wall', 'hit', t429 + .4, 0); key('wall', 'hit', t429 + .62, 1, 'eout'); key('wall', 'hit', tGone + .5, 1); key('wall', 'hit', tGone + 1.2, 0, 'eio');

  // ── a crowd that was never there disappears ──
  key('bots', 'out', tGone, 0); key('bots', 'out', T('disappears') + .5, 1, 'linear');
  K.leave('botsName', T('disappears') + .2, .4); K.leave('rate', T('disappears') + .2, .4);
  key('rate', 'value', tGone, 2800); key('rate', 'value', T('disappears') + .2, 0, 'ein');
  return 'Scene 5 as the creator\'s reference (sheet 3, panel 1): the swarm, the bots\' flood, the one door, routing by address, the 429 block.';
}
