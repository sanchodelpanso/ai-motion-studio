// k8s@desk: scenes 36–39 (three-am, cant-leave-on, port-captain, reality-check), the Kubernetes chapter, on the desk
// as docker@desk left it. Plan: docs/ai-app-million-users/plans/36-39-k8s.md (reviews in renders/ai-app/reviews/k8s/).
//
//  · Scene 36: 3:14 AM, the laptops dark; a post to ten million followers, the stream a flood, TRAFFIC ×10; servers 2
//    and 4 out of memory; tickets heaped on the belt, 50,000 jobs; the phone spinning, WAIT 20 min, OVERLOAD.
//  · Scene 37: a hundred GPU servers on the back field and what they cost; heal (2 and 4 back), scale out (a second
//    tier of crated servers, a GPU cube on each worker), scale in at 6:00 AM; KUBERNETES lands behind the servers, the
//    CLOUD tray rises under the crates; AWS, Google Cloud, Azure.
//  · Scene 38: the rented hardware named; the rulebook, its four rules each shown once.
//  · Scene 39: REALITY CHECK: Cloud Run, ECS, Railway; when Kubernetes is worth it, ticked.
import { RZ } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE } from './pirates.mjs';
import { E, VDB } from './vector.mjs';
import { SRV, SW, LB, PHONE2 } from './scale.mjs';
import { LAP, LAPZ, BUILD, CAGE, CRATE } from './docker.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PENCIL = 'rgba(58,53,48,.8)', PAPER = '#fbfaf6';
/** the tray under the crates (its height lifts them), Kubernetes behind it, the back strip's card places */
export const TRAY = { x: 442, z: 78, h: 22 }, K8S = { x: 442, z: -215 }, STRIP = { x: [662, 836, 1010], z: -286 }, BOOK = { x: -230, z: -284 };

export function build(X) {
  const { T, node, key, S0 } = X, t36 = (w, n = 0) => T('three-am', w, n), t37 = (w, n = 0) => T('cant-leave-on', w, n), t38 = (w, n = 0) => T('port-captain', w, n), t39 = (w, n = 0) => T('reality-check', w, n);
  carryFrom(X, 'docker@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, hop, show, hide, card, L, clay, thud, say, unsay, hud, status, note0, has } = K;
  const END = X.L, e0 = X.end0.hud ?? {}, s37 = S0('cant-leave-on'), s38 = S0('port-captain'), s39 = S0('reality-check');
  note0([['SETUP', '', ' s'], ['TRAFFIC', '×', '', 10], ['WAIT', '', ' min', 5], ['API CPU', '', '%', 70], ['WAIT', '', ' s']], [['HEALTHY', null, 1], ['OVERLOAD', '#e0775f', '#a8503c'], ['HEALTHY', null, 1]], { users: e0.users ?? 250000, m1: e0.m1 ?? 40, m1k: 0, state: 0 });
  // the note's second row: which metric it shows and its value, changed in the order of the story (calls in time order)
  const M = { k: 0, v: e0.m1 ?? 40 };
  const metric = (t, k, v) => { key('hud', 'm1k', t - .02, M.k); key('hud', 'm1k', t, k); key('hud', 'm1', t - .02, M.v); key('hud', 'm1', t, v); M.k = k; M.v = v; };
  const mto = (t, v, dur = .7) => { key('hud', 'm1', t, M.v); key('hud', 'm1', t + dur, v, 'eio'); M.v = v; };
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };
  const P = new Map(), put = (id, x, y, z) => P.set(id, [x, y, z]);
  const arc = (id, t, x, y, z, dur = .5, h = 110) => { const [x0, y0, z0] = P.get(id); key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x, 'eio'); key(id, 'at.z', t, z0); key(id, 'at.z', t + dur, z, 'eio'); key(id, 'at.y', t, y0); key(id, 'at.y', t + dur / 2, Math.max(y0, y) + h, 'eout'); key(id, 'at.y', t + dur, y, 'ein'); put(id, x, y, z); return t + dur; };
  const printed = (id, text, x, z, t, o = {}) => note(id, `${text.replace(/\n/g, ' ')}, printed on the paper.`, text, x, z, t, { font: 'inter', px: o.px ?? 28, w: o.w ?? 300, dur: .4, ...(o.y && { y: o.y }) });
  const tick = (id, x, y, z, t, size = 54) => { node({ id, type: 'mark', about: 'A sage disc with a white tick.', at: { x, y, z }, params: { kind: 'tick', size } }); key(id, 'k', 0, 0); key(id, 'k', t, 0); key(id, 'k', t + .3, 1, 'eout'); };
  const cross = (id, cx, cz, r, t, o = {}) => { ink(`${id}-a`, 'A red marker cross.', [[cx - r, cz - r], [cx + r, cz + r]], t, .15, { col: RED, w: o.w ?? 6, head: 0, plain: 1, ...(o.y && { y: o.y }) }); ink(`${id}-b`, 'The cross\'s other stroke.', [[cx + r, cz - r], [cx - r, cz + r]], t + .12, .15, { col: RED, w: o.w ?? 6, head: 0, plain: 1, ...(o.y && { y: o.y }) }); };
  const uncross = (id, t) => { out(`${id}-a`, 'draw', t, t + .25); out(`${id}-b`, 'draw', t + .05, t + .3); };
  const tagC = (id, about, lines, x, z, t, w, d, o = {}) => card(id, about, { w, d, color: PAPER, ...(o.logo && { logo: o.logo, logoAt: o.logoAt ?? [.5, .38, .54] }), lines }, x, z, t - .15, { rot: o.rot ?? 0, ...(o.typed && { typed: o.typed }) });
  const logoCard = (id, logo, label, x, z, t, o = {}) => tagC(id, `${label}'s card: its logo and name.`, [L(label, o.px ?? 19, .83, { face: 'strong' })], x, z, t, o.w ?? 146, o.d ?? 106, { logo, rot: o.rot ?? 0 });

  // ── the camera, measured: the whole desk, with the back field and Kubernetes' height ──
  const FRONT = [...D.redis, ...D.pg, ...D.s3, ...D.cdn, ...box(E.x, E.z, 65, 75, 112), ...box(VDB.x, VDB.z, 84, 84, 134), ...D.names, [1100, 0, 620], [1480, 0, 620], [900, 0, 856], [980, 0, 856], [200, 0, 760], [1500, 0, 760]];
  const ROW = [...D.who, ...D.allowed, ...D.dial, ...box(442, 55, 150, 40, 215), ...D.belt, ...D.w1, ...D.w2, [1250, 0, -476], [1410, 0, -476]];
  const BACKF = [[-540, 0, -580], [300, 0, -612], [900, 0, -612], ...box(K8S.x, K8S.z, 88, 88, 345)];
  const TEAM = [...box(-250, LAPZ, 305, 64, 126), [-575, 0, 600], [-575, 0, 948], [285, 0, 948]];
  const V = { w: view([...box(PHONE2, 0, 90, 180, 9), [PHONE2 - 70, 0, 226], ...box(LB.x, LB.z, 75, 59, 114), ...ROW, ...FRONT, ...BACKF, ...TEAM, ...box(CAGE.x, CAGE.z, 125, 215, 290)], [], { pitch: 40 }) };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .99) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  cam(.4, X.valueAt('camera', 'orbit', 0)); cam(2.4, V.w.o, 'eio'); cam(END, drift(V.w.o, .985));

  // ── times that steer the stream ──
  const tFlood = t36('traffic'), tOom2 = t36('memory'), tOom4 = t36('crash'), tHeal = t37('heal'), tCool = t37('cools'), tTray = t37('cloud') - .3, tR1 = t38('least'), tR1ok = t38('alive') + .1;
  // the stream of requests: calm, a flood from "traffic" to "cools off", calm again. Until the tray is there each bead
  // takes its pencil lane; after it each hops from the gate into its server from above
  const beadN = (id, about, o = {}) => node({ id, type: 'bead', about, at: { x: -160, y: 0, z: RZ, a: 0, sc: .001 }, params: { r: o.r ?? 13, color: o.col ?? TEAL, ...(o.band !== 0 && { band: BAND }) } });
  const LANE = (i) => [[262, RZ + 4], [286, 150], [SRV[i], 152], [SRV[i], 98]], HEAD = [[PHONE2 + 100, RZ], [LB.x, RZ], [GATE.who, RZ], [GATE.allowed, RZ]];
  const lap = (id, t, i, dur, dealt) => { const pts = dealt ? [...HEAD, [262, RZ]] : [...HEAD, ...LANE(i)], run = dealt ? dur * .8 : dur;
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.y', t, 0);
    const len = pts.slice(1).map((q, k) => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key(id, 'at.x', t, pts[0][0]); key(id, 'at.z', t, pts[0][1]);
    pts.slice(1).forEach((q, k) => { acc += len[k]; key(id, 'at.x', t + run * acc / tot, q[0]); key(id, 'at.z', t + run * acc / tot, q[1]); });
    if (dealt) { const a = t + run, b = t + dur; key(id, 'at.y', a, 0); key(id, 'at.y', (a + b) / 2, 150, 'eout'); key(id, 'at.y', b, 112, 'ein'); key(id, 'at.x', b, SRV[i], 'eio'); key(id, 'at.z', b, RZ); }
    key(id, 'at.a', t + dur, 1); key(id, 'at.a', t + dur + .01, 0); };
  { const NB = 44; let n = 0; for (let i = 0; i < NB; i++) { const id = `rq-${i}`; beadN(id, 'A request through the load balancer to one of the servers.'); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); }
    for (let t = .3; t < END - 2.5; t += (t > tFlood && t < tCool ? .075 : .42)) { const live = [0, 1, 2, 3].filter(i => !((i === 1 && t > tOom2 - 2 && t < tHeal - 1.4) || (i === 3 && t > tOom4 - 2 && t < tHeal - 1.1) || (i === 2 && t > tR1 - 2 && t < tR1ok - 1.4)));
      lap(`rq-${n % NB}`, +t.toFixed(3), live[n % live.length], 2.3, t + 2.3 > tTray + .5); n++; } }

  // ═════════ scene 36 · 3:14 AM ═════════
  const tAsleep = t36('fast'), tPosts = t36('posts'), tTen = t36('ten'), tPile = t36('fifty'), tUsers = t36('users'), tWait = t36('twenty');
  // scene 32's line and its two words are rubbed out (the roadmap squares stay); the last chapter's tick too
  out('the-line', 'draw', .15, .7); out('n-traffic', 'typed', .1, .5); out('n-people', 'typed', .2, .6); if (has('ok-srv2')) out('ok-srv2', 'k', .2, .5); if (has('tag-w')) gone('tag-w', .3); if (has('ok-w')) out('ok-w', 'k', .25, .5);
  if (has('nm-gpu2')) { key('nm-gpu2', 'at.z', .3, X.valueAt('nm-gpu2', 'at.z', 0) ?? -412); key('nm-gpu2', 'at.z', 1.0, -456, 'eio'); }
  tagC('clock', 'A paper tag behind the load balancer: 3:14 AM.', [L('3:14 AM', 40, .56, { face: 'strong' })], -440, -258, t36('three-fourteen') + .25, 226, 90, { rot: -.02 });
  // asleep: the three laptops' screens go dark
  LAP.forEach((x, i) => { const id = `lap-${i + 1}`, n = X.I.find(q => q.id === id); n.params = { ...n.params, dimCol: '#29292c' }; key(id, 'dim', 0, 0); key(id, 'dim', tAsleep + i * .22, 0); key(id, 'dim', tAsleep + .3 + i * .22, 1, 'eio'); });
  // one post
  hop('phone', tPosts - .1, 10); tagC('post', 'A paper tag behind the phone: 10,000,000 followers.', [L('10,000,000', 38, .36, { face: 'strong' }), L('followers', 27, .75)], -20, -262, tTen, 310, 116, { rot: .015 });
  // the flood
  metric(tFlood - .2, 1, 1); mto(tFlood, 10, t36('tenfold') + .5 - tFlood); hud('users', [[tFlood, 600000, 1.6]]);
  // two containers out of memory
  for (const [i, t] of [[1, tOom2], [3, tOom4]]) { for (const id of [`srv-${i + 1}`, `crate-${i + 1}`]) { const n = X.I.find(q => q.id === id); n.params = { ...n.params, dimCol: '#4a4540' }; key(id, 'dim', 0, 0); key(id, 'dim', t, 0); key(id, 'dim', t + .3, 1); } cross(`oom-${i + 1}`, SRV[i], RZ, 27, t + .1, { y: 85, w: 9 }); }
  tagC('oom', 'A paper tag behind the servers: out of memory.', [L('out of memory', 32, .56, { face: 'strong', col: RED })], 442, -162, tOom2 + .2, 320, 82);
  // 50,000 jobs pile up on the belt
  const BY = 51.5, TK = Array.from({ length: 14 }, (_, i) => { const lay = i < 8 ? 0 : 1, k = lay ? i - 8 : i, n = lay ? 6 : 8; return [885 - 190 + (k + .5 + (lay ? .0 : 0)) * 380 / n + (i % 3 - 1) * 6, BY + lay * 12.5, RZ + (i % 2 ? 14 : -12), ((i * 37) % 11 - 5) * .05]; });
  TK.forEach(([x, y, z, rot], i) => node({ id: `tk-${i}`, type: 'ticket', about: 'A job ticket waiting on the belt.', at: { x, y: y + 200, z, rot, a: 0 }, params: { w: 92, d: 58 } }));
  const heap = (t0, span, n = 14) => { for (let i = 0; i < n; i++) { const id = `tk-${i}`, t = t0 + span * i / n, y = TK[i][1]; key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, 1); key(id, 'at.y', t - .01, y + 200); key(id, 'at.y', t + .25, y, 'ein'); key(id, 'at.y', t + .33, y + 4, 'eout'); key(id, 'at.y', t + .4, y, 'ein'); } };
  const drain = (t0, span, n = 14) => { for (let i = n - 1; i >= 0; i--) { const id = `tk-${i}`, t = t0 + span * (n - 1 - i) / n; key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .2, .01, 'ein'); key(id, 'at.a', t + .2, 1); key(id, 'at.a', t + .21, 0); } };
  heap(tPile - .3, 3.2);
  tagC('jobs', 'A paper counter behind the belt: how many jobs wait.', [L('{N} jobs', 34, .56, { face: 'strong' })], 885, -236, tPile - .1, 330, 84); key('jobs', 'n', 0, 0); key('jobs', 'n', tPile, 0); key('jobs', 'n', t36('queue') + .4, 50000, 'eout');
  // what the user feels
  const SPIN = 2; key('phone', 'ov', tUsers, X.valueAt('phone', 'ov', 0) ?? 0); key('phone', 'ov', tUsers + .01, SPIN - .99); key('phone', 'ov', tUsers + .3, SPIN);
  metric(tWait - .1, 2, 20); status(tWait, 1);

  // ═════════ scene 37 · you can't leave them on ═════════
  const tHundred = t37('hundred'), tBank = t37('bankrupt'), tNeed = t37('need'), tSpin = t37('spin'), tApi = t37('api'), tGpu = t37('gpu', 1), tShut = t37('shut'), tSix = t37('six'), tOrch = t37('container'), tK8s = t37('kubernetes'), tCloud = t37('cloud');
  gone('post', s37 + .2); for (const [id, d] of [['ai', 0], ['w2', .14], ['cage', .28]]) if (has(id)) hop(id, t37('catch') - .1 + d, 10); for (const [id, d] of [['ai', 0], ['w2', .14]]) if (has(id)) hop(id, t37('cannot') + d, 8);
  // a hundred GPU servers, on all day
  node({ id: 'farm', type: 'farm', about: 'A hundred small charcoal GPU cubes in rows on the back field, their chips lit: left running all day.', at: { x: 590, y: 0, z: -470 }, params: { cols: 10, rows: 5, tiers: 2, pitch: 58, s: 46 } });
  key('farm', 'n', 0, 0); key('farm', 'lit', 0, 0); key('farm', 'n', tHundred - .3, 0); key('farm', 'n', t37('running'), 1, 'linear'); key('farm', 'lit', t37('running'), 0); key('farm', 'lit', t37('day') + .2, 1, 'linear');
  tagC('farm-a', 'A paper tag by the field: 100 GPU servers, 24 hours a day.', [L('100 GPU servers · 24 h', 25, .56, { face: 'strong' })], -122, -258, t37('twenty-four'), 372, 82);
  tagC('farm-b', 'A paper tag: what they cost, in red.', [L('$7,200 a day', 36, .56, { face: 'strong', col: RED })], 246, -258, tBank - .3, 290, 82, { rot: .015 }); gone('oom', tBank - .8);
  { const t = tNeed - .3; key('farm', 'n', t, 1); key('farm', 'n', t + .6, 0, 'eio'); gone('farm-a', t + .1); gone('farm-b', t + .25); }
  node({ id: 'sq-k8s', type: 'plot', about: 'A thin pencil square behind the servers: the place of the thing that will do all this.', at: { x: K8S.x, y: 0, z: K8S.z }, params: { w: 196, d: 196, bare: 1 } }); show('sq-k8s', tNeed - .2); key('sq-k8s', 'draw', 0, 0); key('sq-k8s', 'draw', tNeed - .2, 0); key('sq-k8s', 'draw', tNeed + .4, 1, 'eio'); key('sq-k8s', 'solid', 0, 1);
  let KB = 0; const kb = (t, x, y, z, y0 = 0) => { const id = `kb-${KB++}`; node({ id, type: 'bead', about: 'A white bead from Kubernetes\' place: an order it gives by itself.', at: { x: K8S.x, y: y0, z: K8S.z, a: 0, sc: .001 }, params: { r: 15, color: '#f6f3ec' } });
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.x', t, K8S.x); key(id, 'at.x', t + .5, x, 'eio'); key(id, 'at.z', t, K8S.z); key(id, 'at.z', t + .5, z, 'eio'); key(id, 'at.y', t, y0); key(id, 'at.y', t + .25, Math.max(y0, y) + 110, 'eout'); key(id, 'at.y', t + .5, y, 'ein'); key(id, 'at.sc', t + .5, 1); key(id, 'at.sc', t + .6, .001, 'ein'); key(id, 'at.a', t + .6, 1); key(id, 'at.a', t + .61, 0); return t + .5; };
  // heal: 2 and 4 are whole again, and nobody touched them
  kb(tHeal - .5, SRV[1], 90, RZ); kb(tHeal - .2, SRV[3], 90, RZ);
  for (const [i, t] of [[1, tHeal], [3, tHeal + .3]]) { uncross(`oom-${i + 1}`, t); for (const id of [`srv-${i + 1}`, `crate-${i + 1}`]) { key(id, 'dim', t, 1); key(id, 'dim', t + .3, 0, 'eio'); hop(id, t + .1, 9); } }
  // scale out: a second tier of crated servers, a GPU cube on each worker
  const Y2 = 83, tier = (t0, base) => SRV.forEach((x, i) => { const t = t0 + i * .14; for (const id of [`s2-${i + 1}`, `c2-${i + 1}`]) { key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, 1); key(id, 'at.y', t - .01, base + 240); key(id, 'at.y', t + .28, base, 'ein'); key(id, 'at.y', t + .38, base + 6, 'eout'); key(id, 'at.y', t + .48, base, 'ein'); } hide(`srv-n-${i + 1}`, t + .2); });
  const untier = (t0, base) => SRV.forEach((x, i) => { const t = t0 + (3 - i) * .12; for (const id of [`s2-${i + 1}`, `c2-${i + 1}`]) { key(id, 'at.y', t, base); key(id, 'at.y', t + .35, base + 260, 'ein'); key(id, 'at.a', t + .35, 1); key(id, 'at.a', t + .36, 0); } key(`srv-n-${i + 1}`, 'at.a', t + .3, 0); key(`srv-n-${i + 1}`, 'at.a', t + .31, 1); });
  SRV.forEach((x, i) => { clay(`s2-${i + 1}`, `An extra API server on top of server ${i + 1}: one of a second tier.`, clayParams('ai-server-mini', SW), x, RZ, { a: 0, y: Y2 + 240 }); clay(`c2-${i + 1}`, 'Its crate.', clayParams('ai-crate', CRATE), x, RZ, { a: 0, y: Y2 + 240 }); });
  const GX = [['gx-1', 1330, 40], ['gx-2', 1345, 215]]; GX.forEach(([id, x, z]) => clay(id, 'An extra GPU cube on top of a worker: a rented node.', clayParams('ai-gpu', 118), x, z, { a: 0, y: 160 + 240 }));
  const rent = (t0) => GX.forEach(([id], i) => { const t = t0 + i * .2; key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.y', t - .01, 400); key(id, 'at.y', t + .28, 160, 'ein'); key(id, 'at.y', t + .38, 166, 'eout'); key(id, 'at.y', t + .48, 160, 'ein'); });
  const unrent = (t0) => GX.forEach(([id], i) => { const t = t0 + i * .15; key(id, 'at.y', t, 160); key(id, 'at.y', t + .35, 420, 'ein'); key(id, 'at.a', t + .35, 1); key(id, 'at.a', t + .36, 0); });
  kb(tApi - .8, 442, 100, RZ); tier(tApi - .3, Y2); kb(tGpu - .7, CAGE.x, 170, CAGE.z); rent(tGpu - .2);
  drain(tSpin + 1.6, 4.2); key('jobs', 'n', tSpin + 1.6, 50000); key('jobs', 'n', tSix + .6, 0, 'eio');
  // scale in at 6:00 AM
  gone('clock', tSix - .5); tagC('clock6', 'The clock tag, rewritten: 6:00 AM.', [L('6:00 AM', 40, .56, { face: 'strong' })], -440, -258, tSix - .15, 226, 90, { rot: -.02 });
  LAP.forEach((x, i) => { key(`lap-${i + 1}`, 'dim', tSix + .2 + i * .15, 1); key(`lap-${i + 1}`, 'dim', tSix + .5 + i * .15, 0, 'eio'); });
  kb(tShut - .4, 442, 180, RZ); untier(tShut + .1, Y2); unrent(tShut + .5); gone('jobs', tSix + .9);
  mto(tShut + .2, 3, 1.0); metric(tSix + .55, 4, 30); status(tSix + .6, 2);
  key('phone', 'ov', tSix + .3, SPIN); key('phone', 'ov', tSix + .5, SPIN - .99); key('phone', 'ov', tSix + .51, 0);
  // container orchestration: Kubernetes, on a cloud
  gone('clock6', tOrch - .5); say('orch', 'container orchestration', -230, -262, tOrch - .2, null, null, { px: 48, w: 660 });
  clay('k8s', 'KUBERNETES: a white clay block with a cobalt octagonal cap and a ship\'s wheel standing on it.', { ...clayParams('ai-k8s'), dimCol: '#a9a7a1' }, K8S.x, K8S.z, { a: 0 }); thud('k8s', tK8s - .3, { h: 220, hop: 9 }); key('k8s', 'dim', 0, 0); key('k8s', 'glow', 0, 0);
  hide('sq-k8s', tK8s); printed('nm-k8s', 'KUBERNETES', 232, -226, tK8s + .3, { w: 280, px: 30 });
  card('rm-k8s', 'Kubernetes\' card in the second roadmap square: its logo.', { w: 134, d: 134, color: PAPER, logo: 'logo-kubernetes', logoAt: [.5, .42, .56], lines: [L('Kubernetes', 18, .84, { face: 'strong' })] }, -230, -462, tK8s + .5, { rot: -.02 });
  // the cloud: the tray rises under the four crates and lifts them; the pencil lanes go
  clay('tray', 'CLOUD: a warm concrete clay tray under the four crates, a lip in front of them.', { ...clayParams('ai-tray'), tintTo: '#c9c3b6' }, TRAY.x, TRAY.z, { a: 0 }); key('tray', 'tint', 0, 1); show('tray', tTray); key('tray', 'rise', 0, 0); key('tray', 'rise', tTray, 0); key('tray', 'rise', tTray + .45, 1, 'eout');
  SRV.forEach((x, i) => { for (const [id, y0] of [[`srv-${i + 1}`, 0], [`crate-${i + 1}`, 0], [`srv-n-${i + 1}`, 84]]) { key(id, 'at.y', tTray, y0); key(id, 'at.y', tTray + .45, y0 + TRAY.h, 'eout'); } out(`lane-${i + 1}`, 'draw', tTray - .3 + i * .05, tTray); });
  printed('nm-cloud', 'CLOUD', TRAY.x, TRAY.z + 62, tTray + .5, { px: 30, w: 220, y: TRAY.h + .7 });
  logoCard('cl-aws', 'amazon-web-services-logo', 'AWS', STRIP.x[0], STRIP.z, t37('aws'), { rot: -.02, w: 160, d: 116, px: 22 }); logoCard('cl-gcp', 'logo-googlecloud', 'Google Cloud', STRIP.x[1], STRIP.z, t37('google'), { w: 160, d: 116, px: 19 }); logoCard('cl-az', 'logo-azure', 'Azure', STRIP.x[2], STRIP.z, t37('azure'), { rot: .02, w: 160, d: 116, px: 22 });

  // ═════════ scene 38 · the port captain ═════════
  const BASE = TRAY.h, tDock = t38('shipping'), tOcean = t38('ocean'), tInstead = t38('instead'), tPort = t38('port'), tHand = t38('hand'), tBook = t38('rulebook'), tKeep = t38('keep'), tIf1 = t38('if', 1), tCpu = t38('seventy'), tMore = t38('spin'), tIf2 = t38('if', 2), tFive = t38('five'), tRent = t38('rent'), tTerm = t38('terminate'), tEmpty = t38('empties');
  unsay('orch', s38 - .2);
  // Docker is the container: the image and the crates answer
  key('image', 'at.y', tDock - .1, 0); key('image', 'at.y', tDock + .05, 14, 'eout'); key('image', 'at.y', tDock + .25, 0, 'ein'); if (has('image-lbl')) { const y = X.valueAt('image-lbl', 'at.y', 0) ?? 91.8; key('image-lbl', 'at.y', tDock - .1, y); key('image-lbl', 'at.y', tDock + .05, y + 14, 'eout'); key('image-lbl', 'at.y', tDock + .25, y, 'ein'); }
  SRV.forEach((x, i) => hop(`crate-${i + 1}`, tDock + .3 + i * .12, 8, BASE));
  // the cloud is rented hardware
  { const t = t38('cloud') - .1; key('tray', 'at.y', t, 0); key('tray', 'at.y', t + .14, 7, 'eout'); key('tray', 'at.y', t + .32, 0, 'ein'); }
  [['CPUs', t38('cpus')], ['GPUs', t38('gpus')], ['storage', t38('storage') + .15], ['network', t38('networking')]].forEach(([text, t], i) => tagC(`hw-${i}`, `A paper chip: ${text}, rented.`, [L(text, 27, .56, { face: 'strong' })], 616 + i * 156, -184, t, 142, 58, { rot: (i - 1.5) * .012 }));
  say('paid', 'paid by the second', BOOK.x, -270, t38('pay') - .3, null, null, { px: 48, w: 560, dur: .8 });
  { const t = tInstead + .1; [0, 1, 2, 3].forEach(i => gone(`hw-${i}`, t + i * .08)); ['cl-aws', 'cl-gcp', 'cl-az'].forEach((id, i) => gone(id, t + .4 + i * .1)); unsay('paid', t + 1.6); }
  // the port captain
  hop('k8s', tPort - .2, 12); say('captain', 'port captain', 770, -262, t38('automated') - .1, [628, -258], [546, -240], { bow: .2, px: 48, w: 400, lag: .5, dur: .6 }); unsay('captain', tBook - .2);
  // the laptops wake: the team hands over a rulebook
  const KT = 260;   // the height a bead leaves Kubernetes from, once the block stands there
  node({ id: 'rules', type: 'card', about: 'The rulebook: a paper card handed from the laptops to the free paper behind the load balancer, beside Kubernetes; four rules typed on it as they are spoken.', at: { x: LAP[1], y: 6, z: LAPZ + 140, rot: -.05, a: 0 }, params: { w: 590, d: 152, color: PAPER, lines: [L('1  at least 4 API containers', 27, .16, { face: 'strong', align: 'left', x: .05 }), L('2  CPU over 70%: more containers', 27, .39, { face: 'strong', align: 'left', x: .05 }), L('3  queue over 500: rent GPU nodes', 27, .62, { face: 'strong', align: 'left', x: .05 }), L('4  queue empty: terminate them', 27, .85, { face: 'strong', align: 'left', x: .05 })] } });
  put('rules', LAP[1], 6, LAPZ + 140); show('rules', tHand - .2); key('rules', 'at.sc', 0, .4); key('rules', 'at.sc', tHand - .2, .4); key('rules', 'at.sc', tHand, 1, 'eout'); arc('rules', tHand + .1, BOOK.x, 0.6, BOOK.z, .9, 260); key('rules', 'at.rot', tHand + .1, -.05); key('rules', 'at.rot', tHand + 1.0, .008, 'eio');
  key('rules', 'typed', 0, 0); for (const [a, b, v0, v1] of [[tKeep - .2, t38('four') + .4, 0, .25], [tIf1, t38('seventy') + .3, .25, .5], [tIf2, t38('tickets'), .5, .75], [tTerm - .5, tTerm + .5, .75, 1]]) { key('rules', 'typed', a, v0); key('rules', 'typed', b, v1, 'linear'); }
  // rule 1: a crashed container is replaced at once
  { for (const id of ['srv-3', 'crate-3']) { const n = X.I.find(q => q.id === id); n.params = { ...n.params, dimCol: '#4a4540' }; key(id, 'dim', 0, 0); key(id, 'dim', tR1, 0); key(id, 'dim', tR1 + .25, 1); key(id, 'dim', tR1ok, 1); key(id, 'dim', tR1ok + .3, 0, 'eio'); hop(id, tR1ok + .1, 9, BASE); }
    cross('r1', SRV[2], RZ, 27, tR1 + .1, { y: 85 + BASE, w: 9 }); kb(tR1ok - .5, SRV[2], 100 + BASE, RZ, KT); uncross('r1', tR1ok); }
  // rule 2: CPU over 70%: a second tier
  metric(tIf1 + .1, 3, 52); mto(tCpu - .5, 78, .7); kb(tMore - .6, 442, 190 + BASE, RZ, KT); tier(tMore - .1, Y2 + BASE); mto(tMore + .9, 46, .7);
  // rule 3: the queue passes 500: GPU nodes rented; rule 4: the queue empty: they go
  heap(t38('queue') - .2, 1.8, 10);
  tagC('jobs2', 'A paper counter behind the belt: tickets waiting.', [L('{N} tickets', 34, .56, { face: 'strong' })], 885, -232, t38('queue') - .1, 330, 84); key('jobs2', 'n', 0, 0); key('jobs2', 'n', t38('queue'), 0); key('jobs2', 'n', t38('tickets') + .3, 620, 'eout');
  kb(tRent - .6, CAGE.x, 170, CAGE.z, KT); rent(tRent - .1);
  drain(tTerm - .8, 1.1, 10); key('jobs2', 'n', tTerm - .8, 620); key('jobs2', 'n', tTerm + .3, 0, 'eio'); kb(tTerm + .1, CAGE.x, 330, CAGE.z, KT); unrent(tTerm + .6); gone('jobs2', s39 + .2);

  // ═════════ scene 39 · reality check ═════════
  const tReal = t39('reality'), tSmall = t39('small'), tRaw = t39('raw'), tAuto = t39('auto-scaling'), tShines = t39('shines'), tSvc = t39('services', 1), tWork = t39('workloads'), tSwing = t39('swings'), tRight = t39('right');
  gone('rules', s39); untier(s39 + .25, Y2 + BASE);
  tagC('real', 'A paper card behind the load balancer: REALITY CHECK, and under it who may not need Kubernetes.', [L('REALITY CHECK', 38, .3, { face: 'strong' }), L('small team? you may not need it', 28, .72)], BOOK.x, BOOK.z, tReal - .1, 560, 150, { rot: -.012, typed: .5 }); key('real', 'typed', tReal + .5, .45); key('real', 'typed', tSmall - .2, .45); key('real', 'typed', tSmall + 1.0, 1, 'linear');
  logoCard('mg-run', 'logo-googlecloud', 'Cloud Run', STRIP.x[0], STRIP.z, t39('cloud'), { w: 160, d: 116, px: 21, rot: -.02 }); logoCard('mg-ecs', 'amazon-web-services-logo', 'ECS', STRIP.x[1], STRIP.z, t39('e-c-s'), { w: 160, d: 116, px: 22 }); logoCard('mg-rail', 'logo-railway', 'Railway', STRIP.x[2], STRIP.z, t39('railway') + .25, { w: 160, d: 116, px: 22, rot: .02 });
  say('less', 'auto-scaling, less headache', 820, -172, tAuto - .1, null, null, { px: 38, w: 620 });
  { const t = t39('kubernetes', 2) - .3; ['mg-run', 'mg-ecs', 'mg-rail'].forEach((id, i) => gone(id, t + i * .08)); gone('real', t + .3); unsay('less', t + .1); hop('k8s', t + .7, 12); }
  node({ id: 'shines', type: 'checks', about: 'A list written in ink on the back strip: when Kubernetes is worth it, three lines ticked as they are spoken.', at: { x: BOOK.x, y: 0, z: -292 }, params: { lines: ['dozens of services', 'custom GPU workloads', 'massive traffic swings'], px: 32, w: 520, stand: 0 } });
  key('shines', 'n', 0, 0); key('shines', 't', 0, 0); key('shines', 'n', tShines - .3, 0); key('shines', 'n', t39('dozens'), 3, 'linear');
  [[tSvc, 1], [tWork, 2], [tSwing, 3]].forEach(([t, v]) => { key('shines', 't', t, v - 1); key('shines', 't', t + .35, v, 'eout'); });
  hop('k8s', tRight - .15, 14); SRV.forEach((x, i) => hop(`crate-${i + 1}`, tRight + .05 + i * .1, 7, BASE));

  holdNote(X, 'hud', 0, END);
  return 'k8s@desk (scripts/ai-app/k8s.mjs): scenes 36–39: 3:14 AM, the laptops dark, 10,000,000 followers, the stream a flood and TRAFFIC ×10, servers 2 and 4 out of memory, tickets heaped on the belt and 50,000 jobs, the phone spinning, WAIT 20 min, OVERLOAD; a hundred GPU servers and $7,200 a day; heal, a second tier of crated servers and a GPU cube on each worker, 6:00 AM and all of it gone again; container orchestration: KUBERNETES behind the servers, its logo in the second roadmap square, the CLOUD tray rising under the crates, AWS / Google Cloud / Azure; the rented hardware; the rulebook from the laptops, its four rules each shown once; REALITY CHECK with Cloud Run, ECS, Railway; when Kubernetes is worth it, ticked.';
}
