// Scene 19, pull-back (ref sheet 6, panel 3; sheet 9, panels 3 and 4): the hero rig, pulling back a step at a time, the
// thing just named in the middle. The round rider's phone: 714 · 3 MIN, the card held, 714 turning round. Back: the
// five stations in a row. A container closes round each one (Docker). The ride code's container multiplies: 8, then
// 96 (Kubernetes), as the rain begins. Two buildings (AWS · GCP · Azure), a window of one burning for a moment. A belt
// brings a new version in under a tick, into 5 of the 96 places: 5% (GitHub Actions). Last, lines from every piece
// to one wall of traces (Prometheus · Grafana), and one of them goes red.
import { kit, fit, stood } from './stage.mjs';

const rad = d => d * Math.PI / 180;
export function build(X) {
  const K = kit(X), { T, key, L } = X, FACE = rad(40), Q = Math.PI / 2;
  const PH = [-4300, 250], PAY = [-3870, -20], ROW = [-2900, -2380, -1860, -1340, -820], YARD = [-1860, 1000], YS = 1.5, B1 = [150, 0], B2 = [1150, -200], BS = 2.6, BZ = 1000, WALL = [-3450, 650], WS = 3, WH = 1040, WZ = 1260;
  const pA = [[PH[0] - 260, 0, PH[1] + 260], [PH[0] - 200, 460, PH[1] + 160], [PH[0], 460, PH[1] - 160], [PAY[0] + 150, 0, PAY[1] + 120], [-3950, 0, -700], [-3170, 0, -450], [-3200, 130, -180], [-3330, 0, -60]];
  const pC = [[-3060, 0, 330], [-660, 0, 330], [-3060, 290, -330], [-660, 290, -330], [-1860, 0, 620]];
  const pK = [[-3090, 0, 1300], [-630, 0, 1300], [-3060, 290, -330], [-660, 290, -330], [-1860, 0, 1680], [-3090, 400, 720]];
  const pCloud = [...pK, [1630, 830, -600], [1630, 0, 400], [2250, 0, 700]], pBelt = [...pCloud, [1700, 0, 1140], [700, 0, 1400]];
  const vA = fit('hero', pA, { pad: .07 }), vB = fit('hero', [...pA, [-620, 0, 320], [-620, 520, -320], [-2900, 420, -300]], { pad: .05 }), vC = fit('hero', pC, { pad: .08 }), vK = fit('hero', pK, { pad: .06 });
  const vCloud = fit('hero', pCloud, { pad: .05 }), vBelt = fit('hero', pBelt, { pad: .045 }), vWall = fit('hero', [...pBelt, [WALL[0], WH, WALL[1] - WZ], [WALL[0], WH, WALL[1] + WZ], [WALL[0], 0, WALL[1] + WZ]], { span: 3950 });   // a given span: the fit only centres (it does not settle on its own with the wall's far points)   // the wall's top edge, as the floor points it stands over in this view
  K.camera(vA, 'Rig 01, the hero 3/4 (50 mm), pulling back a step at a time: the phone; the five stations; their containers; the cluster; the buildings; the belt; the wall.');
  K.studio({ rain: true }); key('studio', 'rain', 0, 0);

  // ── 1.4 seconds after the tap: the card is held, the phone buzzes, 714 turns around ──
  K.put('ph', 'phone', { x: PH[0], z: PH[1], rot: FACE, sc: 2.6 }, { src: X.src('phone'), kind: 'round', id: '4821', car: '714', eta: '3 MIN' }, 'Rider 4821\'s phone: 714 · 3 MIN.');
  key('ph', 'press', 0, 0); key('ph', 'spin', 0, 0); key('ph', 'job', 0, 1); key('ph', 'job', T('phone') - .05, 1); key('ph', 'job', T('phone') + .15, 0, 'linear'); key('ph', 'card', 0, 0); key('ph', 'card', T('phone') + .1, 0); key('ph', 'card', T('phone') + .5, 1, 'linear');
  const bz = T('buzzes') - .12; key('ph', 'at.rot', 0, FACE); key('ph', 'at.rot', bz, FACE); [.07, -.07, .05, -.05, .03, 0].forEach((d, i) => key('ph', 'at.rot', bz + .07 * (i + 1), FACE + d, 'linear'));
  K.put('pay', 'slate', { x: PAY[0], z: PAY[1], rot: FACE, sc: 2.3 }, { src: X.src('tile'), on: 'front', w: 104, d: 104, y: 7, off: 7.4, icon: 'card', is: 52, iw: 1.5, icol: 'ink', text: '€18.50', px: 11.5, col: 'inkSoft', pad: 4, lead: 1.5 }, 'The fare, held on the card.');
  K.land('pay', T('card') - .25, { lift: 90, dur: .34 }); key('pay', 'mark', 0, 0); key('pay', 'mark', T('held') - .05, 0); key('pay', 'mark', T('held'), 1);
  K.put('car', 'taxi', { x: -3900, z: -650, rot: Q, sc: 1.5 }, { src: X.src('taxi'), text: '714', tone: .86 }, 'Car 714 turns round.'); key('car', 'lamp', 0, 1); key('car', 'lock', 0, 1); key('car', 'lock2', 0, 0);
  { const t0 = T('seven-fourteen') - .35, sp = 560, R = 200, C = [-3450, -450]; let t = t0; const at = (x, z, rot, e) => { key('car', 'at.x', t, x, e); key('car', 'at.z', t, z, e); key('car', 'at.rot', t, rot, e); };
    key('car', 'at.x', 0, -3900); key('car', 'at.z', 0, -650); key('car', 'at.rot', 0, Q); at(-3900, -650, Q); t += 450 / sp; at(C[0], -650, Q, 'ein');
    for (let i = 1; i <= 8; i++) { const f = rad(-90 + i * 22.5); t += Math.PI * R / 8 / sp; at(C[0] + R * Math.cos(f), C[1] + R * Math.sin(f), -f, 'linear'); }
    t += 380 / sp * 1.5; at(C[0] - 380, C[1] + R, -Q, 'eout'); }

  // ── now pull back: all of this has to run somewhere ──
  const tB = T('now') - .25;
  K.go(tB, T('because') + .5, vB);
  K.prop('door', 'door', { x: ROW[0], z: 0, sc: 1.15 }, { shadow: 'no', skin: '{"glass":"clear_glass"}', about: 'The door.' });
  K.prop('gate', 'gate', { x: ROW[1], z: 0, rot: Q, sc: .85 }, { about: 'The gate.' });
  K.put('code', 'server', { x: ROW[2], z: 0, sc: 1.15 }, { src: X.src('cube'), name: 'API_SERVER', sub: '/ RIDE CODE' }, 'The code.'); for (let i = 0; i < 4; i++) key('code', 'lamp' + i, 0, 0);
  K.prop('rack', 'rack', { x: ROW[3], z: 0, sc: 1.3 }, { about: 'The fast store.' });
  K.prop('pg', 'pgblock', { x: ROW[4], z: 0, rot: Q, sc: .8 }, { about: 'The final table.' });
  const ST = ['door', 'gate', 'code', 'rack', 'pg'];
  ST.forEach((id, i) => K.land(id, tB + .15 + i * .1, { lift: 160, dur: .4 }));

  // ── every box travels in a container, usually Docker ──
  const tC = T('every') - .5;
  for (const id of ['ph', 'pay', 'car']) K.leave(id, tC, .35);
  K.go(tC, tC + 1.2, vC);
  ['shield', 'key', 'code', 'bolt', 'db'].forEach((icon, i) => { const id = 'case' + i, t = T('travels') - .35 + i * .3;
    K.put(id, 'slate', { x: ROW[i], z: 0, rot: Q, sc: 3.2 }, { src: X.src('container'), w: 170, d: 70, y: 85.3, icon, is: 50, iw: 1.5, icol: 'inkSoft', text: '' }, 'Its container.');
    K.land(id, t, { lift: 380, dur: .42 }); K.leave(ST[i], t + .12, .22);
    const h = T('same') - .2 + i * .09; key(id, 'at.y', h, 0); key(id, 'at.y', h + .16, 46, 'eout'); key(id, 'at.y', h + .36, 0, 'ein'); });   // the same on any machine
  K.put('whale', 'slate', { x: -2200, y: 1, z: 530 }, { w: 260, d: 200, icon: 'whale', is: 180, iw: 1.5, icol: 'inkSoft', text: '' }, 'Docker.'); K.land('whale', T('docker') - .25, { lift: 0, dur: .3 });
  K.ink('dk', 'Docker', [-1760, 530], { px: 110, col: 'inkSoft' }); key('dk', 'in', 0, 0); key('dk', 'in', T('docker') - .05, 0); key('dk', 'in', T('docker') + .4, 1, 'linear');
  K.go(T('packed') - .2, T('machine') + .4, fit('hero', pC, { pad: .062 }), 'linear');

  // ── Kubernetes: eight copies of the ride code when the rain began, ninety-six a minute later ──
  const tK = T('one', 1) - .45;
  K.go(tK, tK + 1.25, vK); K.leave('whale', tK, .3); K.leave('dk', tK, .3);
  K.put('yard', 'cluster', { x: YARD[0], z: YARD[1] }, { src: X.src('container'), n: 96, cols: 8, rows: 4, sc: YS, pick: '67,76,85,70,89' }, 'The ride code\'s copies.');
  K.put('feed', 'route', { x: 0, z: 0 }, { pts: JSON.stringify([[ROW[2], 330], [ROW[2], 520], [ROW[2], 690]]), col: 'teal', lw: 7, dash: 0 }, 'Copies of the ride code.');
  key('feed', 'draw', 0, 0); key('feed', 'draw', T('copy') - .35, 0); key('feed', 'draw', T('copy') + .05, 1, 'linear'); key('feed', 'march', 0, 0);
  const steps = [[T('copy') - .05, 0], [T('copy') + .25, 1], [T('eight') - .35, 1], [T('copies') + .1, 8], [T('ninety-six') - .35, 8], [T('ninety-six') - .05, 16], [T('ninety-six') + .3, 32], [T('ninety-six') + .7, 64], [T('ninety-six') + 1.2, 96]];
  key('yard', 'count', 0, 0); for (const [t, v] of steps) key('yard', 'count', t, v, 'linear'); key('yard', 'fresh', 0, 0);
  K.ink('k8', 'Kubernetes', [-2450, 1500], { px: 120, col: 'inkSoft' }); key('k8', 'in', 0, 0); key('k8', 'in', T('kubernetes') - .05, 0); key('k8', 'in', T('kubernetes') + .5, 1, 'linear');
  K.ink('c8', '8', [-1700, 1500], { px: 150, align: 'left' }); key('c8', 'in', 0, 0); key('c8', 'in', T('eight') - .05, 0); key('c8', 'in', T('eight') + .1, 1, 'linear');
  K.ink('c96', '→ #', [-1478, 1500], { px: 150, align: 'left' }); key('c96', 'in', 0, 0); key('c96', 'in', T('ninety-six') - .4, 0); key('c96', 'in', T('ninety-six') - .1, 1, 'linear');
  key('c96', 'value', 0, 16); for (const [t, v] of [[T('ninety-six') + .28, 16], [T('ninety-six') + .3, 32], [T('ninety-six') + .68, 32], [T('ninety-six') + .7, 64], [T('ninety-six') + 1.18, 64], [T('ninety-six') + 1.2, 96]]) key('c96', 'value', t, v);
  key('studio', 'rain', T('rain') - .3, 0); key('studio', 'rain', T('began') + .4, .8, 'linear'); key('studio', 'rain', T('they'), .8); key('studio', 'rain', T('rented') + 1, .35, 'linear');

  // ── rented machines, in a cloud, in more than one building, because buildings burn ──
  const tCl = T('they') - .5;
  K.go(tCl, tCl + 1.25, vCloud);
  K.prop('b1', 'block', { x: B1[0], z: B1[1], sc: BS }, { about: 'A building of rented machines.' }); K.land('b1', T('rented') - .2, { lift: 320, dur: .45 });
  K.prop('b2', 'block', { x: B2[0], z: B2[1], sc: BS }, { about: 'A second building: the same again.' }); K.land('b2', T('more') - .15, { lift: 320, dur: .45 });
  K.ink('cl', 'AWS · GCP · Azure', [1530, 630], { px: 110, col: 'inkSoft' }); key('cl', 'in', 0, 0); key('cl', 'in', T('cloud') - .05, 0); key('cl', 'in', T('cloud') + .65, 1, 'linear');
  [-.0675, 0].forEach((u, i) => { const id = 'fire' + i; K.put(id, 'slate', { x: B1[0] + u * 1000 * BS, y: .155 * 1000 * BS, z: B1[1] + (.15 - .011) * 1000 * BS, ...stood(0, 90) }, { w: 92, d: 128, fill: 'crimsonGlow', emit: 1.5, text: '' }, 'A window burns for a moment.');
    K.hidden(id); const t = T('burn') - .12 + i * .1; key(id, 'at.a', t, 0); key(id, 'at.a', t + .14, 1); key(id, 'at.a', T('burn') + 1.25, 1); key(id, 'at.a', T('burn') + 1.7, 0, 'linear'); });

  // ── new versions come in on a belt: built, tested, let out a little at a time ──
  const tBe = T('new') - .5;
  K.go(tBe, tBe + 1.1, vBelt);
  K.prop('belt', 'qtray', { x: 600, z: BZ, sc: 1.8 }, { about: 'The belt.' }); K.land('belt', T('come') - .2, { lift: 110, dur: .36 });
  K.ink('gh', 'GitHub Actions', [800, BZ + 270], { px: 110, col: 'inkSoft' }); key('gh', 'in', 0, 0); key('gh', 'in', T('belt') - .05, 0); key('gh', 'in', T('belt') + .6, 1, 'linear');
  K.prop('nv', 'container', { x: 1550, y: 26, z: BZ, sc: 1.25 }, { skin: '{"ceramic":"teal"}', about: 'A new version.' }); K.land('nv', T('builds') - .15, { lift: 130, dur: .34 });
  const ride = T('each', 1) - .1, sp = 770, end = ride + (1550 + 380) / sp;
  key('nv', 'at.x', 0, 1550); key('nv', 'at.x', ride, 1550); key('nv', 'at.x', end, -380, 'linear'); K.leave('nv', end - .05, .25);
  const gx = 1550 - sp * (T('tests') - ride);
  K.put('tick', 'slate', { x: gx, z: BZ - 270, rot: FACE, sc: 2.4 }, { src: X.src('tick'), on: 'front', kind: 'check', w: 90, d: 108, y: 14, off: 5.6, text: '', emit: 1 }, 'Tested.'); K.land('tick', T('tests') - .15, { lift: 100, dur: .32 });
  [0, 1, 2, 3, 4].forEach(i => { const t = Math.max(end + .05, T('little') - .1) + i * .13; key('yard', 'fresh', t, i); key('yard', 'fresh', t + .01, i + 1); });
  K.ink('pc', '5%', [-420, BZ + 400], { px: 200, col: 'teal' }); key('pc', 'in', 0, 0); key('pc', 'in', T('little') - .05, 0); key('pc', 'in', T('little') + .25, 1, 'linear');

  // ── and all of it is watched ──
  const tW = T('and', 3) - .5;
  K.go(tW, tW + 1.2, vWall);
  K.leave('feed', tW, .3);
  K.put('wall', 'slate', { x: WALL[0], z: WALL[1], rot: Q, sc: WS }, { src: X.src('tracewall'), on: 'front', kind: 'traces', w: 820, d: 322, y: 182, off: 6.4, text: 'Prometheus · Grafana', px: 34, align: 'left', valign: 'top', pad: 20, col: 'ink' }, 'One wall of moving traces.');
  K.land('wall', T('all', 1) - .2, { lift: 320, dur: .45 }); key('wall', 'in', 0, 0); key('wall', 'in', T('watched') - .2, 0); key('wall', 'in', T('watched') + .6, 1, 'linear');
  // a line from every piece to the wall: each rises from its piece and runs level to the wall, one above another, none crossing
  // (a route stood up: its plane is x and height, at one depth)
  const WF = WALL[0] + 24, dense = (pts, step = 60) => pts.flatMap((q, i) => { if (!i) return [q]; const a = pts[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [Math.round(a[0] + (q[0] - a[0]) * (k + 1) / n), Math.round(a[1] + (q[1] - a[1]) * (k + 1) / n)]); });
  const air = (id, pts, zc, t, col = 'teal', lw = 6) => { K.put(id, 'route', { x: 0, y: 0, z: zc, rx: Q }, { pts: JSON.stringify(dense(pts.map(([x, h]) => [x, -h]))), col, lw, dash: 26, gap: 15, head: false }, 'What it reports.');
    key(id, 'draw', 0, 0); key(id, 'draw', t, 0); key(id, 'draw', t + .75, 1, 'linear'); key(id, 'march', 0, 0); key(id, 'march', t, 0); key(id, 'march', L, (L - t) * 80, 'linear'); };
  const rise = (i) => [[ROW[i], 284], [ROW[i], 440 + i * 48], [WF, 440 + i * 48]];
  ROW.forEach((x, i) => air('tr' + i, rise(i), -40, T('watched') - .3 + i * .07));
  air('try', [[YARD[0] - 900, 404], [YARD[0] - 900, 770], [WF, 770]], YARD[1], T('watched') + .1);
  air('trb', [[B1[0] - 110, 928], [B1[0] - 110, 975], [WF, 975]], -40, T('watched') + .18);
  air('bad', rise(3), -38, T('broke') - .25, 'crimson', 10);
  K.put('alert', 'slate', { x: WALL[0] + 50, y: 440 + 3 * 48, z: -420, ...stood(90, 90) }, { w: 460, d: 460, fill: 'crimson', round: 230, icon: 'bang', is: 330, iw: 3, icol: '#FFF6F2', emit: 1.25, text: '' }, 'Something broke: the wall knows first.');
  K.hidden('alert'); key('alert', 'at.a', T('broke') - .05, 0); key('alert', 'at.a', T('broke') + .12, 1);
  key('studio', 'rain', T('standing') - .4, .35); key('studio', 'rain', L - .2, .8, 'linear');
  return 'Scene 19 as the creator\'s references (sheet 6 panel 3, sheet 9 panels 3 and 4): the phone, the five stations, their containers, 8 → 96, the two buildings, the belt and its 5%, the wall of traces.';
}
