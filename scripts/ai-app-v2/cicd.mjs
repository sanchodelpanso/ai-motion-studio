// CI/CD (scenes 40–42, 854.1–939.4 s), take cicd@paper: no picture of its own; drawn in the flows' grammar from object
// sheet 03 (the pipeline, containers, laptop, mug): typo (40), belt (41–42: Test · Build · Deploy, CI over the first
// two, CD over the last, as the plan's merge asks). Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ , ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t40 = (w, n) => T('the-typo', w, n), t41 = (w, n) => T('assembly-line', w, n), t42 = (w, n) => T('canary', w, n);
  const END = X.L, PX = 22;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u * .78, v * .78); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const coin = (id, kind, at, t, o = {}) => { put(id, 'status', o.about ?? `A ${kind} marker.`, at, { kind }, { y: o.y ?? 0 }); key(id, 'in', 0, 0); ramp(id, 'in', t, .3, 0, 1, 'eout'); return id; };
  const cont = (id, at, o = {}) => put(id, 'container', o.about ?? 'A production container.', at, { L: o.L ?? 120 }, { a: 0, sc: o.sc ?? .6, rot: o.rot ?? Math.PI / 2, y: o.y ?? 0 });

  // ═════════ scene 40 · a typo, Friday 4:55 PM (station typo) ═════════
  const A = at('typo'), LAP = A.W(-430, 120), PROD = [[160, -130], [280, -70], [400, -10], [520, 50]].map(([u, v]) => A.W(u, v)), PH = A.W(470, -280);
  const VA = fit(A.st, [...box(LAP, 80, 60, 110), ...PROD.flatMap(c => box(c, 55, 55, 80)), ...box(PH, 85, 45, 300, 1), ...ends('a typo', A.W(-100, -300), 44, 'stand', 0), ...ends('prompt template', A.W(-430, 260), PX), A.W(-560, -60), ...ends('production', A.W(340, 160), PX)], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, ENTRY_O)); go(.05, .9, VA); hold(.9, t41('this') - .05, VA, .96);
  // "your system is huge, automated, and running on cloud hardware": the production containers running
  PROD.forEach((c, k) => { cont(`p${k}`, c); grow(`p${k}`, .3 + k * .12, { sc: .6 }); }); K.healthy(PROD.map((_, k) => `p${k}`), t40('automated'), { step: .1, t1: t40('restarts') });
  label('l-prod', 'production', A.W(340, 160), t40('running'), { px: PX });
  put('ph', 'phone', 'The VibeLens phone, working.', PH, { screen: 'home', stand: true }, { a: 0, rot: 1.0 }); grow('ph', t40('cloud'));
  // "So what takes VibeLens down next?": a large coral question mark stands over the row, the phone nudges
  label('l-what', '?', A.W(330, -330), t40('what'), { px: 64, face: 'strong', along: 'stand', y: 0, color: P_.coralDeep }); unlabel('l-what', t40('hackers'), .3); K.rel('l-what', { role: 'aside' });
  K.nudge('ph', t40('vibelens')); PROD.forEach((_, k) => { K.nudge(`p${k}`, t40('down') + k * .08); key(`p${k}`, 'hot', t40('down') + k * .08, 0); key(`p${k}`, 'hot', t40('down') + k * .08 + .15, .7, 'eout'); key(`p${k}`, 'hot', t40('next') + .5, 0, 'eio'); });
  key('ph', 'error', 0, 0); key('ph', 'error', t40('takes'), 0); key('ph', 'error', t40('takes') + .2, .8, 'eout'); key('ph', 'error', t40('next') + .3, .8); key('ph', 'error', t40('next') + .7, 0, 'eio');
  // "Not hackers. Not traffic. A typo."
  label('l-hack', 'not hackers', A.W(-330, -230), t40('hackers'), { px: 30, along: 'stand', y: 0, color: P_.inkSoft }); unlabel('l-hack', t40('not', 1) - .05, .25);
  label('l-traf', 'not traffic', A.W(-100, -230), t40('traffic'), { px: 30, along: 'stand', y: 0, color: P_.inkSoft }); unlabel('l-traf', t40('typo') - .05, .25);
  label('l-typo', 'a typo', A.W(-100, -300), t40('typo'), { px: 44, face: 'strong', along: 'stand', y: 0, color: P_.coralDeep });
  // "Friday at four fifty-five PM"
  status('hud-fri', 'FRIDAY · 4:55 PM', t40('friday'), t40('dark') - .1, { color: '#ebe6da', ink: P_.ink });
  // "a tired engineer tweaks a prompt template": a laptop, the engineer, a mug
  put('lap', 'laptop', 'An engineer\'s laptop.', LAP, { os: 'mac' }, { a: 0, rot: Math.PI / 4 }); key('lap', 'open', 0, 0); grow('lap', t40('tired')); ramp('lap', 'open', t40('tired'), .4, 0, 1, 'eout');
  put('dev', 'crowd', 'A tired engineer: a little ink figure beside the laptop.', [LAP[0] - 62, LAP[1] + 62], { kind: 'people', n: 1, rx: 5, rz: 5, seed: 131, scale: 2.8 }); key('dev', 'count', 0, 0); ramp('dev', 'count', t40('engineer'), .3, 0, 1);
  put('mug', 'mug', 'A coffee mug.', A.W(-560, -60), {}, { a: 0, rot: Math.PI / 4 }); grow('mug', t40('engineer')); run('mug', 'steam', t40('engineer'), END, .5);
  label('l-tmpl', 'prompt template', A.W(-430, 260), t40('prompt'), { px: PX });
  // "manually builds a Docker image on their laptop": a container by it; "skips a test": a TEST card, struck
  cont('img', A.W(-260, 60), { sc: .55 }); drop('img', t40('builds'), { h: 120 });
  put('test', 'paper', 'A test card, skipped: struck out in coral.', A.W(-165, 165), { text: 'TEST', px: 18 }, { rot: Math.PI / 2 }); key('test', 'in', 0, 0); key('test', 'strike', 0, 0); ramp('test', 'in', t40('skips') - .3, .3, 0, 1, 'eout'); ramp('test', 'strike', t40('test'), .4, 0, 1);
  // "pushes it straight to production": the container slides over to the row
  send('img', [A.W(-260, 60), A.W(-40, -60), A.W(40, -195)], t40('pushes'), 1.2, { keep: true, pop: false });
  // "Every single container restarts with broken code": they all go coral; "VibeLens goes completely dark"
  PROD.forEach((_, k) => { ramp(`p${k}`, 'hot', t40('restarts') + k * .1, .3, 0, 1); coin(`px${k}`, 'alert', [PROD[k][0] + 70, PROD[k][1] + 70], t40('broken') + k * .1); K.rel(`px${k}`, { role: 'mark', of: `p${k}` }); });
  ramp('img', 'hot', t40('restarts'), .3, 0, 1);
  ramp('ph', 'error', t40('dark') - .3, .4, 0, 1);
  status('hud-dark', 'STATUS · DOWN', t40('dark'), t41('this') + .6);

  // ═════════ scenes 41–42 · the assembly line (station belt) ═════════
  const B = at('belt'), PIPE = B.W(-180, 120), LAPB = B.W(-470, 170), ROW = [[450, 40], [560, 100], [670, 160], [780, 220]].map(([u, v]) => B.W(u, v));
  const VB = fit(B.st, [...box(PIPE, 120, 120, 220), [PIPE[0], 0, PIPE[1] - 640], ...box(LAPB, 80, 60, 110), ...ROW.flatMap(c => box(c, 55, 55, 80)), ...ends('CI / CD pipeline', B.W(-200, 330), PX), [PIPE[0], 330, PIPE[1] - 400]], { pad: .05 }).orbit;
  go(t41('this') - .05, t41('this') + .95, VB); hold(t41('this') + .95, END - .9, VB, .96);
  // "teams build C-I C-D Pipelines": the belt rises, named; CI over its first two stages, CD over the last
  put('pipe', 'pipeline', 'The CI/CD pipeline: a belt with stages Test · Build · Deploy, a check tile over each, a git sign at its start.', PIPE, { stages: ['Test', 'Build', 'Deploy'] }, { a: 0, sc: 2.2 });
  key('pipe', 'run', 0, 0); key('pipe', 'fail', 0, 0); key('pipe', 'sign', 0, 0); grow('pipe', t41('this') + .6, { sc: 2.2 });
  label('l-pipe', 'CI / CD pipeline', B.W(-200, 330), t41('pipelines'), { px: PX, face: 'strong' });
  label('l-ci', 'CI', [PIPE[0], PIPE[1] - 230], t41('integration'), { px: 32, face: 'strong', along: 'stand', y: 245, color: P_.tealDeep });
  label('l-cd', 'CD', [PIPE[0], PIPE[1] - 462], t41('deployment'), { px: 32, face: 'strong', along: 'stand', y: 175, color: P_.tealDeep });
  [['logo-githubactions', 'GitHub Actions', 'github'], ['logo-gitlab', 'GitLab CI', 'gitlab'], ['logo-jenkins', 'Jenkins', 'jenkins']].forEach(([a, n, w], k) => logo(`lg41-${k}`, a, n, B.W(-520 + k * 190, -250 + k * 8), t41(w) - .05, t41('instead'), { size: 60 }));
  // "every time an engineer pushes code to Git": the laptop sends a commit to the sign, which lights
  put('lapB', 'laptop', 'An engineer\'s laptop.', LAPB, { os: 'linux' }, { a: 0, rot: Math.PI / 4 }); key('lapB', 'open', 0, 0); grow('lapB', t41('humans') - .1); ramp('lapB', 'open', t41('humans'), .4, 0, 1, 'eout');
  // ("instead of humans manually touching production servers": the laptop flashes coral, the risky way; then it is fine)
  key('lapB', 'bad', 0, 0); key('lapB', 'bad', t41('touching') - .1, 0); key('lapB', 'bad', t41('touching') + .2, 1, 'eout'); key('lapB', 'bad', t41('every') + .1, 1); key('lapB', 'bad', t41('every') + .5, 0, 'eio');
  const commit = (id, t, dur = .8) => { put(id, 'token', 'A commit: a small teal tile.', LAPB, { kind: 'request', text: 'commit', w: 62, d: 34 }, { a: 0, rot: Math.PI / 4 }); send(id, [B.W(-420, 150), B.W(-300, 170)], t, dur); };
  commit('cm1', t41('pushes')); ramp('pipe', 'sign', t41('git'), .3, 0, 1);
  // "First, C-I … runs your test suite … builds a clean Docker image": Test passes, Build passes, an image comes off
  ramp('pipe', 'run', t41('suite') - .2, .5, 0, 1); ramp('pipe', 'run', t41('builds') + .3, .5, 1, 2);
  cont('built', B.W(40, -60), { sc: .5 }); drop('built', t41('image'), { h: 120 }); K.rel('built', { on: 'pipe' });
  // "If a single test fails, the belt stops cold": a new commit, Test breaks (coral, a cross), nothing more moves
  gone('built', t41('if') - .2); key('pipe', 'run', t41('if') - .25, 2); key('pipe', 'run', t41('if'), 0, 'ein'); key('pipe', 'sign', t41('if'), 1); key('pipe', 'sign', t41('if') + .2, .3);
  commit('cm2', t41('if') + .1, .6); key('pipe', 'sign', t41('single') + .4, 1);
  key('pipe', 'fail', t41('fails') - .01, 0); key('pipe', 'fail', t41('fails'), 1);
  label('l-stop', 'belt stops', B.W(-40, -60), t41('stops'), { px: 26, face: 'strong', along: 'stand', y: 150, color: P_.coralDeep });
  // scene 42: "If everything passes": Test and Build pass; "C-D … rolls the new version out safely": Deploy
  unlabel('l-stop', t42('if')); key('pipe', 'fail', t42('everything') - .01, 1); key('pipe', 'fail', t42('everything'), 0);
  ramp('pipe', 'run', t42('passes'), .7, 0, 2); ramp('pipe', 'run', t42('rolls'), .6, 2, 3);
  // the production row at the belt's end
  ROW.forEach((c, k) => { cont(`r${k}`, c); grow(`r${k}`, t42('c-d') + k * .1, { sc: .6 }); });
  label('l-canary', 'canary release', B.W(650, 330), t42('canary'), { px: PX });
  // "It updates just one container first, sends five percent of real users to it": the first turns teal, 5%
  K.healthy(['r0'], t42('container') - .2, { t1: t42('errors') });
  ramp('r0', 'glow', t42('one'), .4, 0, 1);
  key('r0', 'at.y', 0, 0); key('r0', 'at.y', t42('one'), 0); key('r0', 'at.y', t42('one') + .4, 26, 'bout'); key('r0', 'at.y', t42('back'), 26); key('r0', 'at.y', t42('back') + .4, 0, 'eio');
  key('r0', 'at.sc', t42('one'), .6); key('r0', 'at.sc', t42('one') + .4, .78, 'bout'); key('r0', 'at.sc', t42('back'), .78); key('r0', 'at.sc', t42('back') + .4, .6, 'eio');
  path('five', '5% of real users to the new container.', B, [[200, -260], [290, -160], [330, -95]], { beads: 3, r: 12, head: 0 }); flowOn('five', t42('five'), END, .6, .5);
  label('l-5', '5%', B.W(205, -205), t42('five'), { px: 40, face: 'strong', color: P_.tealDeep }); unlabel('l-5', t42('c-i') - .3);
  // "If errors spike": it flashes coral; "rolls back to the previous healthy version in seconds": back, rolled back
  ramp('r0', 'hot', t42('errors'), .3, 0, 1); coin('x0', 'alert', [ROW[0][0] + 70, ROW[0][1] + 70], t42('spike')); K.rel('x0', { role: 'mark', of: 'r0' });
  to('r0', 'hot', t42('back'), 0, .5); to('r0', 'glow', t42('back'), 0, .5); to('x0', 'in', t42('back'), 0, .3); K.healthy(['r0'], t42('healthy'), { t1: t42('c-i') - .3 });
  K.name('l-back', 'rolled back', 'r0', t42('rolls', 1), { px: 22, side: '+z', color: P_.tealDeep }); unlabel('l-back', t42('c-i') - .3); K.unlabel('l-canary', t42('errors')); K.unlabel('l-cd', t42('errors'));
  // "C-I C-D isn't really about shipping faster": a FASTER card, struck through in coral
  put('fast', 'paper', 'A card FASTER, struck through: it is not about speed.', B.W(-200, -330), { text: 'FASTER', px: 30 }, { rot: Math.PI / 4 }); key('fast', 'in', 0, 0); key('fast', 'strike', 0, 0); show('fast', t42('shipping') - .3);
  ramp('fast', 'in', t42('shipping') - .3, .4, 0, 1, 'eout'); ramp('fast', 'strike', t42('faster') + .1, .35, 0, 1, 'eout'); K.gone('fast', t42('making') + .2);
  // "making Friday afternoon deploys completely boring": every production copy glows a calm teal, one after another; a
  // big mug steams at the left; the status
  put('mug2', 'mug', 'A coffee mug: a boring Friday deploy.', B.W(-470, -60), {}, { a: 0, rot: Math.PI / 4, sc: 1.8 }); grow('mug2', t42('making'), { sc: 1.8 }); run('mug2', 'steam', t42('making'), END, .5);
  ROW.forEach((_, k) => { key(`r${k}`, 'glow', t42('deploys') + k * .15, k === 0 ? 0 : 0); key(`r${k}`, 'glow', t42('deploys') + k * .15 + .4, .6, 'eout'); });
  status('hud-boring', 'FRIDAY DEPLOYS · BORING', t42('boring') - .3, END - .3, { color: P_.teal, ink: '#f7f3ea' });
  go(END - .9, END, iso(station('green'), 0, 0, ENTRY_O));
  settle();
  return 'CI/CD: a Friday typo, the belt (Test · Build · Deploy), the canary rolled back (sheet 03, plan v2).';
}
