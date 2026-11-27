// Cache (scenes 20–23, 326.0–439.9 s), take cache@paper: the creator's chapter 04 flow (refs/flow-ch04-redis-cdn.png),
// each station laid out on its panel's own pixels and framed as it is (stage.mjs panel()): storm (20, panel 01), redis
// (21, panel 02), cdn (22, panel 03), reads (23, panel 04: the whole read path, the myth-buster played on it). The
// sticky note is the cached copy (plan v2).
import { station, panel, iso, kit, P_, ENTRY_O } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, hop, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t20 = (w, n) => T('same-question', w, n), t21 = (w, n) => T('redis', w, n), t22 = (w, n) => T('cdn', w, n), t23 = (w, n) => T('sticky-note', w, n);
  const END = X.L, LX = 13;
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 9, ...(o.head === 0 && { head: 0 }), dash: o.dash ?? 9 }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  const tag = (id, text, at, t, o = {}) => label(id, text, at, t, { px: o.px ?? LX, along: 'stand', y: o.y ?? 0, face: o.face ?? 'code', ...(o.color && { color: o.color }) });
  const plate = (id, at, t, s = 150) => { put(id, 'block', 'A square porcelain plate.', at, { w: s, h: 10, d: s, r: s * .1 }, { a: 0 }); grow(id, t); return id; };

  // ═════════ scene 20 · the read storm (panel 01) ═════════
  const A = panel('storm', 322), R = A.R;
  camera(A.view(1.08)); hold(0, t21('this') - .02, A.view(1.08), .95);
  put('pg', 'postgres', 'PostgreSQL: three porcelain discs.', R(515, 190), {}, { sc: .78 }); key('pg', 'rise', 0, 0); ramp('pg', 'rise', .4, .8, 0, 1, 'linear');
  put('srv', 'server', 'API Server: a small porcelain block.', R(385, 245), { text: 'API Server' }, { a: 0, sc: .32, rot: Math.PI / 2 }); grow('srv', .3, { sc: .32 });
  // "users now wait ten seconds for their AI portrait … scrolling your public Trending Creations gallery": a phone
  put('ph', 'phone', 'The VibeLens phone: a progress bar filling while the portrait renders.', R(250, 200), { screen: 'home', stand: true }, { rot: 1.0, a: 0, sc: .55 }); grow('ph', t20('users') - .2, { sc: .55 });
  key('ph', 'progress', 0, 0); ramp('ph', 'progress', t20('wait'), 8, 0, 1, 'linear');
  put('trend', 'uicard', 'The public gallery: a card TRENDING.', R(150, 95), { title: 'TRENDING', button: 'TOP 50', w: 120, d: 86 }); key('trend', 'in', 0, 0); ramp('trend', 'in', t20('trending') - .2, .35, 0, 1, 'eout');
  for (let k = 0; k < 5; k++) { key('trend', 'press', t20('scrolling') + k * .9, 0); key('trend', 'press', t20('scrolling') + k * .9 + .2, 1); key('trend', 'press', t20('scrolling') + k * .9 + .45, 0); }
  gone('ph', t20('suddenly')); key('trend', 'in', t20('suddenly'), 1); key('trend', 'in', t20('suddenly') + .3, 0);
  // "fifteen thousand people are asking PostgreSQL the exact same question every second": the crowd fills the left,
  // its requests arc into Postgres
  put('crowd', 'crowd', 'Fifteen thousand people: big ink figures.', R(110, 190), { kind: 'people', n: 95, rx: 215, rz: 215, seed: 61, scale: 2.4 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t20('suddenly'), 1.0, 0, 1, 'eout'); run('crowd', 'walk', t20('suddenly'), END, .5);
  put('crowd2', 'crowd', 'More of them, waiting: amber figures.', R(140, 200), { kind: 'people', n: 45, rx: 205, rz: 205, seed: 63, scale: 2.4, color: P_.mustardDeep }); key('crowd2', 'count', 0, 0); ramp('crowd2', 'count', t20('fifteen'), 1.0, 0, 1, 'eout'); run('crowd2', 'walk', t20('fifteen'), END, .5);
  [[[250, 75], [350, 92], [445, 125]], [[240, 125], [340, 130], [432, 145]], [[285, 160], [355, 160], [425, 162]], [[262, 210], [340, 190], [418, 178]]].forEach((pts, k) => { path(`q${k}`, 'A dashed arc of the same request from the crowd to PostgreSQL.', A, pts, { col: P_.coralSoft, bead: k % 2 ? P_.mustard : P_.coral, beads: 2, r: 9 }); flowOn(`q${k}`, t20('asking') + k * .15, t20('everything'), .8); run(`q${k}`, 'flow', t20('everything'), END, .1); });
  label('l-rate', 'SAME FEED QUERY · 15K/SEC', R(560, 230), t20('fifteen'), { px: 12, along: 'z' });
  tag('l-q1', 'top 20 filters', R(330, 30), t20('top'), { px: 14 });
  tag('l-q2', '+ top 50 portraits', R(330, 52), t20('fifty'), { px: 14 });
  // "digs through disk storage, sorts rows, joins tables": three STRESS tags stack on Postgres's side, one per verb
  [['STRESS', 'disk'], ['STRESS', 'sorts'], ['STRESS', 'joins']].forEach(([s, w], k) => { put(`st${k}`, 'block', `A coral tag on Postgres: ${s}.`, R(574, 205), { w: 26, h: 22, d: 96, right: s, px: 12, face: 'strong', color: P_.coralSoft, ink: P_.coralDeep }, { a: 0, y: 26 + k * 34 }); K.drop(`st${k}`, t20(w) - .05, { h: 60, y: 26 + k * 34 }); });
  // the server's own arrow into Postgres
  track('t-sp', 'A coral arrow from the server up into Postgres.', A, [[420, 228], [478, 200]], { col: P_.coral, w: 18 }); ramp('t-sp', 'draw', t20('asking'), .4, 0, 1, 'eout');
  // "CPU pins at ninety-nine percent": coral, glowing; "slows to a crawl": the arcs slow (above)
  ramp('pg', 'hot', t20('database'), 1.6, 0, 1, 'linear');
  tag('l-cpu', '99% CPU', R(515, 40), t20('ninety-nine'), { px: 18, face: 'strong', color: P_.coralDeep });
  status('hud-melt', 'STATUS · DB MELTING', t20('ninety-nine') + .3, t21('this') + .6);
  for (const id of ['l-q1', 'l-q2']) unlabel(id, t20('database'));

  // ═════════ scene 21 · the sticky-note cache (panel 02) ═════════
  const B = panel('redis', 322), Q = B.R;
  hop(t21('this'), t21('this') + 1.1, B.view(1.08)); hold(t21('this') + 1.1, t22('at'), B.view(1.08), .95);
  put('srv2', 'server', 'API Server: a big porcelain block, "API Server" on its side.', Q(150, 115), { text: 'API Server' }, { a: 0, sc: .82, rot: Math.PI / 2 }); grow('srv2', t21('this') + .3, { sc: .82 });
  put('pg2', 'postgres', 'PostgreSQL: a tall stack of porcelain discs.', Q(520, 215), { small: false }, { sc: 1.1 }); key('pg2', 'rise', 0, 0); ramp('pg2', 'rise', t21('this') + .4, .7, 0, 1, 'linear');
  label('l-pg2', 'PostgreSQL', Q(470, 282), t21('this') + .8, { px: 14 });
  // "most famously with Redis": the board in the middle, named, its logo
  put('rd', 'redis', 'Redis: a porcelain board like a memory stick.', Q(335, 180), { note: '60s', note2: 'TTL' }, { a: 0, rot: Math.PI / 2 }); key('rd', 'note', 0, 0); grow('rd', t21('redis') - .15);
  label('l-rd', 'Redis Cache', Q(400, 222), t21('redis') + .2, { px: 14, along: 'z' });
  logo('lg-redis', 'logo-redis', 'Redis', Q(330, 60), t21('redis'), t21('unlike') + 1.2, { size: 46 });
  // "safe, permanent storage on disk": DISK; "in RAM": RAM
  tag('l-disk', 'DISK', Q(520, 40), t21('disk'), { px: 18, face: 'strong' });
  tag('l-ram', 'RAM', Q(335, 95), t21('ram'), { px: 18, face: 'strong', color: P_.tealDeep });
  unlabel('l-disk', t21('orders'));
  ramp('pg2', 'glow', t21('postgres') - .1, .3, 0, .7); key('pg2', 'glow', t21('redis', 1) - .2, .7); key('pg2', 'glow', t21('redis', 1) + .2, 0); K.nudge('pg2', t21('disk'));
  key('rd', 'hit', t21('redis', 1) - .05, 0); key('rd', 'hit', t21('redis', 1) + .2, .7, 'eout'); key('rd', 'hit', t21('ram') + .5, .7); key('rd', 'hit', t21('ram') + .9, 0, 'eio'); K.nudge('rd', t21('ram'));
  bead('slow', P_.coral, Q(220, 150), { r: 13 }); send('slow', [Q(225, 152), Q(300, 262), Q(468, 262)], t21('orders') - .1, 1.6, { ease: 'linear' });
  for (let k = 0; k < 3; k++) { bead(`fast${k}`, P_.teal, Q(220, 150), { r: 13 }); send(`fast${k}`, [Q(225, 152), Q(300, 172)], t21('orders') + k * .42, .3, { ease: 'linear' }); }
  // the arrows: server → Redis (pale), Redis → Postgres (pale), the hit back down to the left (teal)
  K.link('t-sr', 'srv2', 'rd', { kind: 'track', color: P_.teal, w: 18 }); ramp('t-sr', 'draw', t21('request') - .3, .4, 0, 1, 'eout');
  K.link('t-rp', 'rd', 'pg2', { kind: 'track', color: P_.teal, w: 16 });
  put('q-trend', 'token', 'A request card: GET /trending.', Q(10, 150), { kind: 'request', text: 'GET /trending', w: 150, d: 50 }, { a: 0, rot: -Math.PI / 4 });
  { const S0 = K.linkPts('t-sr')[0]; send('q-trend', [Q(-10, 175), Q(60, 160)], t21('request') - .1, 1.0, { sc: 1.5 }); void S0; }
  ramp('srv2', 'glow', t21('trending'), .3, 0, .7); key('srv2', 'glow', t21('checks') + .2, .7); key('srv2', 'glow', t21('checks') + .5, 0); K.nudge('srv2', t21('backend', 0));
  bead('r1', P_.teal, Q(200, 160), { r: 22 }); send('r1', K.linkPts('t-sr'), t21('checks'), .6);
  key('rd', 'hit', t21('redis', 2) - .05, 0); key('rd', 'hit', t21('redis', 2) + .2, .6, 'eout'); key('rd', 'hit', t21('first') + .4, .6); key('rd', 'hit', t21('first') + .7, 0, 'eio');
  ramp('rd', 'hit', t21('hit') - .05, .2, 0, 1); key('rd', 'hit', t21('hit') + .6, 1); key('rd', 'hit', t21('hit') + .9, 0);
  bead('r3', P_.teal, Q(272, 165), { r: 14 }); K.reply('t-hit', 't-sr', t21('hands') - .1, { payload: 'r3', dur: .4, ride: .5, gap0: 8 });
  { const H = K.linkPts('t-hit'), m = [(H[0][0] + H.at(-1)[0]) / 2, (H[0][1] + H.at(-1)[1]) / 2]; tag('l-hit', '1ms CACHE HIT', [+m[0].toFixed(1), +m[1].toFixed(1)], t21('millisecond'), { px: 15, face: 'strong', color: P_.tealDeep, y: 46 }); K.rel('l-hit', { role: 'aside' }); }
  unlabel('l-hit', t21('isn\'t') - .3);
  ramp('pg2', 'dim', t21('never'), .4, 0, .5); key('pg2', 'dim', t21('isn\'t'), .5); key('pg2', 'dim', t21('isn\'t') + .4, 0);
  // "a cache miss": a coral cross; on to Postgres and back; the sticky note lands (60s TTL)
  bead('m1', P_.teal, Q(200, 160), { r: 12 }); send('m1', K.linkPts('t-sr'), t21('isn\'t'), .6);
  put('miss', 'status', 'A small coral cross beside Redis: a cache miss.', Q(405, 262), { kind: 'fail' }, { sc: .8 }); key('miss', 'in', 0, 0); ramp('miss', 'in', t21('miss') - .1, .3, 0, 1, 'eout'); key('miss', 'in', t21('fetches'), 1); key('miss', 'in', t21('fetches') + .3, 0);
  ramp('t-rp', 'draw', t21('fetches') - .3, .4, 0, 1, 'eout');
  bead('m2', P_.teal, Q(440, 222), { r: 11 }); send('m2', K.linkPts('t-rp'), t21('fetches'), .6);
  ramp('pg2', 'glow', t21('postgres', 2) - .1, .3, 0, .8); key('pg2', 'glow', t21('copies'), .8); key('pg2', 'glow', t21('copies') + .4, 0);
  bead('m3', P_.teal, Q(478, 242), { r: 11 }); K.reply('t-copy', 't-rp', t21('copies') - .1, { payload: 'm3', dur: .4, ride: .5 });
  ramp('rd', 'note', t21('t-t-l') - .1, .5, 0, 1, 'eout');
  // "serves the next ten thousand users from memory": a quick stream along the hit arrow
  { const H = K.linkPts('t-hit'); put('serve', 'path', 'Answers streaming back from memory to the server.', H[0], { points: H.map(([x, z]) => [+(x - H[0][0]).toFixed(1), +(z - H[0][1]).toFixed(1)]), color: P_.inkSoft, beads: 6, bead: P_.teal, beadR: 10, head: 0 }); key('serve', 'draw', 0, 0); key('serve', 'beads', 0, 0); flowOn('serve', t21('serves'), t22('at') + .5, 1.6, .4); key('t-hit', 'at.a', t21('serves'), 1); key('t-hit', 'at.a', t21('serves') + .3, 0, 'ein'); K.hide('t-hit', t21('serves') + .31); }
  ramp('rd', 'hit', t21('serves') + .2, .2, 0, .7);

  // ═════════ scene 22 · CDN edge nodes (panel 03) ═════════
  const C = panel('cdn', 345), S = C.R;
  hop(t22('at'), t22('at') + 1.1, C.view(1.08)); hold(t22('at') + 1.1, t23('one'), C.view(1.08), .95);
  put('bkc', 'bucket', 'Object Storage: the porcelain pail.', S(500, 72), {}, { a: 0, rot: Math.PI / 4, sc: .5 }); key('bkc', 'paper', 0, 1); grow('bkc', t22('at') + .4, { sc: .5 });
  put('boxc', 'block', 'A porcelain storage box beside the pail.', S(568, 112), { w: 70, h: 56, d: 70, r: 6 }, { a: 0 }); grow('boxc', t22('at') + .5);
  label('l-bkc', 'Object Storage', S(510, 142), t22('at') + .8, { px: 13 });
  // "a CDN … Cloudflare or CloudFront": three domes on square plates, rising as the camera arrives
  const DOMES = [['tokyo', 'Tokyo', 230, 118, 'tokyo'], ['warsaw', 'Warsaw', 355, 188, 'warsaw'], ['new', 'New York', 472, 252, 'new']];
  DOMES.forEach(([k, n, x, y], i) => { plate(`pl-${k}`, S(x, y + 6), t22('at') + .5 + i * .2, 120); put(`dome-${k}`, 'cdn', `A CDN edge node in ${n}: a porcelain dome with globe lines.`, S(x, y), { r: 88 }, { a: 0, y: 10, sc: .52, rel: { on: `pl-${k}` } }); grow(`dome-${k}`, t22('at') + .6 + i * .2, { sc: .52 }); });
  logo('lg-cf', 'logo-cloudflare', 'Cloudflare', S(100, 60), t22('cloudflare') - .05, t22('so'), { size: 46 });
  logo('lg-cfr', 'amazon-web-services-logo', 'CloudFront', S(170, 40), t22('cloudfront') - .05, t22('so'), { size: 46 });
  // "the actual JPEG files are cached on edge servers physically close to your users": photos ride in, people by each
  [[[90, 225], [150, 200], [190, 182]], [[180, 300], [240, 268], [290, 245]], [[330, 345], [390, 318], [430, 300]]].forEach((pts, i) => { track(`ta${i}`, 'A teal arrow: the photo delivered to the edge.', C, pts, { w: 20 }); ramp(`ta${i}`, 'draw', t22('jpeg') + i * .2, .5, 0, 1, 'eout'); put(`jpg${i}`, 'photocard', 'A photo, cached at the edge.', S(...pts[0]), { photo: i === 1 ? 'vibelens-portrait' : 'vibelens-home-photo', w: 48, d: 36 }, { a: 0, y: 6 }); send(`jpg${i}`, pts.map(([x, y]) => S(x, y)), t22('files') + i * .25, 1.0, { keep: true }); });
  [[70, 230], [170, 345], [310, 360]].forEach(([x, y], i) => { put(`ppl${i}`, 'crowd', 'Users close to an edge: little ink figures.', S(x, y), { kind: 'people', n: 14, rx: 45, rz: 45, seed: 70 + i, scale: 1.5 }); key(`ppl${i}`, 'count', 0, 0); ramp(`ppl${i}`, 'count', t22('close') + i * .15, .5, 0, 1, 'eout'); run(`ppl${i}`, 'walk', t22('close'), END, .5); });
  // "Tokyo, Warsaw, or New York": each dome lights and is named on its word
  DOMES.forEach(([k, n, x, y, w]) => { ramp(`dome-${k}`, 'glow', T('cdn', w) - .05, .3, 0, 1); key(`dome-${k}`, 'glow', T('cdn', w) + .6, 1); key(`dome-${k}`, 'glow', T('cdn', w) + 1.0, .3); label(`l-${k}`, n, S(x - 85, y + 18), T('cdn', w), { px: 14 }); });
  label('l-edge', '15ms EDGE', S(150, 285), t22('users'), { px: 14 });
  status('hud-edge', 'PHOTOS · 15MS', t22('new'), t23('one') + .6, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 23 · a sticky note, never the filing cabinet (panel 04) ═════════
  const D = panel('reads', 345), U = D.R;
  hop(t23('one'), t23('one') + 1.1, D.view(1.08)); hold(t23('one') + 1.1, END - 1.0, D.view(1.08), .95);
  put('crowd4', 'crowd', 'The users: a dense crowd at the top left.', U(70, 140), { kind: 'people', n: 820, rx: 220, rz: 220, seed: 81, scale: .85 }); key('crowd4', 'count', 0, 0); ramp('crowd4', 'count', t23('one') + .2, 1.0, 0, 1, 'eout'); run('crowd4', 'walk', t23('one'), END, .5);
  put('rd4', 'redis', 'Redis with its sticky note: the cached copy.', U(330, 190), { note: '60s', note2: 'TTL' }, { a: 0, rot: Math.PI / 2, sc: .62 }); grow('rd4', t23('one') + .3, { sc: .62 }); key('rd4', 'note', 0, 1);
  put('pg4', 'postgres', 'PostgreSQL: the filing cabinet.', U(478, 128), { small: false }, { sc: .62 }); key('pg4', 'rise', 0, 0); ramp('pg4', 'rise', t23('one') + .4, .6, 0, 1, 'linear');
  K.name('l-pg4', 'PostgreSQL', 'pg4', t23('one') + .7, { px: 13, side: '+x', gap: -8 });
  put('bk4', 'bucket', 'Object Storage: the pail.', U(580, 178), {}, { a: 0, rot: Math.PI / 4, sc: .42 }); key('bk4', 'paper', 0, 0); grow('bk4', t23('one') + .5, { sc: .42 });
  put('box4', 'block', 'A storage box.', U(632, 206), { w: 56, h: 46, d: 56, r: 5 }, { a: 0 }); grow('box4', t23('one') + .55);
  label('l-bk4', 'Object Storage', U(598, 244), t23('one') + .8, { px: 12 });
  [['e1', 440, 232], ['e2', 330, 285]].forEach(([id, x, y], i) => { plate(`p-${id}`, U(x, y + 8), t23('one') + .5 + i * .1, 120); put(id, 'cdn', 'A CDN edge node.', U(x, y), { r: 88 }, { a: 0, y: 10, sc: .46, rel: { on: `p-${id}` } }); grow(id, t23('one') + .6 + i * .1, { sc: .46 }); });
  label('l-edge4', 'CDN Edge Node', U(460, 285), t23('one') + .9, { px: 12, along: 'z' });
  [[[200, 110], [270, 150], [305, 175]], [[180, 160], [250, 180], [300, 190]], [[200, 210], [260, 205], [300, 200]], [[260, 60], [290, 120], [315, 170]]].forEach((pts, k) => { path(`f${k}`, 'Requests streaming into Redis.', D, pts, { col: P_.inkSoft, bead: P_.teal, beads: 3, r: 8, head: 0 }); flowOn(`f${k}`, t23('one') + .6 + k * .1, END, 1.1, .5); });
  track('t-pg4', 'A teal arrow on to Postgres.', D, [[370, 200], [425, 170]], { w: 18 }); ramp('t-pg4', 'draw', t23('one') + .8, .4, 0, 1, 'eout');
  label('l-1ms', '1ms CACHE', U(520, 325), t23('one') + 1.0, { px: 12 });
  label('l-15', '15ms EDGE', U(212, 312), t23('one') + 1.0, { px: 12 });
  // "One quick myth-buster": everything but Redis and Postgres clears, the camera comes in on the two side by side
  K.clear(['crowd4', 'f0', 'f1', 'f2', 'f3', 'e1', 'p-e1', 'e2', 'p-e2', 'l-edge4', 'bk4', 'box4', 'l-bk4', 't-pg4', 'l-1ms', 'l-15'], t23('myth-buster'), { step: .04 });
  go(t23('myth-buster') + .3, t23('beginners'), K.view(['rd4', 'pg4'], { pad: .2, top: .13, also: ['l-pg4'] }));
  // "why not ditch Postgres completely?": Postgres lifts a little, a coral question mark over it
  key('pg4', 'at.y', 0, 0); key('pg4', 'at.y', t23('ditch'), 0); key('pg4', 'at.y', t23('ditch') + .4, 18, 'eout'); key('pg4', 'at.y', t23('because') - .2, 18); key('pg4', 'at.y', t23('because') + .2, 0, 'eio');
  tag('ditch', '?', U(478, 45), t23('ditch'), { px: 36, face: 'strong', color: P_.coralDeep }); unlabel('ditch', t23('because'), .3);
  // "RAM is volatile and expensive"
  tag('l-vol', 'volatile · expensive', U(330, 118), t23('volatile'), { px: 14, color: P_.coralDeep });
  ramp('rd4', 'hit', t23('fast') - .1, .25, 0, 1); key('rd4', 'hit', t23('fast') + .5, 1); key('rd4', 'hit', t23('fast') + .9, 0);
  // "If Redis reboots": the note shakes; "cached data can vanish": it fades away
  for (let k = 0; k < 4; k++) { key('rd4', 'note', t23('reboots') + k * .2, 1); key('rd4', 'note', t23('reboots') + k * .2 + .1, .82); }
  key('rd4', 'note', t23('reboots') + .85, 1);
  to('rd4', 'ttl', t23('cached'), 1, .8);
  // "A cache is a sticky note on the counter": the note lands again; "never the filing cabinet": Postgres, named
  key('rd4', 'note', t23('sticky') - .05, 1); key('rd4', 'note', t23('sticky') - .04, 0); key('rd4', 'ttl', t23('sticky') - .04, 1); key('rd4', 'ttl', t23('sticky') - .03, 0);
  ramp('rd4', 'note', t23('sticky'), .5, 0, 1, 'eout');
  unlabel('l-vol', t23('sticky'));
  tag('l-note', 'sticky note', U(330, 165), t23('sticky'), { px: 15, face: 'strong', color: P_.tealDeep, y: 26 }); K.rel('l-note', { role: 'name', of: 'rd4' });
  tag('l-cab', 'filing cabinet', U(478, 45), t23('never') - .1, { px: 15, face: 'strong' }); K.rel('l-cab', { role: 'name', of: 'pg4' });
  ramp('pg4', 'glow', t23('never') - .1, .4, 0, .8);
  status('hud-reads', '1MS CACHE · 15MS EDGE', t23('sticky'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  hop(END - .85, END, iso(station('keyword'), 0, 0, ENTRY_O));
  settle();
  return 'Cache on the creator\'s chapter 04 panels, laid out on their own pixels and framed as they are.';
}
