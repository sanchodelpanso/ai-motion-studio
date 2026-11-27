// Pirates (scenes 9–13, 141.6–232.7 s), take pirates@paper: the creator's chapter 02 flow (refs/flow-ch02-auth-rate-
// limit.png), each station laid out on its panel's own pixels at its own scale (stage.mjs panel(): 1 mm a pixel),
// framed as the panel is: nightmares (9, panel 01), auth (10–11, panel 02), authz (12, panel 03), ratelimit (13,
// panel 04). Pieces still arrive on the words that name them (plan v2); the finished frame of each beat is its panel.
import { station, panel, iso, box, kit, P_, PANEL_O , ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, hop, put, show, hide, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t9 = (w, n) => T('two-nightmares', w, n), t10 = (w, n) => T('who-are-you', w, n), t11 = (w, n) => T('the-wristband', w, n), t12 = (w, n) => T('allowed', w, n), t13 = (w, n) => T('rate-limit', w, n);
  const END = X.L, LX = 13;
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 9, ...(o.head === 0 && { head: 0 }), dash: o.dash ?? 9 }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, w: o.w ?? 40 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };
  /** a name standing up facing the camera (the panels write most names flat to the screen) */
  const tag = (id, text, at, t, o = {}) => label(id, text, at, t, { px: o.px ?? LX, along: 'stand', y: o.y ?? 0, face: o.face ?? 'code', ...(o.color && { color: o.color }) });

  // ═════════ scene 9 · two nightmares (panel 01) ═════════
  const A = panel('nightmares', 322), R = A.R;
  camera(A.view(1.08)); hold(0, t10('you') - .02, A.view(1.08), .95);
  put('users', 'crowd', 'Users from Reddit: a dense crowd of little ink figures, running off the left edge.', R(70, 130), { kind: 'people', n: 560, rx: 185, rz: 185, seed: 21, scale: .9 });
  key('users', 'count', 0, 0); ramp('users', 'count', .1, 1.6, 0, 1, 'eout'); run('users', 'walk', 0, t10('you') + 1, .5);
  put('server', 'server', 'API Server: a porcelain block, "API Server" on its side, a gear on its top.', R(512, 168), { text: 'API Server' }, { a: 0, sc: .58, rot: Math.PI / 2 }); grow('server', .2, { sc: .58 });
  // the requests: dashed curves from the crowd into the server, teal ones and (from the bots, later) coral ones
  [[[195, 160], [275, 150], [335, 146], [428, 150]], [[150, 192], [205, 196], [265, 210], [300, 205]]].forEach((pts, k) => { path(`u${k}`, 'A dashed path from the users toward the API Server, teal requests riding it.', A, pts, { beads: 2 }); flowOn(`u${k}`, .3 + k * .15, t10('you'), .4); });
  // "no lock on the door": object storage (the glass box) and someone beside it; "change a user ID in the URL"
  put('box', 'glasscube', 'Object Storage: a frosted glass box of photos.', R(428, 268), { size: 150 }, { a: 0, sc: .36 }); grow('box', t9('first'), { sc: .36 });
  tag('l-box', 'Object Storage', R(520, 300), t9('first') + .3);
  put('thief', 'crowd', 'Someone: one coral figure by the box.', R(283, 262), { kind: 'people', n: 1, rx: 4, rz: 4, seed: 2, scale: 2.6, color: P_.coralDeep });
  put('padlock', 'balancer', 'An open padlock on the box: no lock on the door.', R(468, 246), { size: 56 }, { a: 0, rot: Math.PI / 4 }); key('padlock', 'lock', 0, 1); K.pop('padlock', t9('lock') - .1); K.gone('padlock', t9('second'));
  for (let k = 0; k < 3; k++) { put(`stolen${k}`, 'photocard', 'A private photo flying out of the box to the person.', R(420, 262), { photo: k % 2 ? 'vibelens-portrait' : 'vibelens-home-photo', w: 46, d: 36 }, { a: 0, y: 24 }); send(`stolen${k}`, [R(420, 258), R(345, 236), R(300, 256)], t9('downloading') + k * .45, .85); }
  { const V1 = K.view(['thief', 'box', 'padlock'], { pad: .14, top: .13, pts: [R(318, 300), R(318, 280)] }); go(t9('first') - .2, t9('someone') + .7, V1); go(t9('second') - .3, t9('second') + .8, A.view(1.08)); }
  key('thief', 'count', 0, 0); ramp('thief', 'count', t9('someone'), .3, 0, 1);
  put('grab', 'path', 'A curved ink arrow between the figure and the box.', A.st, { points: A.rel([[300, 248], [345, 232], [392, 246]]), color: P_.ink, beads: 0, dash: 30 }); key('grab', 'draw', 0, 0); ramp('grab', 'draw', t9('lock'), .5, 0, 1, 'eout');
  tag('uid1', '?user_id=402', R(318, 280), t9('change'));
  unlabel('uid1', t9('url') - .05, .25);
  tag('uid2', '?user_id=403', R(318, 280), t9('url') + .2, { color: P_.coralDeep });
  tag('l-priv', 'private photo', R(318, 300), t9('private'));
  ramp('box', 'glow', t9('downloading'), .4, 0, 1);
  // "Second": the ID swap leaves (the box and its name stay, as the panel has them)
  const tSec = t9('second');
  sink('thief', 'count', tSec); key('grab', 'draw', tSec, 1); key('grab', 'draw', tSec + .3, 0); unlabel('uid2', tSec); unlabel('l-priv', tSec); to('box', 'glow', tSec, 0, .4);
  // "a ten-line bot … spams … ten thousand times an hour": the bots, coral requests into the server
  put('bots', 'crowd', 'Bots: a knot of chunky coral clay robots.', R(160, 288), { kind: 'bots', n: 14, rx: 42, rz: 38, seed: 3, scale: .7 });
  key('bots', 'count', 0, 0); ramp('bots', 'count', t9('ten-line') - .2, .7, 0, 1, 'eout'); run('bots', 'walk', t9('bot'), t10('you') + 1, .9);
  tag('l-bots', 'Bots', R(110, 312), t9('bot'), { color: P_.coralDeep });
  [[[235, 100], [360, 100], [430, 128]], [[230, 252], [300, 232], [430, 186]], [[185, 262], [245, 230], [300, 236], [432, 200]]].forEach((pts, k) => { path(`b${k}`, 'A dashed coral path, coral requests riding it fast.', A, pts, { col: P_.coral, beads: 3 }); flowOn(`b${k}`, t9('spams') + k * .15, t10('you'), 1.0); });
  // "Every AI image costs you real money … your credit card is bleeding": the server turns coral; its tally
  ramp('server', 'hot', t9('costs'), 4.0, 0, 1, 'linear');
  label('l-rate', '10K REQ/HR · BLEEDING $', R(560, 212), t9('ten', 0) + .1, { px: 12, along: 'z' });
  status('hud-attacked', 'STATUS · ATTACKED', t9('credit'), t10('you') + .5);

  // ═════════ scenes 10–11 · authentication (panel 02) ═════════
  const B = panel('auth', 322), Q = B.R;
  hop(t10('you'), t10('you') + 1.1, B.view(1.08)); hold(t10('you') + 1.1, t12('authorization'), B.view(1.08), .95);
  // "Authentication, Authorization, and Rate Limiting": the three words stacked large, then they go
  [['Authentication', 'authentication', 'gate', { variant: 'auth', text: 'WHO?' }], ['Authorization', 'authorization', 'gate', { variant: 'auth', text: 'ALLOWED?' }], ['Rate Limiting', 'rate', 'gauge', { r: 62 }]].forEach(([s, w, type, params], k) => {
    const pid = `three-p${k}`, lid = `three${k}`, sc = type === 'gauge' ? .62 : .5, xs = [[208, 328, 448], [262, 328, 394], [170, 328, 486]], at3 = (j) => Q(xs[j][k], 218), lab = (j) => Q(xs[j][k], type === 'gauge' ? 246 : 256);
    put(pid, type, `${s}: a small piece of its own.`, at3(0), params, { a: 0, sc, ...(type === 'gauge' && { rot: Math.PI / 4 }) }); grow(pid, t10(w) - .1, { sc }); if (type === 'gauge') { key(pid, 'level', 0, .5); } else key(pid, 'band', 0, 0);
    tag(lid, s, lab(0), t10(w), { px: 18, face: 'strong', color: k === 0 ? P_.tealDeep : P_.ink }); K.rel(lid, { role: 'name', of: pid });
    for (const id of [pid, lid]) { const f = id === pid ? at3 : lab; for (const [tt, j] of [[t10('lump') - .05, 0], [t10('together') + .3, 1], [t10('split') - .05, 1], [t10('cleanly') + .1, 2]]) { const q = f(j); key(id, 'at.x', tt, q[0], 'eio'); key(id, 'at.z', tt, q[1], 'eio'); } }
    gone(pid, t10('authentication', 1) - .45 + k * .06); unlabel(lid, t10('authentication', 1) - .45 + k * .06, .3);
  });
  // "who are you?": the gate, WHO? round its arch, its coral wristband on the peg; the teal track through it
  put('gate', 'gate', 'The auth gate: a porcelain arch, WHO? round its top, a coral wristband on its peg.', Q(348, 262), { variant: 'auth', text: 'WHO?' }, { a: 0, sc: 1.05 }); grow('gate', t10('authentication', 1), { sc: 1.05 }); key('gate', 'band', 0, 0);
  for (const key of ['hidden|three-p2|three-p1', 'hidden|three-p1|three-p0', 'hid|three-p1|three-p0', 'hid|three-p2|three-p1', 'cover|three-p2|three-p1', 'cover|three-p1|three-p0']) X.allow(key, 'on "lump these together" the three pieces bunch up for a moment: the narration\'s point, before they split');
  X.allow('hidden|lane|gate', 'the lane runs through the gate\'s opening: the arch stands over it by design');
  X.allow('hidden|ball0|gate', 'the request rolls through the gate\'s opening (a moment inside the arch)');
  X.allow('hidden|ball1|gate', 'the request rolls through the gate\'s opening (a moment inside the arch)');
  track('lane', 'A wide teal floor track through the gate, its chevrons running.', B, [[232, 300], [522, 152]]); ramp('lane', 'draw', t10('answers') + .2, .8, 0, 1, 'eout'); run('lane', 'flow', t10('answers') + .6, t12('authorization'), .8);
  // "sign in with Oh-Auth, Continue with Google": a sign-in card, Google's logo; "Once verified": a tick
  put('signin', 'uicard', 'A sign-in card: SIGN IN, a Google button.', Q(110, 120), { title: 'SIGN IN', button: 'GOOGLE', w: 112, d: 84 }); key('signin', 'in', 0, 0); ramp('signin', 'in', t10('continue') - .2, .35, 0, 1, 'eout');
  logo('lg-google', 'logo-google', 'Google', Q(205, 78), t10('google') - .1, t10('either'), { size: 52 });
  ramp('signin', 'press', t10('verified') - .1, .25, 0, 1); put('ok-in', 'status', 'A teal tick: verified.', Q(170, 165), { kind: 'ok' }, { sc: .8 }); key('ok-in', 'in', 0, 0); ramp('ok-in', 'in', t10('verified'), .3, 0, 1, 'eout');
  for (const id of ['signin', 'ok-in']) sink(id, 'in', t10('either'));
  // "a Session Cookie, like a coat-check ticket the server looks up in a database": a ticket; a bead to a small
  // database at the lower right and back
  put('ticket', 'token', 'A session ticket: a flat teal tile printed "session #81".', Q(150, 232), { kind: 'request', text: 'session #81', w: 96, d: 46 }, { a: 0, rot: Math.PI / 4 });
  K.pop('ticket', t10('session'));
  put('pg-s', 'postgres', 'A small database.', Q(565, 262), { r: 38, h: 24, small: false }); key('pg-s', 'rise', 0, 0); ramp('pg-s', 'rise', t10('coat-check'), .6, 0, 1, 'linear');
  tag('l-db', 'database', Q(565, 312), t10('database'));
  bead('look', P_.teal, Q(190, 245), { r: 11 }); send('look', [Q(195, 245), Q(380, 300), Q(540, 270)], t10('looks'), .9);
  bead('look2', P_.teal, Q(540, 270), { r: 11 }); send('look2', [Q(540, 270), Q(380, 300), Q(195, 245)], t10('database') + .1, .8);
  // "or a J-W-T": the ticket goes; the teal wristband drops where it lay
  gone('ticket', t10('j-w-t') - .3);
  put('jwt', 'wristband', 'The JWT: a teal festival wristband, its tag printed JWT, a silver seal.', Q(140, 218), { r: 80 }, { rot: Math.PI / 4 }); key('jwt', 'in', 0, 0); key('jwt', 'seal', 0, 0); ramp('jwt', 'in', t10('j-w-t'), .45, 0, 1, 'eout');
  tag('l-jwt', 'JSON Web Token', Q(120, 305), t10('json'));
  // scene 11: "a tamper-proof festival wristband signed with a secret stamp": it lights; the seal stamps
  ramp('jwt', 'glow', t11('festival'), .4, 0, .8); ramp('jwt', 'seal', t11('signed') - .1, .5, 0, 1, 'eout'); key('jwt', 'glow', t11('every'), .8); key('jwt', 'glow', t11('every') + .4, .2);
  // (it comes up large while it is described: "a tamper-proof festival wristband signed with a secret stamp")
  key('jwt', 'at.sc', 0, 1); key('jwt', 'at.sc', t11('think'), 1); key('jwt', 'at.sc', t11('think') + .5, 1.75, 'bout'); key('jwt', 'at.sc', t11('sends') - .5, 1.75); key('jwt', 'at.sc', t11('sends'), 1, 'eio');
  key('jwt', 'at.y', 0, 0); key('jwt', 'at.y', t11('think'), 0); key('jwt', 'at.y', t11('think') + .5, 40, 'eout'); key('jwt', 'at.y', t11('sends') - .5, 40); key('jwt', 'at.y', t11('sends'), 0, 'ein');
  // "they flash that wristband": big teal balls roll along the track through the gate; the gate lights; a tick
  const L = (f) => Q(232 + f * 290, 300 - f * 148);
  ['ball0', 'ball1'].forEach((id, k) => { put(id, 'token', 'A request: a big teal ball.', L(0), { kind: 'bead', color: P_.teal, size: 22 }, { a: 0 }); send(id, [L(.05), L(.5), L(.97)], t11('sends') + k * 1.0, 2.2, { ease: 'linear' }); });
  ramp('gate', 'pass', t11('flash'), .3, 0, 1); key('gate', 'pass', t11('flash') + 1.4, 1); key('gate', 'pass', t11('flash') + 1.8, 0);
  put('ok-who', 'status', 'A teal tick: it knows who.', Q(470, 95), { kind: 'ok' }, { sc: .9 }); key('ok-who', 'in', 0, 0); ramp('ok-who', 'in', t11('knows'), .3, 0, 1, 'eout');
  // "without checking the database every time": "no lookup" by the small database
  unlabel('l-db', t11('checking') - .3, .25); tag('l-nolook', 'no lookup', Q(565, 312), t11('checking'), { color: P_.tealDeep });

  // ═════════ scene 12 · authorization (panel 03) ═════════
  const C = panel('authz', 345), S = C.R;
  hop(t12('authorization'), t12('authorization') + 1.1, C.view(1.08)); hold(t12('authorization') + 1.1, t13('and'), C.view(1.08), .95);
  track('laneT', 'The teal lane through the gate: allowed.', C, [[-30, 352], [632, -26]], { w: 46 }); ramp('laneT', 'draw', t12('authorization') + .5, .9, 0, 1, 'eout');
  track('laneC', 'The coral lane: not yours.', C, [[226, 352], [470, 212]], { col: P_.coral, w: 46 }); ramp('laneC', 'draw', t12('authorization') + .7, .7, 0, 1, 'eout');
  put('laneC2', 'track', 'The coral lane beyond the wall.', C.st, { points: C.rel([[520, 184], [640, 115]]), color: P_.coral, w: 46, head: 0 }); key('laneC2', 'draw', 0, 0); ramp('laneC2', 'draw', t12('delete'), .5, 0, 1, 'eout');
  put('gate2', 'gate', 'The gate again: ALLOWED? round its arch.', S(322, 168), { variant: 'auth', text: 'ALLOWED?' }, { a: 0, sc: .82 }); grow('gate2', t12('answers') - .2, { sc: .82 }); key('gate2', 'band', 0, 0);
  // "logged in as Alex": Alex's own photo runs the teal lane, through
  const lt = (f) => S(-30 + f * 662, 352 - f * 378), lc = (f) => S(226 + f * 244, 352 - f * 140);
  put('cardA', 'block', 'A teal card "Alex → Alex photo": Alex asks for Alex\'s own photo.', lt(.1), { w: 52, h: 8, d: 120, top: 'Alex → Alex / photo', color: P_.tealSoft, face: 'code' }, { a: 0 });
  send('cardA', [lt(.12), lt(.47)], t12('alex'), 1.4, { keep: true });
  ramp('gate2', 'pass', t12('alex') + .9, .3, 0, 1); key('gate2', 'pass', t12('doesn\'t') + .6, 1); key('gate2', 'pass', t12('doesn\'t') + .9, 0);
  label('l-aa', 'Alex → Alex', S(178, 196), t12('alex'), { px: 15, along: 'z' });
  // "delete Jordan's photos": Alex asking for Jordan's photo runs the coral lane into DENIED
  put('denied', 'block', 'A coral wall across the coral lane: DENIED.', S(488, 200), { w: 100, h: 78, d: 26, front: 'DENIED', color: P_.coral, ink: '#fbefe8', face: 'strong' }, { a: 0 }); grow('denied', t12('delete') - .2);
  put('cardJ', 'block', 'A coral card "Alex → Jordan photo": Alex asks for Jordan\'s photo.', lc(.1), { w: 52, h: 8, d: 120, top: 'Alex → Jordan / photo', color: P_.coralSoft, face: 'code' }, { a: 0 });
  send('cardJ', [lc(.1), lc(.6)], t12('delete'), .9, { keep: true, ease: 'ein' });
  ramp('denied', 'glow', t12('photos') - .1, .2, 0, 1); key('denied', 'glow', t12('photos') + .6, 1); key('denied', 'glow', t12('photos') + 1, 0);
  label('l-aj', 'Alex → Jordan', S(420, 300), t12('jordan\'s'), { px: 15, along: 'z', color: P_.coralDeep });
  // "checks ownership before handing anything back": a padlock by the gate
  put('lock', 'balancer', 'A small porcelain padlock block: ownership checked.', S(335, 232), { size: 48 }, { a: 0, rot: Math.PI / 4 }); grow('lock', t12('ownership') - .1);

  // ═════════ scene 13 · rate limit (panel 04) ═════════
  const D = panel('ratelimit', 345), U = D.R;
  hop(t13('and'), t13('and') + 1.1, D.view(1.08)); hold(t13('and') + 1.1, END - 1.0, D.view(1.08), .95);
  put('users3', 'crowd', '10K users: a dense crowd of little ink figures.', U(150, 215), { kind: 'people', n: 480, rx: 160, rz: 160, seed: 31, scale: .95 }); key('users3', 'count', 0, 0); ramp('users3', 'count', t13('and') + .4, 1.0, 0, 1, 'eout'); run('users3', 'walk', t13('and'), END, .5);
  label('l-users3', '10K Users', U(118, 352), t13('and') + .8, { px: 12, along: 'z' });
  put('bots3', 'crowd', 'Bots: coral clay robots.', U(248, 318), { kind: 'bots', n: 14, rx: 40, rz: 34, seed: 5, scale: .7 }); key('bots3', 'count', 0, 0); ramp('bots3', 'count', t13('and') + .5, .8, 0, 1, 'eout'); run('bots3', 'walk', t13('and'), END, .9);
  label('l-bots3', 'Bots', U(196, 332), t13('and') + .8, { px: 12, along: 'z', color: P_.coralDeep });
  put('gate3', 'gate', 'The Security Gate: Auth · Authz · 5/hr across its opening.', U(418, 238), { variant: 'security' }, { a: 0, sc: .68 }); grow('gate3', t13('and') + .3, { sc: .68 });
  key('gate3', 'pill', 0, 0); key('gate3', 'pill', t13('bouncer') - .01, 0); key('gate3', 'pill', t13('bouncer'), 1); key('gate3', 'pill', t13('bouncer') + .5, 2);
  put('server3', 'server', 'API Server.', U(535, 140), { text: 'API Server' }, { a: 0, sc: .55, rot: Math.PI / 2 }); grow('server3', t13('and') + .4, { sc: .55 });
  label('l-ok', 'Allowed', U(548, 192), t13('limiter') + .4, { px: 12, along: 'z', color: P_.tealDeep });
  K.link('t-in', 'gate3', 'server3', { kind: 'track', w: 22, gap0: -40 }); ramp('t-in', 'draw', t13('limiter'), .4, 0, 1, 'eout');
  // "a Rate Limiter: Free accounts get five AI renders per hour": the 5/hr pill lights; a dial beside the gate swings
  key('gate3', 'pill', t13('limiter') - .01, 2); key('gate3', 'pill', t13('limiter'), 3);
  put('gauge', 'gauge', 'The rate limiter\'s dial: 5 an hour.', U(215, 52), { r: 62 }, { a: 0, sc: .7, rot: Math.PI / 4 }); key('gauge', 'level', 0, 0); grow('gauge', t13('limiter') - .1, { sc: .7 }); ramp('gauge', 'level', t13('five'), .9, 0, .82, 'eout');
  tag('l-limit', '5 renders / hour', U(215, 100), t13('hour'));
  // teal requests through the gate to the server
  [[[300, 198], [345, 214], [385, 220]], [[285, 255], [330, 250], [385, 242]]].forEach((pts, k) => { path(`pass${k}`, 'A dashed teal path from the users into the gate.', D, pts, { beads: 2, r: 8 }); flowOn(`pass${k}`, t13('and') + .9 + k * .2, END, .45); });
  // "The bots slam into a wall of four-twenty-nine": the shield comes up glowing; coral requests bounce off it
  put('shield', 'shield', 'The 429 shield: glowing coral, "429", in the bots\' lane.', U(372, 296), { text: '429', w: 110, h: 138 }, { a: 0, sc: .62, rot: Math.PI / 4 }); key('shield', 'in', 0, 0); key('shield', 'glow', 0, 0);
  show('shield', t13('slam') - .2); ramp('shield', 'in', t13('slam') - .2, .4, 0, 1, 'eout'); ramp('shield', 'glow', t13('slam'), .4, 0, 1);
  for (let k = 0; k < 7; k++) {
    const t = t13('slam') + .45 + k * .5, id = `hit${k}`;
    bead(id, P_.coral, U(250, 330), { r: 9 }); send(id, [U(250, 330 - (k % 2) * 10), U(338, 306 + (k % 3) * 5), U(300 + (k % 2) * 20, 345)], t, .75, { ease: 'linear' });
    key('shield', 'hit', t + .48, 0); key('shield', 'hit', t + .53, 1); key('shield', 'hit', t + .8, 0);
  }
  tag('l-429', 'Too Many Requests', U(420, 350), t13('too'), { color: P_.coralDeep });
  status('hud-protected', '10K USERS · PROTECTED', t13('wallet'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  hop(END - 1.0, END, iso(station('freeze'), 0, 0, ENTRY_O));
  settle();
  return 'Pirates on the creator\'s chapter 02 panels, laid out on their own pixels and framed as they are.';
}
