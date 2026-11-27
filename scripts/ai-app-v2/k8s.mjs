// Kubernetes (scenes 36–39, 740.5–854.1 s), take k8s@paper: no picture of its own; drawn in the flows' grammar from
// object sheet 03 (containers, the Kubernetes tower, the cloud tray): spike (36), gpus (37), captain (38), managed (39).
// Plan v2 (no night tint: a standing 3:14 AM; the $ only a flash on a denied outcome; two crossed containers heal).
import { station, P, iso, fit, box, ends, kit, P_ , ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t36 = (w, n) => T('three-am', w, n), t37 = (w, n) => T('cant-leave-on', w, n), t38 = (w, n) => T('port-captain', w, n), t39 = (w, n) => T('reality-check', w, n);
  const END = X.L, PX = 22;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u * .78, v * .78); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const coin = (id, kind, at, t, o = {}) => { put(id, 'status', o.about ?? `A ${kind} marker.`, at, { kind }, { y: o.y ?? 0 }); key(id, 'in', 0, 0); ramp(id, 'in', t, .3, 0, 1, 'eout'); return id; };
  const cont = (id, at, o = {}) => put(id, 'container', o.about ?? 'An API container: a small porcelain shipping container.', at, { L: o.L ?? 120 }, { a: 0, sc: o.sc ?? .6, rot: o.rot ?? Math.PI / 2, y: o.y ?? 0 });

  // ═════════ scene 36 · 3:14 in the morning (station spike) ═════════
  const A = at('spike'), PH = A.W(-700, 60), CR = A.W(-300, -130), C4 = [[90, -170], [210, -110], [330, -50], [450, 10]].map(([u, v]) => A.W(u, v)), Q = A.W(250, 200);
  const VA = fit(A.st, [...box(PH, 85, 45, 300, 1), ...box(CR, 170, 170, 30), ...C4.flatMap(c => box(c, 50, 50, 70)), ...box(Q, 110, 45, 70), ...ends('3:14 AM', A.W(-60, -300), 40, 'stand', 0), ...ends('50,000 jobs', A.W(300, 320), PX), ...ends('10M followers', A.W(-300, 62), PX), A.W(520, -260)], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, ENTRY_O)); go(.05, .9, VA); hold(.9, t37('and') - .05, VA, .95);
  // "Three-fourteen in the morning. You are fast asleep": 3:14 AM standing; zzz
  label('l-314', '3:14 AM', A.W(-60, -300), t36('three-fourteen'), { px: 40, face: 'strong', along: 'stand', y: 0 });
  label('l-zzz', 'z z z', A.W(-700, -200), t36('asleep') - .2, { px: 30, along: 'stand', y: 60, color: P_.inkSoft }); unlabel('l-zzz', t36('massive'));
  // the containers already running, four in a row
  C4.forEach((c, k) => { cont(`c${k}`, c); grow(`c${k}`, .3 + k * .12, { sc: .6 }); });
  label('l-api', 'API containers', A.W(330, -230), .8, { px: PX });
  // "A massive creator posts their VibeLens portrait to ten million followers": the selfie, a huge crowd
  put('ph', 'phone', 'The VibeLens phone: a creator\'s portrait.', PH, { screen: 'selfie', stand: true }, { a: 0, rot: 1.0 }); grow('ph', t36('creator'));
  put('crowd', 'crowd', 'Ten million followers: a huge crowd of little ink figures.', CR, { kind: 'people', n: 600, rx: 170, rz: 170, seed: 111, scale: 1.2 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t36('ten'), 1.6, 0, 1, 'eout'); run('crowd', 'walk', t36('ten'), END, .6);
  label('l-10m', '10M followers', A.W(-300, 62), t36('followers'), { px: PX }); K.rel('l-10m', { role: 'name', of: 'crowd' });
  // "traffic multiplies tenfold": requests flood toward the containers
  [[[-170, -150], [-40, -150], [60, -150]], [[-160, -60], [-20, -90], [80, -110]], [[-170, 30], [0, -10], [150, -50]]].forEach((pts, k) => { path(`fl${k}`, 'Requests flooding toward the containers.', A, pts, { beads: 6, head: 0 }); flowOn(`fl${k}`, t36('traffic') + k * .1, END, 1.6, .5); });
  label('l-x10', '×10 traffic', A.W(-40, -230), t36('tenfold'), { px: PX, color: P_.coralDeep });
  // "Two of your API containers run out of memory and crash": two go coral, crosses
  for (const k of [1, 2]) { ramp(`c${k}`, 'hot', t36('memory') + (k - 1) * .3, .4, 0, 1); coin(`x${k}`, 'fail', [C4[k][0] + 70, C4[k][1] + 70], t36('crash') + (k - 1) * .2); }
  // "fifty thousand AI image jobs pile up in your message queue": the queue full; 50,000 jobs
  put('q', 'queue', 'The message queue, full of job tickets.', Q, { n: 11 }, { a: 0 }); grow('q', t36('meanwhile') - .3); key('q', 'count', 0, 0); ramp('q', 'count', t36('meanwhile'), 2.2, 0, 11, 'linear');
  label('l-jobs', '50,000 jobs', A.W(300, 320), t36('thousand'), { px: PX, color: P_.coralDeep });
  status('hud-wait', 'STATUS · 20 MIN WAIT', t36('twenty'), t37('and') + .6);

  // ═════════ scene 37 · a hundred GPUs, just in case (station gpus) ═════════
  // a hall of GPU racks: two rows of three (three slabs each), the back row a little right so its racks show between
  // the front's; containers that heal at the right; the Kubernetes tower comes where they stood
  const B = at('gpus'), Bs = (u, v) => P(B.st, u, v);
  const BACK = [[-400, -165], [-110, -165], [180, -165]].map(([u, v]) => Bs(u, v)), FRONT = [[-470, 10], [-180, 10], [110, 10]].map(([u, v]) => Bs(u, v)), HALL = [...BACK, ...FRONT];
  const CB = [[470, -60], [600, -60], [730, -60]].map(([u, v]) => Bs(u, v)), TW = Bs(560, 10);
  const rack = (c) => box([c[0] + 70, c[1] - 40], 140, 90, 160);
  const VG = fit(B.st, [...HALL.flatMap(rack), ...ends('100 GPUs · 24/7', Bs(-150, -400), 28, 'stand', 0)], { pad: .06 }).orbit;
  const VB = fit(B.st, [...HALL.flatMap(rack), ...CB.flatMap(c => box(c, 50, 50, 70)), ...ends('100 GPUs · 24/7', Bs(-150, -400), 28, 'stand', 0), ...ends('self-healing', Bs(600, 60), PX)], { pad: .05 }).orbit;
  go(t37('and') - .05, t37('and') + .95, VG); hold(t37('and') + .95, t37('need') - .3, VG, .95); go(t37('need') - .3, t37('need') + .7, VB); hold(t37('need') + .7, t37('orchestration') - .3, VB, .96);
  // "leave a hundred expensive GPU servers running twenty-four hours a day just in case": the hall fills, all lit
  HALL.forEach((c, k) => { put(`g${k}`, 'gpu', 'A rack of GPU servers: three tall porcelain slabs with chips.', c, { n: 3 }); key(`g${k}`, 'count', 0, 0); ramp(`g${k}`, 'count', t37('and') + .3 + (k % 3) * .12 + (k < 3 ? 0 : .3), .6, 0, 3, 'linear'); ramp(`g${k}`, 'busy', t37('running') + k * .05, .5, 0, 1); });
  label('l-100', '100 GPUs · 24/7', Bs(-150, -400), t37('twenty-four'), { px: 28, face: 'strong', along: 'stand', y: 0 }); K.rel('l-100', { role: 'aside' });
  // "You would be bankrupt by Thursday": only a flash, beside the hall
  label('l-broke', '$$$', Bs(250, -380), t37('bankrupt'), { px: 40, face: 'strong', along: 'stand', y: 0, color: P_.coralDeep }); unlabel('l-broke', t37('you', 2) + .1, .3); K.rel('l-broke', { role: 'aside' });
  HALL.forEach((_, k) => { key(`g${k}`, 'hot', t37('bankrupt') + k * .04, 0); key(`g${k}`, 'hot', t37('bankrupt') + .3 + k * .04, 1, 'eout'); key(`g${k}`, 'hot', t37('thursday') + .5, 1); key(`g${k}`, 'hot', t37('thursday') + 1, 0, 'eio'); });
  // "You need the system to …": the back row goes down (only what is needed runs)
  BACK.forEach((_, k) => { key(`g${k}`, 'count', t37('need') + k * .08, 3); key(`g${k}`, 'count', t37('need') + .5 + k * .08, 0, 'ein'); });
  // "automatically heal crashed containers": two crossed containers at the right turn healthy
  CB.forEach((c, k) => { cont(`h${k}`, c); grow(`h${k}`, t37('need') + k * .1, { sc: .6 }); if (k < 2) { key(`h${k}`, 'hot', 0, 1); coin(`hx${k}`, 'fail', [c[0] + 70, c[1] + 70], t37('need') + .1); to(`h${k}`, 'hot', t37('heal') + k * .2, 0, .5); key(`hx${k}`, 'in', t37('heal') + k * .2, 1); key(`hx${k}`, 'in', t37('heal') + k * .2 + .3, 0); coin(`hk${k}`, 'ok', [c[0] + 70, c[1] + 70], t37('heal') + k * .2 + .3); K.rel(`hx${k}`, { role: 'mark', of: `h${k}` }); K.rel(`hk${k}`, { role: 'mark', of: `h${k}` }); } });
  label('l-heal', 'self-healing', Bs(600, 60), t37('heal'), { px: PX, color: P_.tealDeep }); K.rel('l-heal', { role: 'aside' });
  // "spin up dozens of extra API and GPU workers when the queue spikes": the back row comes up again, busy;
  // "and then shut them back down at six AM": it goes down again
  BACK.forEach((_, k) => { key(`g${k}`, 'count', t37('spin') + k * .15, 0); key(`g${k}`, 'count', t37('spin') + .6 + k * .15, 3, 'eout'); key(`g${k}`, 'count', t37('shut') + k * .1, 3); key(`g${k}`, 'count', t37('down') + .4 + k * .1, 0, 'ein'); });
  label('l-6am', '6 AM', Bs(-150, -400), t37('six'), { px: 28, face: 'strong', along: 'stand', y: 0 });
  unlabel('l-100', t37('spin'), .3);
  // "That is Container Orchestration … Kubernetes, running on a Cloud Provider like AWS, Google Cloud, or Azure":
  // the rest sinks, the tower drops where the containers stood, its logos float in an arc above it
  FRONT.forEach((_, k) => { key(`g${k + 3}`, 'count', t37('orchestration') - .5 + k * .06, 3); key(`g${k + 3}`, 'count', t37('orchestration') + k * .06, 0, 'ein'); });
  CB.forEach((_, k) => gone(`h${k}`, t37('orchestration') - .2 + k * .05)); for (const id of ['hk0', 'hk1']) { key(id, 'in', t37('orchestration') - .2, 1); key(id, 'in', t37('orchestration'), 0); } unlabel('l-heal', t37('orchestration') - .2); unlabel('l-6am', t37('orchestration') - .3);
  put('tw', 'k8s', 'Kubernetes: a porcelain tower with a ship\'s wheel on its top.', TW, { size: 150 }, { a: 0 }); drop('tw', t37('kubernetes') - .3, { h: 260 });
  label('l-orch', 'Container Orchestration', Bs(560, 250), t37('orchestration'), { px: 26, face: 'strong' }); K.rel('l-orch', { role: 'aside' });
  K.logos([['lg-k8s', 'logo-kubernetes', 'Kubernetes', t37('kubernetes')], ['lg37-0', 'amazon-web-services-logo', 'AWS', t37('aws') - .05], ['lg37-1', 'logo-googlecloud', 'Google Cloud', t37('google') - .05], ['lg37-2', 'logo-azure', 'Azure', t37('azure') - .05]], 'tw', { t1: t38('if'), spacing: 104, size: 56 });
  const VT = K.view(['tw'], { t: t38('if') - .1, also: ['l-orch', 'lg-k8s', 'lg37-0', 'lg37-1', 'lg37-2'], pad: .1 });
  go(t37('orchestration') - .3, t37('orchestration') + .9, VT); hold(t37('orchestration') + .9, t38('if') - .05, VT, .96);

  // ═════════ scene 38 · the port captain (station captain) ═════════
  const C = at('captain'), Cs = (u, v) => P(C.st, u, v), TRAY = C.W(60, 40), BOOK = Cs(-560, 31);
  const VC = fit(C.st, [...box(TRAY, 360, 240, 300), ...box(BOOK, 110, 140, 10), ...ends('rentable hardware', Cs(47, 300), PX), ...ends('port captain', Cs(109, -330), 26, 'stand', 120), Cs(-560, -190), ...ends('$ / second', Cs(430, -300), 24, 'stand', 0)], { pad: .05 }).orbit;
  go(t38('if') - .05, t38('if') + .95, VC); hold(t38('if') + .95, t39('quick') - .05, VC, .96);
  // the cloud tray (its own blocks off: the pieces on it are the story's)
  put('cloud', 'cloud', 'The cloud: a thick porcelain tray, CLOUD on its sides.', TRAY, { text: 'CLOUD', w: 720, d: 480 }, { a: 0 }); key('cloud', 'fill', 0, 0); grow('cloud', t38('if'));
  put('tw2', 'k8s', 'Kubernetes: the tower with the ship\'s wheel.', Cs(109, -62), { size: 150 }, { a: 0, y: 60 }); drop('tw2', t38('if') + .2, { y: 60, h: 200 });
  // "If Docker is the shipping container": a container on the tray; "the Cloud Provider is the ocean of rentable hardware"
  cont('d0', Cs(-120, 100), { y: 60, sc: .7 }); K.rel('d0', { on: 'cloud' }); drop('d0', t38('container') - .3, { y: 60, h: 160 });
  label('l-rent', 'rentable hardware', Cs(47, 300), t38('rentable'), { px: PX, face: 'strong' }); K.rel('l-rent', { role: 'name', of: 'cloud' });
  // "CPUs, GPUs, storage, and networking": four pieces stand up on the tray, named one at a time
  [['cpu', 'block', { w: 70, h: 40, d: 70, top: 'CPU', face: 'strong' }, [0, 150], 'cpus', 150], ['gpuT', 'gpu', { n: 2 }, [290, -50], 'gpus', 250], ['stor', 'bucket', {}, [200, 60], 'storage', 190], ['net', 'cdn', { r: 50 }, [110, 115], 'networking', 112]].forEach(([id, type, params, [u, v], w, ly]) => {
    put(id, type, `Rentable ${w}.`, Cs(u, v), params, { a: 0, y: 60, sc: type === 'bucket' ? .6 : 1, ...(type === 'bucket' && { rot: Math.PI / 4 }) }); if (type === 'gpu') { key(id, 'count', 0, 1); } grow(id, t38(w) - .05, { sc: type === 'bucket' ? .6 : 1 }); K.rel(id, { on: 'cloud' });
    label(`l-${id}`, w === 'cpus' ? 'CPU' : w === 'gpus' ? 'GPU' : w.toUpperCase(), Cs(u, v), t38(w), { px: 20, along: 'stand', y: ly, color: P_.tealDeep }); unlabel(`l-${id}`, t38('kubernetes') + .3); K.rel(`l-${id}`, { role: 'name', of: id });
  });
  label('l-sec', '$ / second', Cs(430, -300), t38('second'), { px: 24, face: 'strong', along: 'stand', y: 0, color: P_.tealDeep }); unlabel('l-sec', t38('kubernetes'));
  // "Kubernetes is the automated port captain": the wheel turns, it lights; port captain
  run('tw2', 'spin', t38('kubernetes'), END, .25); ramp('tw2', 'glow', t38('automated'), .4, 0, 1);
  label('l-cap', 'port captain', Cs(109, -330), t38('captain'), { px: 26, face: 'strong', along: 'stand', y: 120 });
  // "You hand Kubernetes a rulebook": a card at the left, its rules typed as they are read; the tray follows each rule
  put('book', 'block', 'The rulebook: a porcelain card.', BOOK, { w: 220, h: 8, d: 280, top: 'RULEBOOK', face: 'strong', px: 22 }, { a: 0, rot: -.08 }); grow('book', t38('rulebook') - .2);
  label('r1', 'min 4 API', Cs(-560, -110), t38('keep'), { px: 20, along: 'stand', y: 60, align: 'left' });
  label('r2', 'CPU > 70%: more', Cs(-560, -110), t38('if', 1), { px: 20, along: 'stand', y: 20, align: 'left' });
  label('r3', 'queue > 500: GPUs', Cs(-560, -110), t38('if', 2), { px: 20, along: 'stand', y: -20, align: 'left' });
  // rule 1: four API containers stand; rule 2: two more; rule 3: GPU nodes come, then go when the queue empties
  const SLOTS = [[-230, -70], [-155, -70], [-80, -70], [-230, 0], [-155, 0], [-80, 0]].map(([u, v]) => Cs(u, v));
  SLOTS.forEach((c, k) => { cont(`a${k}`, c, { y: 60, sc: .5 }); drop(`a${k}`, k < 4 ? t38('four') + k * .2 : t38('spin') + (k - 4) * .25, { y: 60, h: 140 }); K.rel(`a${k}`, { on: 'cloud' }); });
  // "rent extra GPU nodes, and terminate them when the queue empties": the GPU's second slab comes up, then goes
  key('gpuT', 'count', t38('rent'), 1); key('gpuT', 'count', t38('rent') + .5, 2, 'eout'); key('gpuT', 'count', t38('terminate'), 2); key('gpuT', 'count', t38('empties'), 1, 'ein');
  // hold the rules on the screen to the end of the scene
  status('hud-auto', 'AUTO-SCALING', t38('spin'), t39('quick') + .6, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 39 · you may not need it (station managed) ═════════
  const D = at('managed'), TW4 = D.W(-300, -20), MG = D.W(260, 60);
  const VD = fit(D.st, [...box(TW4, 90, 90, 260), ...box(MG, 190, 120, 40), ...ends('raw Kubernetes', D.W(-300, 275), PX), ...ends('managed', D.W(260, 230), PX), D.W(-520, -250), D.W(-520, 250), D.W(480, -150)], { pad: .05 }).orbit;
  go(t39('quick') - .05, t39('quick') + .95, VD); hold(t39('quick') + .95, END - .9, VD, .96);
  put('tw4', 'k8s', 'Kubernetes: the tower.', TW4, { size: 150 }, { a: 0 }); grow('tw4', t39('quick'));
  label('l-raw', 'raw Kubernetes', D.W(-300, 275), t39('raw'), { px: PX }); K.rel('l-raw', { role: 'aside' });
  // "resume-driven development ruins a lot of weekends: most small teams …": the phrase; a small team by the tower
  label('l-resume', 'resume-driven development', D.W(0, -300), t39('resume-driven'), { px: 32, face: 'strong', along: 'stand', y: 0, color: P_.ink }); unlabel('l-resume', t39('managed'), .4);
  put('team', 'crowd', 'A small team: three little ink figures.', D.W(-60, 120), { kind: 'people', n: 3, rx: 40, rz: 40, seed: 121, scale: 3 }); key('team', 'count', 0, 0); ramp('team', 'count', t39('small') - .1, .4, 0, 1, 'eout'); key('team', 'count', t39('managed'), 1); key('team', 'count', t39('managed') + .35, 0, 'ein');
  put('team-q', 'status', 'A small mustard warning: do they need it?', D.W(30, 60), { kind: 'warn' }); key('team-q', 'in', 0, 0); ramp('team-q', 'in', t39('need'), .3, 0, 1, 'eout'); key('team-q', 'in', t39('managed'), 1); key('team-q', 'in', t39('managed') + .3, 0);
  // "Managed services like Cloud Run, E-C-S, or Railway give you auto-scaling containers": a tray of three
  put('mtray', 'block', 'A small porcelain tray: managed services.', MG, { w: 320, h: 14, d: 180, r: 22 }, { a: 0 }); grow('mtray', t39('managed') - .2);
  label('l-mg', 'managed', D.W(260, 230), t39('managed'), { px: PX, face: 'strong' });
  [['logo-googlecloud', 'Cloud Run', 'cloud'], ['amazon-web-services-logo', 'ECS', 'e-c-s'], ['logo-railway', 'Railway', 'railway']].forEach(([a, n, w], k) => { logo(`lg39-${k}`, a, n, D.W(170 + k * 90, 40 + k * 5), t39(w) - .05, null, { size: 60 }); X.I.find(q => q.id === `lg39-${k}`).at.y = 14; });
  ['m0', 'm1'].forEach((id, k) => { cont(id, D.W(180 + k * 120, -90 + k * 20), { sc: .45 }); key(id, 'at.sc', 0, .001); for (let r = 0; r < 4; r++) { const t = t39('auto-scaling') + r * .9 + k * .2; show(id, t39('auto-scaling') + k * .2); key(id, 'at.sc', t, r % 2 ? .45 : .001); key(id, 'at.sc', t + .4, r % 2 ? .001 : .45, 'eio'); } key(id, 'at.sc', t39('auto-scaling') + 4, .45); });
  label('l-auto', 'auto-scaling', D.W(300, -200), t39('auto-scaling'), { px: PX, color: P_.tealDeep });
  // "Kubernetes shines when you are juggling dozens of services, custom GPU workloads, and massive traffic swings"
  ramp('tw4', 'glow', t39('shines'), .4, 0, 1); run('tw4', 'spin', t39('shines'), END, .35);
  const RING = Array.from({ length: 8 }, (_, k) => { const a = -Math.PI / 3 + k / 7 * (Math.PI * 7 / 6); return [TW4[0] + Math.cos(a) * 250, TW4[1] + Math.sin(a) * 250]; });
  RING.forEach((c, k) => { cont(`s${k}`, c, { sc: .4, rot: k }); grow(`s${k}`, t39('dozens') + k * .08, { sc: .4 }); });
  ['w0', 'w1'].forEach((id, k) => { put(id, 'gpu', 'A custom GPU workload.', [TW4[0] - 120 + k * 240, TW4[1] - 260], { n: 1 }); key(id, 'count', 0, 0); ramp(id, 'count', t39('gpu') + k * .15, .5, 0, 1, 'eout'); });
  path('swing', 'Massive traffic swinging in.', D, [[-560, 200], [-460, 120], [-380, 60]], { beads: 7, head: 0 }); flowOn('swing', t39('massive'), END, 1.6, .5);
  status('hud-now', 'LIKE RIGHT NOW', t39('right'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  go(END - .9, END, iso(station('typo'), 0, 0, ENTRY_O));
  settle();
  return 'Kubernetes: 3:14 AM, a hundred GPUs, the port captain, the reality check (sheet 03, plan v2).';
}
