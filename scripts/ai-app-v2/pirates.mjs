// Pirates (scenes 9–13, 141.6–232.7 s), take pirates@paper: the creator's chapter 02 flow (refs/flow-ch02-auth-rate-
// limit.png), one station a panel: nightmares (9), auth (10–11), authz (12), ratelimit (13). Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, cam, hold, go, put, show, hide, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t9 = (w, n) => T('two-nightmares', w, n), t10 = (w, n) => T('who-are-you', w, n), t11 = (w, n) => T('the-wristband', w, n), t12 = (w, n) => T('allowed', w, n), t13 = (w, n) => T('rate-limit', w, n);
  const END = X.L, PX = 20;
  /** a station's helpers: W(u, v) a paper point, R(pts) points relative to the station (for tracks and paths) */
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u, v); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const pathOff = (id, t) => { key(id, 'draw', t, 1); key(id, 'draw', t + .35, 0, 'ein'); key(id, 'beads', t, 1); key(id, 'beads', t + .01, 0); };
  const sink = (id, ch, t) => { key(id, ch, t, valueOr(id, ch, t)); key(id, ch, t + .35, 0, 'ein'); };
  const valueOr = (id, ch, t) => X.valueAt(id, ch, t) ?? 1;

  // ═════════ scene 9 · two nightmares (station nightmares, panel 01) ═════════
  const A = at('nightmares');
  const SRV = A.W(330, -110), BKT = A.W(150, 185), THIEF = A.W(-80, 175);
  const VA = fit(A.st, [...box(A.W(-300, -120), 200, 200, 30), ...box(SRV, 120, 75, 92), ...box(BKT, 75, 75, 160), ...box(A.W(-420, 215), 90, 70, 40), ...ends('Object Storage', A.W(150, 300), 20), ...ends('BLEEDING $', A.W(480, 30), 20), ...ends('10K REQ/HR', A.W(470, -10), 20), ...ends('?user_id=403', A.W(-90, 250), 20), ...ends('Bots', A.W(-420, 320), 20)], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, 1000)); go(.05, .9, VA); hold(.9, t10('you') - .02, VA, .965);
  put('users', 'crowd', 'Users from Reddit: an oval crowd of little ink figures.', A.W(-300, -120), { kind: 'people', n: 380, rx: 190, rz: 190, seed: 21, scale: 1.3 });
  key('users', 'count', 0, 0); ramp('users', 'count', .15, 1.6, 0, 1, 'eout'); run('users', 'walk', 0, t10('you') + 1, .5);
  label('l-users', 'users', A.W(-300, 60), .8, { px: PX });
  put('server', 'server', 'API Server: the porcelain block with a gear.', SRV, {}, { a: 0 }); grow('server', .2);
  label('l-srv', 'API Server', A.W(300, 25), .3, { px: PX });
  const UP = [[[-120, -170], [40, -175], [190, -150]], [[-105, -95], [50, -105], [200, -105]]];
  UP.forEach((pts, k) => { path(`u${k}`, 'A dashed path from the users to the API Server, teal requests riding it.', A, pts); flowOn(`u${k}`, .3 + k * .15, t10('you'), .45); });
  // "no lock on the door": the bucket, a coral figure beside it; "change a user ID in the URL": ?user_id=402 → 403
  put('bucket', 'bucket', 'Object Storage: the porcelain pail of photos.', BKT, {}, { a: 0, rot: Math.PI / 4 }); key('bucket', 'paper', 0, 0); grow('bucket', t9('first'));
  label('l-s3', 'Object Storage', A.W(150, 300), t9('first') + .3, { px: PX });
  put('thief', 'crowd', 'Someone: one little coral figure by the bucket.', THIEF, { kind: 'people', n: 1, rx: 6, rz: 6, seed: 2, scale: 1.8, color: P_.coralDeep });
  key('thief', 'count', 0, 0); ramp('thief', 'count', t9('someone'), .3, 0, 1);
  put('nolock', 'status', 'A small coral alert: no lock on the door.', A.W(240, 100), { kind: 'alert' }, { y: 165 }); key('nolock', 'in', 0, 0); ramp('nolock', 'in', t9('lock'), .3, 0, 1, 'eout');
  label('uid1', '?user_id=402', A.W(-90, 250), t9('change'), { px: PX });
  unlabel('uid1', t9('url') - .05, .25);
  label('uid2', '?user_id=403', A.W(-90, 250), t9('url') + .2, { px: PX, color: P_.coralDeep });
  // "start downloading other people's private photos": two photo cards slide from the bucket to the figure
  for (const k of [0, 1]) { put(`ph${k}`, 'photocard', 'Someone else\'s private photo, a small card.', BKT, { photo: k ? 'vibelens-portrait' : 'vibelens-home-photo', w: 64, d: 48 }, { a: 0, y: 40 }); send(`ph${k}`, [A.W(120 - k * 10, 150), A.W(-20, 160 + k * 18)], t9('downloading') + k * .45, .9, { keep: true }); }
  label('l-priv', 'private photos', A.W(20, 105), t9('private'), { px: 18, color: P_.coralDeep });
  // "Second": the ID swap sinks
  const tSec = t9('second');
  for (const id of ['ph0', 'ph1']) gone(id, tSec); sink('thief', 'count', tSec); sink('nolock', 'in', tSec); unlabel('uid2', tSec); unlabel('l-priv', tSec);
  // "a script kiddie writes a ten-line bot": a knot of coral bots lands lower left; "spams … ten thousand times an hour"
  put('bots', 'crowd', 'Bots: a knot of chunky coral clay robots.', A.W(-420, 215), { kind: 'bots', n: 14, rx: 80, rz: 64, seed: 3 });
  key('bots', 'count', 0, 0); ramp('bots', 'count', t9('ten-line') - .2, .7, 0, 1, 'eout'); run('bots', 'walk', t9('bot'), t10('you') + 1, .9);
  label('l-bots', 'Bots', A.W(-420, 320), t9('bot'), { px: PX, color: P_.coralDeep });
  const BOT = [[[-330, 170], [-60, 60], [210, -55]], [[-300, 235], [10, 130], [235, 0]]];
  BOT.forEach((pts, k) => { path(`b${k}`, 'A dashed coral path from the bots to the API Server, coral requests riding it fast.', A, pts, { col: P_.coral, beads: 4 }); flowOn(`b${k}`, t9('spams') + k * .15, t10('you'), 1.1); });
  label('l-rate', '10K REQ/HR', A.W(470, -10), t9('ten', 0) + .1, { px: PX, color: P_.coralDeep });
  // "Every AI image costs you real money": $ marks stack on the server; "within forty minutes … bleeding": it goes coral
  ['$', '$', '$'].forEach((s, k) => { label(`cash${k}`, s, A.W(300 + k * 32, -150 - k * 6), t9('costs') + k * .4, { px: 26, color: P_.coralDeep, y: 93 }); });
  ramp('server', 'hot', t9('within'), 2.4, 0, 1, 'linear');
  label('l-bleed', 'BLEEDING $', A.W(480, 30), t9('credit'), { px: PX, color: P_.coralDeep });
  status('hud-attacked', 'STATUS · ATTACKED', t9('credit'), t10('you') + .6);

  // ═════════ scenes 10–11 · authentication (station auth, panel 02) ═════════
  const B = at('auth'), GATE = B.W(30, -20), [gx, gz] = GATE, PGS = B.W(430, 150);
  const VB = fit(B.st, [...box(GATE, 90, 60, 240), [gx, 0, gz + 430], [gx, 0, gz - 470], ...box(B.W(-330, -70), 75, 60, 20), ...box(B.W(-330, 80), 70, 70, 20), ...box(PGS, 50, 50, 70), B.W(-160, -330), B.W(160, -330), ...ends('JSON Web Token', B.W(-330, 230), 22), ...box(B.W(-330, 85), 100, 100, 30), ...ends('no lookup', B.W(430, 285), 18), ...ends('database', B.W(430, 245), 18)], { pad: .05 }).orbit;
  go(t10('you'), t10('you') + 1.0, VB); hold(t10('you') + 1.0, t12('authorization'), VB, .95);
  // "Authentication, Authorization, and Rate Limiting": three tags in a row at the top, then they sink
  [['Authentication', 'authentication'], ['Authorization', 'authorization'], ['Rate Limiting', 'rate']].forEach(([s, w], k) => { label(`three${k}`, s, B.W(-60, -230 + k * 70), t10(w), { px: 36, face: 'strong', along: 'stand', color: k === 0 ? P_.tealDeep : P_.ink }); unlabel(`three${k}`, t10('cleanly') + .2 + k * .1, .4); });
  // "who are you?": the gate rises, WHO? over it; a teal floor track through it
  put('gate', 'gate', 'The auth gate: a thick porcelain arch, a JWT band on its peg.', GATE, { variant: 'auth' }, { a: 0 }); grow('gate', t10('authentication', 1));
  key('gate', 'band', 0, 0);
  label('who', 'WHO?', GATE, t10('who'), { px: 32, face: 'strong', along: 'stand', y: 290 });
  put('lane', 'track', 'A teal floor track through the gate.', B.st, { points: [[gx - B.st[0], gz + 430 - B.st[1]], [gx - B.st[0], gz - 470 - B.st[1]]], color: P_.teal, w: 34 }); key('lane', 'draw', 0, 0); ramp('lane', 'draw', t10('answers') + .2, .8, 0, 1, 'eout');
  // "sign in with Oh-Auth, Continue with Google": a sign-in card and Google's logo; "Once verified": a tick
  put('signin', 'uicard', 'A sign-in card: SIGN IN, a Google button.', B.W(-330, -70), { title: 'SIGN IN', button: 'GOOGLE', w: 124, d: 92 }); key('signin', 'in', 0, 0); ramp('signin', 'in', t10('continue') - .2, .35, 0, 1, 'eout');
  logo('lg-google', 'logo-google', 'Google', B.W(-470, -150), t10('google') - .1, t10('either'), { size: 58 });
  ramp('signin', 'press', t10('verified') - .1, .25, 0, 1); put('ok-in', 'status', 'A teal tick: verified.', B.W(-230, -10), { kind: 'ok' }); key('ok-in', 'in', 0, 0); ramp('ok-in', 'in', t10('verified'), .3, 0, 1, 'eout');
  for (const id of ['signin', 'ok-in']) sink(id, 'in', t10('either'));
  // "a Session Cookie, like a coat-check ticket the server looks up in a database": a ticket; a bead to a small
  // database and back
  put('ticket', 'token', 'A session ticket: a flat teal tile printed "session #81".', B.W(-330, 90), { kind: 'request', text: 'session #81', w: 96, d: 46 }, { a: 0, rot: Math.PI / 4 });
  key('ticket', 'pop', 0, 0); show('ticket', t10('session')); ramp('ticket', 'pop', t10('session'), .4, 0, 1, 'eout');
  put('pg-s', 'postgres', 'A small database.', PGS, { r: 40, h: 26, small: false }); key('pg-s', 'rise', 0, 0); ramp('pg-s', 'rise', t10('coat-check'), .6, 0, 1, 'linear');
  label('l-db', 'database', B.W(430, 245), t10('database'), { px: 18 });
  bead('look', P_.teal, B.W(-280, 110)); send('look', [B.W(-270, 110), B.W(120, 210), B.W(380, 175)], t10('looks'), .8);
  bead('look2', P_.teal, B.W(380, 175)); send('look2', [B.W(380, 175), B.W(120, 210), B.W(-270, 110)], t10('database') + .1, .7);
  // "or a J-W-T": the ticket goes, the teal wristband drops in where it lay
  gone('ticket', t10('j-w-t') - .3);
  put('jwt', 'wristband', 'The JWT: a teal festival wristband, its tag printed JWT.', B.W(-330, 85), { r: 92 }, { rot: Math.PI / 4 }); key('jwt', 'in', 0, 0); key('jwt', 'seal', 0, 0); ramp('jwt', 'in', t10('j-w-t'), .45, 0, 1, 'eout');
  label('l-jwt', 'JSON Web Token', B.W(-330, 230), t10('json'), { px: 22 });
  // scene 11: "tamper-proof festival wristband signed with a secret stamp": it lights, the seal stamps
  ramp('jwt', 'glow', t11('festival'), .4, 0, .8); key('jwt', 'glow', t11('every'), .8); key('jwt', 'glow', t11('every') + .4, .2);
  ramp('jwt', 'seal', t11('signed') - .1, .5, 0, 1, 'eout'); key('jwt', 'glow', t11('signed') + .3, .8); key('jwt', 'glow', t11('signed') + .5, 1.0); key('jwt', 'glow', t11('stamp') + .4, .8);
  // "they flash that wristband": a teal ball wearing a small band rolls the track through the gate; the gate lights;
  // "your server instantly knows who they are": a tick
  const lane = (f) => [gx, gz + 430 - f * 900];
  put('wearer', 'token', 'A request: a teal ball.', lane(0), { kind: 'bead', color: P_.teal, size: 13 }, { a: 0 });
  put('band2', 'wristband', 'A small teal band round the ball: its JWT.', lane(0), { r: 20 }, { a: 0, rot: Math.PI / 4 });
  for (const id of ['wearer', 'band2']) send(id, [lane(.05), lane(.47), lane(.95)], t11('sends'), 2.4, { keep: true, ease: 'linear' });
  ramp('gate', 'pass', t11('flash'), .3, 0, 1); key('gate', 'pass', t11('flash') + 1.2, 1); key('gate', 'pass', t11('flash') + 1.6, 0);
  put('ok-who', 'status', 'A teal tick: it knows who.', B.W(170, -170), { kind: 'ok' }, { y: 0 }); key('ok-who', 'in', 0, 0); ramp('ok-who', 'in', t11('knows'), .3, 0, 1, 'eout');
  // "without checking the database every time": "no lookup" by the small database
  label('l-nolook', 'no lookup', B.W(430, 285), t11('checking'), { px: 18, color: P_.tealDeep });
  unlabel('l-db', t11('checking') - .3, .25);

  // ═════════ scene 12 · authorization (station authz, panel 03) ═════════
  const C = at('authz'), G2 = C.W(-40, -30), [hx, hz] = G2, DX = 330;
  const VC = fit(C.st, [...box(G2, 90, 60, 240), [hx, 0, hz + 420], [hx + DX, 0, hz + 420], [hx, 0, hz - 430], [hx + DX, 0, hz - 430], ...ends('Alex → Alex', [hx - 150, hz + 420 - .12 * 850 + 40], 18, 'z'), ...ends('Alex → Jordan', [hx + DX + 150, hz + 420 - .12 * 850 + 40], 18, 'z'), ...box(C.W(-260, -150), 40, 40, 64)], { pad: .06 }).orbit;
  go(t12('authorization'), t12('authorization') + 1.0, VC); hold(t12('authorization') + 1.0, t13('and'), VC, .96);
  const laneT = (f) => [hx, hz + 420 - f * 850], laneC = (f) => [hx + DX, hz + 420 - f * 850];
  put('laneT', 'track', 'The teal lane through the gate: allowed.', C.st, { points: [laneT(0), laneT(1)].map(([x, z]) => [x - C.st[0], z - C.st[1]]), color: P_.teal, w: 40 }); key('laneT', 'draw', 0, 0); ramp('laneT', 'draw', t12('authorization') + .5, .8, 0, 1, 'eout');
  put('laneC', 'track', 'The coral lane: not yours.', C.st, { points: [laneC(0), laneC(.47)].map(([x, z]) => [x - C.st[0], z - C.st[1]]), color: P_.coral, w: 40 }); key('laneC', 'draw', 0, 0); ramp('laneC', 'draw', t12('authorization') + .7, .8, 0, 1, 'eout');
  put('gate2', 'gate', 'The same gate: ALLOWED? over it.', G2, { variant: 'auth' }, { a: 0 }); grow('gate2', t12('answers') - .2); key('gate2', 'band', 0, 0);
  label('allowed', 'ALLOWED?', G2, t12('answers') - .2, { px: 30, face: 'strong', along: 'stand', y: 290 });
  // "logged in as Alex": Alex's own photo runs the teal lane and through
  put('cardA', 'block', 'A teal card "Alex → Alex photo": Alex asks for Alex\'s own photo.', laneT(0), { w: 150, h: 8, d: 58, top: 'Alex → Alex photo', color: P_.tealSoft, face: 'code' }, { a: 0 });
  send('cardA', [laneT(.05), laneT(.5), laneT(.8)], t12('alex'), 1.6, { keep: true });
  ramp('gate2', 'pass', t12('alex') + .6, .3, 0, 1); key('gate2', 'pass', t12('doesn\'t') + .4, 1); key('gate2', 'pass', t12('doesn\'t') + .7, 0);
  // "delete Jordan's photos": Alex asking for Jordan's photo runs the coral lane into DENIED
  put('denied', 'block', 'A coral wall: DENIED.', laneC(.47), { w: 170, h: 96, d: 34, front: 'DENIED', color: P_.coral, ink: '#fbefe8', face: 'strong' }, { a: 0 }); grow('denied', t12('delete') - .2);
  put('cardJ', 'block', 'A coral card "Alex → Jordan photo": Alex asks for Jordan\'s photo.', laneC(0), { w: 150, h: 8, d: 58, top: 'Alex → Jordan photo', color: P_.coralSoft, face: 'code' }, { a: 0 });
  send('cardJ', [laneC(.05), laneC(.36)], t12('delete'), 1.0, { keep: true, ease: 'ein' });
  ramp('denied', 'glow', t12('photos') - .1, .2, 0, 1); key('denied', 'glow', t12('photos') + .6, 1); key('denied', 'glow', t12('photos') + 1, 0);
  label('l-aa', 'Alex → Alex', [laneT(.12)[0] - 150, laneT(.12)[1] + 40], t12('alex'), { px: 18, along: 'z', color: P_.tealDeep });
  label('l-aj', 'Alex → Jordan', [laneC(.12)[0] + 150, laneC(.12)[1] + 40], t12('jordan\'s'), { px: 18, along: 'z', color: P_.coralDeep });
  // "checks ownership before handing anything back": a padlock beside the gate
  put('lock', 'balancer', 'A small porcelain padlock block: ownership checked.', C.W(-260, -150), { size: 64 }, { a: 0 }); grow('lock', t12('ownership') - .1);

  // ═════════ scene 13 · rate limit (station ratelimit, panel 04) ═════════
  const D = at('ratelimit'), G3 = D.W(-30, 0), SRV3 = D.W(330, -175), SH = D.W(230, 175), GAU = D.W(-230, 80);
  const VD = fit(D.st, [...box(G3, 120, 70, 260), ...box(D.W(-460, -170), 170, 170, 30), ...box(D.W(-470, 170), 80, 64, 40), ...box(SRV3, 120, 75, 92), ...box(SH, 60, 30, 150), ...ends('Too Many Requests', D.W(250, 300), 18), ...ends('5 / hour', D.W(-230, 200), 20), ...ends('Bots', D.W(-470, 280), 20), ...ends('API Server', D.W(330, -60), 20)], { pad: .05 }).orbit;
  go(t13('and'), t13('and') + 1.0, VD); hold(t13('and') + 1.0, END - .9, VD, .96);
  put('users3', 'crowd', '10K users: an oval crowd of little ink figures.', D.W(-460, -170), { kind: 'people', n: 300, rx: 165, rz: 165, seed: 31, scale: 1.3 }); key('users3', 'count', 0, 0); ramp('users3', 'count', t13('and') + .5, 1.0, 0, 1, 'eout'); run('users3', 'walk', t13('and'), END, .5);
  put('bots3', 'crowd', 'Bots: coral clay robots.', D.W(-470, 170), { kind: 'bots', n: 14, rx: 80, rz: 64, seed: 5 }); key('bots3', 'count', 0, 0); ramp('bots3', 'count', t13('and') + .6, .8, 0, 1, 'eout'); run('bots3', 'walk', t13('and'), END, .9);
  label('l-bots3', 'Bots', D.W(-470, 280), t13('and') + .8, { px: PX, color: P_.coralDeep });
  put('gate3', 'gate', 'The Security Gate: Auth · Authz · 5/hr across its opening.', G3, { variant: 'security' }, { a: 0 }); grow('gate3', t13('and') + .4);
  key('gate3', 'pill', 0, 0); key('gate3', 'pill', t13('bouncer') - .01, 0); key('gate3', 'pill', t13('bouncer'), 1); key('gate3', 'pill', t13('bouncer') + .5, 2);
  put('server3', 'server', 'API Server.', SRV3, {}, { a: 0 }); grow('server3', t13('and') + .5);
  label('l-srv3', 'API Server', D.W(330, -60), t13('and') + .8, { px: PX });
  // "a Rate Limiter: Free accounts get five AI renders per hour": the 5/hr pill lights, the gauge beside swings up
  key('gate3', 'pill', t13('limiter') - .01, 2); key('gate3', 'pill', t13('limiter'), 3);
  put('gauge', 'gauge', 'The rate limiter\'s dial: 5 an hour.', GAU, { r: 62 }, { a: 0 }); key('gauge', 'level', 0, 0); grow('gauge', t13('limiter') - .1); ramp('gauge', 'level', t13('five'), .9, 0, .82, 'eout');
  label('l-limit', '5 / hour', D.W(-230, 200), t13('hour'), { px: PX });
  // teal requests pass through to the server
  path('pass1', 'A dashed teal path: users through the gate to the server.', D, [[-330, -80], [-90, 20], [60, -40], [230, -150]], { beads: 3 }); flowOn('pass1', t13('and') + .9, END, .4);
  label('l-ok', 'Allowed', D.W(160, -60), t13('limiter') + .4, { px: 18, color: P_.tealDeep });
  // "The bots slam into a wall of four-twenty-nine": the shield comes up; coral requests bounce off it
  put('shield', 'shield', 'The 429 shield: glowing coral, "429".', SH, { text: '429', w: 110, h: 138 }, { a: 0 }); key('shield', 'in', 0, 0); key('shield', 'glow', 0, 0);
  show('shield', t13('slam') - .2); ramp('shield', 'in', t13('slam') - .2, .4, 0, 1, 'eout'); ramp('shield', 'glow', t13('slam'), .4, 0, 1);
  for (let k = 0; k < 6; k++) {
    const t = t13('slam') + .5 + k * .55, id = `hit${k}`;
    bead(id, P_.coral, D.W(-380, 140)); send(id, [D.W(-360, 150 + (k % 2) * 30), D.W(80, 175 + (k % 3) * 12), D.W(40, 230 + (k % 2) * 20)], t, .7, { ease: 'linear' });
    key('shield', 'hit', t + .45, 0); key('shield', 'hit', t + .5, 1); key('shield', 'hit', t + .8, 0);
  }
  label('l-429', 'Too Many Requests', D.W(250, 300), t13('too'), { px: 18, color: P_.coralDeep });
  // "Your wallet stops burning": the status turns teal
  status('hud-protected', 'STATUS · PROTECTED', t13('wallet'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  go(END - .9, END, iso(station('freeze'), 0, 0, 1000));
  settle();
  return 'Pirates: nightmares, auth, authz, rate limit (ref flow-ch02, plan v2).';
}
