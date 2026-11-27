// Scale (scenes 28–32, 557.0–662.5 s), take scale@paper: the creator's chapter 06 flow (refs/flow-ch06-horizontal-
// scaling.png), each station laid out on its panel's own pixels and framed as it is (stage.mjs panel()): ceiling
// (28–29, panel 01: the pillow server grows into the big cube), replicas (30, panel 02), balancer (30–31, panel 03),
// failover (31, panel 04: server three, as the voice says), line (32: traffic & data | people, drawn at the same
// scale). Counts follow the voice (150K).
import { station, panel, iso, kit, P_, ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, hop, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t28 = (w, n) => T('freezes-again', w, n), t29 = (w, n) => T('one-box', w, n), t30 = (w, n) => T('four-copies', w, n), t31 = (w, n) => T('front-door', w, n), t32 = (w, n) => T('the-line', w, n);
  const END = X.L, LX = 13;
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 9, ...(o.head === 0 && { head: 0 }), dash: o.dash ?? 9 }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, w: o.w ?? 22 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };
  const tag = (id, text, at, t, o = {}) => label(id, text, at, t, { px: o.px ?? LX, along: 'stand', y: o.y ?? 0, face: o.face ?? 'code', ...(o.color && { color: o.color }) });
  const coin = (id, kind, at, t, o = {}) => { put(id, 'status', o.about ?? `A ${kind} marker.`, at, { kind }, { y: o.y ?? 0, sc: o.sc ?? .8 }); key(id, 'in', 0, 0); ramp(id, 'in', t, .3, 0, 1, 'eout'); return id; };
  const cube = (id, n, at, sc = .62) => put(id, 'block', `API Server copy ${n}: a porcelain cube, ${n} on its faces.`, at, { w: 110, h: 110, d: 110, front: String(n), right: String(n), face: 'strong' }, { a: 0, sc });

  // ═════════ scenes 28–29 · the vertical ceiling (panel 01) ═════════
  const A = panel('ceiling', 322), R = A.R;
  camera(A.view(1.08)); hold(0, t30('so') - .02, A.view(1.08), .95);
  // "Our database is cached. Our heavy AI jobs are queued. Our semantic search is flying": three teal ticks
  [['cached', 'cached', 210, 'redis', {}, .42], ['queued', 'queued', 328, 'queue', { n: 8 }, .5], ['search', 'flying', 446, 'vectordb', { h: 90, r: 42 }, .6]].forEach(([s, w, x, type, params, sc], k) => {
    const id = `rc${k}`; put(id, type, `The ${type} built earlier, working.`, R(x, 118), params, { a: 0, sc, ...(type !== 'queue' && { rot: Math.PI / 4 }) }); grow(id, t28(w) - .25, { sc });
    if (type === 'queue') { key(id, 'count', 0, 0); ramp(id, 'count', t28(w) - .15, .5, 0, 8, 'linear'); } if (type === 'vectordb') { key(id, 'rise', 0, 0); ramp(id, 'rise', t28(w) - .15, .5, 0, 1, 'linear'); }
    K.healthy([id], t28(w), { t1: t28('yet') + k * .1 }); tag(`lt${k}`, s, R(x, 155), t28(w), { px: 22, face: 'strong', color: P_.tealDeep }); K.rel(`lt${k}`, { role: 'name', of: id });
    gone(id, t28('yet') + .2 + k * .1); unlabel(`lt${k}`, t28('yet') + k * .1); });
  // "at one hundred fifty thousand users, the app freezes again": the crowd all round the top; the one server
  put('crowdT', 'crowd', '150,000 users: big ink figures all along the top.', R(330, -40), { kind: 'people', n: 300, rx: 330, rz: 330, seed: 91, scale: 2.0 }); key('crowdT', 'count', 0, 0); ramp('crowdT', 'count', t28('one'), 1.2, 0, 1, 'eout'); run('crowdT', 'walk', 0, t30('so') + 1, .4);
  put('crowdL', 'crowd', 'More users at the left.', R(10, 150), { kind: 'people', n: 80, rx: 150, rz: 150, seed: 93, scale: 2.0 }); key('crowdL', 'count', 0, 0); ramp('crowdL', 'count', t28('fifty') + .2, 1.0, 0, 1, 'eout'); run('crowdL', 'walk', 0, t30('so') + 1, .4);
  status('hud-150', '150K USERS', t28('users'), t28('maxes'), { color: P_.teal, ink: '#f7f3ea' });
  put('srv', 'server', 'The one API Server: the porcelain block, "API Server" on its side.', R(336, 228), { text: 'API Server' }, { a: 0, sc: .7, rot: Math.PI / 2 }); grow('srv', t28('one') + .2, { sc: .7 });
  ramp('srv', 'hot', t28('freezes'), .8, 0, .45);
  X.allow('hidden|in2|big', 'the requests run into the server: the big cube grows over their ends');
  [[[60, 245], [150, 235], [255, 210]], [[110, 295], [190, 270], [270, 235]], [[150, 110], [220, 150], [270, 190]], [[560, 130], [480, 160], [420, 200]]].forEach((pts, k) => { path(`in${k}`, 'A dashed path: phones talking to the one API server.', A, pts, { col: P_.coralSoft, bead: k % 2 ? P_.mustard : P_.coral, beads: 2 }); flowOn(`in${k}`, t28('talking') + k * .12, t29('dies'), .55); });
  // "checking J-W-Ts, reading from Redis, pushing tickets to the queue": one small word at a time beside it
  [['JWT', 'j-w-ts'], ['Redis', 'redis'], ['queue', 'tickets']].forEach(([s, w], k) => { tag(`job${k}`, s, R(470, 175 + k * 2), t28(w), { px: 18, face: 'strong', color: P_.tealDeep }); unlabel(`job${k}`, t28(w) + 1.0, .3); });
  ramp('srv', 'hot', t28('maxes'), 1.2, .45, 1, 'linear');
  status('hud-max', 'STATUS · MAXED OUT', t28('maxes') + .3, t29('dark'));
  // scene 29: "renting a beefier server with more cores and more RAM": it grows into the big cube
  put('big', 'block', 'The beefier server: a big porcelain cube, API Server on its faces, 99% CPU on its top.', R(336, 240), { w: 200, h: 200, d: 200, front: 'API / Server', right: 'API / Server', top: '99% CPU', face: 'strong' }, { a: 0 });
  gone('srv', t29('beefier') - .05, { dur: .25 });
  show('big', t29('beefier')); key('big', 'at.sc', 0, .32); key('big', 'at.sc', t29('beefier'), .32); key('big', 'at.sc', t29('cores'), .44, 'eout'); key('big', 'at.sc', t29('ram') - .2, .44); key('big', 'at.sc', t29('ram') + .3, .52, 'eout');
  key('big', 'hot', 0, .6); to('big', 'hot', t29('buys'), .15, .5);
  tag('l-week', '+1 WEEK', R(520, 140), t29('week'), { px: 22, face: 'strong', color: P_.tealDeep }); unlabel('l-week', t29('worse'));
  // "the largest machine you can afford": one last push, it stops hard; MAX SIZE
  key('big', 'at.sc', t29('largest'), .52); key('big', 'at.sc', t29('largest') + .4, .6, 'eout'); key('big', 'at.sc', t29('largest') + .5, .585); key('big', 'at.sc', t29('largest') + .6, .59);
  to('big', 'hot', t29('largest'), .7, .5);
  tag('l-maxsz', 'MAX SIZE', R(190, 300), t29('afford'), { px: 20, face: 'strong', color: P_.coralDeep });
  // "if that single machine dies, your entire app goes dark": coral, the requests stop; SINGLE POINT OF FAILURE
  to('big', 'hot', t29('dies') - .1, 1, .3);
  coin('fail', 'alert', R(418, 248), t29('dies'), { sc: 1.3 });
  for (let k = 0; k < 4; k++) { key(`in${k}`, 'beads', t29('dies') + .2, 1); key(`in${k}`, 'beads', t29('dies') + .21, 0); }
  tag('l-spof1', 'SINGLE POINT', R(522, 215), t29('entire'), { px: 17 }); tag('l-spof2', 'OF FAILURE', R(522, 237), t29('entire') + .2, { px: 17 });
  status('hud-down', 'STATUS · DOWN', t29('dark'), t30('so') + .5);

  // ═════════ scene 30, first half · four identical copies (panel 02) ═════════
  const B = panel('replicas', 322), Q = B.R;
  hop(t30('so'), t30('so') + 1.1, B.view(1.08)); hold(t30('so') + 1.1, t30('enter') - .1, B.view(1.08), .95);
  const CUB = [[228, 262], [322, 212], [416, 162], [512, 112]];

  CUB.forEach(([x, y], k) => { cube(`c${k}`, k + 1, Q(x, y)); grow(`c${k}`, k ? t30('four') + k * .3 : t30('instead'), { sc: .62 }); ramp(`c${k}`, 'glow', (k ? t30('four') + k * .3 : t30('instead')) + .2, .4, 0, .6); });
  label('l-copies', '4 IDENTICAL COPIES', Q(585, 238), t30('copies'), { px: 16, along: 'z', face: 'strong' });
  // "when a user types vibelens dot app, which of the four servers gets the request?": a request stops at the fork, ?
  bead('ask', P_.teal, Q(70, -10), { r: 15 }); send('ask', [Q(70, -10), Q(130, 60), Q(160, 102)], t30('types'), 1.0, { keep: true });
  tag('l-url', 'vibelens.app', Q(80, 205), t30('vibelens'), { px: 15 });
  CUB.forEach(([x, y], k) => { path(`which${k}`, 'A dashed line from the waiting request to one copy: which one?', B, [[176, 104], [x - 54, y - 48]], { col: P_.inkSoft, beads: 0, head: 1 }); ramp(`which${k}`, 'draw', t30('which') + k * .12, .45, 0, 1, 'eout'); });
  tag('l-which', '?', Q(160, 52), t30('which'), { px: 44, face: 'strong', color: P_.coralDeep });

  // ═════════ scenes 30–31 · the load balancer and SSL (panel 03) ═════════
  const C = panel('balancer', 345), S = C.R;
  hop(t30('enter') - .1, t30('enter') + 1.0, C.view(1.08)); hold(t30('enter') + 1.0, t31('if') - .1, C.view(1.08), .95);
  // "Enter the Reverse Proxy and Load Balancer": it lands on its plate, LB; nginx, HAProxy, cloud load balancers
  put('plate', 'block', 'The load balancer\'s plate.', S(278, 248), { w: 230, h: 12, d: 230, r: 26 }, { a: 0, sc: .72 }); grow('plate', t30('enter'), { sc: .72 });
  put('lb', 'balancer', 'The Load Balancer: a rounded porcelain cube with a padlock on its front.', S(278, 240), { size: 150 }, { a: 0, y: 9, sc: .72, rot: Math.PI / 4, rel: { on: 'plate' } }); drop('lb', t30('load') - .3, { y: 9, h: 200 });
  label('l-lb', 'LB', S(318, 312), t30('balancer'), { px: 16, face: 'strong' });
  [['logo-nginx', 'NGINX', 'engine-x'], ['logo-haproxy', 'HAProxy', 'h-a-proxy'], ['amazon-web-services-logo', 'cloud load balancers', 'cloud']].forEach(([a, n, w], k) => logo(`lg30-${k}`, a, n, S(210 + k * 60, 60 - k * 4), t30(w) - .05, t30('sits'), { size: 44 }));
  // "It sits at the very front door": the users at the left, their requests into it; the copies behind it
  [['cu1', 50, 110, 95], ['cu2', 40, 330, 97]].forEach(([id, x, y, seed]) => { put(id, 'crowd', 'Users: little ink figures at the left.', S(x, y), { kind: 'people', n: 40, rx: 90, rz: 90, seed, scale: 1.5 }); key(id, 'count', 0, 0); ramp(id, 'count', t30('sits') - .4, .8, 0, 1, 'eout'); run(id, 'walk', 0, END, .4); });
  tag('l-u1', '150K Users', S(70, 228), t30('sits'), { px: 15 });
  [[[110, 150], [160, 185], [205, 215]], [[110, 300], [160, 275], [205, 255]]].forEach((pts, k) => { path(`front${k}`, 'Requests into the load balancer.', C, pts, { col: P_.inkSoft, bead: P_.teal, beads: 3, head: 0 }); flowOn(`front${k}`, t30('front'), END, .8); });
  const R4 = [[420, 98], [482, 134], [544, 170], [606, 206]];
  R4.forEach(([x, y], k) => { cube(`r${k}`, k + 1, S(x, y), .5); grow(`r${k}`, t30('door') + k * .15, { sc: .5 }); ramp(`r${k}`, 'glow', t30('door') + k * .15 + .3, .4, 0, .5); K.link(`rt${k}`, 'lb', `r${k}`, { kind: 'track', w: 16 }); ramp(`rt${k}`, 'draw', t30('architecture') + k * .1, .5, 0, 1, 'eout'); });
  label('l-rep', 'REPLICAS 1-4', S(530, 292), t30('architecture') + .3, { px: 15, along: 'z' });
  // scene 31: "handles SSL encryption for HTTPS": the padlock shuts, SSL
  key('lb', 'lock', 0, 1); key('lb', 'lock', t31('ssl') - .1, 1); key('lb', 'lock', t31('ssl') + .25, 0, 'ein');
  tag('l-ssl', 'SSL', S(420, 255), t31('ssl'), { px: 18, face: 'strong' });
  // "blocks malformed traffic": a coral request bounces off
  bead('bad', P_.coral, S(110, 300), { r: 11 }); send('bad', [S(110, 300), S(215, 258), S(150, 330)], t31('blocks'), 1.0);
  // "checks which backend servers are healthy": a teal tick by each copy; "deals requests out evenly"
  K.healthy(R4.map((_, k) => `r${k}`), t31('healthy') - .5, { step: .15, t1: t31('if') - .2 });
  for (let i = 0; i < 8; i++) { const k = i % 4; bead(`deal${i}`, P_.teal, S(300, 230), { r: 9 }); send(`deal${i}`, K.linkPts(`rt${k}`), t31('deals') + i * .32, .8); }

  // ═════════ scene 31, end · the failover (panel 04) ═════════
  const D = panel('failover', 345), U = D.R;
  hop(t31('if') - .1, t31('if') + .9, D.view(1.08)); hold(t31('if') + .9, t32('now'), D.view(1.08), .95);
  put('plate2', 'block', 'The load balancer\'s plate.', U(336, 262), { w: 230, h: 12, d: 230, r: 26 }, { a: 0, sc: .66 }); grow('plate2', t31('if'), { sc: .66 });
  put('lb2', 'balancer', 'The Load Balancer.', U(336, 254), { size: 150 }, { a: 0, y: 8, sc: .66, rot: Math.PI / 4, rel: { on: 'plate2' } }); grow('lb2', t31('if') + .05, { sc: .66 }); key('lb2', 'lock', 0, 0);
  const F4 = [[402, 95], [470, 140], [538, 188], [604, 236]];
  F4.forEach(([x, y], k) => { cube(`f${k}`, k + 1, U(x, y), .52); grow(`f${k}`, t31('if') + .1 + k * .08, { sc: .52 }); K.link(`ft${k}`, 'lb2', `f${k}`, { kind: 'track', w: 16 }); ramp(`ft${k}`, 'draw', t31('if') + .2 + k * .05, .3, 0, 1, 'eout'); });
  [[[-10, 345], [150, 300], [290, 265]], [[60, 345], [190, 312], [300, 280]]].forEach((pts, k) => { path(`inc${k}`, 'Requests coming in to the balancer.', D, pts, { bead: P_.teal, beads: 4, head: 0 }); flowOn(`inc${k}`, t31('if') + .2, END, .7); });
  // "If server three crashes": copy 3 goes coral, a cross, OFFLINE; "stops sending it traffic": its track fades
  ramp('f2', 'hot', t31('crashes') - .1, .35, 0, 1); coin('x2', 'alert', U(538, 188), t31('crashes') + .1, { sc: .9, y: 60 }); K.rel('x2', { role: 'mark', of: 'f2', on: 'f2' });
  tag('l-off', 'OFFLINE', U(556, 182), t31('crashes') + .2, { px: 15, face: 'strong', color: P_.coralDeep, y: 82 }); K.rel('l-off', { role: 'name', of: 'f2' });
  key('ft2', 'draw', t31('stops'), 1); key('ft2', 'draw', t31('stops') + .4, 0, 'ein');
  const lane2 = (k) => K.linkPts(`ft${k}`);
  for (let i = 0; i < 9; i++) { const k = [0, 1, 3][i % 3]; bead(`d2${i}`, P_.teal, U(340, 240), { r: 9 }); send(`d2${i}`, lane2(k), t31('stops') + .4 + i * .4, .8); }
  // "users never even notice": ZERO DROPPED TRAFFIC; the status
  label('l-zero', 'ZERO DROPPED TRAFFIC', U(555, 300), t31('never'), { px: 15, along: 'z', face: 'strong' });
  status('hud-zero', '150K USERS · ZERO DOWNTIME', t31('never'), t32('now') + .5, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 32 · the invisible line (station line, at the panels' scale) ═════════
  const E = panel('line', 322), V = E.R;
  hop(t32('now'), t32('now') + 1.1, E.view(1.08)); hold(t32('now') + 1.1, END - 1.0, E.view(1.08), .96);
  // "we just crossed an invisible line": an ink dashed line down the paper
  put('line', 'path', 'An ink dashed line down the paper: the line we just crossed.', E.st, { points: E.rel([[420, -20], [420, 345]]), color: P_.ink, beads: 0, head: 0, dash: 14 }); key('line', 'draw', 0, 0); ramp('line', 'draw', t32('crossed'), 1.0, 0, 1, 'linear');
  // "every single tool we added existed to handle traffic and data": the tools so far, lighting in a ripple
  const TOOLS = [['server', {}, .45, 100, 120], ['postgres', { r: 50, small: false }, .62, 215, 95], ['bucket', {}, .4, 320, 120], ['queue', { n: 8 }, .62, 90, 230], ['redis', {}, .42, 210, 210], ['cdn', { r: 70 }, .5, 320, 222], ['vectordb', {}, .45, 130, 305], ['balancer', { size: 110 }, .5, 260, 300]];
  TOOLS.forEach(([type, params, sc, x, y], k) => { const id = `tool${k}`; put(id, type, `A small ${type}: one of the tools built so far.`, V(x, y), params, { a: 0, sc, ...(['vectordb', 'balancer', 'bucket'].includes(type) && { rot: Math.PI / 4 }) }); grow(id, t32('now') + .7 + k * .1, { sc }); if (type === 'queue') key(id, 'count', 0, 8); if (type === 'postgres' || type === 'vectordb') key(id, 'rise', 0, 1); if (type === 'bucket') key(id, 'paper', 0, 1); if (type === 'redis') key(id, 'note', 0, 1); });
  ['tool0', 'tool1', 'tool5', 'tool6', 'tool7'].forEach((id, k) => ramp(id, 'glow', t32('every') + k * .2, .3, 0, .8));
  tag('l-traffic', 'TRAFFIC & DATA', V(210, 28), t32('traffic'), { px: 24, face: 'strong', color: P_.tealDeep });
  // "The next four tools": one card beyond the line; "humans are about to start breaking your system": people, PEOPLE
  put('next4', 'block', 'A card beyond the line: 4 tools ?', V(540, 150), { w: 170, h: 8, d: 100, top: '4 tools ?', face: 'strong', px: 24 }, { a: 0 }); grow('next4', t32('four'));
  put('humans', 'crowd', 'Three people: the new engineers.', V(540, 260), { kind: 'people', n: 3, rx: 38, rz: 38, seed: 95, scale: 3 }); key('humans', 'count', 0, 0); ramp('humans', 'count', t32('exist') - .2, .4, 0, 1, 'eout'); run('humans', 'walk', t32('exist'), END, .5);
  tag('l-people', 'PEOPLE', V(540, 28), t32('humans'), { px: 24, face: 'strong', color: P_.coralDeep });
  coin('brk', 'alert', V(600, 240), t32('breaking'), { sc: 1 });
  hop(END - 1.0, END, iso(station('machine'), 0, 0, ENTRY_O));
  settle();
  return 'Scale on the creator\'s chapter 06 panels, laid out on their own pixels and framed as they are.';
}
