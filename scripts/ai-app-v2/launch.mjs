// Launch (scenes 4–8, 53.8–141.6 s), take launch@paper: staged round the phone the opening leaves (JOIN: one phone, no
// camera trip to another, comment 12), on the layout of the creator's picture scenes/refs/image-1795807460625.png
// (comment 27): the phone at the left, the API Server in the middle, the AI model behind at the right, places 2 and 3
// to the right as dashed slots (comment 24). Re-staged 2026-11-27 on comments 13–34 (docs/staging-checks/3-restage.md,
// E3), then on the pilot's four reviews (teacher, staging, art director, motion): the server framed in the middle with
// its name printed on its face; the photo's result landing on the phone's photo on "back"; the values copied into
// Postgres as they are written, so the restart wipes only the server's; the tables rising out of Postgres, large enough
// to read; object storage as the reference draws it (the frosted cube left of the pail); the URL a large upright chip
// riding server → Postgres into a new row; "one server, one database, one bucket" lifting each piece on its word;
// ten project tiles centred in front of the system; Reddit's orange stream into the whole system, then a pull-back.
import { station, P, iso, kit, P_, JOIN, RIGHT, DOWN, S2, SIN, PITCH, FACE, ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, cam, go, hold, hop, put, show, hide, ramp, run, grow, gone, logo, logos, status, settle, pop, nudge, clear, fly, tap, healthy, link, runLink, linkPts, reply, slot, fill, storage, word, view, aside, send, foot, lp } = K;
  const t4 = (w, n) => T('friday-night', w, n), t5 = (w, n) => T('the-brain', w, n), t6 = (w, n) => T('long-memory', w, n), t7 = (w, n) => T('the-bucket', w, n), t8 = (w, n) => T('stop-here', w, n);
  const st = station('roadmap'), END = X.L, at = (u, v) => P(st, u, v), down = ([x, z], d) => [+(x + DOWN[0] * d / SIN).toFixed(1), +(z + DOWN[1] * d / SIN).toFixed(1)];

  // the pieces, on the reference's layout round the phone (screen mm off the station's middle)
  // (screen terms: u mm to the right, v mm down the frame, from a point on the paper)
  const scr = (c, u, v) => [+(c[0] + RIGHT[0] * u + DOWN[0] * v / SIN).toFixed(1), +(c[1] + RIGHT[1] * u + DOWN[1] * v / SIN).toFixed(1)];
  const PH = JOIN.phone.at, SRV = at(410, 30), AIM = at(640, -120), PG = at(870, 20), C3 = at(660, 195), BKT = at(660 + 75, 195);
  camera(JOIN.view);
  put('phone', 'phone', 'The VibeLens phone standing, the same one the opening left: its screen wiped from the selfie to the home screen (a photo, the teal Generate button, the progress bar).', PH, JOIN.phone.params, { rot: JOIN.phone.rot, sc: JOIN.phone.sc });
  key('phone', 'next', 0, 1); key('phone', 'progress', 0, 0); key('phone', 'result', 0, 0); key('phone', 'glow', 0, 0);
  // (the server's name printed on its long front face, reading up to the right, as the reference: comments 15 and 18)
  put('server', 'server', 'API Server: a crisp porcelain block, "API Server" printed on its front face, a gear pressed into its top.', SRV, { text: 'API Server' }, { a: 0, rot: Math.PI / 2 });
  put('pg', 'postgres', 'PostgreSQL: three porcelain discs that drop on one after another, a teal and a coral ring, the small stack beside.', PG, { r: 66 });
  key('pg', 'rise', 0, 0);
  // object storage as the reference (comment 28): the frosted cube at the left, the pail with its sheet at the right
  storage('bucket', BKT, { a: 0, rot: Math.PI / 4, glass: 'left', sc: .85, apart: 150 });
  X.allow('hidden|p-req|req', 'the photo rides the track it travels on: it covers the stretch under it');
  X.allow('linkend|t-s3|to', 'the creator: an arrow either touches the wall or keeps a full gap: this one keeps a clear gap before the cube so its head shows');
  X.allow('stolen|phone', 'the phone stays whole at the left as the client: the creator\'s layout picture (comment 27) frames it this large beside the centred server, and comment 29 asks that no piece be cut by the frame');
  key('bucket', 'paper', 0, 1);
  put('aimodel', 'gpu', 'The AI image model: three tall porcelain slabs, a chip printed AI on each broad face.', AIM, { n: 3, text: 'AI' }, { a: 0 });
  key('aimodel', 'count', 0, 0);

  // ═════════ scene 4 · Friday night ═════════
  status('hud-friday', 'FRIDAY · 10 FRIENDS', .05, t4('make') + 1.2, { color: P_.teal, ink: '#f7f3ea' });
  X.allow('offcentre|phone', 'the chapter opens on the phone at the left of the one frame the whole chapter keeps: the system grows into the space at its right');
  X.beat(0, ['phone'], 'Friday night: you build VibeLens');
  nudge('phone', t4('vibelens')); ramp('phone', 'glow', t4('build'), .3, 0, .8); key('phone', 'glow', t4('share') + .2, .8); key('phone', 'glow', t4('share') + .6, 0, 'eio');
  // "share the link in a group chat with ten friends": ten people step in in front of the phone, all in view (comment 13)
  put('friends', 'crowd', 'Ten friends: little ink figures standing in two rows in front of the phone.', JOIN.friends, { kind: 'people', n: 10, rx: 95, rz: 52, seed: 4, scale: 3.8 });
  key('friends', 'count', 0, 0); ramp('friends', 'count', t4('group') - .3, .9, 0, 1, 'eout');
  // (the link going out: a pulse of light from the phone as it is shared)
  put('share', 'halo', 'A pulse of teal light from the phone as the link is shared.', PH, { size: 360 }, { a: 0, sc: .3, rel: { of: 'phone', on: 'phone' } });
  key('share', 'in', 0, 0); show('share', t4('link') - .05); key('share', 'in', t4('link') - .05, 0); key('share', 'in', t4('link') + .15, 1, 'eout'); key('share', 'in', t4('link') + 1.1, 0, 'ein');
  key('share', 'at.sc', t4('link') - .05, .3); key('share', 'at.sc', t4('link') + 1.1, 1.8, 'eout'); hide('share', t4('link') + 1.11);
  link('link', 'phone', 'friends', { kind: 'path', color: P_.teal, beads: 1, beadR: 9 }); runLink('link', t4('share'), .7, { until: t4('make') });
  X.beat(t4('share') - .1, ['phone', 'friends', 'link'], 'share the link with ten friends');
  // (the opening lands on this framing: one still view across the cut, creeping in)
  // "To make this work, you only need three things": the friends and the path go; three dashed places draw on the paper
  clear(['friends', 'link'], t4('make'), { step: .08 });
  const T3 = t4('make') + .5;
  const s3 = { w: 250, d: 250 };
  slot('slot1', 1, 'server', T3);
  slot('slot2', 2, 'pg', T3 + .45);
  put('slot3', 'slot', 'A dashed outline on the paper where object storage (the cube and the pail) will stand, 3 pale inside it.', C3, { w: s3.w, d: s3.d, r: 22, n: '3' }, { rel: { role: 'slot', of: 'bucket' } });
  show('slot3', T3 + .9); key('slot3', 'in', 0, 0); key('slot3', 'in', T3 + .9, 0); key('slot3', 'in', T3 + 1.45, 1, 'eout');
  // (each place lit a moment as it is drawn, then quiet: comment 24)
  [['slot1', foot('server').c, 300], ['slot2', foot('pg').c, 260], ['slot3', C3, 400]].forEach(([sid, c, size], k) => {
    const hid = `${sid}-flash`, t = T3 + k * .45; put(hid, 'halo', `A brief teal light on place ${k + 1} as it is drawn.`, c, { size }, { a: 0, rel: { of: sid, on: sid } });
    key(hid, 'in', 0, 0); show(hid, t); key(hid, 'in', t, 0); key(hid, 'in', t + .3, 1, 'eout'); key(hid, 'in', t + 1.1, 0, 'eio'); hide(hid, t + 1.11);
  });
  X.beat(t4('make'), ['slot1', 'slot2', 'slot3'], 'you only need three things');
  const PANEL = view(['phone', 'server', 'pg', 'slot3', 'aimodel'], { pad: .04, top: .12 });
  hold(.05, t8('look') - .1, JOIN.view, 1.08);

  // ═════════ scene 5 · the brain ═════════
  // the scene's frame (comment 27's layout): the server in the middle, the phone at the left at about half the frame's
  // height, the AI model's place at the upper right; the camera only leans in and out of it
  const MAIN = iso(st, 410, -15, 700);
  const near = (v, k) => [...v.slice(0, 7), Math.round(v[7] * k)];
  // "First, a Backend Framework": place 1 fills, the API Server grows in it, its name printed on its face
  X.beat(t5('first'), ['server'], 'a backend framework');
  fill('slot1', 'server', t5('backend') - .1);
  // "something like FastAPI in Python, Node with Express, Go, or Spring Boot": each one's tag floats in over the server
  // on its word, large, in its brand colour, its name under it; all gone a moment into the next sentence (comment 14)
  // (the creator's reference: the four tags stand in a gentle arc just over the server, each turned a little along it,
  // all facing us, the names under them)
  [['lg5-0', 'logo-fastapi', 'FastAPI', t5('fastapi') - .05], ['lg5-1', 'logo-express', 'Express', t5('node') - .05], ['lg5-2', 'logo-go', 'Go', t5('go') - .05], ['lg5-3', 'logo-springboot', 'Spring Boot', t5('spring') - .05]].forEach(([id, asset, nm, t], k) => {
    const d = k - 1.5; logo(id, asset, nm, scr(foot('server').c, d * 150, -190 + d * d * 18), t, t5('think') + .4 + k * .06, { size: 100, of: 'server', rot: FACE - d * .16 }); });
  X.beat(t5('something'), ['server', 'lg5-0', 'lg5-1', 'lg5-2', 'lg5-3'], 'FastAPI, Express, Go, Spring Boot');
  // "Think of this as the brain of your app": the gear turns, the server warms; the camera leans in on it
  X.beat(t5('think'), ['server'], 'the brain of your app');
  run('server', 'busy', t5('think'), t5('when'), .5); ramp('server', 'glow', t5('brain') - .1, .35, 0, .6); key('server', 'glow', t5('when'), .6); key('server', 'glow', t5('when') + .4, 0);
  nudge('server', t5('brain'));
  // "When a phone taps Generate": the button sinks, a ring spreads (no finger), the progress bar starts (comment 16)
  X.beat(t5('when'), ['phone'], 'a phone taps Generate');
  tap('phone', 'generate', t5('taps') + .05);
  ramp('phone', 'progress', t5('taps') + .2, t5('back') - t5('taps'), 0, .82, 'linear');
  // "it sends an HTTP request": a dashed path from the phone's side to the server's (comment 19), a photo tile with a teal
  // rim riding it; "HTTP request" lies in front of the path, clear of the server (the tile says no word: comment 20)
  link('p-req', 'phone', 'server', { kind: 'track', w: 22, gap0: 10, gap1: 10, heads: 'both' }); // (the creator's rule: between components, the thick track)
  runLink('p-req', t5('sends') - .1, .55, { beads: false });
  put('req', 'photocard', 'The request: a small photo card with a teal rim, the photo the phone sends.', [+(PH[0] + DOWN[0] * 55).toFixed(1), +(PH[1] + DOWN[1] * 55).toFixed(1)], { photo: 'vibelens-home-photo', w: 78, d: 58, rim: P_.teal }, { a: 0, y: 6, sc: .001, rel: { role: 'payload', on: 'p-req' } });
  const REQ = linkPts('p-req'), REQ_END = (() => { const a = REQ.at(-2), b = REQ.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [+(b[0] - (b[0] - a[0]) / L * 62).toFixed(1), +(b[1] - (b[1] - a[1]) / L * 62).toFixed(1)]; })();
  { const t = t5('sends'); key('req', 'at.y', 0, 150); key('req', 'at.rx', 0, -1.3); show('req', t); key('req', 'at.a', t, 0); key('req', 'at.a', t + .15, 1); key('req', 'at.sc', t, .001); key('req', 'at.sc', t + .2, 1, 'eout');
    fly('req', [REQ_END[0], 6, REQ_END[1]], t, 1.0, { h: 90, land: false }); key('req', 'at.rx', t, -1.3); key('req', 'at.rx', t + 1.0, 0, 'eio'); }
  const RQ = [REQ[0][0] + (REQ.at(-1)[0] - REQ[0][0]) * .4, REQ[0][1] + (REQ.at(-1)[1] - REQ[0][1]) * .4];
  word('l-http', 'HTTP request', down(RQ, 48), t5('http'), { px: 20, rot: Math.PI / 4, role: 'name', of: 'p-req' });
  X.beat(t5('sends'), ['p-req', 'req', 'server'], 'an HTTP request to your backend');
  // "which decides what to do next": the gear spins up; "validate the photo": the tile rises to hover over the server,
  // glowing, and a check badge stamps on its corner (the creator's second layout picture)
  run('server', 'busy', t5('decides') - .2, t5('send'), 1.6);
  const HOVER = [foot('server').c[0], 80 + 95, foot('server').c[1]];
  fly('req', HOVER, t5('sends') + 1.05, .55, { h: 40, land: false }); K.bob('req', t5('sends') + 1.65, t5('send'), { a: 4 });
  key('req', 'glow', 0, 0); key('req', 'glow', t5('validate'), 0); key('req', 'glow', t5('validate') + .3, .9, 'eout');
  key('req', 'badge', 0, 0); key('req', 'badge', t5('photo'), 0); key('req', 'badge', t5('photo') + .35, 1, 'eout');
  gone('l-http', t5('validate') + .2);
  X.beat(t5('validate') - .2, ['req', 'server'], 'validate the photo');
  // "call an AI image model": the model's three slabs rise at the back right, named at their front edge (comment 21); a
  // dashed path with glowing beads runs from the server to it (comment 22), "inference" along it
  show('aimodel', t5('call') - .05); ramp('aimodel', 'count', t5('call') - .05, .7, 0, 3, 'linear');
  K.name('l-ai', 'AI model', 'aimodel', t5('image'), { px: 20 });
  link('p-ai', 'server', 'aimodel', { kind: 'track', w: 22, gap0: 10, gap1: 10, heads: 'both' });
  runLink('p-ai', t5('ai') - .05, .5, { until: t5('send') });
  run('p-ai', 'flow', t5('ai'), t5('send'), 1.2); // (its chevrons run while the model works)
  const PA = linkPts('p-ai');
  const IA = [PA[0][0] + (PA.at(-1)[0] - PA[0][0]) * .72, PA[0][1] + (PA.at(-1)[1] - PA[0][1]) * .72];
  word('l-inf', 'inference', down(IA, 26), t5('model'), { px: 18, along: 'z', role: 'name', of: 'p-ai' });
  ramp('aimodel', 'busy', t5('model'), .3, 0, 1); key('aimodel', 'busy', t5('send'), 1); key('aimodel', 'busy', t5('send') + .3, 0);
  X.beat(t5('call'), ['aimodel', 'p-ai', 'server'], 'call an AI image model');
  // "and send the result back": the beads come back, the photo takes its new look on "send", drops to the path's end and
  // rides it back in soft ink, into the phone's photo on "back" (comment 23); the phone shows the result
  // (one track each way: the result comes back along the same track, a head at each end)
  key('aimodel', 'busy', t5('send') - .15, 1); nudge('server', t5('send') + .1);
  key('req', 'noir', 0, 0); key('req', 'noir', t5('send'), 0); key('req', 'noir', t5('send') + .35, 1, 'eout');
  fly('req', [REQ.at(-1)[0], 6, REQ.at(-1)[1]], t5('send') + .05, .35, { h: 10, land: false });
  { const back = [...REQ].reverse(), t = t5('result') - .15, end = send('req', back, t, .55, { pop: false, keep: true, ease: 'eio' }), F = foot('phone');
    fly('req', [F.c[0], F.y0 + F.h * .7, F.c[1]], end, .4, { h: 40, land: false }); key('req', 'at.sc', end + .25, 1); key('req', 'at.sc', end + .45, .001, 'ein'); hide('req', end + .46); }
  key('phone', 'progress', t5('back') + .1, .82); key('phone', 'progress', t5('back') + .5, 1, 'eout');
  key('phone', 'result', t5('back') + .05, 0); key('phone', 'result', t5('back') + .5, 1, 'eio');
  X.beat(t5('send') - .1, ['p-req', 'req', 'phone'], 'send the result back');

  // ═════════ scene 6 · long-term memory ═════════
  // the model and its paths leave; "a Relational Database ... PostgreSQL": place 2 fills, Postgres's discs drop on one
  // after another (comment 25), its tag in and out, then its name at its front edge; a track to its side
  clear(['aimodel', 'l-ai', 'p-ai', 'l-inf'], t6('second') - .1, { step: .05 });
  clear(['p-req'], t5('back') + .9, { step: .05 });
  X.beat(t6('second'), ['pg'], 'a relational database: PostgreSQL');
  fill('slot2', 'pg', t6('relational'), { grow: false }); show('pg', t6('relational')); ramp('pg', 'rise', t6('relational'), 1.2, 0, 1, 'linear');
  logo('lg6', 'logo-postgresql', 'PostgreSQL', 'pg', t6('postgresql') - .05, t6('your') + .3, { size: 104 });
  // ("Let's use PostgreSQL": it lights and takes the name)
  ramp('pg', 'glow', t6('use') - .1, .35, 0, .75); key('pg', 'glow', t6('your') + .2, .75); key('pg', 'glow', t6('your') + .6, 0, 'eio'); nudge('pg', t6('postgresql'));
  K.name('l-pg', 'PostgreSQL', 'pg', t6('your') + .75, { px: 20, side: '+x' });
  link('t-pg', 'server', 'pg', { kind: 'track', w: 22, gap1: -12 }); runLink('t-pg', t6('database') + .3, .5);
  const PG_V = view(['server', 'pg'], { pad: .1, top: .13, pts: [[HOVER[0], 125, HOVER[2]], [foot('pg').c[0], 160, foot('pg').c[1]]] });
  // "Your backend code has short-term memory": three values pop over the server, and each is written to Postgres as it
  // comes (a copy rides the track and settles on Postgres's top); "if the server restarts, everything in RAM
  // evaporates": the server goes dark, its own values drift up and fade; Postgres's copies stay
  const VAL = [['v-user', 'user: ana'], ['v-fx', 'filter: 2'], ['v-pic', 'photo: 1']], c0 = foot('server').c, TPG = linkPts('t-pg'), pgc = foot('pg').c;
  VAL.forEach(([id, txt], k) => {
    const p = [+(c0[0] + (k - 1) * 58).toFixed(1), +c0[1].toFixed(1)];
    put(id, 'block', `A small value held in memory: "${txt}".`, p, { w: 118, h: 12, d: 46, top: txt, px: 13, color: '#f4efe4', face: 'code' }, { y: 80 + 34, a: 0, rot: Math.PI / 2, rel: { role: 'payload', of: 'server', on: 'server' } }); pop(id, t6('short-term') + k * .12);
    const cid = `${id}-db`, t = t6('memory') + .1 + k * .18;
    put(cid, 'block', `The same value written to Postgres: "${txt}".`, p, { w: 118, h: 12, d: 46, top: txt, px: 13, color: '#f4efe4', face: 'code' }, { y: 80 + 34, a: 0, rot: Math.PI / 2, rel: { role: 'payload', of: 'pg', on: 'pg' } });
    show(cid, t); key(cid, 'at.sc', 0, .001); key(cid, 'at.sc', t, .001); key(cid, 'at.sc', t + .15, .9, 'eout');
    fly(cid, [pgc[0], 150, pgc[1]], t + .1, .5, { h: 50, land: false }); key(cid, 'at.sc', t + .58, .9); key(cid, 'at.sc', t + .7, .001, 'ein'); nudge('pg', t + .75);
  });
  X.beat(t6('your'), ['server', 'v-user', 'v-fx', 'v-pic', 'pg'], 'short-term memory: each value written on to Postgres');
  run('server', 'busy', t6('restarts') - .1, t6('evaporates'), 2.4);
  key('server', 'dim', 0, 0); key('server', 'dim', t6('restarts'), 0); key('server', 'dim', t6('restarts') + .2, 1, 'ein'); key('server', 'dim', t6('restarts') + .9, 1); key('server', 'dim', t6('restarts') + 1.2, 0, 'eout');
  VAL.forEach(([id], k) => { const t = t6('evaporates') + k * .12, y = 80 + 34; key(id, 'at.y', t, y); key(id, 'at.y', t + .7, y + 70, 'eout'); key(id, 'at.a', t + .2, 1); key(id, 'at.a', t + .7, 0, 'ein'); });
  X.beat(t6('if'), ['server', 'v-user', 'v-fx', 'v-pic'], 'the server restarts: RAM evaporates');
  // (in on the server and its values while it restarts, back out to Postgres on "Postgres")
  // "Postgres is your app's long-term memory": Postgres warms; the copies on its top light, still there
  X.beat(t6('postgres'), ['pg'], 'long-term memory');
  ramp('pg', 'glow', t6('postgres'), .4, 0, .7); key('pg', 'glow', t6('it') + .2, .7); key('pg', 'glow', t6('it') + .6, 0);
  nudge('pg', t6('memory', 1));
  // "It stores structured data in tidy tables: user accounts, which filters exist, and links to every photo": the copies
  // sink into Postgres and three tables rise out of it on their words, standing above it, their rows typing in
  const TB = [['tb-users', 'users', ['id', 'name'], [['1', 'ana'], ['2', 'ben'], ['3', 'cai']], 'user'], ['tb-filters', 'filters', ['id', 'style'], [['1', 'Anime'], ['2', 'Pixel'], ['3', 'Cyberpunk']], 'filters'], ['tb-photos', 'photos', ['id', 'url'], [['1', '/p/1.jpg'], ['2', '/p/2.jpg'], ['3', '/p/3.jpg']], 'links']];
  TB.forEach(([id, title, cols, rows, w], k) => {
    const to = scr(foot('pg').c, -150 + (k - 1) * 175, -250), t = t6(w) - .15;
    put(id, 'table', `A table "${title}" rising out of Postgres to stand in the clear, facing us, its rows typing in.`, pgc, { title, cols, rows, w: 152, h: 132, stand: 1, tilt: PITCH }, { rot: FACE, a: 0, y: 120, rel: { role: 'payload', of: 'pg' } });
    show(id, t); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .45, 1);
    key(id, 'at.x', t, pgc[0]); key(id, 'at.z', t, pgc[1]); key(id, 'at.x', t + .6, to[0], 'eout'); key(id, 'at.z', t + .6, to[1], 'eout'); key(id, 'at.y', t, 120); key(id, 'at.y', t + .6, 0, 'eout');
    key(id, 'write', 0, 0); key(id, 'write', t + .4, 0); key(id, 'write', t + 1.2, 1, 'linear');
  });
  X.beat(t6('it'), ['pg', 'tb-users', 'tb-filters', 'tb-photos'], 'tidy tables');
  const TB_V = view(['pg', 'tb-users', 'tb-filters', 'tb-photos', 'server'], { pad: .04, top: .12, t: t6('created'), du: 70 });

  // ═════════ scene 7 · the bucket ═════════
  // the tables sink back; "Object Storage, like Amazon S-three or Cloudflare R-two": place 3 fills, the cube and the pail
  // grow side by side (comment 28), one name in front of them reading up to the right, two tags in and out over them, a
  // track from the server to the cube's side
  clear(['tb-users', 'tb-filters', 'tb-photos'], t7('third') - .2, { step: .08 });
  X.beat(t7('third'), ['bucket', 'bucket-glass'], 'object storage');
  fill('slot3', 'bucket', t7('object'), { grow: false }); grow('bucket-glass', t7('object')); grow('bucket', t7('object') + .12);
  K.name('l-s3', 'Object Storage', 'bucket', t7('storage'), { px: 20, side: '+x' });
  // (S3 and R2 float in as tags in the free paper at the storage's left, the framework tags' way, and leave)
  logo('lg7a', 'amazon-web-services-logo', 'Amazon S3', scr(foot('bucket').c, -150, -300), t7('amazon') - .05, t7('you'), { size: 76, of: 'bucket' });
  logo('lg7b', 'logo-cloudflare', 'Cloudflare R2', scr(foot('bucket').c, -10, -320), t7('cloudflare') - .05, t7('you') + .06, { size: 76, of: 'bucket' });
  { const gc = foot('bucket-glass').c, v1 = [+(gc[0] - RIGHT[0] * 190 + DOWN[0] * 0).toFixed(1), +(gc[1] - RIGHT[1] * 190).toFixed(1)]; link('t-s3', 'server', 'bucket-glass', { kind: 'track', w: 22, via: [v1], gap0: 8, gap1: 20 }); } runLink('t-s3', t7('storage') + .3, .5);
  // (the phone stays whole in the frame: comment 29)
  const TRIO = view(['phone', 'server', 'pg', 'bucket', 'bucket-glass', 'slot3'], { pad: .04, top: .12, t: t7('object') + 1 });
  // "You do not dump giant five-megabyte photos straight into your database": a big photo card (larger than the server's
  // top) leaves the server alongside the track (crossing nothing) and hits Postgres's side on "database": Postgres
  // flashes coral, the card recoils and turns coral
  X.beat(t7('you'), ['big', 'pg'], 'not into the database');
  const s0 = foot('server'), p0 = foot('pg'), lane = (q, d) => [+(q[0] - S2 * d / SIN).toFixed(1), +(q[1] - S2 * d / SIN).toFixed(1)];
  const BIG0 = lane(K.edgePoint(s0, p0.c, 40), 90), BIG1 = lane(K.edgePoint(p0, s0.c, 120), 90);
  put('big', 'photocard', 'A big photo card, 5 MB: larger than the server\'s top.', BIG0, { photo: 'vibelens-home-photo', caption: '5 MB', w: 190, d: 145 }, { a: 0, y: 14, sc: .001, rot: -.2, rel: { role: 'payload' } });
  send('big', [BIG0, BIG1], t7('straight') - .25, .95, { keep: true, sc: 1 });
  key('pg', 'hot', 0, 0); key('pg', 'hot', t7('database') - .05, 0); key('pg', 'hot', t7('database') + .15, 1, 'eout'); key('pg', 'hot', t7('database') + .7, 0, 'eio');
  key('big', 'blocked', 0, 0); key('big', 'blocked', t7('database'), 0); key('big', 'blocked', t7('database') + .25, 1, 'eout');
  send('big', [BIG1, [+(BIG1[0] - (BIG1[0] - BIG0[0]) * .25).toFixed(1), +(BIG1[1] - (BIG1[1] - BIG0[1]) * .25).toFixed(1)]], t7('database'), .4, { pop: false, keep: true, ease: 'eout' });
  // "Databases are built for fast, searchable rows of text and numbers, not raw media files": a table held in the frame's
  // top right (comment 30): rows type in, a teal bar runs down and stops on one; on "not raw media files" a last row
  // tries to take the photo and turns coral
  aside('rows', 'table', { title: 'photos', cols: ['id', 'user', 'url'], rows: [['1', 'ana', '/p/1.jpg'], ['2', 'ben', '/p/2.jpg'], ['3', 'cai', '/p/3.jpg'], ['4', 'dev', '/p/4.jpg']], last: ['5', 'eve', '5 MB jpg'], hit: 2, w: 300, h: 190 }, t7('databases') - .1, t7('so') + .2, { about: 'A table held at the frame\'s top right: rows of text and numbers, searched in a blink.' });
  key('rows', 'write', 0, 0); key('rows', 'write', t7('databases'), 0); key('rows', 'write', t7('databases') + .8, 1, 'linear');
  key('rows', 'scan', 0, 0); key('rows', 'scan', t7('fast'), 0); key('rows', 'scan', t7('fast') + .9, 1, 'eout');
  key('rows', 'add', 0, 0); key('rows', 'add', t7('not', 1) - .05, 0); key('rows', 'add', t7('not', 1) + .3, 1, 'eout');
  key('rows', 'bad', 0, 0); key('rows', 'bad', t7('raw') + .1, 0); key('rows', 'bad', t7('raw') + .4, 1, 'eout');
  X.beat(t7('databases'), ['rows'], 'fast, searchable rows');
  // "So you drop the actual image file into object storage": the photo itself flies to the pail and drops in; the pail
  // takes it and its sheet rises (the reference)
  key('big', 'blocked', t7('drop') - .2, 1); key('big', 'blocked', t7('drop') + .1, 0, 'eio');
  const BF = foot('bucket');
  fly('big', [BF.c[0], 175, BF.c[1]], t7('drop'), .75, { h: 90, land: false });
  key('big', 'at.sc', t7('drop') + .75, 1); key('big', 'at.sc', t7('drop') + 1.0, .001, 'ein'); hide('big', t7('drop') + 1.01);
  nudge('bucket', t7('drop') + .95);
  // (a short zoom in on the drop, and back: the photo going into the pail reads; the camera stays where it is)
  { const a = t7('drop') - .6, b = t7('and') - .35, v0 = X.valueAt('camera', 'orbit', a), v1 = X.valueAt('camera', 'orbit', b + .6), Z = view(['bucket', 'bucket-glass', 'server'], { pad: .06, top: .1, t: t7('drop') });
    cam(a, v0); cam(a + .6, Z, 'eio'); cam(b, Z); cam(b + .6, v1, 'eio'); }
  X.beat(t7('so'), ['big', 'bucket'], 'drop the image file into object storage');
  // "and you only save its URL inside Postgres": the link itself, a large upright chip "/p/5.jpg", lifts out of the
  // pail, rides the track back to the server and on along Postgres's track (comment 31); a photos table rises out of
  // Postgres and the chip becomes its new, lit row
  const UPX = Math.max(22, lp(TRIO[7], 1.05));
  put('url', 'pill', 'The photo\'s URL, "/p/5.jpg": a large teal chip lying flat; only this goes into Postgres.', BF.c, { text: '/p/5.jpg', px: 11, face: 'code', color: P_.teal, ink: '#f7f3ea' }, { a: 0, rot: Math.PI / 2, y: 95, rel: { role: 'payload' } });
  const S3 = linkPts('t-s3');
  show('url', t7('save') - .3); key('url', 'in', 0, 0); key('url', 'in', t7('save') - .3, 0); key('url', 'in', t7('save') + .1, 1);
  key('url', 'at.y', t7('save') - .3, 95); key('url', 'at.y', t7('save') + .1, 110, 'eout');
  fly('url', [S3[0][0], 40, S3[0][1]], t7('save') + .05, .6, { h: 120, land: false });
  send('url', [S3[0], TPG[0], TPG.at(-1)], t7('url'), .6, { pop: false, keep: true });
  nudge('server', t7('save') + .55);
  put('tb-new', 'table', 'The photos table out of Postgres, standing in the clear, the new URL as its last row, lit.', pgc, { title: 'photos', cols: ['id', 'url'], rows: [['3', '/p/3.jpg'], ['4', '/p/4.jpg']], last: ['5', '/p/5.jpg'], hit: 2, w: 188, h: 150, stand: 1, tilt: PITCH }, { rot: FACE, a: 0, y: 120, rel: { role: 'payload', of: 'pg' } });
  { const t = t7('inside') - .1, to = scr(foot('pg').c, -150, -250); show('tb-new', t); key('tb-new', 'in', 0, 0); key('tb-new', 'in', t, 0); key('tb-new', 'in', t + .45, 1);
    key('tb-new', 'at.x', t, pgc[0]); key('tb-new', 'at.z', t, pgc[1]); key('tb-new', 'at.x', t + .55, to[0], 'eout'); key('tb-new', 'at.z', t + .55, to[1], 'eout'); key('tb-new', 'at.y', t, 120); key('tb-new', 'at.y', t + .55, 0, 'eout');
    key('tb-new', 'add', 0, 0); key('tb-new', 'add', t7('postgres') + .15, 0); key('tb-new', 'add', t7('postgres') + .45, 1, 'eout');
    key('tb-new', 'lit', 0, 0); key('tb-new', 'lit', t7('postgres') + .4, 0); key('tb-new', 'lit', t7('postgres') + .7, 1, 'eout');
    // the chip flies up into the table's new row and is gone into it
    fly('url', [to[0], 60, to[1]], t7('postgres') - .05, .35, { h: 30, land: false }); key('url', 'in', t7('postgres') + .25, 1); key('url', 'in', t7('postgres') + .45, 0); hide('url', t7('postgres') + .46); }
  ramp('pg', 'glow', t7('postgres') + .1, .3, 0, .7); key('pg', 'glow', t8('look') + .2, .7); key('pg', 'glow', t8('look') + .6, 0); nudge('pg', t7('postgres') + .2);
  X.beat(t7('save') - .2, ['url', 'server', 'pg', 'tb-new'], 'save its URL inside Postgres');
  const URL_V = view(['server', 'pg', 'bucket', 'bucket-glass', 'tb-new'], { pad: .05, top: .12, t: t7('postgres') + .6, also: ['phone'] });

  // ═════════ scene 8 · you can stop here ═════════
  // "Look at how clean this is": no check coins (comment 32): the table sinks back, the camera pulls back and centres the
  // system, the pieces glide into a tidy fork round the server, one after another, their tracks drawn again
  X.beat(t8('look'), ['server', 'pg', 'bucket', 'bucket-glass'], 'look how clean this is');
  gone('tb-new', t8('look') + .2);
  // (the creator: no glide, no reframing) the system stays where it was built; on "clean" its two tracks run once more
  for (const id of ['t-pg', 't-s3']) run(id, 'flow', t8('look'), t8('one'), 1.2); // (the chevrons run along both tracks: it all flows)
  for (const id of ['l-pg', 'l-s3']) hide(id, t8('look'));
  const tN = t8('look') + 1.3;
  // "One server, one database, one storage bucket": each lifts on its word, a teal pool of light under it (the cube and
  // the pail lift together: one storage)
  const lift = (ids, t) => ids.forEach(id => { const y = K.at0(id).y ?? 0; key(id, 'at.y', t, y); key(id, 'at.y', t + .25, y + 16, 'eout'); key(id, 'at.y', t + .9, y + 16); key(id, 'at.y', t + 1.2, y, 'eio'); });
  const dimTo = (id, t, v) => { key(id, 'dim', t, X.valueAt(id, 'dim', t) ?? 0); key(id, 'dim', t + .25, v, 'eio'); };
  for (const id of ['server', 'pg']) key(id, 'dim', 0, 0);
  dimTo('pg', t8('one') - .05, .35); dimTo('pg', t8('one', 1) - .05, 0); dimTo('server', t8('one', 1) - .05, .35); dimTo('server', t8('one', 2) - .05, .35); dimTo('pg', t8('one', 2) - .05, .35); dimTo('server', t8('and', 0) - .1, 0); dimTo('pg', t8('and', 0) - .1, 0);
  lift(['server'], t8('one') - .05); healthy(['server'], t8('one') - .05, { t1: t8('until') });
  lift(['pg'], t8('one', 1) - .05); healthy(['pg'], t8('one', 1) - .05, { t1: t8('until'), when: tN });
  lift(['bucket', 'bucket-glass'], t8('one', 2) - .05); healthy(['bucket', 'bucket-glass'], t8('one', 2) - .05, { t1: t8('until'), when: tN, step: 0 });
  X.beat(t8('one'), ['server', 'pg', 'bucket'], 'one server, one database, one bucket');
  // "for ninety percent of side projects and early startups, you can stop right here": ten project tiles, larger, in two
  // rows centred in front of the system; nine light teal one after another, one stays pale; "90%" stands above them
  // (the creator: a new idea for the ninety percent) ten side projects, each the very same small system on its own card:
  // a server, a database, a bucket; nine cards light teal one after another (this is all they ever need), the tenth
  // stays plain and an arrow runs on from it (the one that grows: the rest of the video)
  const cards = Array.from({ length: 10 }, (_, k) => `prj-${k}`), minis = [];
  cards.forEach((id, k) => {
    const c = at(200 + (k % 5) * 165, 350 + Math.floor(k / 5) * 120);
    put(id, 'block', 'A side project: a card carrying the same small system.', c, { w: 140, h: 6, d: 100, color: '#efe9dc' }, { a: 0, rel: { role: 'payload' } });
    const m = [[`${id}-s`, 'block', 'Its server.', [-32, -8], { w: 50, h: 20, d: 34, color: P_.clay }], [`${id}-d`, 'postgres', 'Its database.', [20, -16], { r: 15, h: 11, small: false }], [`${id}-b`, 'block', 'Its storage.', [22, 22], { w: 22, h: 22, d: 22, color: '#e9eeec' }]];
    m.forEach(([mid, type, about, [dx, dz], prm]) => { const q = [+(c[0] + dx).toFixed(1), +(c[1] + dz).toFixed(1)]; put(mid, type, about, q, prm, { a: 0, y: 6, rel: { role: 'payload', of: id, on: id } }); minis.push(mid); });
  });
  K.wave(cards.flatMap((id) => [id, `${id}-s`, `${id}-d`, `${id}-b`]), t8('for') - .1, { step: .025 });
  cards.slice(0, 9).forEach((id, k) => { key(id, 'teal', 0, 0); key(id, 'teal', t8('ninety') + k * .1, 0); key(id, 'teal', t8('ninety') + k * .1 + .25, 1, 'eout'); });
  { const p0 = at(200 + 4 * 165 + 82, 470); put('prj-on', 'track', 'A short coral arrow running on from the tenth project: the one that grows.', p0, { points: [[0, 0], [+(RIGHT[0] * 110).toFixed(1), +(RIGHT[1] * 110).toFixed(1)]], color: P_.coral, w: 16 }, { rel: { role: 'mark', of: 'prj-9' } });
    key('prj-on', 'draw', 0, 0); ramp('prj-on', 'draw', t8('stop') - .1, .5, 0, 1, 'eout'); }
  word('l-90', '90%', scr(foot('prj-0').c, -150, 40), t8('percent'), { px: 52, face: 'strong', along: 'stand', role: 'aside' });
  X.beat(t8('for'), [...cards, 'l-90'], 'ninety percent of side projects');
  const NINETY = view([...cards, 'l-90'], { also: ['phone', 'server', 'pg', 'bucket', 'bucket-glass'], pad: .05, top: .13, t: tN, pts: [at(-330, 160), at(-300, -170)] });
  go(t8('for') - .3, t8('ninety') + .2, NINETY);
  cards.forEach((id, k) => clear([id, `${id}-s`, `${id}-d`, `${id}-b`], t8('until') - .35 + k * .03, { step: 0 })); clear(['prj-on', 'l-90'], t8('until') - .35, { step: 0 }); // (each card leaves with its own system)
  // "Until Monday morning, when your link hits Reddit": the tag turns to Monday morning (mustard: a warning, nothing has
  // failed yet); Reddit's tag lands behind the crowd, and an orange-red stream of dots pours into the phone (comment 34);
  // the whole system in view, then the camera pulls far back and travels on to the next picture
  // (it leaves just before the cut: the next take opens with no tag held)
  status('hud-monday', 'MONDAY MORNING', t8('until') + .25, END - .35, { color: P_.mustard });
  X.beat(t8('until'), ['phone', 'rd-note', 'reddit'], 'your link hits Reddit');
  const RD = at(-300, 150), ph = foot('phone').c;
  { const NC = at(-330, 30), t = t8('monday') - .1;
    put('rd-note', 'block', 'A sticky paper note lying on the paper: the Reddit logo, 12k and a coral up-arrow.', NC, { w: 210, h: 3, d: 96, color: '#f4f0e4' }, { a: 0, rot: Math.PI / 4 - .06 });
    K.wave(['rd-note'], t, { step: 0 });
    logo('lg8', 'logo-reddit', 'Reddit', [+(NC[0] - RIGHT[0] * 58).toFixed(1), +(NC[1] - RIGHT[1] * 58).toFixed(1)], t, END + 1, { lying: true, size: 58, rot: Math.PI / 4 - .06, of: 'rd-note', y: 3 });
    key('lg8', 'brand', 0, 1);
    word('l-12k', '12k', [+(NC[0] + RIGHT[0] * 20).toFixed(1), +(NC[1] + RIGHT[1] * 20).toFixed(1)], t, { px: 30, face: 'strong', along: 'z', role: 'name', of: 'rd-note', keep: true }); key('l-12k', 'at.y', 0, 4);
    // (the up-arrow: a short coral arrow on the note, pointing up the screen)
    { const q = [+(NC[0] + RIGHT[0] * 72 + DOWN[0] * 14).toFixed(1), +(NC[1] + RIGHT[1] * 72 + DOWN[1] * 14).toFixed(1)]; put('rd-up', 'track', 'A small coral up-arrow on the note: upvotes.', q, { points: [[0, 0], [+(-DOWN[0] * 30).toFixed(1), +(-DOWN[1] * 30).toFixed(1)]], color: P_.coral, w: 12 }, { y: 4, rel: { role: 'mark', of: 'rd-note', on: 'rd-note' } }); key('rd-up', 'draw', 0, 0); ramp('rd-up', 'draw', t + .05, .3, 0, 1, 'eout'); } }
  put('reddit', 'crowd', 'People arriving from Reddit: little ink figures walking in a curved funnel into the phone.', RD, { kind: 'dots', figures: 1, scale: 1.7, n: 150, rx: 130, rz: 95, seed: 12, bend: 90, to: [+(ph[0] - RD[0]).toFixed(1), +(ph[1] - RD[1]).toFixed(1)] }, { rel: { of: 'phone', role: 'payload', on: 'phone' } });
  key('reddit', 'count', 0, 0); ramp('reddit', 'count', t8('morning'), .8, 0, 1, 'eout'); run('reddit', 'stream', t8('morning'), END, .7);
  const RV = view(['phone', 'rd-note', 'reddit'], { also: ['server', 'pg', 'bucket', 'bucket-glass'], pad: .05, top: .13, t: END });
  clear(['server', 'pg', 'bucket', 'bucket-glass', 'slot1', 'slot2', 'slot3', 't-pg', 't-s3'], END - .9, { step: .05 });
  void clear; void logos; void pop; void S2;
  settle();
  return 'Launch, re-staged on the creator\'s comments 13–34 and the pilot\'s four reviews: one phone from the opening, slots, the server framed in the middle with its name on its face, the photo request and its result on "back", values written to Postgres before the restart, tables rising out of Postgres, cube and pail as the reference, the URL chip into a new row, each piece lifting on its "one", the ninety percent, Reddit\'s stream into the whole system.';
}
