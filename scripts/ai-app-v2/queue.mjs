// Queue (scenes 14–19, 232.7–326.0 s), take queue@paper: the creator's chapter 03 flow (refs/flow-ch03-queues-gpu.png):
// freeze (14–15, panel 01), ticket (16–18, panel 02), workers (19: panels 03 and 04 in one station, as the plan's merge
// asks: queue in the middle, workers right, the 10,000 uploads flooding in from the left). Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t14 = (w, n) => T('frozen-screen', w, n), t15 = (w, n) => T('the-jam', w, n), t16 = (w, n) => T('accept-vs-do', w, n), t17 = (w, n) => T('coffee-shop', w, n), t18 = (w, n) => T('the-ticket', w, n), t19 = (w, n) => T('workers', w, n);
  const END = X.L, PX = 20;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u, v); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };

  // ═════════ scenes 14–15 · the synchronous freeze (station freeze, panel 01) ═════════
  const A = at('freeze'), SRV = A.W(240, -40), PH = A.W(-400, 140), GPU = A.W(470, -230);
  const VA = fit(A.st, [...box(SRV, 120, 75, 92), ...box(PH, 85, 45, 300, 1), ...box(GPU, 40, 80, 170), ...box(A.W(-380, -90), 190, 190, 30), ...ends('THREADS FULL · 12s GPU', A.W(300, 85), 20), ...ends('TIMEOUT', A.W(40, 250), 20), ...ends('AI model · 8–15 s', A.W(470, -90), 18), ...ends('20ms home', A.W(-160, 300), 18)], { pad: .05 }).orbit;
  const V14 = fit(A.st, [...box(SRV, 120, 75, 92), ...box(PH, 85, 45, 300, 1), ...box(GPU, 40, 80, 170), ...ends('AI model · 8–15 s', A.W(470, -90), 18), ...ends('12 s', A.W(-400, 230), 26), ...ends('synchronous', A.W(-160, -60), 20)], { pad: .07 }).orbit;
  const V15 = fit(A.st, [...box(SRV, 120, 75, 92), ...box(A.W(-380, -90), 150, 150, 30), ...ends('THREADS FULL · 12s GPU', A.W(300, 85), 20), ...ends('TIMEOUT', A.W(40, 250), 20), ...ends('20ms home', A.W(-160, 300), 18), ...ends('50 at once', A.W(-380, 70), 20), A.W(-220, 265)], { pad: .06 }).orbit;
  camera(iso(A.st, 0, 0, 1000)); go(.05, .9, V14); hold(.9, t15('with') - .2, V14, .95); go(t15('with') - .2, t15('with') + .8, V15); hold(t15('with') + .8, t16('you'), V15, .96);
  put('srv', 'server', 'API Server.', SRV, {}, { a: 0 }); grow('srv', .2); label('l-srv', 'API Server', A.W(200, 90), .5, { px: PX });
  put('ph', 'phone', 'The VibeLens phone standing, its home screen.', PH, { screen: 'home', stand: true }, { rot: 1.0, a: 0 }); grow('ph', .2);
  // "generating a high-res stylized photo is slow … eight to fifteen seconds of heavy GPU math": the AI model at the back
  put('gpu', 'gpu', 'The AI model: a tall porcelain slab with a chip.', GPU, { n: 1 }); key('gpu', 'count', 0, 0); ramp('gpu', 'count', t14('generating'), .5, 0, 1, 'eout');
  label('l-gpu', 'AI model · 8–15 s', A.W(470, -90), t14('eight'), { px: 18 });
  ramp('gpu', 'busy', t14('slow'), 3.2, 0, 1, 'linear');
  // "our app is synchronous": named; "clicks Apply Filter": a request runs into the server and stops there
  label('l-sync', 'synchronous', A.W(-160, -60), t14('synchronous'), { px: PX });
  track('t-in', 'A teal floor track from the phone to the server.', A, [[-310, 140], [80, 30]]); ramp('t-in', 'draw', t14('clicks') - .3, .6, 0, 1, 'eout');
  ramp('ph', 'glow', t14('apply'), .3, 0, 1); key('ph', 'glow', t14('filter') + .6, 1); key('ph', 'glow', t14('filter') + 1, 0);
  bead('req', P_.teal, A.W(-310, 140)); send('req', [A.W(-300, 138), A.W(95, 25)], t14('apply'), 1.2, { keep: true });
  // "freezes that connection … staring at the AI model for twelve full seconds": the bead waits (mustard), the gear
  // wobbles, the phone's progress bar barely crawls; "12 s"
  to('req', 'blocked', 0, 0, .01);
  const wob = (t0, t1) => { for (let t = t0; t < t1; t += .7) { key('srv', 'busy', t, 0); key('srv', 'busy', t + .35, .03, 'eio'); key('srv', 'busy', t + .7, 0, 'eio'); } };
  wob(t14('freezes'), t15('with'));
  key('ph', 'progress', 0, .02); key('ph', 'progress', t14('sits'), .02); key('ph', 'progress', t14('reply'), .14, 'linear');
  label('l-12', '12 s', A.W(-400, 230), t14('twelve'), { px: 26, color: P_.coralDeep });
  ramp('srv', 'glow', t14('staring'), 1.2, 0, .5);
  // scene 15: the phone and the AI model step back; "fifty people doing that at once": a crowd at the left, their
  // requests pile up waiting (mustard) at the server
  for (const id of ['l-gpu', 'l-12', 'l-sync']) unlabel(id, t15('with'));
  gone('ph', t15('with')); sink('gpu', 'count', t15('with')); gone('req', t15('with'));
  key('t-in', 'draw', t15('with'), 1); key('t-in', 'draw', t15('with') + .35, 0, 'ein');
  put('crowd', 'crowd', 'Fifty people: little ink figures.', A.W(-380, -90), { kind: 'people', n: 60, rx: 150, rz: 150, seed: 41, scale: 1.35 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t15('with') - .1, .6, 0, 1, 'eout'); run('crowd', 'walk', t15('fifty'), END, .6);
  label('l-fifty', '50 at once', A.W(-380, 70), t15('people'), { px: PX });
  for (let k = 0; k < 18; k++) { const id = `w${k}`, c = k % 6, r = Math.floor(k / 6); bead(id, P_.mustard, A.W(-200, -90)); send(id, [A.W(-230, -80 + r * 20), A.W(-10 + c * 26 - r * 10, -150 + r * 26)], t15('fifty') + .2 + k * .12, .8, { keep: true }); }
  for (const [k, pts] of [[0, [[-220, -110], [-60, -100], [110, -70]]], [1, [[-210, -40], [-40, -20], [110, -5]]]]) { path(`in${k}`, 'A dashed path from the crowd to the server.', A, pts, { col: P_.inkSoft, bead: P_.mustard, beads: 3 }); flowOn(`in${k}`, t15('fifty') + .3, END, .35); }
  // "every worker thread on your server gets jammed": the server goes coral; named
  ramp('srv', 'hot', t15('worker'), 1.4, 0, 1, 'linear');
  label('l-full', 'THREADS FULL · 12s GPU', A.W(300, 85), t15('jammed'), { px: PX, color: P_.coralDeep });
  unlabel('l-srv', t15('jammed') - .3, .25);
  // "load the homepage, something that should take twenty milliseconds": a teal request "20ms home" runs in and stops
  bead('home', P_.teal, A.W(-200, 260), { r: 11 }); send('home', [A.W(-220, 265), A.W(20, 175)], t15('homepage'), 1.6, { keep: true });
  label('l-home', '20ms home', A.W(-160, 300), t15('twenty'), { px: 18 });
  // "the entire site times out": TIMEOUT, coral, and the status
  K.pill('timeout', 'TIMEOUT', A.W(40, 250), t15('times'), { color: P_.coral, ink: '#fbefe8', px: 20 });
  X.I.find(n => n.id === 'timeout').params.stand = false; X.I.find(n => n.id === 'timeout').at.rot = 0;
  ramp('home', 'blocked', t15('times'), .3, 0, 1);
  status('hud-frozen', 'STATUS · FROZEN', t15('times') + .2, t16('you') + .7);

  // ═════════ scenes 16–18 · the ticket rail (station ticket, panel 02) ═════════
  const B = at('ticket'), SRV2 = B.W(-40, -40), PH2 = B.W(-430, 120), Q = B.W(270, 150), BK = B.W(360, -230);
  const VB = fit(B.st, [...box(SRV2, 120, 75, 92), ...box(PH2, 85, 45, 300, 1), ...box(Q, 110, 45, 70), ...box(BK, 75, 75, 160), ...ends('Message Queue', B.W(300, 275), 20), ...ends('Object Storage', B.W(380, -110), 20), ...ends('30ms ACK', B.W(-260, 150), 20), B.W(-150, -300), B.W(400, -20)], { pad: .05 }).orbit;
  go(t16('you'), t16('you') + 1.0, VB); hold(t16('you') + 1.0, t19('behind'), VB, .95);
  put('srv2', 'server', 'API Server.', SRV2, {}, { a: 0 }); grow('srv2', t16('you') + .5); label('l-srv2', 'API Server', B.W(-80, 85), t16('you') + .8, { px: PX });
  put('ph2', 'phone', 'The VibeLens phone standing: the selfie and its filters.', PH2, { screen: 'selfie', stand: true }, { rot: 1.0, a: 0 }); grow('ph2', t16('you') + .4);
  // "separate accepting work from doing work": ACCEPT by the server, DO at the right; then the queue rises, named
  label('l-accept', 'ACCEPT', B.W(-40, -190), t16('accepting'), { px: 24, along: 'stand', face: 'strong', y: 100 });
  label('l-do', 'DO', B.W(330, 20), t16('doing'), { px: 24, along: 'stand', face: 'strong', y: 40 });
  put('q', 'queue', 'The Message Queue: a porcelain tray of coral and teal cards.', Q, { n: 11 }); key('q', 'count', 0, 0); ramp('q', 'count', t16('message'), 1.0, 0, 8, 'linear');
  label('l-q', 'Message Queue', B.W(300, 275), t16('queues'), { px: PX });
  track('t-q', 'A teal floor track from the server to the queue.', B, [[90, 40], [175, 100]]); ramp('t-q', 'draw', t16('queues') + .3, .5, 0, 1, 'eout');
  [['logo-rabbitmq', 'RabbitMQ', 'rabbitmq'], ['logo-redis', 'Redis Streams', 'redis'], ['logo-kafka', 'Apache Kafka', 'kafka']].forEach(([a, n, w], k) => logo(`lg16-${k}`, a, n, B.W(120 + k * 95, -150 + k * 10), t16(w) - .05, t17('think'), { size: 58 }));
  for (const id of ['l-accept', 'l-do']) unlabel(id, t17('think'));
  // scene 17, the coffee shop: a mug steams by the server; "cashier" on the server, "rail" on the queue
  put('mug', 'mug', 'A coffee mug: the busy coffee shop.', B.W(110, -170), {}, { a: 0, rot: Math.PI / 4 }); grow('mug', t17('coffee')); run('mug', 'steam', t17('coffee'), t18('in'), .6);
  label('l-cash', 'cashier', B.W(-40, -170), t17('cashier'), { px: 22, along: 'stand', y: 100, color: P_.tealDeep });
  // "take your order": a bead from the phone in; "hand you a ticket": a ticket back; "stick that ticket on a rail": a
  // card into the queue
  track('t-req', 'A teal floor track: requests from the phone to the server.', B, [[-340, 60], [-170, 0]]); ramp('t-req', 'draw', t17('take') - .4, .5, 0, 1, 'eout');
  bead('order', P_.teal, B.W(-340, 60)); send('order', [B.W(-330, 58), B.W(-160, -2)], t17('take'), .7);
  put('tk', 'token', 'A ticket: a small flat teal tile.', SRV2, { kind: 'request', text: 'ticket', w: 58, d: 34 }, { a: 0, rot: Math.PI / 4 });
  send('tk', [B.W(-160, 30), B.W(-330, 90)], t17('hand'), .6, { keep: true });
  key('q', 'count', t17('stick'), 8); key('q', 'count', t17('ticket', 1) + .3, 9, 'eout');
  label('l-rail', 'rail', B.W(150, 210), t17('rail'), { px: 22, along: 'stand', color: P_.tealDeep });
  gone('tk', t17('rail') + .3);
  for (const id of ['l-cash', 'l-rail']) unlabel(id, t18('in')); gone('mug', t18('in'));
  // scene 18: "uploads a selfie": the raw photo goes in; "drops the raw photo into object storage": on to the bucket
  ramp('ph2', 'glow', t18('uploads'), .3, 0, 1); key('ph2', 'glow', t18('selfie') + .6, 1); key('ph2', 'glow', t18('selfie') + 1, 0);
  put('raw', 'photocard', 'The raw selfie, a photo card.', PH2, { photo: 'vibelens-portrait', caption: 'raw', w: 64, d: 56 }, { a: 0, y: 8 });
  send('raw', [B.W(-330, 50), B.W(-150, -20)], t18('uploads') + .1, .8, { keep: true });
  put('bk', 'bucket', 'Object Storage: the porcelain pail.', BK, {}, { a: 0, rot: Math.PI / 4 }); key('bk', 'paper', 0, 0); grow('bk', t18('drops') - .2);
  label('l-bk', 'Object Storage', B.W(380, -110), t18('object'), { px: PX });
  track('t-bk', 'A teal floor track from the server up to object storage.', B, [[60, -110], [250, -200]]); ramp('t-bk', 'draw', t18('drops'), .5, 0, 1, 'eout');
  send('raw', [B.W(-150, -20), B.W(70, -110), B.W(300, -215)], t18('raw'), 1.3, { pop: false });
  gone('raw', t18('storage') + .3); ramp('bk', 'paper', t18('storage'), .5, 0, 1, 'eout');
  // "pushes a tiny job ticket onto a Message Queue": the ticket rides in; its words type on theirs
  put('job', 'token', 'A job ticket: a flat teal tile "#402".', SRV2, { kind: 'request', text: '#402', w: 62, d: 36 }, { a: 0, rot: Math.PI / 4 });
  send('job', [B.W(60, 30), B.W(185, 105)], t18('job'), 1.6, { keep: true });
  key('q', 'count', t18('queue') - .1, 9); key('q', 'count', t18('queue') + .3, 10, 'eout'); gone('job', t18('queue') + .2);
  key('q', 'lit', 0, 0); key('q', 'lit', t18('queue') + .3, 0); key('q', 'lit', t18('queue') + .31, 10);
  label('c1', 'user 402', B.W(420, 40), t18('four-oh-two'), { px: 25, along: 'stand', y: 14, align: 'left' });
  label('c2', 'Cyberpunk Noir', B.W(420, 40), t18('cyberpunk'), { px: 25, along: 'stand', y: -36, align: 'left' });
  label('c3', 'photo 99', B.W(420, 40), t18('ninety-nine'), { px: 25, along: 'stand', y: -86, align: 'left' });
  // "replies in thirty milliseconds": the ACK track back to the phone; "Got it!"
  track('t-ack', 'A teal floor track back to the phone: 30 ms.', B, [[-170, 70], [-330, 140]]); ramp('t-ack', 'draw', t18('replies'), .5, 0, 1, 'eout');
  label('l-ack', '30ms ACK', B.W(-260, 150), t18('thirty'), { px: PX, color: P_.tealDeep });
  label('l-got', 'Got it!', B.W(-430, -230), t18('got'), { px: 26, along: 'stand', face: 'strong', color: P_.tealDeep, y: 0 });
  status('hud-ack', '30MS REPLY', t18('milliseconds'), t19('behind') + .7, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 19 · workers and the dam (station workers, panels 03–04) ═════════
  const C = at('workers'), SRV3 = C.W(-250, -10), Q3 = C.W(30, 90), GP = C.W(340, -60), CR = C.W(-560, -40);
  const VC = fit(C.st, [...box(SRV3, 120, 75, 92), ...box(Q3, 110, 45, 70), ...box(GP, 130, 110, 210), ...box(CR, 170, 170, 30), ...ends('GPU Workers', C.W(360, 160), 20), ...ends('Message Queue', C.W(40, 215), 20), C.W(470, -330), ...ends('10,000 uploads', C.W(-560, 140), 20)], { pad: .05 }).orbit;
  const VW = fit(C.st, [...box(Q3, 110, 45, 70), ...box(GP, 130, 110, 210), ...ends('GPU Workers', C.W(360, 160), 20), ...ends('Message Queue', C.W(40, 215), 20), ...box(SRV3, 60, 40, 60)], { pad: .07 }).orbit;
  go(t19('behind'), t19('behind') + 1.0, VC); hold(t19('behind') + 1.0, t19('chew') - .3, VC, .95); go(t19('chew') - .3, t19('chew') + 1.1, VW); hold(t19('chew') + 1.1, END - .9, VW, .97);
  put('srv3', 'server', 'API Server.', SRV3, {}, { a: 0 }); grow('srv3', t19('behind') + .5); label('l-srv3', 'API Server', C.W(-280, 110), t19('behind') + .8, { px: PX });
  put('q3', 'queue', 'The Message Queue.', Q3, { n: 11 }); key('q3', 'count', 0, 0); ramp('q3', 'count', t19('behind') + .5, .6, 0, 6, 'eout');
  label('l-q3', 'Message Queue', C.W(40, 215), t19('scenes'), { px: PX });
  track('t-sq', 'A teal floor track from the server to the queue.', C, [[-130, 30], [-70, 60]]); ramp('t-sq', 'draw', t19('behind') + .8, .4, 0, 1, 'eout');
  // "separate GPU Worker servers pull tickets off that queue one by one": three workers; tracks split to them
  put('gp', 'gpu', 'GPU Workers: three tall porcelain slabs with chips.', GP, { n: 3 }); key('gp', 'count', 0, 0); ramp('gp', 'count', t19('gpu'), .8, 0, 3, 'linear');
  label('l-gp', 'GPU Workers', C.W(360, 160), t19('worker'), { px: PX });
  const BR = [[[140, 40], [200, -20], [250, -110]], [[140, 50], [230, 20], [300, -40]], [[140, 60], [260, 60], [350, 20]]];
  BR.forEach((pts, k) => { track(`br${k}`, 'A teal floor track from the queue to a worker.', C, pts, { w: 18 }); ramp(`br${k}`, 'draw', t19('pull') + k * .12, .5, 0, 1, 'eout'); });
  // tickets ride off one by one, steadily, to the end
  let n = 0; for (let t = t19('tickets'); t < END - 1.2; t += .85, n++) {
    const k = n % 3, id = `tk${n}`; put(id, 'token', 'A job ticket riding to a worker.', C.W(140, 40), { kind: 'request', text: '#' + (402 + n), w: 46, d: 28 }, { a: 0, rot: Math.PI / 4 });
    send(id, BR[k].map(([u, v]) => C.W(u, v)), t, .8);
    key('q3', 'shift', t - .01, 0); key('q3', 'shift', t, 0); key('q3', 'shift', t + .5, 1, 'eio'); key('q3', 'shift', t + .51, 0);
  }
  ramp('gp', 'busy', t19('run'), .5, 0, 1);
  // "notify the user when it is ready": the finished portrait stands up at the top right, READY
  put('ready', 'photocard', 'The finished portrait, READY.', C.W(470, -330), { photo: 'vibelens-portrait', caption: 'READY', w: 96, d: 118, stand: 1, tilt: 35.264 }, { a: 0, rot: Math.PI / 4 });
  key('ready', 'in', 0, 0); show('ready', t19('finished')); ramp('ready', 'in', t19('notify') - .4, .45, 0, 1, 'eout'); ramp('ready', 'noir', t19('notify') - .4, .6, 0, 1); key('ready', 'glow', 0, 0);
  sink('ready', 'in', t19('even') + .5);
  // "even if ten thousand people upload at the exact same second": a crowd at the left floods requests in; the queue
  // fills (the dam); "the app never crashes"; "the workers chew through it at a steady pace"
  put('flood', 'crowd', '10,000 uploads: a dense crowd at the left.', CR, { kind: 'people', n: 520, rx: 165, rz: 165, seed: 51, scale: 1.25 }); key('flood', 'count', 0, 0); ramp('flood', 'count', t19('ten'), 1.2, 0, 1, 'eout'); run('flood', 'walk', t19('ten'), END, .6);
  label('l-flood', '10,000 uploads', C.W(-560, 140), t19('upload'), { px: PX });
  for (const [k, pts] of [[0, [[-420, -110], [-380, -60], [-330, -30]]], [1, [[-410, -20], [-370, 0], [-330, 5]]], [2, [[-400, 60], [-370, 40], [-330, 30]]]]) { path(`fl${k}`, 'Uploads streaming from the crowd into the server.', C, pts, { beads: 5, head: 0 }); flowOn(`fl${k}`, t19('upload') - .2 + k * .1, END, 1.3, .5); }
  key('q3', 'count', t19('upload') + .3, 6); key('q3', 'count', t19('crashes'), 11, 'eout');
  status('hud-zero', 'ZERO CRASHES', t19('never'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  label('l-dam', 'the dam', C.W(40, -60), t19('dam'), { px: 22, along: 'stand', face: 'strong', y: 60, color: P_.tealDeep });
  go(END - .9, END, iso(station('storm'), 0, 0, 1000));
  settle();
  return 'Queue: freeze, ticket rail, workers + the dam (ref flow-ch03, plan v2).';
}
