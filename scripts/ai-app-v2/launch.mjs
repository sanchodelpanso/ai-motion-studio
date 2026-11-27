// Launch (scenes 4–8, 53.8–141.6 s), take launch@paper: staged round the phone the opening leaves (JOIN: one phone, no
// camera trip to another, comment 12), on the layout of the creator's picture scenes/refs/image-1795807460625.png
// (comment 27): the phone at the left, the API Server in the middle, the AI model behind at the right, places 2 and 3
// to the right as dashed slots (comment 24). Re-staged 2026-11-27 on comments 13–34 (docs/staging-checks/3-restage.md,
// E3): names at the front edge of what they name, arrows ending on sides, logo tags in brand colour that float in and
// leave, the photo riding the request and coming back as the result, Postgres building with weight, object storage as
// the cube and the pail, an aside table for "searchable rows", no check coins for "clean", the ninety percent shown,
// Reddit's orange crowd.
import { station, P, iso, kit, P_, JOIN, RIGHT, S2, SIN } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, cam, hold, go, hop, put, show, hide, ramp, to, run, grow, gone, logo, logos, status, settle, pop, nudge, wave, clear, fly, bob, tap, healthy, link, runLink, linkPts, reply, slot, fill, storage, name, word, view, aside, send, foot } = K;
  const t4 = (w, n) => T('friday-night', w, n), t5 = (w, n) => T('the-brain', w, n), t6 = (w, n) => T('long-memory', w, n), t7 = (w, n) => T('the-bucket', w, n), t8 = (w, n) => T('stop-here', w, n);
  const st = station('roadmap'), END = X.L;
  void cam; void to; void bob; void wave;

  // the pieces, on the reference's layout round the phone (screen mm off the station's middle)
  const PH = JOIN.phone.at, SRV = P(st, 410, 30), AIM = P(st, 645, -150), PG = P(st, 860, 30), BKT = P(st, 630, 265);
  camera(JOIN.view);
  put('phone', 'phone', 'The VibeLens phone standing, the same one the opening left: its screen wiped from the selfie to the home screen (a photo, the teal Generate button, the progress bar).', PH, JOIN.phone.params, { rot: JOIN.phone.rot, sc: JOIN.phone.sc });
  key('phone', 'next', 0, 1); key('phone', 'progress', 0, 0); key('phone', 'result', 0, 0); key('phone', 'glow', 0, 0);
  put('server', 'server', 'API Server: a soft porcelain pillow block, a small gear printed flat on its top.', SRV, {}, { a: 0 });
  put('pg', 'postgres', 'PostgreSQL: three porcelain discs that drop on one after another, a teal and a coral ring, the small stack beside.', PG, { r: 66 });
  key('pg', 'rise', 0, 0);
  storage('bucket', BKT, { a: 0, rot: Math.PI / 4, glass: 'right' });
  // the creator's layout (comment 27) keeps the phone large at the left as the client, the server in the middle
  X.allow('stolen|phone', 'the creator\'s layout picture (comment 27) keeps the phone large at the left as the client while the server in the middle is explained');
  X.allow('hidden|r-req|req', 'the photo rides the response path back to the phone: it covers the line it rides');
  key('bucket', 'paper', 0, 0);
  put('aimodel', 'gpu', 'The AI image model: a tall porcelain slab, a chip printed AI on its broad face.', AIM, { n: 1, text: 'AI' }, { a: 0 });
  key('aimodel', 'count', 0, 0);
  // the whole panel's view, and the moments' own views: each centred on what the voice is on
  const PANEL = view(['phone', 'server', 'pg', 'bucket', 'aimodel'], { pad: .04, top: .12 });

  // ═════════ scene 4 · Friday night ═════════
  status('hud-friday', 'FRIDAY · 10 FRIENDS', .05, t8('until') + .2, { color: P_.teal, ink: '#f7f3ea' });
  X.beat(0, ['phone'], 'Friday night: you build VibeLens');
  nudge('phone', t4('vibelens')); ramp('phone', 'glow', t4('build'), .3, 0, .8); key('phone', 'glow', t4('share') + .2, .8); key('phone', 'glow', t4('share') + .6, 0, 'eio');
  // "share the link in a group chat with ten friends": ten people step in in front of the phone, all in view (comment 13),
  // a dashed path from the phone's side running out to them, a bead riding it on "link"
  put('friends', 'crowd', 'Ten friends: little ink figures standing in two rows in front of the phone.', P(st, 225, 180), { kind: 'people', n: 10, rx: 70, rz: 38, seed: 4, scale: 1.9 });
  key('friends', 'count', 0, 0); ramp('friends', 'count', t4('group') - .3, .9, 0, 1, 'eout');
  // (the link going out: a pulse of light from the phone as it is shared)
  put('share', 'halo', 'A pulse of teal light from the phone as the link is shared.', PH, { size: 360 }, { a: 0, sc: .3, rel: { of: 'phone', on: 'phone' } });
  key('share', 'in', 0, 0); show('share', t4('link') - .05); key('share', 'in', t4('link') - .05, 0); key('share', 'in', t4('link') + .15, 1, 'eout'); key('share', 'in', t4('link') + 1.1, 0, 'ein');
  key('share', 'at.sc', t4('link') - .05, .3); key('share', 'at.sc', t4('link') + 1.1, 1.8, 'eout'); hide('share', t4('link') + 1.11);
  link('link', 'phone', 'friends', { kind: 'path', color: P_.teal, beads: 1, beadR: 9 }); runLink('link', t4('share'), .7, { until: t4('make') });
  X.beat(t4('share') - .1, ['phone', 'friends', 'link'], 'share the link with ten friends');
  const FRI = view(['phone', 'friends'], { pad: .1, top: .13 });
  go(.05, t4('share'), FRI);
  hold(t4('share'), t4('make'), FRI, .97);
  // "To make this work, you only need three things": the friends and the path go; three dashed places draw on the paper
  clear(['friends', 'link'], t4('make'), { step: .08 });
  const T3 = t4('make') + .5;
  go(t4('make'), T3 + .4, PANEL);
  const s3c = [+((BKT[0] + BKT[0] + RIGHT[0] * 175) / 2).toFixed(1), +((BKT[1] + BKT[1] + RIGHT[1] * 175) / 2).toFixed(1)];
  slot('slot1', 1, 'server', T3);
  slot('slot2', 2, 'pg', T3 + .45);
  put('slot3', 'slot', 'A dashed outline on the paper where object storage will stand, 3 pale inside it.', s3c, { w: 360, d: 180, r: 22, n: '3' }, { rot: Math.PI / 4, rel: { role: 'slot', of: 'bucket' } });
  show('slot3', T3 + .9); key('slot3', 'in', 0, 0); key('slot3', 'in', T3 + .9, 0); key('slot3', 'in', T3 + 1.45, 1, 'eout');
  // (each place lit a moment as it is drawn, then quiet: comment 24)
  [['slot1', foot('server').c, 300], ['slot2', foot('pg').c, 260], ['slot3', s3c, 420]].forEach(([sid, c, size], k) => {
    const hid = `${sid}-flash`, t = T3 + k * .45; put(hid, 'halo', `A brief teal light on place ${k + 1} as it is drawn.`, c, { size }, { a: 0, rel: { of: sid, on: sid } });
    key(hid, 'in', 0, 0); show(hid, t); key(hid, 'in', t, 0); key(hid, 'in', t + .3, 1, 'eout'); key(hid, 'in', t + 1.1, 0, 'eio'); hide(hid, t + 1.11);
  });
  X.beat(t4('make'), ['slot1', 'slot2', 'slot3'], 'you only need three things');
  hold(T3 + .4, t5('first'), PANEL, .985);

  // ═════════ scene 5 · the brain ═════════
  // "First, a Backend Framework": place 1 fills, the API Server grows in it, named at its front edge (comment 15)
  X.beat(t5('first'), ['server'], 'a backend framework');
  fill('slot1', 'server', t5('backend') - .1);
  // (its front-left edge, right of where the request arrives: the tracks leave from its other sides)
  name('l-api', 'API Server', 'server', t5('framework') + .2, { px: 20, side: '+z', shift: 45 });
  const SRV_V = view(['server', 'phone'], { pad: .07, top: .13 });
  go(t5('first'), t5('framework') + .3, SRV_V);
  // "something like FastAPI in Python, Node with Express, Go, or Spring Boot": each one's tag floats in behind the server on
  // its word, in its brand colour, its name under it; all gone a second into the next sentence (comment 14)
  logos([['lg5-0', 'logo-fastapi', 'FastAPI', t5('fastapi') - .05], ['lg5-1', 'logo-express', 'Express', t5('node') - .05], ['lg5-2', 'logo-go', 'Go', t5('go') - .05], ['lg5-3', 'logo-springboot', 'Spring Boot', t5('spring') - .05]], 'server', { t1: t5('think') + .4, size: 58, spacing: 96 });
  X.beat(t5('something'), ['server', 'lg5-0', 'lg5-1', 'lg5-2', 'lg5-3'], 'FastAPI, Express, Go, Spring Boot');
  hold(t5('framework') + .3, t5('think'), SRV_V, .97);
  // "Think of this as the brain of your app": the gear turns, the server warms and is nudged; in a little closer
  X.beat(t5('think'), ['server'], 'the brain of your app');
  run('server', 'busy', t5('think'), t5('when'), .5); ramp('server', 'glow', t5('brain') - .1, .35, 0, .6); key('server', 'glow', t5('when'), .6); key('server', 'glow', t5('when') + .4, 0);
  nudge('server', t5('brain'));
  K.push(t5('think'), t5('when'), ['server', 'phone'], .07, { pad: .07, top: .13 });
  // "When a phone taps Generate": the button sinks, a ring spreads (no finger), the progress bar starts (comment 16)
  X.beat(t5('when'), ['phone'], 'a phone taps Generate');
  tap('phone', 'generate', t5('taps') + .05);
  ramp('phone', 'progress', t5('taps') + .2, t5('result') - t5('taps') - .2, 0, .82, 'linear');
  // "it sends an HTTP request": a dashed path from the phone's side to the server's (comment 19), a photo tile with a teal
  // rim riding it; "HTTP request" lies along it once (the tile says no word: comment 20)
  link('p-req', 'phone', 'server', { kind: 'path', color: P_.teal, beads: 0 });
  runLink('p-req', t5('sends') - .1, .55, { beads: false });
  put('req', 'photocard', 'The request: a small photo card with a teal rim, the photo the phone sends.', PH, { photo: 'vibelens-home-photo', w: 78, d: 58, rim: P_.teal }, { a: 0, y: 6, sc: .001, rel: { role: 'payload', on: 'p-req' } });
  const REQ = linkPts('p-req'), REQ_END = (() => { const a = REQ.at(-2), b = REQ.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [+(b[0] - (b[0] - a[0]) / L * 62).toFixed(1), +(b[1] - (b[1] - a[1]) / L * 62).toFixed(1)]; })();
  send('req', [...REQ.slice(0, -1), REQ_END], t5('sends'), 1.0, { keep: true, sc: 1 });
  const mid = [(REQ[0][0] + REQ.at(-1)[0]) / 2, (REQ[0][1] + REQ.at(-1)[1]) / 2];
  // (above the path, nearer the server: the phone's foot stands at its start)
  const RQ = [REQ[0][0] + (REQ.at(-1)[0] - REQ[0][0]) * .5, REQ[0][1] + (REQ.at(-1)[1] - REQ[0][1]) * .5];
  word('l-http', 'HTTP request', [+(RQ[0] - 24 * Math.SQRT1_2).toFixed(1), +(RQ[1] - 24 * Math.SQRT1_2).toFixed(1)], t5('http'), { px: 18, rot: Math.PI / 4, role: 'name', of: 'p-req' });
  X.beat(t5('sends'), ['p-req', 'req', 'server'], 'an HTTP request to your backend');
  // "which decides what to do next": the gear spins up; "validate the photo": the tile flies up to hover over the server,
  // glowing, and a check badge stamps on its corner (the creator's second layout picture)
  run('server', 'busy', t5('decides') - .2, t5('send'), 1.6);
  const HOVER = [foot('server').c[0], 80 + 85, foot('server').c[1]];
  // (it arrives and rises at once to wait over the server: it never parks on its own words)
  fly('req', HOVER, t5('sends') + 1.05, .55, { h: 40 }); K.bob('req', t5('sends') + 1.65, t5('send') + .3, { a: 4 });
  key('req', 'glow', 0, 0); key('req', 'glow', t5('validate'), 0); key('req', 'glow', t5('validate') + .3, .8, 'eout');
  key('req', 'badge', 0, 0); key('req', 'badge', t5('photo'), 0); key('req', 'badge', t5('photo') + .35, 1, 'eout');
  gone('l-http', t5('validate') + .2);
  X.beat(t5('validate') - .2, ['req', 'server'], 'validate the photo');
  const BRAIN_V = view(['server', 'phone', 'aimodel'], { pad: .06, top: .13, pts: [HOVER] });
  go(t5('validate') - .3, t5('call') - .1, BRAIN_V);
  // "call an AI image model": the model rises at the back right, named at its foot (comment 21); a dashed path with
  // glowing beads runs from the server to it (comment 22), "inference" along it
  show('aimodel', t5('call') - .05); ramp('aimodel', 'count', t5('call') - .05, .5, 0, 1, 'eout');
  name('l-ai', 'AI model', 'aimodel', t5('image'), { px: 18 });
  link('p-ai', 'server', 'aimodel', { kind: 'path', color: P_.inkSoft, bead: P_.teal, beads: 2, beadR: 8 });
  runLink('p-ai', t5('ai') - .05, .5, { until: t5('send') });
  key('p-ai', 'glow', 0, 0); ramp('p-ai', 'glow', t5('ai') + .3, .3, 0, 1, 'eout');
  const PA = linkPts('p-ai');
  const IA = [PA[0][0] + (PA.at(-1)[0] - PA[0][0]) * .62, PA[0][1] + (PA.at(-1)[1] - PA[0][1]) * .62];
  word('l-inf', 'inference', [+(IA[0] + 26).toFixed(1), +(IA[1] + 26).toFixed(1)], t5('model'), { px: 16, along: 'z', role: 'name', of: 'p-ai' });
  ramp('aimodel', 'busy', t5('model'), .3, 0, 1); key('aimodel', 'busy', t5('send'), 1); key('aimodel', 'busy', t5('send') + .3, 0);
  X.beat(t5('call'), ['aimodel', 'p-ai', 'server'], 'call an AI image model');
  // "and send the result back": the beads come back, the photo takes its new look, then the request's path is drawn back
  // to the phone in soft ink and the photo rides it into the phone's screen, which shows the result (comment 23)
  reply('r-ai', 'p-ai', t5('send') - .15, { dur: .45, beads: true });
  key('req', 'noir', 0, 0); key('req', 'noir', t5('result') - .25, 0); key('req', 'noir', t5('result') + .1, 1, 'eout');
  // (down from its hover to the path's end at the server first)
  fly('req', [REQ.at(-1)[0], 6, REQ.at(-1)[1]], t5('result') + .2, .35, { h: 10 });
  reply('r-req', 'p-req', t5('back') + .15, { payload: 'req', into: 'phone', dur: .5, ride: .9 });
  key('phone', 'progress', t5('back') + 1.35, .82); key('phone', 'progress', t5('back') + 1.75, 1, 'eout');
  key('phone', 'result', t5('back') + 1.3, 0); key('phone', 'result', t5('back') + 1.8, 1, 'eio');
  X.beat(t5('send') - .1, ['r-req', 'req', 'phone'], 'send the result back');
  go(t5('send') - .2, t5('back') + .4, SRV_V);

  // ═════════ scene 6 · long-term memory ═════════
  // the model and its paths leave; "a Relational Database ... PostgreSQL": place 2 fills, Postgres's discs drop on one
  // after another (comment 25), named at its front edge, its tag in and out; a track from the server's side to its side
  clear(['aimodel', 'l-ai', 'p-ai', 'r-ai', 'l-inf'], t6('second') - .1, { step: .05 });
  clear(['r-req', 'p-req'], t5('back') + 1.75, { step: .05 });
  X.beat(t6('second'), ['pg'], 'a relational database: PostgreSQL');
  fill('slot2', 'pg', t6('relational'), { grow: false }); show('pg', t6('relational')); ramp('pg', 'rise', t6('relational'), 1.2, 0, 1, 'linear');
  name('l-pg', 'PostgreSQL', 'pg', t6('postgresql'), { px: 20 });
  logo('lg6', 'logo-postgresql', 'PostgreSQL', 'pg', t6('postgresql') - .05, t6('your') + 1.6, { size: 58 });
  link('t-pg', 'server', 'pg', { kind: 'track', w: 22 }); runLink('t-pg', t6('database') + .3, .5);
  const PG_V = view(['server', 'pg'], { pad: .08, top: .13 });
  go(t6('second') - .1, t6('database'), PG_V);
  // "Your backend code has short-term memory; if the server restarts, everything in RAM evaporates": three values hover
  // over the server; it goes dark and comes back, its gear whirling; the values drift up and fade (shown, not labelled)
  const VAL = [['v-user', 'user: ana'], ['v-fx', 'filter: 2'], ['v-pic', 'photo: 1.jpg']];
  VAL.forEach(([id, txt], k) => { const c = foot('server').c; put(id, 'block', `A small value held in memory: "${txt}".`, [+(c[0] + RIGHT[0] * (k - 1) * 84).toFixed(1), +(c[1] + RIGHT[1] * (k - 1) * 84).toFixed(1)], { w: 74, h: 10, d: 34, top: txt, px: 8.5, color: '#f4efe4', face: 'code' }, { y: 80 + 34, a: 0, sc: 1, rel: { role: 'payload', of: 'server' } }); pop(id, t6('short-term') + k * .1); });
  X.beat(t6('your'), ['server', 'v-user', 'v-fx', 'v-pic'], 'short-term memory');
  run('server', 'busy', t6('restarts') - .1, t6('evaporates'), 2.4);
  key('server', 'dim', 0, 0); key('server', 'dim', t6('restarts'), 0); key('server', 'dim', t6('restarts') + .2, 1, 'ein'); key('server', 'dim', t6('restarts') + .9, 1); key('server', 'dim', t6('restarts') + 1.2, 0, 'eout');
  VAL.forEach(([id], k) => { const t = t6('evaporates') + k * .12, y = 80 + 34; key(id, 'at.y', t, y); key(id, 'at.y', t + .7, y + 70, 'eout'); key(id, 'at.a', t + .2, 1); key(id, 'at.a', t + .7, 0, 'ein'); });
  // "Postgres is your app's long-term memory": the same values come back and slide down into Postgres, which warms
  X.beat(t6('postgres'), ['pg', 'v-user', 'v-fx', 'v-pic'], 'long-term memory');
  VAL.forEach(([id], k) => {
    const t = t6('postgres') + k * .14, c = foot('server').c, p = foot('pg').c;
    key(id, 'at.y', t - .01, 80 + 34); key(id, 'at.a', t - .01, 0); key(id, 'at.a', t + .2, 1, 'eout');
    key(id, 'at.x', t, +(c[0] + RIGHT[0] * (k - 1) * 84).toFixed(1)); key(id, 'at.z', t, +(c[1] + RIGHT[1] * (k - 1) * 84).toFixed(1));
    fly(id, [p[0], 150, p[1]], t + .3, .65, { h: 50 }); key(id, 'at.sc', t + .9, 1); key(id, 'at.sc', t + 1.1, .001, 'ein'); hide(id, t + 1.12);
  });
  ramp('pg', 'glow', t6('long-term'), .4, 0, .7); key('pg', 'glow', t6('it') + .2, .7); key('pg', 'glow', t6('it') + .6, 0); nudge('pg', t6('memory', 1));
  // "It stores structured data in tidy tables: user accounts, which filters exist, and links to every photo": three small
  // tables come up beside Postgres on their words, their rows typing in
  const TB = [['tb-users', 'users', ['id', 'name'], [['1', 'ana'], ['2', 'ben'], ['3', 'cai']], 'user'], ['tb-filters', 'filters', ['id', 'style'], [['1', 'Anime'], ['2', 'Pixel'], ['3', 'Cyberpunk']], 'filters'], ['tb-photos', 'photos', ['id', 'url'], [['1', '/p/1.jpg'], ['2', '/p/2.jpg'], ['3', '/p/3.jpg']], 'links']];
  TB.forEach(([id, title, cols, rows, w], k) => {
    put(id, 'table', `A small table "${title}" standing beside Postgres, its rows typing in.`, P(st, 600 + k * 170, -210), { title, cols, rows, w: 150, h: 120, stand: 1, tilt: 35.264 }, { rot: Math.PI / 4, a: 0, rel: { role: 'payload', of: 'pg' } });
    pop(id, t6(w) - .1); key(id, 'write', 0, 0); key(id, 'write', t6(w), 0); key(id, 'write', t6(w) + .8, 1, 'linear');
  });
  X.beat(t6('it'), ['pg', 'tb-users', 'tb-filters', 'tb-photos'], 'tidy tables');
  const TB_V = view(['pg', 'tb-users', 'tb-filters', 'tb-photos', 'server'], { pad: .06, top: .13 });
  go(t6('stores'), t6('tables'), TB_V);

  // ═════════ scene 7 · the bucket ═════════
  // the tables leave; "Object Storage, like Amazon S-three or Cloudflare R-two": place 3 fills, the cube and the pail grow
  // side by side (comment 28), one name at the front, two tags in and out, a track from the server
  clear(['tb-users', 'tb-filters', 'tb-photos'], t7('third') - .2, { step: .08 });
  X.beat(t7('third'), ['bucket', 'bucket-glass'], 'object storage');
  fill('slot3', 'bucket', t7('object'), { grow: false }); grow('bucket', t7('object')); grow('bucket-glass', t7('object') + .12);
  // (one name for the pair, in front of it, reading across: the pail and the cube stand either side of its middle)
  const NS = (c) => [+(c[0] + S2 * 50 / SIN).toFixed(1), +(c[1] + S2 * 50 / SIN).toFixed(1)];
  word('l-s3', 'Object Storage', NS(s3c), t7('storage'), { px: 20, rot: Math.PI / 4, role: 'name', of: 'bucket' });
  logo('lg7a', 'amazon-web-services-logo', 'Amazon S3', P(st, 1030, 150), t7('amazon') - .05, t7('you'), { size: 58, of: 'bucket' });
  logo('lg7b', 'logo-cloudflare', 'Cloudflare R2', P(st, 1135, 175), t7('cloudflare') - .05, t7('you') + .1, { size: 58, of: 'bucket' });
  link('t-s3', 'server', 'bucket', { kind: 'track', w: 22 }); runLink('t-s3', t7('storage') + .3, .5);
  const TRIO = view(['server', 'pg', 'bucket', 'bucket-glass'], { pad: .06, top: .13 });
  go(t7('third') - .1, t7('object'), TRIO);
  // "You do not dump giant five-megabyte photos straight into your database": the three in the middle (comment 29); a big
  // photo card leaves the server alongside the track (crossing nothing), reaches Postgres's side and is refused: Postgres
  // flashes coral, the card recoils and turns coral
  X.beat(t7('you'), ['big', 'pg'], 'not into the database');
  // (a lane d mm up the screen from the track, so the card crosses nothing on its way)
  const s0 = foot('server'), p0 = foot('pg'), lane = (q, d) => [+(q[0] - S2 * d / SIN).toFixed(1), +(q[1] - S2 * d / SIN).toFixed(1)];
  const BIG0 = lane(K.edgePoint(s0, p0.c, 40), 70), BIG1 = lane(K.edgePoint(p0, s0.c, 30), 70);
  put('big', 'photocard', 'A big photo card: 5 MB.', BIG0, { photo: 'vibelens-home-photo', caption: '5 MB', w: 130, d: 100 }, { a: 0, y: 30, sc: .001, rot: -.2, rel: { role: 'payload' } });
  send('big', [BIG0, BIG1], t7('giant'), 1.2, { keep: true, sc: 1 });
  key('pg', 'hot', 0, 0); key('pg', 'hot', t7('database') - .05, 0); key('pg', 'hot', t7('database') + .15, 1, 'eout'); key('pg', 'hot', t7('database') + .7, 0, 'eio');
  key('big', 'blocked', 0, 0); key('big', 'blocked', t7('database'), 0); key('big', 'blocked', t7('database') + .25, 1, 'eout');
  send('big', [BIG1, [+(BIG1[0] - (BIG1[0] - BIG0[0]) * .25).toFixed(1), +(BIG1[1] - (BIG1[1] - BIG0[1]) * .25).toFixed(1)]], t7('database') + .05, .4, { pop: false, keep: true, ease: 'eout' });
  // "Databases are built for fast, searchable rows of text and numbers, not raw media files": a table held in the frame's
  // top right (comment 30): rows type in, a teal bar runs down and stops on one; on "not raw media files" a last row tries
  // to take the photo and turns coral
  aside('rows', 'table', { title: 'photos', cols: ['id', 'user', 'url'], rows: [['1', 'ana', '/p/1.jpg'], ['2', 'ben', '/p/2.jpg'], ['3', 'cai', '/p/3.jpg'], ['4', 'dev', '/p/4.jpg']], last: ['5', 'eve', '5 MB of pixels'], hit: 2, w: 330, h: 210 }, t7('databases') - .1, t7('so') + .2, { about: 'A small table held at the frame\'s top right: rows of text and numbers, searched in a blink.' });
  key('rows', 'write', 0, 0); key('rows', 'write', t7('databases'), 0); key('rows', 'write', t7('databases') + .8, 1, 'linear');
  key('rows', 'scan', 0, 0); key('rows', 'scan', t7('fast'), 0); key('rows', 'scan', t7('fast') + .9, 1, 'eout');
  key('rows', 'add', 0, 0); key('rows', 'add', t7('not', 1) - .05, 0); key('rows', 'add', t7('not', 1) + .3, 1, 'eout');
  key('rows', 'bad', 0, 0); key('rows', 'bad', t7('raw') + .1, 0); key('rows', 'bad', t7('raw') + .4, 1, 'eout');
  X.beat(t7('databases'), ['rows'], 'fast, searchable rows');
  // "So you drop the actual image file into object storage": the card flies to the pail and drops in; the pail takes it
  key('big', 'blocked', t7('drop') - .2, 1); key('big', 'blocked', t7('drop') + .1, 0, 'eio');
  const BF = foot('bucket');
  fly('big', [BF.c[0], 175, BF.c[1]], t7('drop'), .75, { h: 90 });
  key('big', 'at.sc', t7('drop') + .75, 1); key('big', 'at.sc', t7('drop') + 1.0, .001, 'ein'); hide('big', t7('drop') + 1.01);
  nudge('bucket', t7('drop') + .95); ramp('bucket', 'paper', t7('file') + .4, .6, 0, 1, 'eout');
  X.beat(t7('so'), ['big', 'bucket'], 'drop the image file into object storage');
  // "and you only save its URL inside Postgres": a teal photo_url tile comes out of the storage, rides back to the server,
  // then into Postgres along its track (comment 31), which warms as it arrives
  put('url', 'token', 'A small teal tile "photo_url": only the link goes into Postgres.', BF.c, { kind: 'request', text: 'photo_url', w: 84 }, { a: 0, y: 4, sc: .001, rot: -Math.PI / 4, rel: { role: 'payload' } });
  const S3 = linkPts('t-s3'), TPG = linkPts('t-pg');
  send('url', [BF.c, S3.at(-1), S3[0]], t7('save') - .15, .8, { sc: 1, keep: true });
  send('url', [S3[0], TPG[0], TPG.at(-1), foot('pg').c], t7('save') + .65, .8, { pop: false });
  nudge('server', t7('save') + .65);
  ramp('pg', 'glow', t7('postgres') + .1, .3, 0, .7); key('pg', 'glow', t8('look') + .2, .7); key('pg', 'glow', t8('look') + .6, 0); nudge('pg', t7('postgres') + .2);
  X.beat(t7('save') - .2, ['url', 'server', 'pg'], 'save its URL inside Postgres');

  // ═════════ scene 8 · you can stop here ═════════
  // "Look at how clean this is. One server, one database, one storage bucket": no check coins (comment 32): the camera
  // pulls back and centres the system, the three pieces glide into a tidy fork round the server, their tracks drawn again;
  // each lights teal on its word
  X.beat(t8('look'), ['server', 'pg', 'bucket', 'bucket-glass'], 'look how clean this is');
  for (const id of ['t-pg', 't-s3']) { key(id, 'at.a', t8('look'), 1); key(id, 'at.a', t8('look') + .3, 0, 'ein'); }
  const PGN = P(st, 810, -70), BKN = P(st, 770, 175), GLN = [+(BKN[0] + RIGHT[0] * 175).toFixed(1), +(BKN[1] + RIGHT[1] * 175).toFixed(1)];
  for (const [id, to2] of [['pg', PGN], ['bucket', BKN], ['bucket-glass', GLN]]) { const a = K.at0(id); key(id, 'at.x', 0, a.x); key(id, 'at.z', 0, a.z); key(id, 'at.x', t8('look') + .25, a.x); key(id, 'at.z', t8('look') + .25, a.z); key(id, 'at.x', t8('look') + 1.05, to2[0], 'eio'); key(id, 'at.z', t8('look') + 1.05, to2[1], 'eio'); }
  for (const id of ['l-pg', 'l-s3']) { key(id, 'write', t8('look') + .05, 1); key(id, 'write', t8('look') + .3, 0, 'linear'); hide(id, t8('look') + .31); }
  const tN = t8('look') + 1.1;
  name('l-pg2', 'PostgreSQL', 'pg', tN + .2, { px: 20, when: tN });
  word('l-s32', 'Object Storage', NS([(BKN[0] + GLN[0]) / 2, (BKN[1] + GLN[1]) / 2]), tN + .3, { px: 20, rot: Math.PI / 4, role: 'name', of: 'bucket' });
  link('t-pg2', 'server', 'pg', { kind: 'track', w: 22, t: tN }); runLink('t-pg2', tN, .4);
  link('t-s32', 'server', 'bucket', { kind: 'track', w: 22, t: tN }); runLink('t-s32', tN + .1, .4);
  const CLEAN = view(['phone', 'server', 'pg', 'bucket', 'bucket-glass'], { pad: .06, top: .13, t: tN });
  go(t8('look') - .1, tN + .3, CLEAN);
  healthy(['server'], t8('server') - .05, { t1: t8('until') }); healthy(['pg'], t8('database') - .05, { t1: t8('until'), when: tN }); healthy(['bucket'], t8('bucket') - .2, { t1: t8('until'), when: tN });
  X.beat(t8('one'), ['server', 'pg', 'bucket'], 'one server, one database, one bucket');
  // "for ninety percent of side projects and early startups, you can stop right here": ten project cards pop in a row in
  // front; nine light teal one after another, one stays pale; "90%" stands beside them (comment 33)
  const cards = Array.from({ length: 10 }, (_, k) => `prj-${k}`);
  cards.forEach((id, k) => put(id, 'block', 'A small project card: a side project.', P(st, 320 + k * 62, 330), { w: 46, h: 9, d: 36, color: '#efe9dc' }, { a: 0, rel: { role: 'payload' } }));
  K.wave(cards, t8('for') - .1, { step: .06 });
  cards.slice(0, 9).forEach((id, k) => { key(id, 'teal', 0, 0); key(id, 'teal', t8('ninety') + k * .1, 0); key(id, 'teal', t8('ninety') + k * .1 + .25, 1, 'eout'); });
  word('l-90', '90%', P(st, 1010, 300), t8('percent'), { px: 52, face: 'strong', along: 'stand', role: 'aside' });
  X.beat(t8('for'), [...cards, 'l-90'], 'ninety percent of side projects');
  const NINETY = view(['phone', 'server', 'pg', 'bucket', ...cards, 'l-90'], { pad: .05, top: .13, t: tN });
  go(t8('brutally'), t8('ninety'), NINETY);
  clear([...cards, 'l-90'], t8('until') - .35, { step: .03 });
  // "Until Monday morning, when your link hits Reddit": the tag turns to Monday; Reddit's tag lands by the phone, and an
  // orange-red crowd of dots streams from it into the phone (comment 34)
  status('hud-monday', 'MONDAY · REDDIT', t8('until') + .25, END, { color: P_.coralSoft });
  X.beat(t8('until'), ['phone', 'lg8', 'reddit'], 'your link hits Reddit');
  logo('lg8', 'logo-reddit', 'Reddit · 12k', P(st, -230, -170), t8('monday') - .1, END + 1, { size: 70 });
  const RD = P(st, -330, 120), ph = foot('phone').c;
  put('reddit', 'crowd', 'People arriving from Reddit: a stream of small orange-red dots flowing into the phone.', RD, { kind: 'dots', n: 170, rx: 120, rz: 90, seed: 12, color: '#FF4500', to: [+(ph[0] - RD[0]).toFixed(1), +(ph[1] - RD[1]).toFixed(1)] }, { rel: { of: 'phone', role: 'payload' } });
  key('reddit', 'count', 0, 0); ramp('reddit', 'count', t8('morning'), .8, 0, 1, 'eout'); run('reddit', 'stream', t8('morning'), END, .7);
  const RV = view(['phone', 'lg8', 'reddit'], { pad: .08, top: .13 });
  go(t8('until') - .1, t8('when'), RV);
  hold(t8('when'), END - .75, RV, .975);
  hop(END - .75, END, iso(station('nightmares'), 0, 0, Math.round(385 * 1.08)), 2.6);
  void s0; void p0; void lane; void clear; void logos; void pop;
  settle();
  return 'Launch, re-staged on the creator\'s comments 13–34 (docs/staging-checks/3-restage.md E3): one phone from the opening, slots, names at front edges, arrows on sides, brand logo tags, the photo request and result, Postgres with weight, cube and pail, the rows aside, no check coins, the ninety percent, Reddit\'s stream.';
}
