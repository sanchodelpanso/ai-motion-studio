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
  const A = at('spike'), PH = A.W(-470, 120), CR = A.W(-340, -130), C4 = [[90, -170], [210, -110], [330, -50], [450, 10]].map(([u, v]) => A.W(u, v)), Q = A.W(250, 200);
  const VA = fit(A.st, [...box(PH, 85, 45, 300, 1), ...box(CR, 200, 200, 30), ...C4.flatMap(c => box(c, 50, 50, 70)), ...box(Q, 110, 45, 70), ...ends('3:14 AM', A.W(-60, -300), 40, 'stand', 0), ...ends('50,000 jobs', A.W(300, 320), PX), ...ends('10M followers', A.W(-340, 80), PX), A.W(520, -260)], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, ENTRY_O)); go(.05, .9, VA); hold(.9, t37('and') - .05, VA, .95);
  // "Three-fourteen in the morning. You are fast asleep": 3:14 AM standing; zzz
  label('l-314', '3:14 AM', A.W(-60, -300), t36('three-fourteen'), { px: 40, face: 'strong', along: 'stand', y: 0 });
  label('l-zzz', 'z z z', A.W(-470, -160), t36('asleep') - .2, { px: 30, along: 'stand', y: 60, color: P_.inkSoft }); unlabel('l-zzz', t36('massive'));
  // the containers already running, four in a row
  C4.forEach((c, k) => { cont(`c${k}`, c); grow(`c${k}`, .3 + k * .12, { sc: .6 }); });
  label('l-api', 'API containers', A.W(330, -230), .8, { px: PX });
  // "A massive creator posts their VibeLens portrait to ten million followers": the selfie, a huge crowd
  put('ph', 'phone', 'The VibeLens phone: a creator\'s portrait.', PH, { screen: 'selfie', stand: true }, { a: 0, rot: 1.0 }); grow('ph', t36('creator'));
  put('crowd', 'crowd', 'Ten million followers: a huge crowd of little ink figures.', CR, { kind: 'people', n: 700, rx: 200, rz: 200, seed: 111, scale: 1.2 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t36('ten'), 1.6, 0, 1, 'eout'); run('crowd', 'walk', t36('ten'), END, .6);
  label('l-10m', '10M followers', A.W(-340, 80), t36('followers'), { px: PX });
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
  const B = at('gpus'), ROW = [-360, -170, 20, 210].map((u, k) => B.W(u, -120 + k * 10)), CB = [[-300, 190], [-160, 230], [-20, 270]].map(([u, v]) => B.W(u, v)), TW = B.W(330, 140);
  const VB = fit(B.st, [...ROW.flatMap(c => box(c, 110, 75, 170)), ...CB.flatMap(c => box(c, 50, 50, 70)), ...box(TW, 90, 90, 260), ...ends('100 GPUs · 24/7', B.W(-80, -330), 28, 'stand', 0), ...ends('Container Orchestration', B.W(330, 330), PX), B.W(520, -220)], { pad: .05 }).orbit;
  const VG = fit(B.st, [...ROW.flatMap(c => box(c, 110, 75, 170)), ...ends('100 GPUs · 24/7', B.W(-80, -330), 28, 'stand', 0)], { pad: .08 }).orbit;
  const VT = fit(B.st, [...box(TW, 90, 90, 260), ...ends('Container Orchestration', B.W(330, 330), 26), B.W(150, 60), B.W(450, -60), B.W(450, 90)], { pad: .1 }).orbit;
  go(t37('and') - .05, t37('and') + .95, VG); hold(t37('and') + .95, t37('need') - .3, VG, .95); go(t37('need') - .3, t37('need') + .7, VB); hold(t37('need') + .7, t37('orchestration') - .3, VB, .96); go(t37('orchestration') - .3, t37('orchestration') + .9, VT); hold(t37('orchestration') + .9, t38('if') - .05, VT, .96);
  // "leave a hundred expensive GPU servers running twenty-four hours a day just in case": rows of GPUs, all lit
  ROW.forEach((c, k) => { put(`g${k}`, 'gpu', 'GPU servers: tall porcelain slabs with chips.', c, { n: 3 }); key(`g${k}`, 'count', 0, 0); ramp(`g${k}`, 'count', t37('and') + .3 + k * .12, .5, 0, 1, 'eout'); ramp(`g${k}`, 'count', t37('hundred') + k * .15, .6, 1, 3, 'linear'); ramp(`g${k}`, 'busy', t37('running'), .5, 0, 1); });
  label('l-100', '100 GPUs · 24/7', B.W(-80, -330), t37('twenty-four'), { px: 28, face: 'strong', along: 'stand', y: 0 });
  // "You would be bankrupt by Thursday": only a flash
  label('l-broke', '$$$', B.W(-80, -250), t37('bankrupt'), { px: 34, face: 'strong', along: 'stand', y: 0, color: P_.coralDeep }); unlabel('l-broke', t37('you', 2) + .1, .3);
  // "automatically heal crashed containers": two crossed containers turn healthy
  CB.forEach((c, k) => { cont(`h${k}`, c); grow(`h${k}`, t37('need') + k * .1, { sc: .6 }); if (k < 2) { key(`h${k}`, 'hot', 0, 1); coin(`hx${k}`, 'fail', [c[0] + 70, c[1] + 70], t37('need') + .1); to(`h${k}`, 'hot', t37('heal') + k * .2, 0, .5); key(`hx${k}`, 'in', t37('heal') + k * .2, 1); key(`hx${k}`, 'in', t37('heal') + k * .2 + .3, 0); coin(`hk${k}`, 'ok', [c[0] + 70, c[1] + 70], t37('heal') + k * .2 + .3); } });
  label('l-heal', 'self-healing', B.W(-160, 330), t37('heal'), { px: PX, color: P_.tealDeep });
  // "spin up dozens of extra API and GPU workers when the queue spikes": more stand up; "shut them back down at six AM"
  const EX = [[-470, -260], [-280, -250], [-90, -240]].map(([u, v]) => B.W(u, v));
  EX.forEach((c, k) => { put(`e${k}`, 'gpu', 'Extra GPU workers, spun up.', c, { n: 2 }); key(`e${k}`, 'count', 0, 0); ramp(`e${k}`, 'count', t37('spin') + k * .2, .6, 0, 2, 'linear'); ramp(`e${k}`, 'busy', t37('queue'), .3, 0, 1); key(`e${k}`, 'count', t37('shut') + k * .1, 2); key(`e${k}`, 'count', t37('down') + .4 + k * .1, 0, 'ein'); });
  label('l-6am', '6 AM', B.W(-280, -330), t37('six'), { px: 28, face: 'strong', along: 'stand', y: 0 });
  unlabel('l-100', t37('spin'), .3);
  ROW.forEach((_, k) => { if (k > 1) { key(`g${k}`, 'count', t37('shut') + k * .1, 3); key(`g${k}`, 'count', t37('down') + .4 + k * .1, 0, 'ein'); } });
  // "That is Container Orchestration … Kubernetes, running on a Cloud Provider like AWS, Google Cloud, or Azure"
  label('l-orch', 'Container Orchestration', B.W(330, 330), t37('orchestration'), { px: 26, face: 'strong' });
  put('tw', 'k8s', 'Kubernetes: a porcelain tower with a ship\'s wheel on its top.', TW, { size: 150 }, { a: 0 }); drop('tw', t37('kubernetes') - .3, { h: 260 });
  logo('lg-k8s', 'logo-kubernetes', 'Kubernetes', B.W(150, 60), t37('kubernetes'), t38('if'), { size: 62 });
  [['amazon-web-services-logo', 'AWS', 'aws'], ['logo-googlecloud', 'Google Cloud', 'google'], ['logo-azure', 'Azure', 'azure']].forEach(([a, n, w], k) => logo(`lg37-${k}`, a, n, B.W(450 + k * 0, -60 + k * 75), t37(w) - .05, t38('if'), { size: 56 }));
  // the tower alone at the end: the rest sinks
  ROW.forEach((_, k) => { if (k <= 1) { key(`g${k}`, 'count', t37('kubernetes') - .3, 3); key(`g${k}`, 'count', t37('kubernetes') + .2, 0, 'ein'); } });
  CB.forEach((_, k) => gone(`h${k}`, t37('kubernetes') - .2 + k * .05)); for (const id of ['hk0', 'hk1']) { key(id, 'in', t37('kubernetes') - .2, 1); key(id, 'in', t37('kubernetes'), 0); } unlabel('l-heal', t37('kubernetes') - .2); unlabel('l-6am', t37('kubernetes') - .3);

  // ═════════ scene 38 · the port captain (station captain) ═════════
  const C = at('captain'), TRAY = C.W(60, 40), BOOK = C.W(-470, 40);
  const VC = fit(C.st, [...box(TRAY, 300, 220, 300), ...box(BOOK, 110, 140, 10), ...ends('rentable hardware', C.W(60, 330), PX), ...ends('port captain', C.W(140, -330), 26, 'stand', 0), C.W(-470, -230), ...ends('$ / second', C.W(420, -270), 24, 'stand', 0)], { pad: .05 }).orbit;
  go(t38('if') - .05, t38('if') + .95, VC); hold(t38('if') + .95, t39('quick') - .05, VC, .96);
  // the cloud tray (its own blocks off: the pieces on it are the story's)
  put('cloud', 'cloud', 'The cloud: a thick porcelain tray, CLOUD on its sides.', TRAY, { text: 'CLOUD', w: 560, d: 400 }, { a: 0 }); key('cloud', 'fill', 0, 0); grow('cloud', t38('if'));
  put('tw2', 'k8s', 'Kubernetes: the tower with the ship\'s wheel.', C.W(140, -80), { size: 150 }, { a: 0, y: 60 }); drop('tw2', t38('if') + .2, { y: 60, h: 200 });
  // "If Docker is the shipping container": a container on the tray; "the Cloud Provider is the ocean of rentable hardware"
  cont('d0', C.W(-110, 60), { y: 60, sc: .7 }); drop('d0', t38('container') - .3, { y: 60, h: 160 });
  label('l-rent', 'rentable hardware', C.W(60, 330), t38('rentable'), { px: PX, face: 'strong' });
  // "CPUs, GPUs, storage, and networking": four pieces stand up on the tray, named one at a time
  [['cpu', 'block', { w: 70, h: 40, d: 70, top: 'CPU', face: 'strong' }, [-60, 160], 'cpus'], ['gpuT', 'gpu', { n: 1 }, [80, 160], 'gpus'], ['stor', 'bucket', {}, [210, 120], 'storage'], ['net', 'cdn', { r: 50 }, [260, 10], 'networking']].forEach(([id, type, params, [u, v], w]) => {
    put(id, type, `Rentable ${w}.`, C.W(u, v), params, { a: 0, y: 60, sc: type === 'bucket' ? .6 : 1, ...(type === 'bucket' && { rot: Math.PI / 4 }) }); if (type === 'gpu') { key(id, 'count', 0, 1); } grow(id, t38(w) - .05, { sc: type === 'bucket' ? .6 : 1 });
    label(`l-${id}`, w === 'cpus' ? 'CPU' : w === 'gpus' ? 'GPU' : w.toUpperCase(), [C.W(u, v)[0], C.W(u, v)[1]], t38(w), { px: 20, along: 'stand', y: 200, color: P_.tealDeep }); unlabel(`l-${id}`, t38('kubernetes') + .3);
  });
  label('l-sec', '$ / second', C.W(420, -270), t38('second'), { px: 24, face: 'strong', along: 'stand', y: 0, color: P_.tealDeep }); unlabel('l-sec', t38('kubernetes'));
  // "Kubernetes is the automated port captain": the wheel turns, it lights; port captain
  run('tw2', 'spin', t38('kubernetes'), END, .25); ramp('tw2', 'glow', t38('automated'), .4, 0, 1);
  label('l-cap', 'port captain', C.W(140, -330), t38('captain'), { px: 26, face: 'strong', along: 'stand', y: 120 });
  // "You hand Kubernetes a rulebook": a card at the left, its rules typed as they are read; the tray follows each rule
  put('book', 'block', 'The rulebook: a porcelain card.', BOOK, { w: 220, h: 8, d: 280, top: 'RULEBOOK', face: 'strong', px: 22 }, { a: 0, rot: -.08 }); grow('book', t38('rulebook') - .2);
  label('r1', 'min 4 API', C.W(-470, -70), t38('keep'), { px: 20, along: 'stand', y: 60, align: 'left' });
  label('r2', 'CPU > 70%: more', C.W(-470, -70), t38('if', 1), { px: 20, along: 'stand', y: 20, align: 'left' });
  label('r3', 'queue > 500: GPUs', C.W(-470, -70), t38('if', 2), { px: 20, along: 'stand', y: -20, align: 'left' });
  // rule 1: four API containers stand; rule 2: two more; rule 3: GPU nodes come, then go when the queue empties
  const SLOTS = [[-180, -40], [-120, -10], [-60, 20], [0, 50], [-240, -70], [60, 80]].map(([u, v]) => C.W(u, v));
  SLOTS.forEach((c, k) => { cont(`a${k}`, c, { y: 60, sc: .5 }); drop(`a${k}`, k < 4 ? t38('four') + k * .2 : t38('spin') + (k - 4) * .25, { y: 60, h: 140 }); });
  ['gx0', 'gx1'].forEach((id, k) => { put(id, 'gpu', 'An extra GPU node, rented.', C.W(320 + k * 60, 160 - k * 30), { n: 1 }, { y: 60 }); key(id, 'count', 0, 0); ramp(id, 'count', t38('rent') + k * .2, .5, 0, 1, 'eout'); key(id, 'count', t38('terminate') + k * .1, 1); key(id, 'count', t38('empties'), 0, 'ein'); });
  // hold the rules on the screen to the end of the scene
  status('hud-auto', 'AUTO-SCALING', t38('spin'), t39('quick') + .6, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 39 · you may not need it (station managed) ═════════
  const D = at('managed'), TW4 = D.W(-300, -20), MG = D.W(260, 60);
  const VD = fit(D.st, [...box(TW4, 90, 90, 260), ...box(MG, 190, 120, 40), ...ends('raw Kubernetes', D.W(-300, 170), PX), ...ends('managed', D.W(260, 230), PX), D.W(-520, -250), D.W(-520, 250), D.W(480, -150)], { pad: .05 }).orbit;
  go(t39('quick') - .05, t39('quick') + .95, VD); hold(t39('quick') + .95, END - .9, VD, .96);
  put('tw4', 'k8s', 'Kubernetes: the tower.', TW4, { size: 150 }, { a: 0 }); grow('tw4', t39('quick'));
  label('l-raw', 'raw Kubernetes', D.W(-300, 170), t39('raw'), { px: PX });
  // "resume-driven development ruins a lot of weekends: most small teams …": the phrase; a small team by the tower
  label('l-resume', 'resume-driven development', D.W(0, -300), t39('resume-driven'), { px: 32, face: 'strong', along: 'stand', y: 0, color: P_.ink }); unlabel('l-resume', t39('managed'), .4);
  put('team', 'crowd', 'A small team: three little ink figures.', D.W(-60, 120), { kind: 'people', n: 3, rx: 40, rz: 40, seed: 121, scale: 3 }); key('team', 'count', 0, 0); ramp('team', 'count', t39('small') - .1, .4, 0, 1, 'eout'); key('team', 'count', t39('managed'), 1); key('team', 'count', t39('managed') + .35, 0, 'ein');
  put('team-q', 'status', 'A small mustard warning: do they need it?', D.W(30, 60), { kind: 'warn' }); key('team-q', 'in', 0, 0); ramp('team-q', 'in', t39('need'), .3, 0, 1, 'eout'); key('team-q', 'in', t39('managed'), 1); key('team-q', 'in', t39('managed') + .3, 0);
  // "Managed services like Cloud Run, E-C-S, or Railway give you auto-scaling containers": a tray of three
  put('mtray', 'block', 'A small porcelain tray: managed services.', MG, { w: 320, h: 14, d: 180, r: 22 }, { a: 0 }); grow('mtray', t39('managed') - .2);
  label('l-mg', 'managed', D.W(260, 230), t39('managed'), { px: PX, face: 'strong' });
  [['logo-googlecloud', 'Cloud Run', 'cloud'], ['amazon-web-services-logo', 'ECS', 'e-c-s'], ['logo-railway', 'Railway', 'railway']].forEach(([a, n, w], k) => { logo(`lg39-${k}`, a, n, D.W(170 + k * 90, 40 + k * 5), t39(w) - .05, null, { size: 60 }); X.I.find(q => q.id === `lg39-${k}`).at.y = 14; });
  ['m0', 'm1'].forEach((id, k) => { cont(id, D.W(180 + k * 120, -90 + k * 20), { sc: .45 }); key(id, 'at.sc', 0, .001); for (let r = 0; r < 4; r++) { const t = t39('auto-scaling') + r * .9 + k * .2; show(id, t39('auto-scaling')); key(id, 'at.sc', t, r % 2 ? .45 : .001); key(id, 'at.sc', t + .4, r % 2 ? .001 : .45, 'eio'); } key(id, 'at.sc', t39('auto-scaling') + 4, .45); });
  label('l-auto', 'auto-scaling', D.W(300, -200), t39('auto-scaling'), { px: PX, color: P_.tealDeep });
  // "Kubernetes shines when you are juggling dozens of services, custom GPU workloads, and massive traffic swings"
  ramp('tw4', 'glow', t39('shines'), .4, 0, 1); run('tw4', 'spin', t39('shines'), END, .35);
  const RING = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2; return [TW4[0] + Math.cos(a) * 230, TW4[1] + Math.sin(a) * 230]; });
  RING.forEach((c, k) => { cont(`s${k}`, c, { sc: .4, rot: k }); grow(`s${k}`, t39('dozens') + k * .08, { sc: .4 }); });
  ['w0', 'w1'].forEach((id, k) => { put(id, 'gpu', 'A custom GPU workload.', [TW4[0] - 120 + k * 240, TW4[1] - 260], { n: 1 }); key(id, 'count', 0, 0); ramp(id, 'count', t39('gpu') + k * .15, .5, 0, 1, 'eout'); });
  path('swing', 'Massive traffic swinging in.', D, [[-560, 200], [-460, 120], [-380, 60]], { beads: 7, head: 0 }); flowOn('swing', t39('massive'), END, 1.6, .5);
  status('hud-now', 'LIKE RIGHT NOW', t39('right'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  go(END - .9, END, iso(station('typo'), 0, 0, ENTRY_O));
  settle();
  return 'Kubernetes: 3:14 AM, a hundred GPUs, the port captain, the reality check (sheet 03, plan v2).';
}
