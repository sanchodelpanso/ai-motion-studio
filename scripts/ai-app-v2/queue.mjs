// Queue (scenes 14–19, 232.7–326.0 s), take queue@paper: the creator's chapter 03 flow (refs/flow-ch03-queues-gpu.png),
// each station laid out on its panel's own pixels and framed as it is (stage.mjs panel()): freeze (14–15, panel 01),
// ticket (16–18, panel 02), workers (19, panel 03), dam (19, panel 04). Pieces arrive on their words (plan v2).
import { station, panel, iso, kit, P_, ENTRY_O, PITCH, FACE } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, hop, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle, fly } = K;
  const t14 = (w, n) => T('frozen-screen', w, n), t15 = (w, n) => T('the-jam', w, n), t16 = (w, n) => T('accept-vs-do', w, n), t17 = (w, n) => T('coffee-shop', w, n), t18 = (w, n) => T('the-ticket', w, n), t19 = (w, n) => T('workers', w, n);
  const END = X.L, LX = 13;
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 9, ...(o.head === 0 && { head: 0 }), dash: o.dash ?? 9 }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };
  const tag = (id, text, at, t, o = {}) => label(id, text, at, t, { px: o.px ?? LX, along: 'stand', y: o.y ?? 0, face: o.face ?? 'code', ...(o.color && { color: o.color }) });

  // ═════════ scenes 14–15 · the synchronous freeze (panel 01) ═════════
  const A = panel('freeze', 322), R = A.R;
  camera(A.view(1.08)); hold(0, t16('you') - .02, A.view(1.08), .95);
  put('srv', 'server', 'API Server: the porcelain block, "API Server" on its side.', R(498, 160), { text: 'API Server' }, { a: 0, sc: .52, rot: Math.PI / 2 }); grow('srv', .2, { sc: .52 });
  put('tray', 'block', 'The server\'s tray: a thin porcelain plate round it.', R(498, 160), { w: 165, h: 4, d: 112, r: 14 }, { a: 0, rot: Math.PI / 2 }); grow('tray', .25);
  // scene 14: the phone at the left, the AI model behind the server; "slow … eight to fifteen seconds of heavy GPU math"
  K.rel('srv', { on: 'tray' });
  put('ph', 'phone', 'The VibeLens phone standing, its home screen.', R(150, 250), { screen: 'home', stand: true }, { rot: 1.0, a: 0, sc: .55 }); grow('ph', .3, { sc: .55 });
  put('gpu', 'gpu', 'The AI model: a tall porcelain slab with a chip.', R(610, 120), { n: 1 }, { sc: .8 }); key('gpu', 'count', 0, 0); ramp('gpu', 'count', t14('generating'), .5, 0, 1, 'eout');
  tag('l-gpu', 'AI model · 8–15 s', R(572, 118), t14('eight'), { y: 150 }); K.rel('l-gpu', { role: 'name', of: 'gpu' });
  ramp('gpu', 'busy', t14('slow'), .4, 0, .4); ramp('gpu', 'busy', t14('heavy') - .1, .35, .4, 1, 'eout'); K.nudge('gpu', t14('gpu'), { k: 1.07 }); K.nudge('gpu', t14('math'), { k: 1.07 });
  key('ph', 'progress', 0, 0); key('ph', 'progress', t14('anywhere'), 0); key('ph', 'progress', t14('seconds') + .4, .06, 'linear');
  // "our app is synchronous … clicks Apply Filter": a request runs into the server and waits there
  tag('l-sync', 'synchronous', R(300, 80), t14('synchronous'), { px: 18, face: 'strong' });
  track('t-in', 'A teal floor track from the phone to the server.', A, [[205, 245], [420, 175]]); ramp('t-in', 'draw', t14('clicks') - .3, .6, 0, 1, 'eout');
  ramp('ph', 'glow', t14('apply'), .3, 0, 1); key('ph', 'glow', t14('filter') + .6, 1); key('ph', 'glow', t14('filter') + 1, 0);
  bead('req', P_.teal, R(210, 245), { r: 12 }); send('req', [R(215, 243), R(425, 172)], t14('apply'), 1.2, { keep: true });
  const wob = (t0, t1) => { for (let t = t0; t < t1; t += .7) { key('srv', 'busy', t, 0); key('srv', 'busy', t + .35, .03, 'eio'); key('srv', 'busy', t + .7, 0, 'eio'); } };
  wob(t14('freezes'), t15('with'));
  key('ph', 'progress', 0, .02); key('ph', 'progress', t14('sits'), .02); key('ph', 'progress', t14('reply'), .14, 'linear');
  tag('l-12', '12 s', R(150, 70), t14('twelve'), { px: 30, face: 'strong', color: P_.coralDeep });
  ramp('srv', 'glow', t14('staring'), 1.2, 0, .5);
  // scene 15: the phone and the model go; "fifty people doing that at once": the crowd fills the left, their
  // requests pile up at the top left and stream in
  for (const id of ['l-gpu', 'l-12', 'l-sync']) unlabel(id, t15('with'));
  gone('ph', t15('with')); sink('gpu', 'count', t15('with')); gone('req', t15('with')); key('t-in', 'draw', t15('with'), 1); key('t-in', 'draw', t15('with') + .35, 0, 'ein');
  put('crowd', 'crowd', 'Fifty people: big ink figures.', R(140, 245), { kind: 'people', n: 34, rx: 150, rz: 150, seed: 41, scale: 2.4 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t15('with'), .7, 0, 1, 'eout'); run('crowd', 'walk', t15('with'), END, .5);
  put('crowd2', 'crowd', 'More of them, waiting: amber figures.', R(170, 250), { kind: 'people', n: 18, rx: 140, rz: 140, seed: 43, scale: 2.4, color: P_.mustardDeep }); key('crowd2', 'count', 0, 0); ramp('crowd2', 'count', t15('fifty'), .7, 0, 1, 'eout'); run('crowd2', 'walk', t15('fifty'), END, .5);
  // the pile: big teal balls stacking at the top left, every request waiting
  for (let k = 0; k < 26; k++) { const c = k % 9, r = Math.floor(k / 9), id = `w${k}`; bead(id, P_.teal, R(20, 60), { r: 11 }); send(id, [R(-10, 140), R(10 + c * 26 + r * 13, 52 + r * 24)], t15('fifty') + .1 + k * .07, .6, { keep: true }); }
  [[[230, 60], [330, 85], [430, 128]], [[240, 110], [330, 120], [430, 145]], [[260, 170], [340, 160], [430, 160]], [[280, 220], [350, 195], [432, 175]]].forEach((pts, k) => { path(`in${k}`, 'A dashed grey path from the crowd into the server.', A, pts, { col: P_.inkSoft, bead: k === 2 ? P_.mustard : P_.teal, beads: 1 }); flowOn(`in${k}`, t15('fifty') + .3 + k * .1, END, .45); });
  // "every worker thread on your server gets jammed": coral; named
  ramp('srv', 'hot', t15('worker'), 1.4, 0, 1, 'linear');
  label('l-full', 'THREADS FULL · 12s GPU', R(556, 205), t15('jammed'), { px: 12, along: 'z' });
  // "load the homepage, something that should take twenty milliseconds": one teal request runs in and stops
  bead('home', P_.teal, R(250, 300), { r: 13 }); send('home', [R(250, 305), R(345, 245)], t15('homepage'), 1.2, { keep: true });
  tag('l-home', '20ms / home', R(318, 290), t15('twenty'));
  // "the entire site times out": TIMEOUT
  K.pill('timeout', 'TIMEOUT', R(425, 290), t15('times'), { color: P_.coralSoft, ink: P_.coralDeep, px: 12 });
  ramp('home', 'blocked', t15('times'), .3, 0, 1);
  status('hud-frozen', 'STATUS · FROZEN', t15('times') + .2, t16('you') + .6);

  // ═════════ scenes 16–18 · the ticket rail (panel 02) ═════════
  const B = panel('ticket', 322), Q = B.R;
  hop(t16('you'), t16('you') + 1.1, B.view(1.08)); hold(t16('you') + 1.1, t19('behind'), B.view(1.08), .95);
  put('srv2', 'server', 'API Server.', Q(300, 158), { text: 'API Server' }, { a: 0, sc: .54, rot: Math.PI / 2 }); grow('srv2', t16('you') + .4, { sc: .54 });
  put('ph2', 'phone', 'The VibeLens phone standing: the selfie and its filters.', Q(98, 262), { screen: 'selfie', stand: true }, { rot: .9, a: 0, sc: .5 }); grow('ph2', t16('you') + .3, { sc: .5 });
  tag('l-ph2', 'VibeLens Phone', Q(90, 305), t16('you') + .8);
  // "separate accepting work from doing work": ACCEPT over the server, DO over the empty right; the queue rises, named
  tag('l-accept', 'ACCEPT', Q(300, 40), t16('accepting'), { px: 22, face: 'strong' });
  tag('l-do', 'DO', Q(470, 150), t16('doing'), { px: 22, face: 'strong' });
  put('q', 'queue', 'The Message Queue: a porcelain tray of coral and teal cards.', Q(462, 238), { n: 11 }, { sc: 1.1 }); key('q', 'count', 0, 0); ramp('q', 'count', t16('message'), 1.0, 0, 8, 'linear');
  label('l-q', 'Message Queue', Q(478, 285), t16('queues'), { px: 13 });
  [['logo-rabbitmq', 'RabbitMQ', 'rabbitmq'], ['logo-redis', 'Redis Streams', 'redis'], ['logo-kafka', 'Apache Kafka', 'kafka']].forEach(([a, n, w], k) => logo(`lg16-${k}`, a, n, Q(380 + k * 84, 58), t16(w) - .05, t17('think'), { size: 44, of: 'q' }));
  for (const id of ['l-accept', 'l-do']) unlabel(id, t17('think'));
  // scene 17, the coffee shop: a mug by the server; "cashier" on the server, "rail" on the queue
  put('mug', 'mug', 'A coffee mug: the busy coffee shop.', Q(220, 95), {}, { a: 0, rot: Math.PI / 4, sc: .8 }); grow('mug', t17('coffee'), { sc: .8 }); run('mug', 'steam', t17('coffee'), t18('in'), .6);
  tag('l-cash', 'cashier', Q(300, 40), t17('cashier'), { px: 20, color: P_.tealDeep });
  // "take your order": a request in; "hand you a ticket": a ticket back; "stick that ticket on a rail": a card in
  track('t-req', 'A teal arrow: requests from the phone to the server.', B, [[140, 247], [240, 172]], { w: 20 }); ramp('t-req', 'draw', t17('take') - .4, .5, 0, 1, 'eout');
  label('l-req', 'requests', Q(170, 198), t17('take'), { px: 12, along: 'z' });
  bead('order', P_.teal, Q(150, 262), { r: 11 }); send('order', [Q(155, 258), Q(240, 186)], t17('take'), .7);
  put('tk', 'token', 'A ticket: a small flat teal tile.', Q(330, 200), { kind: 'request', text: 'ticket', w: 50, d: 30 }, { a: 0, rot: Math.PI / 4 });
  send('tk', [Q(270, 210), Q(150, 285)], t17('hand'), .6, { keep: true });
  key('q', 'count', t17('stick'), 8); key('q', 'count', t17('ticket', 1) + .3, 9, 'eout');
  tag('l-rail', 'rail', Q(470, 150), t17('rail'), { px: 20, color: P_.tealDeep });
  gone('tk', t17('rail') + .3);
  for (const id of ['l-cash', 'l-rail']) unlabel(id, t18('in')); gone('mug', t18('in'));
  // scene 18: "uploads a selfie": the raw photo goes in; "drops the raw photo into object storage": a raw tile up to the
  // bucket at the top right
  ramp('ph2', 'glow', t18('uploads'), .3, 0, 1); key('ph2', 'glow', t18('selfie') + .6, 1); key('ph2', 'glow', t18('selfie') + 1, 0);
  put('raw', 'photocard', 'The raw selfie: a photo tile.', Q(330, 110), { photo: 'vibelens-portrait', w: 62, d: 46 }, { a: 0 });
  send('raw', [Q(170, 240), Q(250, 175)], t18('uploads') + .1, .7, { keep: true }); K.rel('raw', { role: 'payload', on: 'srv2' });
  put('bk', 'bucket', 'Object Storage: the porcelain pail.', Q(555, 105), {}, { a: 0, rot: Math.PI / 4, sc: .55 }); key('bk', 'paper', 0, 0); grow('bk', t18('drops') - .2, { sc: .55 });
  K.name('l-bk', 'Object Storage', 'bk', t18('object'), { px: 13, side: '+x' });
  tag('l-raw', 'raw photo tile', Q(380, 32), t18('raw'));
  put('a1', 'path', 'A dashed arrow from the server up to the tile.', B.st, { points: B.rel([[350, 95], [400, 78], [418, 72]]), color: P_.inkSoft, beads: 0, dash: 7 }); key('a1', 'draw', 0, 0); ramp('a1', 'draw', t18('drops'), .4, 0, 1);
  send('raw', [Q(250, 175), Q(330, 110), Q(430, 65)], t18('drops') + .1, 1.0, { pop: false, keep: true });
  put('a2', 'path', 'A dashed arrow from the tile down into storage.', B.st, { points: B.rel([[470, 75], [500, 88], [518, 100]]), color: P_.inkSoft, beads: 0, dash: 7 }); key('a2', 'draw', 0, 0); ramp('a2', 'draw', t18('object'), .4, 0, 1);
  ramp('bk', 'paper', t18('storage'), .5, 0, 1, 'eout');
  // "pushes a tiny job ticket onto a Message Queue … User four-oh-two wants Cyberpunk Noir on photo ninety-nine"
  put('job', 'token', 'A job ticket: a flat teal tile "#402".', Q(340, 190), { kind: 'request', text: '#402', w: 52, d: 32 }, { a: 0, rot: Math.PI / 4 });
  send('job', [Q(345, 192), Q(392, 210)], t18('job'), 1.2, { keep: true }); K.rel('job', { role: 'payload', on: 'q' });
  key('q', 'count', t18('queue') - .1, 9); key('q', 'count', t18('queue') + .3, 10, 'eout');
  key('q', 'lit', 0, 0); key('q', 'lit', t18('queue') + .3, 0); key('q', 'lit', t18('queue') + .31, 10);
  put('job-card', 'table', 'The job ticket\'s content on a standing card while it is read out: user 402, Cyberpunk Noir, photo 99.', Q(170, 92), { title: 'job #402', cols: ['user', 'filter', 'photo'], rows: [['402', 'Cyberpunk Noir', '99']], w: 250, h: 92, stand: 1, tilt: PITCH }, { rot: FACE, a: 0, rel: { role: 'payload', of: 'job' } });
  show('job-card', t18('four-oh-two') - .15); key('job-card', 'in', 0, 0); key('job-card', 'in', t18('four-oh-two') - .15, 0); key('job-card', 'in', t18('four-oh-two') + .3, 1); K.gone('job-card', t18('replies') - .1);
  key('job-card', 'write', 0, 0); key('job-card', 'write', t18('four-oh-two'), 0); key('job-card', 'write', t18('ninety-nine') + .4, 1, 'linear');
  // "replies in thirty milliseconds": the ACK arrow back to the phone; "Got it!"
  track('t-ack', 'A teal arrow back to the phone: 30 ms.', B, [[264, 214], [162, 285]], { w: 20 }); ramp('t-ack', 'draw', t18('replies'), .5, 0, 1, 'eout');
  label('l-ack', '30ms ACK', Q(227, 270), t18('thirty'), { px: 12, along: 'z' }); K.rel('l-ack', { role: 'name', of: 't-ack' });
  tag('l-got', 'Got it!', Q(98, 120), t18('got'), { px: 22, face: 'strong', color: P_.tealDeep });
  key('ph2', 'progress', 0, 0); key('ph2', 'progress', t18('check'), 0); key('ph2', 'progress', t18('check') + 1.2, .3, 'eout'); K.nudge('ph2', t18('check'), { k: 1.06 });
  K.pill('p-later', 'pending…', Q(150, 70), t18('check') - .05, { color: '#ebe6da', ink: P_.ink, px: 16 }); K.unpill('p-later', t18('check') + 2.2);
  for (const [dt, v] of [[0, 0], [.3, 1], [.8, .2], [1.1, 1], [1.6, 0]]) key('ph2', 'glow', t18('check') + dt, v, 'eio');
  key('q', 'lit', t18('check'), 10); key('q', 'lit', t18('check') + .5, 0); key('q', 'lit', t18('check') + .8, 10); key('q', 'lit', t18('check') + 1.3, 0);
  status('hud-ack', '30MS REPLY', t18('milliseconds'), t19('behind') + .6, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 19, first half · background GPU workers (panel 03) ═════════
  const C = panel('workers', 345), S = C.R;
  hop(t19('behind'), t19('behind') + 1.1, C.view(1.08)); hold(t19('behind') + 1.1, t19('even') - .2, C.view(1.08), .95);
  put('q3', 'queue', 'The Message Queue.', S(135, 218), { n: 11 }, { sc: 1.25 }); key('q3', 'count', 0, 0); ramp('q3', 'count', t19('behind') + .4, .6, 0, 11, 'linear');
  label('l-q3', 'Message Queue', S(90, 272), t19('scenes'), { px: 14 });
  // "separate GPU Worker servers pull tickets off that queue one by one": three tall workers, teal tracks to them
  const GP = [[448, 190], [515, 245], [582, 300]];
  GP.forEach(([x, y], k) => { put(`gp${k}`, 'gpu', 'A GPU worker: a tall porcelain slab with a chip.', S(x, y), { n: 1 }, { sc: 1.12 }); key(`gp${k}`, 'count', 0, 0); ramp(`gp${k}`, 'count', t19('gpu') + k * .25, .5, 0, 1, 'eout'); });
  const BR = [[[230, 300], [300, 290], [400, 232]], [[230, 310], [340, 318], [468, 288]], [[230, 320], [380, 345], [530, 345]]];
  BR.forEach((pts, k) => { track(`br${k}`, 'A teal floor track from the queue to a worker.', C, pts, { w: 26 }); ramp(`br${k}`, 'draw', t19('pull') + k * .12, .5, 0, 1, 'eout'); });
  let n = 0; for (let t = t19('tickets'); t < t19('even') - .4; t += .85, n++) {
    const k = n % 3, id = `tk${n}`; put(id, 'token', 'A job ticket riding to a worker.', S(230, 305), { kind: 'request', text: '#' + (402 + n), w: 40, d: 24, color: n % 2 ? P_.coralSoft : P_.tealSoft }, { a: 0, rot: -Math.PI / 4 });
    send(id, BR[k].map(([x, y]) => S(x, y)), t, .8);
    key('q3', 'shift', t - .01, 0); key('q3', 'shift', t, 0); key('q3', 'shift', t + .5, 1, 'eio'); key('q3', 'shift', t + .51, 0);
  }
  GP.forEach((_, k) => ramp(`gp${k}`, 'busy', t19('run') + k * .1, .5, 0, 1));
  // "notify the user when it is ready": the portrait stands up at the top right, READY, an arrow to it
  // "the finished image": it comes up out of the nearest worker; "and notify the user": it flies up to the top right
  put('ready', 'photocard', 'The finished portrait, READY: out of a worker, up to the top right.', S(582, 300), { photo: 'vibelens-portrait', caption: 'READY', w: 70, d: 88, stand: 1, tilt: 35.264 }, { a: 0, rot: Math.PI / 4, y: 182 });
  key('ready', 'in', 0, 0); show('ready', t19('finished')); ramp('ready', 'in', t19('finished'), .45, 0, 1, 'eout'); ramp('ready', 'noir', t19('finished') + .2, .6, 0, 1);
  { const [x, z] = S(605, 75); fly('ready', [x, 0, z], t19('notify') - .2, .7, { h: 30 }); }

  // ═════════ scene 19, second half · the shock-absorber dam (panel 04) ═════════
  const D = panel('dam', 345), U = D.R;
  hop(t19('even') - .2, t19('even') + .9, D.view(1.08)); hold(t19('even') + .9, END - 1.0, D.view(1.08), .95);
  put('flood', 'crowd', '10,000 uploads: a dense crowd at the left.', U(60, 175), { kind: 'people', n: 760, rx: 175, rz: 190, seed: 51, scale: .85 }); key('flood', 'count', 0, 0); ramp('flood', 'count', t19('ten') - .2, 1.1, 0, 1, 'eout'); run('flood', 'walk', t19('ten'), END, .6);
  label('l-flood', '10,000 uploads', U(90, 335), t19('upload'), { px: 14 }); K.rel('l-flood', { role: 'name', of: 'flood' });
  put('srv4', 'server', 'API Server, busy and fine (teal).', U(290, 172), { text: 'API Server' }, { a: 0, sc: .45, rot: Math.PI / 2 }); grow('srv4', t19('even'), { sc: .45 }); key('srv4', 'busy', 0, 0); run('srv4', 'busy', t19('upload'), END, .8);
  label('l-srv4', 'API Server', U(318, 226), t19('even') + .4, { px: 13 }); K.rel('l-srv4', { role: 'name', of: 'srv4' });
  [[[160, 90], [230, 120], [262, 150]], [[150, 150], [220, 160], [258, 165]], [[170, 210], [225, 195], [260, 180]], [[230, 40], [260, 90], [278, 140]], [[300, 40], [298, 90], [296, 140]]].forEach((pts, k) => { path(`fl${k}`, 'Uploads streaming in: dashed paths, big teal balls.', D, pts, { col: P_.inkSoft, bead: P_.teal, beads: 3, r: 9, head: 0 }); flowOn(`fl${k}`, t19('upload') - .2 + k * .08, END, 1.1, .5); });
  // the queue fills with them: the dam
  put('q4', 'queue', 'The Message Queue, its cards gone: it fills with the waiting uploads.', U(425, 248), { n: 11 }, { sc: 1.15 }); key('q4', 'count', 0, 0); grow('q4', t19('even') + .2, { sc: 1.15 });
  label('l-q4', 'Message Queue', U(400, 296), t19('even') + .5, { px: 13 });
  const QC = U(425, 248);
  for (let k = 0; k < 24; k++) { const c = k % 8, r = Math.floor(k / 8), id = `dam${k}`; const [x0, z0] = QC; bead(id, P_.teal, QC, { r: 10 }); X.I.find(q => q.id === id).at.y = 14; send(id, [U(330, 210), [x0 - 70 + c * 20, z0 - 18 + r * 18]], t19('app') + k * .09, .55, { keep: true }); K.rel(id, { role: 'payload', on: 'q4' }); }
  label('l-dam', 'the dam', U(425, 175), t19('dam'), { px: 20, along: 'stand', face: 'strong', color: P_.tealDeep });
  // "the workers chew through it at a steady pace": a worker at the right takes tickets one by one
  put('gp4', 'gpu', 'A GPU worker at the right.', U(600, 290), { n: 1 }, { sc: 1.4 }); key('gp4', 'count', 0, 1); key('gp4', 'busy', 0, 1); show('gp4', 0); grow('gp4', t19('even') + .3, { sc: 1.4 });
  track('t-gp4', 'A teal arrow from the queue to the worker.', D, [[480, 285], [560, 322]], { w: 20 }); ramp('t-gp4', 'draw', t19('even') + .5, .4, 0, 1, 'eout');
  K.name('l-gp4', 'GPU worker', 'gp4', t19('even') + .6, { px: 13, side: '+x' });
  for (let i = 0, t = t19('workers'); t < END - .9; t += .7, i++) { const id = `chew${i}`; put(id, 'token', 'A job ticket to the worker.', U(480, 285), { kind: 'request', text: '#', w: 30, d: 20, color: P_.tealSoft }, { a: 0, rot: -Math.PI / 4 }); send(id, [U(480, 285), U(560, 322)], t, .6); }
  status('hud-zero', 'ZERO CRASHES', t19('never'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  hop(END - 1.0, END, iso(station('storm'), 0, 0, ENTRY_O));
  settle();
  return 'Queue on the creator\'s chapter 03 panels, laid out on their own pixels and framed as they are.';
}
