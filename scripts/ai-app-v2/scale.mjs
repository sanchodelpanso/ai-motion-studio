// Scale (scenes 28–32, 557.0–662.5 s), take scale@paper: the creator's chapter 06 flow (refs/flow-ch06-horizontal-
// scaling.png): ceiling (28–29, panel 01: the pillow server grows into the big cube), replicas (30, panel 02), balancer
// (30–31, panels 03–04 in one station: the load balancer, then server three fails), line (32: traffic & data | people).
// Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t28 = (w, n) => T('freezes-again', w, n), t29 = (w, n) => T('one-box', w, n), t30 = (w, n) => T('four-copies', w, n), t31 = (w, n) => T('front-door', w, n), t32 = (w, n) => T('the-line', w, n);
  const END = X.L, PX = 22;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u, v); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }), ...(o.dash && { dash: o.dash }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };
  const coin = (id, kind, at, t, o = {}) => { put(id, 'status', o.about ?? `A ${kind} marker.`, at, { kind }, { y: o.y ?? 0 }); key(id, 'in', 0, 0); ramp(id, 'in', t, .3, 0, 1, 'eout'); return id; };
  /** a replica: a porcelain cube with its number on its front and right faces */
  const cube = (id, n, at, s = 110) => put(id, 'block', `API Server copy ${n}: a porcelain cube, ${n} on its faces.`, at, { w: s, h: s, d: s, front: String(n), right: String(n), face: 'strong' }, { a: 0 });

  // ═════════ scenes 28–29 · the vertical ceiling (station ceiling, panel 01) ═════════
  const A = at('ceiling'), SRV = A.W(80, 10), CR = A.W(-440, -60);
  const VA = fit(A.st, [...box(SRV, 140, 140, 330), ...box(CR, 210, 210, 30), ...ends('SINGLE POINT OF FAILURE', A.W(420, 160), 22, 'stand', 0), ...ends('150K users', A.W(-440, 180), PX), A.W(-280, -330), A.W(280, -330), ...ends('+1 WEEK', A.W(420, -150), 26, 'stand', 40), ...ends('vertical scaling', A.W(380, 230), PX), [SRV[0], 470, SRV[1]]], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, 1000)); go(.05, .9, VA); hold(.9, t30('so'), VA, .95);
  // "Our database is cached. Our heavy AI jobs are queued. Our semantic search is flying": three teal ticks at the top
  [['cached', 'cached', -260], ['queued', 'queued', 0], ['search ✓'.slice(0, 6), 'flying', 260]].forEach(([s, w, u], k) => { coin(`tick${k}`, 'ok', A.W(u - 60, -300), t28(w) - .1); label(`lt${k}`, s, A.W(u + 30, -280), t28(w), { px: PX, color: P_.tealDeep }); sink(`tick${k}`, 'in', t28('yet') + k * .1); unlabel(`lt${k}`, t28('yet') + k * .1); });
  // "at one hundred fifty thousand users, the app freezes again": the crowd; "talking to one API server": paths in
  put('srv', 'server', 'The one API Server: the porcelain block with a gear.', SRV, {}, { a: 0, sc: 1.2 }); grow('srv', .4, { sc: 1.2 });
  label('l-srv', 'API Server', A.W(60, 150), .7, { px: PX });
  put('crowd', 'crowd', '150,000 users: an oval crowd of little ink figures.', CR, { kind: 'people', n: 520, rx: 210, rz: 210, seed: 91, scale: 1.3 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t28('one'), 1.4, 0, 1, 'eout'); run('crowd', 'walk', 0, t30('so') + 1, .5);
  label('l-users', '150K users', A.W(-440, 180), t28('users'), { px: PX });
  status('hud-150', '150K USERS', t28('users'), t28('maxes'), { color: P_.teal, ink: '#f7f3ea' });
  ramp('srv', 'hot', t28('freezes'), .8, 0, .45);
  const IN = [[[-240, -160], [-100, -110], [-20, -60]], [[-230, -60], [-110, -30], [-30, -10]], [[-235, 40], [-120, 50], [-30, 40]]];
  IN.forEach((pts, k) => { path(`in${k}`, 'A dashed path: phones talking to the one API server.', A, pts, { col: P_.inkSoft, bead: P_.teal, beads: 3 }); flowOn(`in${k}`, t28('talking') + k * .12, t29('dies'), .6); });
  // "checking J-W-Ts, reading from Redis, pushing tickets to the queue": one small word at a time beside it
  [['JWT', 'j-w-ts'], ['Redis', 'redis'], ['queue', 'tickets']].forEach(([s, w], k) => { label(`job${k}`, s, A.W(230, -200 + k * 10), t28(w), { px: 24, along: 'stand', y: 60, color: P_.tealDeep }); unlabel(`job${k}`, t28(w) + 1.0, .3); });
  // "maxes out a single machine's CPU and network card": coral; 99% CPU on its top
  ramp('srv', 'hot', t28('maxes'), 1.2, .45, 1, 'linear');
  label('l-cpu', '99% CPU', SRV, t28('cpu'), { px: 22, y: 112, color: P_.coralDeep });
  status('hud-max', 'STATUS · MAXED OUT', t28('maxes') + .3, t29('dark'));
  // scene 29: "vertical scaling: renting a beefier server with more cores and more RAM": it grows into the big cube
  label('l-vert', 'vertical scaling', A.W(380, 230), t29('vertical'), { px: PX });
  put('big', 'block', 'The beefier server: a big porcelain cube, API Server on its faces, 99% CPU on its top.', SRV, { w: 200, h: 200, d: 200, front: 'API / Server', right: 'API / Server', top: '99% CPU' }, { a: 0 });
  gone('srv', t29('beefier') - .05, { dur: .25 }); unlabel('l-cpu', t29('beefier') - .1, .15); unlabel('l-srv', t29('beefier'));
  show('big', t29('beefier')); key('big', 'at.sc', 0, .55); key('big', 'at.sc', t29('beefier'), .55); key('big', 'at.sc', t29('cores'), .8, 'eout'); key('big', 'at.sc', t29('ram') - .2, .8); key('big', 'at.sc', t29('ram') + .3, 1.05, 'eout');
  key('big', 'in', 0, 1); key('big', 'hot', 0, .6);
  // "That buys you a week": it cools a little, +1 WEEK
  to('big', 'hot', t29('buys'), .15, .5);
  label('l-week', '+1 WEEK', A.W(420, -150), t29('week'), { px: 26, face: 'strong', along: 'stand', y: 40, color: P_.tealDeep }); unlabel('l-week', t29('worse'));
  // "the largest machine you can afford": one last push, it stops hard; MAX
  key('big', 'at.sc', t29('largest'), 1.05); key('big', 'at.sc', t29('largest') + .4, 1.22, 'eout'); key('big', 'at.sc', t29('largest') + .5, 1.19); key('big', 'at.sc', t29('largest') + .6, 1.2);
  to('big', 'hot', t29('largest'), .7, .5);
  label('l-maxsz', 'MAX SIZE', SRV, t29('afford'), { px: 26, face: 'strong', along: 'stand', y: 420, color: P_.coralDeep });
  // "if that single machine dies, your entire app goes dark": it fails, coral, the paths stop; SINGLE POINT OF FAILURE
  to('big', 'hot', t29('dies') - .1, 1, .3);
  coin('fail', 'fail', A.W(250, 100), t29('dies'));
  for (let k = 0; k < 3; k++) { key(`in${k}`, 'beads', t29('dies') + .2, 1); key(`in${k}`, 'beads', t29('dies') + .21, 0); }
  label('l-spof', 'SINGLE POINT OF FAILURE', A.W(420, 160), t29('entire'), { px: 22, along: 'stand', y: 0, color: P_.coralDeep });
  status('hud-down', 'STATUS · DOWN', t29('dark'), t30('so') + .7);

  // ═════════ scene 30, first half · four identical copies (station replicas, panel 02) ═════════
  const B = at('replicas'), CUB = [[-60, 80], [100, 5], [260, -70], [420, -145]].map(([u, v]) => B.W(u, v)), FORK = B.W(-260, -20);
  const VB = fit(B.st, [...CUB.flatMap(c => box(c, 60, 60, 120)), B.W(-500, -120), ...ends('4 identical copies', B.W(300, 180), PX), ...ends('vibelens.app', B.W(-420, -190), PX), B.W(-260, -150), ...ends('horizontal scaling', B.W(-60, 250), PX)], { pad: .06 }).orbit;
  go(t30('so'), t30('so') + 1.0, VB); hold(t30('so') + 1.0, t30('enter') - .1, VB, .95);
  label('l-horiz', 'horizontal scaling', B.W(-60, 250), t30('horizontal'), { px: PX });
  track('trunk', 'A teal floor track coming in from the left.', B, [[-520, -110], [-280, -30]], { w: 30 }); ramp('trunk', 'draw', t30('horizontal'), .6, 0, 1, 'eout');
  // "four identical copies of your API server side by side": cubes 1–4 rise one by one, branches run to them
  CUB.forEach((c, k) => {
    cube(`c${k}`, k + 1, c); grow(`c${k}`, k ? t30('four') + k * .3 : t30('instead'));
    track(`br${k}`, 'A teal branch from the fork to a copy.', B, [[-270, -25], [-150 + k * 40, 30 - k * 30], [[-60, 80], [100, 5], [260, -70], [420, -145]][k].map((q, i) => q - (i ? 0 : 75))].map(p => p), { w: 20 });
    ramp(`br${k}`, 'draw', (k ? t30('four') + k * .3 : t30('instead')) + .1, .5, 0, 1, 'eout');
  });
  label('l-copies', '4 identical copies', B.W(300, 180), t30('copies'), { px: PX });
  // "when a user types vibelens dot app, which of the four servers gets the request?": a request stops at the fork, ?
  bead('ask', P_.teal, B.W(-520, -110), { r: 11 }); send('ask', [B.W(-520, -110), B.W(-285, -32)], t30('types'), 1.0, { keep: true });
  label('l-url', 'vibelens.app', B.W(-420, -190), t30('vibelens'), { px: PX, color: P_.tealDeep });
  label('l-which', '?', FORK, t30('which'), { px: 46, face: 'strong', along: 'stand', y: 60, color: P_.coralDeep });

  // ═════════ scenes 30–31 · the load balancer (station balancer, panels 03–04) ═════════
  const C = at('balancer'), LB = C.W(-150, 110), R4 = [[150, -170], [290, -105], [430, -40], [570, 25]].map(([u, v]) => C.W(u, v)), CRC = C.W(-500, -80);
  const VC = fit(C.st, [...box(LB, 120, 120, 160), ...R4.flatMap(c => box(c, 52, 52, 105)), ...box(CRC, 160, 160, 30), ...ends('Load Balancer', C.W(-150, 270), PX), ...ends('OFFLINE', C.W(430, -260), 24, 'stand', 0), ...ends('SSL', C.W(-20, 230), PX)], { pad: .05 }).orbit;
  go(t30('enter') - .1, t30('enter') + .9, VC); hold(t30('enter') + .9, t32('now'), VC, .95);
  // "Enter the Reverse Proxy and Load Balancer": it lands on its plate, named; nginx, HAProxy, cloud load balancers
  put('plate', 'block', 'The load balancer\'s plate.', LB, { w: 240, h: 10, d: 240, r: 24 }, { a: 0 }); grow('plate', t30('enter'));
  put('lb', 'balancer', 'The Load Balancer: a rounded porcelain cube with a padlock on its front.', LB, { size: 150 }, { a: 0, y: 10, rot: Math.PI / 4 }); drop('lb', t30('load') - .3, { y: 10, h: 220 });
  label('l-lb', 'Load Balancer', C.W(-150, 270), t30('balancer'), { px: PX });
  [['logo-nginx', 'NGINX', 'engine-x'], ['logo-haproxy', 'HAProxy', 'h-a-proxy'], ['amazon-web-services-logo', 'cloud load balancers', 'cloud']].forEach(([a, n, w], k) => logo(`lg30-${k}`, a, n, C.W(-330 + k * 100, -230 + k * 8), t30(w) - .05, t30('sits'), { size: 60 }));
  // "It sits at the very front door": the crowd at the left, its track into the balancer; the four copies behind it
  put('crowdC', 'crowd', 'Users: an oval crowd of little ink figures.', CRC, { kind: 'people', n: 300, rx: 160, rz: 160, seed: 93, scale: 1.3 }); key('crowdC', 'count', 0, 0); ramp('crowdC', 'count', t30('sits') - .4, .9, 0, 1, 'eout'); run('crowdC', 'walk', t30('sits'), END, .5);
  path('front', 'Every request into the load balancer.', C, [[-360, -20], [-290, 30], [-235, 75]], { beads: 5, head: 0 }); flowOn('front', t30('front'), END, .9);
  R4.forEach((c, k) => { cube(`r${k}`, k + 1, c, 95); grow(`r${k}`, t30('door') + k * .15); track(`rt${k}`, 'A teal floor track from the balancer to a copy.', C, [[-60, 50], [70 + k * 60, -80 + k * 40], [[150, -170], [290, -105], [430, -40], [570, 25]][k].map((q, i) => q + (i ? 50 : -55))], { w: 18 }); ramp(`rt${k}`, 'draw', t30('architecture') + k * .1, .5, 0, 1, 'eout'); });
  // scene 31: "handles SSL encryption for HTTPS": the padlock shuts, SSL
  key('lb', 'lock', 0, 1); key('lb', 'lock', t31('ssl') - .1, 1); key('lb', 'lock', t31('ssl') + .25, 0, 'ein');
  label('l-ssl', 'SSL', C.W(-20, 230), t31('ssl'), { px: PX, color: P_.tealDeep });
  // "blocks malformed traffic": a coral request bounces off
  bead('bad', P_.coral, C.W(-360, -20), { r: 11 }); send('bad', [C.W(-360, -20), C.W(-230, 60), C.W(-330, 140)], t31('blocks'), 1.0);
  // "checks which backend servers are healthy": a teal tick by each copy
  R4.forEach((c, k) => coin(`ok${k}`, 'ok', [c[0] + 90, c[1] + 90], t31('healthy') - .5 + k * .15));
  // "deals requests out evenly like a card dealer": requests to 1, 2, 3, 4 in turn
  const lane = (k) => [C.W(-60, 50), C.W(70 + k * 60, -80 + k * 40), C.W(...[[150, -170], [290, -105], [430, -40], [570, 25]][k].map((q, i) => q + (i ? 50 : -55)))];
  for (let i = 0; i < 8; i++) { const k = i % 4; bead(`deal${i}`, P_.teal, LB); send(`deal${i}`, lane(k), t31('deals') + i * .42, .9); }
  // "If server three crashes": copy 3 fails (coral, a cross, OFFLINE); "stops sending it traffic": its track goes;
  // the requests go on to 1, 2 and 4; "users never even notice"
  ramp('r2', 'hot', t31('crashes') - .1, .35, 0, 1); to('ok2', 'in', t31('crashes'), 0, .2); coin('x2', 'fail', [R4[2][0] + 90, R4[2][1] + 90], t31('crashes') + .1);
  label('l-off', 'OFFLINE', R4[2], t31('crashes') + .2, { px: 24, along: 'stand', y: 180, face: 'strong', color: P_.coralDeep });
  key('rt2', 'draw', t31('stops'), 1); key('rt2', 'draw', t31('stops') + .4, 0, 'ein');
  for (let i = 0; i < 9; i++) { const k = [0, 1, 3][i % 3]; bead(`deal2${i}`, P_.teal, LB); send(`deal2${i}`, lane(k), t31('stops') + .4 + i * .42, .9); }
  status('hud-zero', '150K USERS · ZERO DOWNTIME', t31('never'), t32('now') + .7, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 32 · the invisible line (station line) ═════════
  const D = at('line');
  const TOOLS = [['server', {}, .55, -470, -60], ['postgres', { r: 50, small: false }, .8, -340, -120], ['bucket', {}, .6, -210, -50], ['queue', { n: 8 }, .7, -440, 90], ['redis', {}, .55, -280, 60], ['cdn', { r: 70 }, .7, -130, 120], ['vectordb', {}, .6, -470, 230], ['balancer', { size: 120 }, .7, -290, 230]];
  const VD = fit(D.st, [...TOOLS.map(([, , , u, v]) => box(D.W(u, v), 80, 80, 110)).flat(), D.W(0, -360), D.W(0, 360), ...ends('TRAFFIC & DATA', D.W(-300, -300), 30, 'stand', 0), ...ends('PEOPLE', D.W(270, -300), 30, 'stand', 0), ...box(D.W(270, -60), 110, 70, 20), ...box(D.W(270, 160), 80, 80, 40)], { pad: .05 }).orbit;
  go(t32('now'), t32('now') + 1.0, VD); hold(t32('now') + 1.0, END - .9, VD, .96);
  // "we just crossed an invisible line": an ink dashed line across the paper
  path('line', 'An ink dashed line across the paper: the line we just crossed.', D, [[0, -380], [0, 380]], { col: P_.ink, beads: 0, head: 0, dash: 22 }); ramp('line', 'draw', t32('crossed'), 1.0, 0, 1, 'linear');
  // "every single tool we added existed to handle traffic and data": small copies of the tools so far, lighting in a
  // ripple; TRAFFIC & DATA
  TOOLS.forEach(([type, params, sc, u, v], k) => { const id = `tool${k}`; put(id, type, `A small ${type}: one of the tools built so far.`, D.W(u, v), params, { a: 0, sc, ...(type === 'vectordb' || type === 'balancer' || type === 'bucket' ? { rot: Math.PI / 4 } : {}) }); grow(id, t32('now') + .6 + k * .1, { sc }); });
  for (const [id, ch] of [['tool0', 'glow'], ['tool1', 'glow'], ['tool5', 'glow'], ['tool6', 'glow'], ['tool7', 'glow']]) { ramp(id, ch, t32('every') + .2 * +id.slice(4), .3, 0, .8); }
  label('l-traffic', 'TRAFFIC & DATA', D.W(-300, -300), t32('traffic'), { px: 30, face: 'strong', along: 'stand', y: 0, color: P_.tealDeep });
  // "The next four tools on the backend roadmap": one dashed card beyond the line, 4 tools ?
  put('next4', 'block', 'A card beyond the line: 4 tools ?', D.W(270, -60), { w: 230, h: 8, d: 130, top: '4 tools ?', face: 'strong', px: 30 }, { a: 0 }); grow('next4', t32('four'));
  // "humans are about to start breaking your system": three little people beyond the line; PEOPLE; a coral alert
  put('humans', 'crowd', 'Three people: the new engineers.', D.W(270, 160), { kind: 'people', n: 3, rx: 50, rz: 50, seed: 95, scale: 3.2 }); key('humans', 'count', 0, 0); ramp('humans', 'count', t32('exist') - .2, .4, 0, 1, 'eout'); run('humans', 'walk', t32('exist'), END, .6);
  label('l-people', 'PEOPLE', D.W(270, -300), t32('humans'), { px: 30, face: 'strong', along: 'stand', y: 0, color: P_.coralDeep });
  coin('brk', 'alert', D.W(360, 150), t32('breaking'));
  go(END - .9, END, iso(station('machine'), 0, 0, 1000));
  settle();
  return 'Scale: the ceiling, four copies, the load balancer and failover, the line (ref flow-ch06, plan v2).';
}
