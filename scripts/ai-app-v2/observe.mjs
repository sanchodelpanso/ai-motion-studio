// Observe (scenes 43–45, 939.4–1042.3 s), take observe@paper: no picture of its own; drawn in the flows' grammar from
// object sheet 03 (the Metrics / Logs / Traces slabs, status markers, the phone, the mug): green (43), pillars (44:
// Metrics and Logs enter on their words), trace (45: Traces arrives on its first word). Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ , ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t43 = (w, n) => T('all-green', w, n), t44 = (w, n) => T('three-pillars', w, n), t45 = (w, n) => T('the-trace', w, n);
  const END = X.L, PX = 22;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u * .78, v * .78); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, w: o.w ?? 20 }); key(id, 'draw', 0, 0); return id; };
  const coin = (id, kind, at, t, o = {}) => { put(id, 'status', o.about ?? `A ${kind} marker.`, at, { kind }, { y: o.y ?? 0 }); key(id, 'in', 0, 0); ramp(id, 'in', t, .3, 0, 1, 'eout'); return id; };

  // ═════════ scene 43 · everything is green (station green) ═════════
  // a compact system: the load balancer, four API copies, the queue, GPU workers, the embedding prism, the vector DB
  const A = at('green'), LB = A.W(-420, 40), API = [[-250, -60], [-150, -20], [-250, 60], [-150, 100]].map(([u, v]) => A.W(u, v)), Q = A.W(20, 60), GP = A.W(200, -60), EM = A.W(320, 120), VDB = A.W(480, 20), XL = A.W(-480, -250);
  const VA = fit(A.st, [...box(LB, 80, 80, 120), ...API.flatMap(c => box(c, 45, 45, 90)), ...box(Q, 110, 45, 70), ...box(GP, 130, 110, 210), ...box(EM, 110, 80, 130), ...box(VDB, 80, 80, 150), ...box(XL, 60, 60, 20), A.W(-300, -330), ...ends('no instruments', A.W(60, 320), 26, 'stand', 0)], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, ENTRY_O)); go(.05, .9, VA); hold(.9, t44('you') - .05, VA, .96);
  status('hud-1m', '1M USERS', t43('million'), t43('because'), { color: P_.teal, ink: '#f7f3ea' });
  put('lb', 'balancer', 'The load balancer (engine-X).', LB, { size: 120 }, { a: 0, rot: Math.PI / 4 }); grow('lb', .2);
  API.forEach((c, k) => { put(`api${k}`, 'block', `API server ${k + 1}: a porcelain cube.`, c, { w: 80, h: 80, d: 80, front: String(k + 1), right: String(k + 1), face: 'strong' }, { a: 0 }); grow(`api${k}`, .3 + k * .08); });
  put('q', 'queue', 'The message queue.', Q, { n: 11 }, { a: 0 }); grow('q', .35); key('q', 'count', 0, 0); ramp('q', 'count', .4, .6, 0, 8, 'linear');
  put('gp', 'gpu', 'GPU workers.', GP, { n: 3 }); key('gp', 'count', 0, 0); ramp('gp', 'count', .5, .6, 0, 3, 'linear');
  put('em', 'embed', 'The embedding model: the glass prism.', EM, { size: 120 }, { a: 0 }); key('em', 'in', 0, 1); key('em', 'out', 0, 1); grow('em', .6);
  put('vdb', 'vectordb', 'The vector database.', VDB, { h: 130, r: 60 }, { rot: Math.PI / 4 }); key('vdb', 'rise', 0, 0); ramp('vdb', 'rise', .6, .7, 0, 1, 'linear');
  // "Every server shows green. Nothing has crashed.": every piece lights teal in a ripple (healthy is the piece itself, not
  // a check coin: the creator's comment 32)
  const ALL = [['lb', LB, 130], ...API.map((c, k) => [`api${k}`, c, 90]), ['q', Q, 0], ['gp', GP, 0], ['em', EM, 0], ['vdb', VDB, 140]];
  K.healthy(ALL.map(([id]) => id), t43('server'), { step: .1, t1: t43('fog') });
  API.forEach((_, k) => { key(`api${k}`, 'teal', 0, 0); key(`api${k}`, 'teal', t43('green') - .2 + k * .06, 0); key(`api${k}`, 'teal', t43('green') + .15 + k * .06, 1, 'eout'); key(`api${k}`, 'teal', t43('fog'), 1); key(`api${k}`, 'teal', t43('fog') + .5, 0, 'eio'); });
  ramp('gp', 'busy', t43('green') - .1, .35, 0, 1); ramp('lb', 'glow', t43('green'), .3, 0, .7); key('lb', 'glow', t43('fog'), .7); key('lb', 'glow', t43('fog') + .5, 0);
  ramp('em', 'glow', t43('green') + .1, .3, 0, .8); key('em', 'glow', t43('fog'), .8); key('em', 'glow', t43('fog') + .5, 0);
  // "Yet Twitter is filling up with complaints: I uploaded my selfie ten minutes ago and got a blank screen"
  logo('lg-x', 'logo-x', 'X', XL, t43('twitter') - .05, null, { size: 60 });
  K.pill('tw0', '"my selfie: 10 min, blank screen"', A.W(-60, -200), t43('i') - .05, { color: '#f3efe6', ink: P_.ink, px: 24 }); K.unpill('tw0', t43('because') + .4);
  // "distributed across dozens of containers, a queue, a vector database, and GPU workers": each warms on its word
  API.forEach((_, k) => ramp(`api${k}`, 'glow', t43('containers') + k * .05, .3, 0, .6));
  ramp('vdb', 'glow', t43('vector'), .3, 0, .6); ramp('gp', 'busy', t43('gpu'), .3, 0, 1);
  // "Did engine-X drop the request? Did the GPU worker time out? Did the embedding model crash?": a coral ? over each
  [['q-lb', LB, 'engine-x', 140, 'lb'], ['q-gp', GP, 'gpu', 225, 'gp'], ['q-em', EM, 'embedding', 150, 'em']].forEach(([id, c, w, y, of]) => { const t = t43(w, w === 'gpu' ? 1 : 0); label(id, '?', c, t, { px: 56, face: 'strong', along: 'stand', y, color: P_.coralDeep }); K.rel(id, { role: 'mark', of }); K.nudge(of, t + .05, { k: 1.06 }); });
  key('lb', 'at.sc', 0, 1); key('lb', 'at.sc', t43('engine-x') - .1, 1); key('lb', 'at.sc', t43('engine-x') + .3, 1.45, 'bout'); key('lb', 'at.sc', t43('did', 1) - .2, 1.45); key('lb', 'at.sc', t43('did', 1) + .2, 1, 'eio');
  key('lb', 'at.y', 0, 0); key('lb', 'at.y', t43('engine-x') - .1, 0); key('lb', 'at.y', t43('engine-x') + .3, 30, 'eout'); key('lb', 'at.y', t43('did', 1) - .2, 30); key('lb', 'at.y', t43('did', 1) + .2, 0, 'ein');
  key('lb', 'dim', 0, 0); key('lb', 'dim', t43('drop') - .1, 0); key('lb', 'dim', t43('drop') + .2, .85, 'eout'); key('lb', 'dim', t43('did', 1) - .2, .85); key('lb', 'dim', t43('did', 1) + .1, 0, 'eio');
  ramp('gp', 'hot', t43('time'), .25, 0, .8); key('gp', 'hot', t43('out') + .4, .8); key('gp', 'hot', t43('out') + .7, 0, 'eio');
  // "flying a passenger jet through fog with no instruments": the green markers go out; the ? stay
  // (the teal goes out on "fog": healthy's t1)
  label('l-noinst', 'no instruments', A.W(60, 320), t43('instruments'), { px: 26, face: 'strong', along: 'stand', y: 0, color: P_.inkSoft });
  status('hud-where', 'STATUS · WHERE?', t43('hiding'), t44('you') + .6);

  // ═════════ scene 44 · three pillars (station pillars) ═════════
  const B = at('pillars'), MET = B.W(-200, -20), LOG = B.W(330, 60), PH = B.W(-610, 210);
  const VB = fit(B.st, [...box(MET, 240, 180, 80), ...box(LOG, 240, 180, 80), ...box(PH, 85, 45, 300, 1), ...ends('Observability', B.W(0, -320), 36, 'stand', 0), ...ends('memory usage', B.W(-20, 240), PX), ...ends('errors > 1%', B.W(-400, 300), PX), B.W(560, -150)], { pad: .05 }).orbit;
  go(t44('you') - .05, t44('you') + .95, VB); hold(t44('you') + .95, t45('distributed') - .05, VB, .96);
  put('piece', 'block', 'The final piece of the puzzle: a porcelain tile dropping into place.', B.W(0, -190), { w: 130, h: 18, d: 130, r: 14, top: '?', face: 'strong', px: 48 }, { a: 0 });
  K.drop('piece', t44('piece') - .15, { h: 220 }); K.nudge('piece', t44('puzzle')); K.gone('piece', t44('three') - .35);
  label('l-obs', 'Observability', B.W(0, -320), t44('observability') - .1, { px: 36, face: 'strong', along: 'stand', y: 0 }); unlabel('l-obs', t44('metrics') + .2);
  [['Metrics', -200], ['Logs', 60], ['Traces', 320]].forEach(([s, u], k) => { K.pill(`pil${k}`, s, B.W(u, -200), t44('pillars') + k * .15, { color: '#ebe6da', ink: P_.ink, px: 32 }); K.unpill(`pil${k}`, t44('metrics') + k * .1); });
  [['logo-prometheus', 'Prometheus', 'prometheus'], ['logo-grafana', 'Grafana', 'grafana'], ['logo-opentelemetry', 'OpenTelemetry', 'opentelemetry']].forEach(([a, n, w], k) => logo(`lg44-${k}`, a, n, B.W(-380 + k * 180, 230 + k * 10), t44(w) - .05, t44('metrics'), { size: 60, spacing: 160 }));
  // "Metrics … are your dashboard gauges: requests per second, error percentages, GPU queue depth, and memory usage"
  put('met', 'panel', 'The METRICS slab: a line chart raised off its screen.', MET, { kind: 'metrics', title: 'METRICS' }, { a: 0, sc: 2.0, rot: Math.PI / 4 }); key('met', 'draw', 0, 0); grow('met', t44('metrics'), { sc: 2.0 }); ramp('met', 'draw', t44('visualized'), 1.6, 0, 1);
  [['requests / sec', 'requests'], ['error %', 'error'], ['GPU queue', 'gpu'], ['memory usage', 'memory']].forEach(([s, w], k) => label(`g${k}`, s, B.W(-20, 120 + k * 40), t44(w), { px: 20, align: 'left', color: k === 1 ? P_.coralDeep : P_.ink }));
  // "your phone buzzes the second error rates cross one percent": the phone glows coral, the chart flashes
  put('ph', 'phone', 'The engineer\'s phone: an alert.', PH, { screen: 'home', stand: true }, { a: 0, rot: 1.0 }); grow('ph', t44('alerts') - .2);
  key('ph', 'glow', 0, 0); for (let i = 0; i < 3; i++) { key('ph', 'glow', t44('buzzes') + i * .5, .2); key('ph', 'glow', t44('buzzes') + i * .5 + .25, 1); }
  key('ph', 'glow', t44('logs') - .2, 1); key('ph', 'glow', t44('logs'), 0);
  for (let i = 0; i < 2; i++) { key('ph', 'at.rot', t44('buzzes') + i * .5, 1.0); key('ph', 'at.rot', t44('buzzes') + i * .5 + .08, 1.06); key('ph', 'at.rot', t44('buzzes') + i * .5 + .16, .94); key('ph', 'at.rot', t44('buzzes') + i * .5 + .24, 1.0); }
  label('l-err', 'errors > 1%', B.W(-400, 300), t44('one'), { px: PX, color: P_.coralDeep });
  ramp('met', 'alert', t44('cross'), .3, 0, 1); key('met', 'alert', t44('long'), 1); key('met', 'alert', t44('long') + .4, 0);
  // "Logs are the black-box flight recorder … what went wrong inside a specific container"
  put('log', 'panel', 'The LOGS slab: timestamped lines, one coral.', LOG, { kind: 'logs', title: 'LOGS' }, { a: 0, sc: 2.0, rot: Math.PI / 4 }); grow('log', t44('logs'), { sc: 2.0 }); key('log', 'scroll', 0, 0); ramp('log', 'scroll', t44('black-box'), 4, 0, 1, 'linear');
  label('l-rec', 'flight recorder', B.W(390, 275), t44('recorder'), { px: PX });
  ramp('log', 'alert', t44('wrong'), .3, 0, 1);

  // ═════════ scene 45 · follow one request (station trace) ═════════
  const C = at('trace'), TR = C.W(0, -170), HOPS = [['h-lb', 'balancer', { size: 90 }, -460, 150, 'engine-x', 'engine-X', '2 ms'], ['h-api', 'block', { w: 80, h: 80, d: 80, front: '4', right: '4', face: 'strong' }, -260, 190, 'four', 'API server 4', '4 ms'], ['h-q', 'queue', { n: 8 }, -40, 230, 'queue', 'queue', '1 ms'], ['h-gp', 'gpu', { n: 1 }, 170, 190, 'twelve', 'GPU worker 12', '2,400 ms'], ['h-v', 'vectordb', { h: 110, r: 52 }, 380, 150, 'vector', 'vector DB', '6 ms']];
  const VC = fit(C.st, [...box(TR, 190, 140, 70), ...HOPS.flatMap(([, , , u, v]) => box(C.W(u, v), 70, 70, 150)), ...HOPS.map(([, , , u, v]) => C.W(u, v + 120)), ...ends('resize · HEIC', C.W(170, 428), 24), ...box(C.W(-60, -170), 90, 230, 150), ...box(C.W(470, -200), 150, 110, 60), ...box(TR, 240, 180, 80)], { pad: .05 }).orbit;
  const VR = fit(C.st, [...box(C.W(170, 190), 70, 70, 170), ...ends('resize · HEIC', C.W(170, 428), 24), ...box(C.W(-40, 230), 90, 45, 70), ...box(C.W(380, 150), 60, 60, 120), C.W(170, 40)], { pad: .12 }).orbit;
  go(t45('distributed') - .05, t45('distributed') + .95, VC); hold(t45('distributed') + .95, END - .7, VC, .96);
  // "Distributed Traces are the GPS tracker for a single user request": the TRACES slab
  put('tr', 'panel', 'The TRACES slab: a span bar, its parts named.', TR, { kind: 'traces', title: 'TRACES' }, { a: 0, sc: 2.0, rot: Math.PI / 4 }); key('tr', 'draw', 0, 0); grow('tr', t45('traces') - .2, { sc: 2.0 });
  // "from engine-X, to API server four, to the message queue, to GPU worker twelve, to the Vector Database": each hop on its name, a request travelling them
  HOPS.forEach(([id, type, params, u, v, w, name], k) => {
    const rot = type === 'block' ? 0 : Math.PI / 4; put(id, type, `${name}: one hop of the request.`, C.W(u, v), params, { a: 0, rot });
    if (type === 'queue') key(id, 'count', 0, 8); if (type === 'gpu') { key(id, 'count', 0, 1); } if (type === 'vectordb') { key(id, 'rise', 0, 1); }
    grow(id, t45(w, w === 'queue' ? 0 : 0) - .15);
    label(`n-${id}`, name, C.W(u, v + 160), t45(w), { px: 18 });
  });
  path('route', 'The request\'s route, dashed, before the hops are named.', C, HOPS.map(([, , , u, v]) => [u, v + 60]), { col: P_.inkSoft, beads: 0, head: 0 }); ramp('route', 'draw', t45('single'), t45('engine-x') - t45('single') - .2, 0, 1, 'linear');
  for (let k = 0; k < 4; k++) { track(`hop${k}`, 'A teal floor track between two hops.', C, [[HOPS[k][3] + 70, HOPS[k][4] + 10], [HOPS[k + 1][3] - 70, HOPS[k + 1][4] + 20]]); ramp(`hop${k}`, 'draw', t45(HOPS[k + 1][5]) - .3, .4, 0, 1, 'eout'); }
  bead('req', P_.teal, C.W(-560, 150), { r: 11 }); send('req', HOPS.map(([, , , u, v]) => C.W(u, v + 60)), t45('engine-x') - .3, t45('database') - t45('engine-x') + .5, { keep: true });
  // ("the GPS tracker for a single user request": the span bar starts to draw, the rest as the hops are named)
  ramp('tr', 'draw', t45('gps') - .1, .9, 0, .22, 'eout'); ramp('tr', 'draw', t45('stitch'), t45('database') - t45('stitch'), .22, .55, 'linear'); ramp('tr', 'draw', t45('zero') - .4, .7, .55, 1, 'eout');
  // "to the exact millisecond which hop slowed down": each hop's time, in a ripple
  HOPS.forEach(([id, , , u, v, , , ms], k) => label(`ms-${id}`, ms, C.W(u, v + 200), t45('showing') + k * .3, { px: 18, color: k === 3 ? P_.coralDeep : P_.tealDeep }));
  // "your trace lights up in red: a third-party image resize library is choking … on iPhone H-E-I-C files"
  ramp('h-gp', 'hot', t45('red') - .2, .4, 0, 1); ramp('tr', 'alert', t45('red') - .2, .3, 0, 1); key('tr', 'alert', t45('fix'), 1); key('tr', 'alert', t45('fix') + .5, 0);
  label('l-heic', 'resize · HEIC', C.W(170, 428), t45('resize'), { px: 24, face: 'strong', color: P_.coralDeep });
  status('hud-red', 'TRACE · GPU WORKER 12', t45('red'), t45('push'));
  // "You push a fix through your C-I C-D pipeline": a small belt passes; "watch the Grafana error line drop": metrics
  K.gone('tr', t45('push') - .45);
  put('pipe', 'pipeline', 'The CI/CD pipeline: a fix rolls through.', C.W(-60, -170), { stages: ['Test', 'Build', 'Deploy'] }, { a: 0, sc: 1.2 }); key('pipe', 'run', 0, 0); grow('pipe', t45('push') - .3, { sc: 1.2 }); ramp('pipe', 'run', t45('fix'), 1.4, 0, 3, 'linear'); ramp('pipe', 'sign', t45('fix'), .3, 0, 1);
  to('h-gp', 'hot', t45('pipeline'), 0, .6);
  put('met2', 'panel', 'The METRICS slab: the error line falls to zero.', C.W(470, -200), { kind: 'metrics', title: 'METRICS' }, { a: 0, sc: 1.1, rot: Math.PI / 4 }); key('met2', 'draw', 0, 1); key('met2', 'alert', 0, 1); grow('met2', t45('watch') - .3, { sc: 1.1 }); to('met2', 'alert', t45('drop'), 0, .5);
  label('l-zero', 'errors 0%', C.W(470, -50), t45('zero'), { px: PX, color: P_.tealDeep });
  status('hud-fixed', 'ERRORS · 0%', t45('zero') - .2, END - .3, { color: P_.teal, ink: '#f7f3ea' });
  // "and finally pour yourself a coffee"
  put('mug', 'mug', 'A coffee mug, steaming.', C.W(-140, -310), {}, { a: 0, rot: Math.PI / 4 }); grow('mug', t45('zero') + .3); run('mug', 'steam', t45('zero') + .3, END, .5);
  go(END - .7, END, iso(station('whole'), 0, 0, ENTRY_O));
  settle();
  return 'Observe: all green but blind, three pillars, follow one request (sheet 03, plan v2).';
}
