// cicd@desk: scenes 40–42 (the-typo, assembly-line, canary), the CI/CD chapter, on the desk as k8s@desk left it.
// Plan: docs/ai-app-million-users/plans/40-42-cicd.md (reviews in renders/ai-app/reviews/cicd/).
//
//  · Scene 40: a typo on a Friday at 4:55 PM: a prompt edited on laptop 2, its image rebuilt by hand (red), tests
//    skipped, pushed along the pencil path straight into production; all four containers broken at once; dark.
//  · Scene 41: the pipeline: a cobalt rail at the right of Kubernetes with a metal carriage; the hand path closed; a
//    change goes laptop → Git → carriage → tests → code quality → build image; a failing change stops at tests.
//  · Scene 42: the image handed to Kubernetes; one container first (sage), 5% of users, errors spike, rolled back; then
//    the same Friday again and nothing happens: a rolling deployment.
import { RZ } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE } from './pirates.mjs';
import { E, VDB } from './vector.mjs';
import { SRV, LB, PHONE2 } from './scale.mjs';
import { LAP, LAPZ, BUILD, CAGE } from './docker.mjs';
import { TRAY, K8S, BOOK } from './k8s.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PENCIL = 'rgba(58,53,48,.8)', PAPER = '#fbfaf6', SAGE = '#58ad84', CREAM = '#f7f1e3';
/** the pipeline's rail (its carriage rides at CARY), its stations right to left, Git's card in the team's corner */
export const RAIL = { x: 826, z: -222, x0: 1070, x1: 582, y: 17 }, STN = [{ x: 1000, name: 'tests', w: 164 }, { x: 826, name: 'quality', w: 166 }, { x: 652, name: 'build', w: 160 }], STZ = -161, CARW = 104, LOAD = 60, GIT = { x: 176, z: 770 };

export function build(X) {
  const { T, node, key, S0 } = X, t40 = (w, n = 0) => T('the-typo', w, n), t41 = (w, n = 0) => T('assembly-line', w, n), t42 = (w, n = 0) => T('canary', w, n);
  carryFrom(X, 'k8s@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, hop, show, hide, card, L, clay, thud, say, unsay, hud, status, note0, has, leave } = K;
  const END = X.L, e0 = X.end0.hud ?? {}, s41 = S0('assembly-line'), s42 = S0('canary'), BASE = TRAY.h, KT = 250;
  note0([['API CPU', '', '%', 70], ['ERRORS', '', '%', 1, 1]], [['HEALTHY', null, 1], ['DOWN', '#e0775f', '#a8503c'], ['HEALTHY', null, 1], ['DEGRADED', '#e0775f', '#a8503c']], { users: e0.users ?? 600000, m1: e0.m1 ?? 46, m1k: 0, state: 0 });
  const M = { k: 0, v: e0.m1 ?? 46 };
  const metric = (t, k, v) => { key('hud', 'm1k', t - .02, M.k); key('hud', 'm1k', t, k); key('hud', 'm1', t - .02, M.v); key('hud', 'm1', t, v); M.k = k; M.v = v; };
  const mto = (t, v, dur = .7) => { key('hud', 'm1', t, M.v); key('hud', 'm1', t + dur, v, 'eio'); M.v = v; };
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };
  const P = new Map(), put = (id, x, y, z) => P.set(id, [x, y, z]);
  const arc = (id, t, x, y, z, dur = .5, h = 110) => { const [x0, y0, z0] = P.get(id); key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x, 'eio'); key(id, 'at.z', t, z0); key(id, 'at.z', t + dur, z, 'eio'); key(id, 'at.y', t, y0); key(id, 'at.y', t + dur / 2, Math.max(y0, y) + h, 'eout'); key(id, 'at.y', t + dur, y, 'ein'); put(id, x, y, z); return t + dur; };
  const slideX = (id, t, x, dur) => { const [x0, y0, z0] = P.get(id); key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x, 'eio'); put(id, x, y0, z0); return t + dur; };
  const printed = (id, text, x, z, t, o = {}) => note(id, `${text.replace(/\n/g, ' ')}, printed on the paper.`, text, x, z, t, { font: 'inter', px: o.px ?? 24, w: o.w ?? 420, dur: .5 });
  const tick = (id, x, y, z, t, size = 50) => { node({ id, type: 'mark', about: 'A sage disc with a white tick: passed.', at: { x, y, z }, params: { kind: 'tick', size } }); key(id, 'k', 0, 0); key(id, 'k', t, 0); key(id, 'k', t + .3, 1, 'eout'); };
  const cross = (id, cx, cz, r, t, o = {}) => { ink(`${id}-a`, 'A marker cross.', [[cx - r, cz - r], [cx + r, cz + r]], t, .15, { col: o.col ?? RED, w: o.w ?? 6, head: 0, plain: 1, ...(o.y && { y: o.y }) }); ink(`${id}-b`, 'The cross\'s other stroke.', [[cx + r, cz - r], [cx - r, cz + r]], t + .12, .15, { col: o.col ?? RED, w: o.w ?? 6, head: 0, plain: 1, ...(o.y && { y: o.y }) }); };
  const uncross = (id, t) => { out(`${id}-a`, 'draw', t, t + .25); out(`${id}-b`, 'draw', t + .05, t + .3); };
  const tagC = (id, about, lines, x, z, t, w, d, o = {}) => card(id, about, { w, d, color: PAPER, ...(o.logo && { logo: o.logo, logoAt: o.logoAt ?? [.5, .38, .54] }), lines }, x, z, t - .15, { rot: o.rot ?? 0 });
  const logoCard = (id, logo, label, x, z, t, o = {}) => tagC(id, `${label}'s card: its logo and name.`, [L(label, o.px ?? 20, .83, { face: 'strong' })], x, z, t, o.w ?? 160, o.d ?? 116, { logo, rot: o.rot ?? 0 });
  let KB = 0; const kb = (t, x, y, z) => { const id = `kc-${KB++}`; node({ id, type: 'bead', about: 'A white bead from Kubernetes: an order it gives by itself.', at: { x: K8S.x, y: KT, z: K8S.z, a: 0, sc: .001 }, params: { r: 15, color: '#f6f3ec' } });
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.x', t, K8S.x); key(id, 'at.x', t + .5, x, 'eio'); key(id, 'at.z', t, K8S.z); key(id, 'at.z', t + .5, z, 'eio'); key(id, 'at.y', t, KT); key(id, 'at.y', t + .25, Math.max(KT, y) + 90, 'eout'); key(id, 'at.y', t + .5, y, 'ein'); key(id, 'at.sc', t + .5, 1); key(id, 'at.sc', t + .6, .001, 'ein'); key(id, 'at.a', t + .6, 1); key(id, 'at.a', t + .61, 0); hop('k8s', t - .25, 9); return t + .5; };
  const bump = (id, t, base = 0, h = 9) => hop(id, t, h, base);

  // ── the camera, measured: the whole desk as in the Kubernetes chapter ──
  const FRONT = [...D.redis, ...D.pg, ...D.s3, ...D.cdn, ...box(E.x, E.z, 65, 75, 112), ...box(VDB.x, VDB.z, 84, 84, 134), ...D.names, [1100, 0, 620], [1480, 0, 620], [900, 0, 856], [980, 0, 856], [200, 0, 760], [1500, 0, 760]];
  const ROW = [...D.who, ...D.allowed, ...D.dial, ...box(442, 55, 150, 40, 110), ...D.belt, ...D.w1, ...D.w2, [1250, 0, -476], [1410, 0, -476]];
  const BACKF = [[-540, 0, -580], [300, 0, -560], ...box(K8S.x, K8S.z, 88, 88, 345)];
  const TEAM = [...box(-250, LAPZ, 305, 64, 126), [-575, 0, 600], [-575, 0, 948], [285, 0, 948]];
  const V = { w: view([...box(PHONE2, 0, 90, 180, 9), [PHONE2 - 70, 0, 226], ...box(LB.x, LB.z, 75, 59, 114), ...ROW, ...FRONT, ...BACKF, ...TEAM, ...box(CAGE.x, CAGE.z, 125, 215, 205)], [], { pitch: 40 }) };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .99) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  cam(.4, X.valueAt('camera', 'orbit', 0)); cam(2.4, V.w.o, 'eio'); cam(END, drift(V.w.o, .985));

  // ── times that steer the stream ──
  const tSame = t40('same'), tBack = t41('why') + .9, tCan0 = t42('one') - .4, tCan1 = t42('rolls', 1) + .3;
  // the stream: each bead hops from the gate into a server. It stops while everything is down; while the canary is
  // watched one bead in five is sage and goes to server 1
  const beadN = (id, about, o = {}) => node({ id, type: 'bead', about, at: { x: -160, y: 0, z: RZ, a: 0, sc: .001 }, params: { r: o.r ?? 13, color: o.col ?? TEAL, ...(o.band !== 0 && { band: BAND }) } });
  const HEAD = [[PHONE2 + 100, RZ], [LB.x, RZ], [GATE.who, RZ], [GATE.allowed, RZ], [262, RZ]];
  const lap = (id, t, i, dur) => { const run = dur * .8; key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .08, 1, 'eout'); key(id, 'at.y', t, 0);
    const len = HEAD.slice(1).map((q, k) => Math.hypot(q[0] - HEAD[k][0], q[1] - HEAD[k][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key(id, 'at.x', t, HEAD[0][0]); key(id, 'at.z', t, HEAD[0][1]);
    HEAD.slice(1).forEach((q, k) => { acc += len[k]; key(id, 'at.x', t + run * acc / tot, q[0]); key(id, 'at.z', t + run * acc / tot, q[1]); });
    const a = t + run, b = t + dur; key(id, 'at.y', a, 0); key(id, 'at.y', (a + b) / 2, 150, 'eout'); key(id, 'at.y', b, 112, 'ein'); key(id, 'at.x', b, SRV[i], 'eio'); key(id, 'at.z', b, RZ); key(id, 'at.a', b, 1); key(id, 'at.a', b + .01, 0); };
  { const NB = 22, NS = 4; let n = 0, m = 0; for (let i = 0; i < NB; i++) { const id = `rq-${i}`; beadN(id, 'A request through the load balancer into one of the servers.'); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); }
    for (let i = 0; i < NS; i++) { const id = `cq-${i}`; beadN(id, 'A request sent to the new version: a larger sage bead, one in twenty.', { col: SAGE, r: 19 }); key(id, 'at.a', 0, 0); key(id, 'at.sc', 0, .001); }
    for (let t = .3; t < END - 2.5; t += ((t > t40('traffic') - .3 && t < t40('traffic') + 1.0) ? .12 : (t > tCan0 - 1 && t < tCan1 - 2.3) ? .16 : .34)) { if (t > tSame - 1.9 && t < tBack - .2) continue; const can = t > tCan0 && t < tCan1 - 2.3;
      if (can && n % 20 === 3) { lap(`cq-${m % NS}`, +t.toFixed(3), 0, 2.3); m++; } else lap(`rq-${n % NB}`, +t.toFixed(3), can ? 1 + n % 3 : n % 4, 2.3); n++; } }

  // ═════════ scene 40 · a typo ═════════
  const tHuge = t40('huge'), tAuto = t40('automated'), tCloud = t40('cloud'), tHack = t40('hackers'), tTraf = t40('traffic'), tTypo = t40('typo'), tFri = t40('friday'), tTired = t40('tired'), tPrompt = t40('prompt'), tBuilds = t40('builds'), tImg = t40('image'), tSkips = t40('skips'), tPush = t40('pushes'), tEvery = t40('every'), tDark = t40('vibelens', 1);
  // last chapter's checklist slides off
  if (has('shines')) { key('shines', 'at.x', .2, BOOK.x); key('shines', 'at.x', .9, BOOK.x - 760, 'ein'); hide('shines', .9); }
  hud('users', [[tHuge - .3, 800000, 1.4]]);
  SRV.forEach((x, i) => bump(`crate-${i + 1}`, tHuge - .1 + i * .12, BASE, 8)); bump('k8s', tAuto - .1, 0, 12); { const t = tCloud - .1; key('tray', 'at.y', t, 0); key('tray', 'at.y', t + .14, 7, 'eout'); key('tray', 'at.y', t + .32, 0, 'ein'); }
  bump('who', tHack - .1, 0, 18); bump('allowed', tHack + .05, 0, 18); bump('k8s', tTraf, 0, 10);
  say('typo', 'a typo', -90, -284, tTypo - .2, null, null, { px: 78, w: 420, dur: .5 });
  // Friday, 4:55 PM: a tired engineer, a prompt, a hand-built image, a skipped test
  tagC('friday', 'A paper tag behind the phone: FRIDAY, 4:55 PM.', [L('FRIDAY', 30, .3, { face: 'strong' }), L('4:55 PM', 40, .7, { face: 'strong' })], -440, -262, tFri + .3, 232, 124, { rot: -.02 });
  { const n = X.I.find(q => q.id === 'lap-2'); n.params = { ...n.params, dimCol: '#29292c' }; key('lap-2', 'dim', 0, 0); key('lap-2', 'dim', tTired - .1, 0); key('lap-2', 'dim', tTired + .5, .55, 'eio'); }
  tagC('prompt', 'A paper card before laptop 2: prompt.txt, and the words in red with a letter missing.', [L('prompt.txt', 23, .28, { face: 'strong' }), L('“cinematc portrait”', 37, .68, { col: RED })], -352, 694, tPrompt, 430, 120, { rot: -.012 });
  { const n = X.I.find(q => q.id === 'cp-l2'); n.params = { ...n.params, tintTo: '#b5533f' }; key('cp-l2', 'tint', 0, 0); const y = X.valueAt('cp-l2', 'at.y', 0) ?? 11.4; put('cp-l2', LAP[1], y, LAPZ + 26); bump('cp-l2', tBuilds, y, 12); key('cp-l2', 'tint', tImg - .2, 0); key('cp-l2', 'tint', tImg + .3, 1, 'eio'); }
  tagC('skipped', 'A paper tag beside the prompt card: tests, skipped (in red).', [L('tests', 26, .3, { face: 'strong' }), L('skipped', 35, .7, { face: 'strong', col: RED })], -352, 830, tSkips + .2, 250, 112, { rot: .015 });
  // pushed straight to production, along the hand path
  const WAY = [[-460, 566], [-200, 568], [40, 564], [116, 520], [178, 420], [240, 320], [290, 216], [300, 178]];
  { const t = tPush - .1, pts = [[LAP[1], LAPZ + 26], [LAP[1], 560], ...WAY.filter(q => q[0] > LAP[1] + 60), [SRV[1], 150]], dur = 1.7; key('cp-l2', 'at.y', t, P.get('cp-l2')[1]); key('cp-l2', 'at.y', t + .25, 0, 'ein');
    const len = pts.slice(1).map((q, k) => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1])), tot = len.reduce((a, b) => a + b, 0); let acc = 0; key('cp-l2', 'at.x', t, pts[0][0]); key('cp-l2', 'at.z', t, pts[0][1]); pts.slice(1).forEach((q, k) => { acc += len[k]; key('cp-l2', 'at.x', t + dur * acc / tot, q[0]); key('cp-l2', 'at.z', t + dur * acc / tot, q[1]); });
    key('cp-l2', 'at.sc', t + dur - .1, 1); key('cp-l2', 'at.sc', t + dur + .1, .05, 'ein'); hide('cp-l2', t + dur + .11); }
  // every container, at the same second
  SRV.forEach((x, i) => { bump(`crate-${i + 1}`, tEvery, BASE, 9); bump(`srv-${i + 1}`, tEvery, BASE, 9); for (const id of [`crate-${i + 1}`, `srv-${i + 1}`]) { const n = X.I.find(q => q.id === id); n.params = { ...n.params, dimCol: id[0] === 'c' ? RED : '#6b5a52', ...(id[0] === 'c' && { tintTo: SAGE }) }; key(id, 'dim', 0, 0); key(id, 'dim', tSame - .02, 0); key(id, 'dim', tSame, 1); } key(`crate-${i + 1}`, 'tint', 0, 0); cross(`x-${i + 1}`, x, RZ, 29, tSame, { y: 85.4 + BASE, w: 12, col: CREAM }); });
  metric(tEvery + .4, 1, .1); mto(tSame + .1, 100, .8);
  const BLANK = 7; key('phone', 'ov', tDark + .5, X.valueAt('phone', 'ov', 0) ?? 0); key('phone', 'ov', tDark + .51, BLANK - .99); key('phone', 'ov', tDark + .9, BLANK); status(tDark + .6, 1);

  // ═════════ scene 41 · the assembly line ═════════
  const tWhy = t41('why'), tPipe = t41('pipelines'), tCI = t41('continuous'), tCD = t41('continuous', 1), tGh = t41('github'), tGl = t41('gitlab'), tJk = t41('jenkins'), tInstead = t41('instead'), tTouch = t41('touching'), tPushes = t41('pushes'), tGit = t41('git'), tLine = t41('assembly'), tTests = t41('test'), tQual = t41('quality'), tBuild = t41('builds'), tClean = t41('image'), tFail = t41('fails'), tStops = t41('stops');
  // put right by hand for now: the four containers back, the phone lit
  unsay('typo', s41 - .3); gone('prompt', s41 + .1); gone('skipped', s41 + .2); gone('friday', s41 + .3);
  SRV.forEach((x, i) => { const a = kb(tWhy - .3 + i * .16, x, 100 + BASE, RZ); uncross(`x-${i + 1}`, a); for (const id of [`crate-${i + 1}`, `srv-${i + 1}`]) { key(id, 'dim', a, 1); key(id, 'dim', a + .3, 0, 'eio'); } });
  key('phone', 'ov', tBack - .3, BLANK); key('phone', 'ov', tBack - .1, BLANK - .99); key('phone', 'ov', tBack - .09, 0); status(tBack, 2); metric(tBack, 1, .1);
  key('lap-2', 'dim', tWhy, .55); key('lap-2', 'dim', tWhy + .5, 0, 'eio');
  // the hand-built copy comes back to laptop 2 as it was
  { const t = tWhy + .6, y = P.get('cp-l2')[1]; key('cp-l2', 'tint', t - .05, 1); key('cp-l2', 'tint', t, 0); key('cp-l2', 'at.x', t - .02, SRV[1]); key('cp-l2', 'at.x', t, LAP[1]); key('cp-l2', 'at.z', t - .02, 150); key('cp-l2', 'at.z', t, LAPZ + 26); key('cp-l2', 'at.y', t - .02, 0); key('cp-l2', 'at.y', t, y); key('cp-l2', 'at.a', t - .01, 0); key('cp-l2', 'at.a', t, 1); key('cp-l2', 'at.sc', t, .05); key('cp-l2', 'at.sc', t + .25, 1, 'eout'); }
  // the rail and its carriage; the third roadmap square
  clay('rail', 'The CI/CD line: a cobalt rail with two steel rails on it, at the right of Kubernetes.', clayParams('ai-rail'), RAIL.x, RAIL.z, { a: 0 }); show('rail', tPipe - .5); key('rail', 'rise', 0, 0); key('rail', 'rise', tPipe - .5, 0); key('rail', 'rise', tPipe, 1, 'eout');
  clay('car', 'The carriage on the line: a small brushed-metal block that carries a change from station to station.', { ...clayParams('ai-carriage', CARW), finish: 'metal' }, RAIL.x0, RAIL.z, { a: 0, y: RAIL.y + 200 }); put('car', RAIL.x0, RAIL.y, RAIL.z);
  { const t = tPipe + .15; show('car', t); key('car', 'at.y', 0, RAIL.y + 200); key('car', 'at.y', t, RAIL.y + 200); key('car', 'at.y', t + .28, RAIL.y, 'ein'); key('car', 'at.y', t + .38, RAIL.y + 5, 'eout'); key('car', 'at.y', t + .48, RAIL.y, 'ein'); }
  card('rm-cicd', 'The CI/CD card in the third roadmap square: GitHub Actions\' logo.', { w: 134, d: 134, color: PAPER, logo: 'logo-githubactions', logoAt: [.5, .42, .56], lines: [L('CI / CD', 21, .84, { face: 'strong' })] }, -30, -462, tPipe + .3, { rot: .02 });
  printed('nm-ci', 'CONTINUOUS INTEGRATION', 826, -404, tCI - .1, { px: 27, w: 520 }); printed('nm-cd', 'CONTINUOUS DEPLOYMENT', 150, -300, tCD - .1, { px: 25, w: 460 });
  logoCard('tl-gh', 'logo-githubactions', 'GitHub Actions', -400, -292, tGh, { px: 19, w: 176, d: 124, rot: -.02 }); logoCard('tl-gl', 'logo-gitlab', 'GitLab CI', -216, -292, tGl, { px: 22, w: 176, d: 124 }); logoCard('tl-jk', 'logo-jenkins', 'Jenkins', -32, -292, tJk, { px: 22, w: 176, d: 124, rot: .02 }); ['tl-gh', 'tl-gl', 'tl-jk'].forEach((id, i) => gone(id, tInstead - .4 + i * .08));
  // the hand path is closed
  cross('noway', 178, 420, 48, tInstead + .4, { w: 12 }); out('way', 'draw', tTouch + .5, tTouch + 1.3); uncross('noway', tTouch + 1.6);
  // Git, and a change pushed to it
  logoCard('git', 'logo-git', 'Git', GIT.x, GIT.z, t41('every') + .1, { w: 150, d: 130, px: 24 });
  const chip = (id, text, about) => { node({ id, type: 'card', about, at: { x: LAP[1], y: 3, z: 552, rot: 0, a: 0, sc: .01 }, params: { w: 80, d: 52, color: PAPER, lines: [L(text, 29, .56, { face: 'strong' })] } }); put(id, LAP[1], 3, 552); };
  const push = (id, t) => { key(id, 'at.a', 0, 0); key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .01); key(id, 'at.sc', t + .15, 1, 'eout'); arc(id, t + .2, GIT.x, 4, GIT.z + 4, .6, 60); return t + .8; };
  const board = (id, t, carId) => { const [cx] = P.get(carId); const a = arc(id, t, cx, RAIL.y + LOAD, RAIL.z, .7, 300); bump(carId, a, RAIL.y, 6); return a; };
  const ride = (carId, loadIds, t, x, dur) => { slideX(carId, t, x, dur); for (const id of loadIds) slideX(id, t, x, dur); return t + dur; };
  chip('chg', 'v2', 'A change pushed from laptop 2: a white paper chip, v2.');
  push('chg', tPushes - .2); board('chg', tLine - .5, 'car');
  // CI: three stations, each named as the carriage reaches it
  const TK = (i) => [STN[i].x + STN[i].w / 2 - 28, 2.6, STZ];
  STN.forEach((s, i) => { const t = [tTests, tQual, tBuild][i]; tagC(`st-${i}`, `A station tag behind the rail: ${s.name}, with room for its tick.`, [L(s.name, 30, .56, { face: 'strong', x: .38 })], s.x, STZ, t - .25, s.w, 56, { rot: (i - 1) * .012 }); });
  clay('img2', 'The clean image on the carriage: a small sealed cobalt box.', clayParams('ai-image', 68), STN[2].x, RAIL.z, { a: 0, y: RAIL.y + LOAD }); put('img2', STN[2].x, RAIL.y + LOAD, RAIL.z);
  ride('car', ['chg'], tTests - .9, STN[0].x, .8); tick('ok-0', ...TK(0), tTests + .35, 42);
  ride('car', ['chg'], tQual - 1.0, STN[1].x, .8); tick('ok-1', ...TK(1), tQual + .25, 42);
  ride('car', ['chg'], tBuild - .5, STN[2].x, .8);
  { const t = tClean - .15; key('chg', 'at.sc', t, 1); key('chg', 'at.sc', t + .15, .05, 'ein'); hide('chg', t + .16); show('img2', t + .12); key('img2', 'at.sc', 0, .3); key('img2', 'at.sc', t + .12, .3); key('img2', 'at.sc', t + .35, 1, 'eout'); bump('img2', t41('sterile'), RAIL.y + LOAD, 10); tick('ok-2', ...TK(2), t + .5, 42); }
  // a failing change: a second carriage stops at tests
  clay('car2', 'A second carriage with a change that fails its tests.', { ...clayParams('ai-carriage', CARW), finish: 'metal' }, RAIL.x0, RAIL.z, { a: 0, y: RAIL.y + 200 }); put('car2', RAIL.x0, RAIL.y, RAIL.z);
  chip('chg3', 'v3', 'A second change, v3: it will fail a test.');
  { const t = t41('if') - .5; show('car2', t); key('car2', 'at.y', 0, RAIL.y + 200); key('car2', 'at.y', t, RAIL.y + 200); key('car2', 'at.y', t + .28, RAIL.y, 'ein'); push('chg3', t - .3); board('chg3', t + .55, 'car2');
    const a = ride('car2', ['chg3'], tFail - .8, STN[0].x, .7); out('ok-0', 'k', a - .1, a + .1); cross('fail', STN[0].x, RAIL.z, 30, tFail - .05, { w: 10, y: RAIL.y + LOAD + 4 });
    for (const id of ['car2', 'chg3']) { const [x] = P.get(id); for (const [d, dx] of [[0, 0], [.07, -9], [.14, 7], [.21, -4], [.28, 0]]) key(id, 'at.x', tStops + d, x + dx); } }

  // ═════════ scene 42 · the canary ═════════
  const tPass = t42('passes'), tCDw = t42('c-d'), tRolls = t42('rolls'), tCanary = t42('canary'), tOne = t42('one'), tFive = t42('five'), tWatch = t42('watches'), tSpike = t42('spike'), tRb = t42('rolls', 1), tSecs = t42('seconds'), tFri2 = t42('friday'), tBoring = t42('boring');
  // the failed change is taken off; the good image goes on to Kubernetes
  { const t = s42 + .1; for (const id of ['car2', 'chg3']) { const [, y] = P.get(id); key(id, 'at.y', t, y); key(id, 'at.y', t + .4, y + 260, 'ein'); hide(id, t + .4); } uncross('fail', t + .1); key('ok-0', 'k', t + .5, 0); key('ok-0', 'k', t + .8, 1, 'eout'); }
  const deliver = (t, imgId) => { const a = ride('car', [imgId], t, RAIL.x1, .9); arc(imgId, a + .05, K8S.x, KT - 30, K8S.z, .45, 90); key(imgId, 'at.sc', a + .5, 1); key(imgId, 'at.sc', a + .62, .05, 'ein'); hide(imgId, a + .63); bump('k8s', a + .5, 0, 12); return a + .6; };
  deliver(tPass - .3, 'img2');
  say('canary', 'canary release', BOOK.x, BOOK.z, tCanary - .3, null, null, { px: 58, w: 560, dur: .7 });
  // one container first
  const toNew = (i, t) => { const a = kb(t, SRV[i], 100 + BASE, RZ); key(`crate-${i + 1}`, 'tint', a, 0); key(`crate-${i + 1}`, 'tint', a + .35, 1, 'eio'); bump(`crate-${i + 1}`, a + .05, BASE, 8); return a; };
  const toOld = (i, t) => { key(`crate-${i + 1}`, 'tint', t, 1); key(`crate-${i + 1}`, 'tint', t + .35, 0, 'eio'); };
  toNew(0, tRolls - .3); bump('crate-1', tOne - .1, BASE, 9);
  tagC('five', 'A paper tag before the tray: 5% of users.', [L('5% of users', 28, .56, { face: 'strong' })], 190, 264, tFive, 220, 64, { rot: -.015 }); ink('five-l', 'A thin green line from the tag to container 1.', [[236, 228], [284, 202], [318, 178]], tFive + .3, .3, { col: SAGE, w: 3.2, head: 0 });
  metric(tWatch - .1, 1, .1);
  // errors spike: rolled back
  mto(tSpike - .2, 4.8, .5); status(tSpike + .3, 3); cross('bad', SRV[0], RZ, 29, tSpike + .2, { y: 85.4 + BASE, w: 11 });
  { const a = kb(tRb - .3, SRV[0], 100 + BASE, RZ); toOld(0, a); uncross('bad', a); mto(t42('healthy'), .1, .6); status(t42('healthy') + .5, 2); gone('five', tSecs + .2); out('five-l', 'draw', tSecs + .1, tSecs + .4); unsay('canary', tSecs + .4); }
  // the same Friday, and nothing happens: a rolling deployment
  tagC('friday2', 'The paper tag again: FRIDAY, 4:55 PM.', [L('FRIDAY', 30, .3, { face: 'strong' }), L('4:55 PM', 40, .7, { face: 'strong' })], -440, -262, t42('c-i') - .3, 232, 124, { rot: -.02 });
  { const t0 = t42('c-i') - 1.0;   // "CI/CD isn't really about shipping faster": the change goes to Git; "Friday afternoon deploys": through the line
    key('car', 'at.x', t0 - .5, RAIL.x1); key('car', 'at.x', t0 + .2, RAIL.x0, 'eio'); put('car', RAIL.x0, RAIL.y, RAIL.z);
    [0, 1, 2].forEach(i => out(`ok-${i}`, 'k', t0 + i * .08, t0 + .25 + i * .08));
    chip('chg4', 'v4', 'A new change, v4, on the same Friday.'); push('chg4', t0 + .3); board('chg4', t0 + 1.3, 'car');
    clay('img4', 'The clean image of v4 on the carriage.', clayParams('ai-image', 68), STN[2].x, RAIL.z, { a: 0, y: RAIL.y + LOAD }); put('img4', STN[2].x, RAIL.y + LOAD, RAIL.z);
    let t = t0 + 2.0; [0, 1, 2].forEach(i => { t = ride('car', ['chg4'], t, STN[i].x, .32); key(`ok-${i}`, 'k', t, 0); key(`ok-${i}`, 'k', t + .2, 1, 'eout'); t += .16; });
    key('chg4', 'at.sc', t, 1); key('chg4', 'at.sc', t + .1, .05, 'ein'); hide('chg4', t + .11); show('img4', t + .08); key('img4', 'at.sc', 0, .3); key('img4', 'at.sc', t + .08, .3); key('img4', 'at.sc', t + .25, 1, 'eout');
    const a = ride('car', ['img4'], t + .3, RAIL.x1, .42); arc('img4', a + .02, K8S.x, KT - 30, K8S.z, .3, 80); key('img4', 'at.sc', a + .32, 1); key('img4', 'at.sc', a + .42, .05, 'ein'); hide('img4', a + .43);
    let last = 0; SRV.forEach((x, i) => { last = toNew(i, a + .3 + i * .22); }); SRV.forEach((x, i) => toOld(i, Math.max(last + .9, tBoring - .5) + i * .07)); mto(tBoring - .6, .1, .4); console.log(`  the last pass: image at Kubernetes ${(a + .34).toFixed(2)}, crates sage by ${(last + .35).toFixed(2)}, cobalt by ${(last + 1.3).toFixed(2)} of ${END.toFixed(2)}`); }

  holdNote(X, 'hud', 0, END);
  return 'cicd@desk (scripts/ai-app/cicd.mjs): scenes 40–42: FRIDAY 4:55 PM, a prompt edited on laptop 2 with a letter missing, its image rebuilt by hand (red), tests skipped, pushed along the pencil path into production; all four containers broken at the same second, ERRORS 100%, the phone dark, DOWN; put right; the cobalt rail and its carriage at the right of Kubernetes, CI/CD into the third roadmap square, GitHub Actions / GitLab CI / Jenkins; the hand path crossed out and gone; Git in the team\'s corner, a change pushed to it and carried to tests, code quality, build image; a failing change stopped at tests; the image handed to Kubernetes, one container sage, 5% of users, errors spike, rolled back; the same Friday again: a change through the line and a rolling deployment, nothing else.';
}
