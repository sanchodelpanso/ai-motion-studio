// Cache (scenes 20–23, 326.0–439.9 s), take cache@paper: the creator's chapter 04 flow (refs/flow-ch04-redis-cdn.png):
// storm (20, panel 01), redis (21, panel 02), cdn (22, panel 03), reads (23, panel 04 reduced to Redis and Postgres as
// the plan's merge asks). The sticky note is the cached copy of the answer (merge item 9). Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t20 = (w, n) => T('same-question', w, n), t21 = (w, n) => T('redis', w, n), t22 = (w, n) => T('cdn', w, n), t23 = (w, n) => T('sticky-note', w, n);
  const END = X.L, PX = 22;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u, v); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };

  // ═════════ scene 20 · the read storm (station storm, panel 01) ═════════
  const A = at('storm'), PG = A.W(340, -110), SRV = A.W(60, 90), CR = A.W(-420, -70), PH = A.W(-330, 230);
  const VA = fit(A.st, [...box(PG, 90, 75, 150), ...box(SRV, 120, 75, 92), ...box(CR, 200, 200, 30), ...box(PH, 85, 45, 300, 1), ...ends('99% CPU', A.W(370, 70), PX), ...ends('15K / SEC', A.W(-60, -205), PX), ...ends('Trending', A.W(-110, 330), 20), A.W(-60, -330), A.W(200, -330)], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, 1000)); go(.05, .9, VA); hold(.9, t21('this'), VA, .95);
  put('pg', 'postgres', 'PostgreSQL: three porcelain discs.', PG, {}); key('pg', 'rise', 0, 0); ramp('pg', 'rise', .55, .8, 0, 1, 'linear');
  label('l-pg', 'PostgreSQL', A.W(370, 30), .8, { px: PX });
  put('srv', 'server', 'API Server.', SRV, {}, { a: 0, sc: .85 }); grow('srv', .3); label('l-srv', 'API Server', A.W(40, 190), .9, { px: PX });
  // "users now wait ten seconds for their AI portrait to finish … scrolling your public Trending Creations gallery"
  put('ph', 'phone', 'The VibeLens phone: a progress bar filling while the portrait renders.', PH, { screen: 'home', stand: true }, { rot: 1.0, a: 0 }); grow('ph', t20('users') - .2);
  key('ph', 'progress', 0, 0); ramp('ph', 'progress', t20('wait'), 10, 0, 1, 'linear');
  put('trend', 'uicard', 'The public gallery: a card TRENDING with a heart button.', A.W(-110, 250), { title: 'TRENDING', button: 'TOP 50', w: 128, d: 92 }); key('trend', 'in', 0, 0); ramp('trend', 'in', t20('trending') - .2, .35, 0, 1, 'eout');
  for (let k = 0; k < 6; k++) { key('trend', 'press', t20('scrolling') + k * .9, 0); key('trend', 'press', t20('scrolling') + k * .9 + .2, 1); key('trend', 'press', t20('scrolling') + k * .9 + .45, 0); }
  // "fifteen thousand people are asking PostgreSQL the exact same question every second": the crowd; requests arc in
  put('crowd', 'crowd', 'Fifteen thousand people: an oval crowd of little ink figures.', CR, { kind: 'people', n: 420, rx: 190, rz: 190, seed: 61, scale: 1.3 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t20('suddenly'), 1.2, 0, 1, 'eout'); run('crowd', 'walk', t20('suddenly'), END, .5);
  const ARC = [[[-230, -150], [0, -210], [240, -165]], [[-215, -70], [20, -105], [245, -115]], [[-225, 10], [30, -20], [250, -65]]];
  ARC.forEach((pts, k) => { path(`q${k}`, 'A dashed arc of the same request from the crowd to PostgreSQL.', A, pts, { col: P_.inkSoft, bead: k === 1 ? P_.coral : P_.mustard, beads: 4 }); flowOn(`q${k}`, t20('asking') + k * .15, t20('everything'), .9); run(`q${k}`, 'flow', t20('everything'), END, .12); });
  label('l-rate', '15K / SEC', A.W(-60, -205), t20('fifteen'), { px: PX, color: P_.coralDeep });
  label('l-q1', 'top 20 filters', A.W(-120, -300), t20('top'), { px: 22, along: 'stand', y: 10 });
  label('l-q2', '+ top 50 portraits', A.W(-120, -300), t20('fifty'), { px: 22, along: 'stand', y: -32 });
  // "digs through disk storage, sorts rows, joins tables": three tags stack beside Postgres, one per verb
  [['disk', 'disk'], ['sort', 'sorts'], ['join', 'joins']].forEach(([s, w], k) => { put(`st${k}`, 'block', `A small coral tag: ${s}.`, A.W(200, -150), { w: 86, h: 16, d: 46, top: s, color: P_.coralSoft, face: 'strong' }, { a: 0, y: k * 17, rot: .1 * (k - 1) }); K.drop(`st${k}`, t20(w) - .05, { h: 80, y: k * 17 }); });
  // "hands back the exact same answer": a bead returns to the server
  bead('ans', P_.teal, PG); send('ans', [A.W(260, -60), A.W(150, 30)], t20('hands'), .8);
  // "CPU pins at ninety-nine percent": Postgres coral and glowing; "slows to a crawl": the arcs slow (above)
  ramp('pg', 'hot', t20('database'), 1.6, 0, 1, 'linear');
  label('l-cpu', '99% CPU', A.W(370, 70), t20('ninety-nine'), { px: PX, color: P_.coralDeep }); unlabel('l-pg', t20('ninety-nine') - .3, .25);
  status('hud-melt', 'STATUS · DB MELTING', t20('ninety-nine') + .3, t21('this') + .7);
  for (const id of ['l-q1', 'l-q2']) unlabel(id, t20('database'));

  // ═════════ scene 21 · the sticky-note cache (station redis, panel 02) ═════════
  const B = at('redis'), SRV2 = B.W(-340, -150), RD = B.W(0, 40), PG2 = B.W(360, -70);
  const VB = fit(B.st, [...box(SRV2, 100, 65, 80), ...box(RD, 165, 95, 60), ...box(PG2, 85, 70, 150), ...ends('1ms CACHE HIT', B.W(-280, 300), PX), ...ends('PostgreSQL', B.W(380, 100), PX), ...ends('Redis Cache', B.W(30, 230), PX), B.W(-520, 120)], { pad: .05 }).orbit;
  go(t21('this'), t21('this') + 1.0, VB); hold(t21('this') + 1.0, t22('at'), VB, .95);
  put('srv2', 'server', 'API Server.', SRV2, {}, { a: 0, sc: .8 }); grow('srv2', t21('this') + .4); label('l-srv2', 'API Server', B.W(-360, -40), t21('this') + .7, { px: PX });
  put('pg2', 'postgres', 'PostgreSQL.', PG2, {}); key('pg2', 'rise', 0, 0); ramp('pg2', 'rise', t21('this') + .4, .7, 0, 1, 'linear'); label('l-pg2', 'PostgreSQL', B.W(380, 100), t21('this') + .8, { px: PX });
  // "most famously with Redis": the board rises in the middle, named, its logo
  put('rd', 'redis', 'Redis: a porcelain board like a memory stick.', RD, { note: '60s', note2: 'TTL' }, { a: 0, sc: 1.4 }); key('rd', 'note', 0, 0); grow('rd', t21('redis') - .15, { sc: 1.4 });
  label('l-rd', 'Redis Cache', B.W(30, 230), t21('redis') + .2, { px: PX });
  logo('lg-redis', 'logo-redis', 'Redis', B.W(-170, 170), t21('redis'), t21('unlike') + 1.2, { size: 60 });
  // "safe, permanent storage on disk": DISK by Postgres; "in RAM": RAM by Redis
  label('l-disk', 'DISK', B.W(360, 150), t21('disk'), { px: PX });
  label('l-ram', 'RAM', B.W(-60, 290), t21('ram'), { px: PX, color: P_.tealDeep });
  unlabel('l-disk', t21('orders'));
  // tracks: server → Redis, Redis → Postgres, the hit back down to the left
  track('t-sr', 'A teal floor track from the server to Redis.', B, [[-240, -80], [-150, -20]]); ramp('t-sr', 'draw', t21('request') - .3, .5, 0, 1, 'eout');
  track('t-hit', 'A teal floor track back from Redis: the cache hit.', B, [[-120, 140], [-330, 250]]);
  track('t-rp', 'A floor track from Redis to Postgres.', B, [[150, -10], [255, -55]], { col: P_.inkSoft, w: 18 });
  // "a request asks for the Trending Gallery … the backend checks Redis first": a bead to Redis
  bead('r1', P_.teal, SRV2); send('r1', [B.W(-520, 60), B.W(-360, -40)], t21('request'), .8);
  bead('r2', P_.teal, SRV2); send('r2', [B.W(-250, -85), B.W(-120, -5)], t21('checks'), .7);
  // "a cache hit": Redis flashes teal; "hands it back in under a millisecond": back along the hit track
  ramp('rd', 'hit', t21('hit') - .05, .2, 0, 1); key('rd', 'hit', t21('hit') + .6, 1); key('rd', 'hit', t21('hit') + .9, 0);
  ramp('t-hit', 'draw', t21('hit'), .5, 0, 1, 'eout');
  bead('r3', P_.teal, RD); send('r3', [B.W(-120, 140), B.W(-330, 250)], t21('hands'), .7);
  label('l-hit', '1ms CACHE HIT', B.W(-280, 300), t21('millisecond'), { px: PX, color: P_.tealDeep });
  // "Postgres never even wakes up": it stays dimmed, asleep
  ramp('pg2', 'dim', t21('never'), .4, 0, .5); key('pg2', 'dim', t21('isn\'t'), .5); key('pg2', 'dim', t21('isn\'t') + .4, 0);
  // "a cache miss": a bead to Redis, a coral cross; "fetches it from Postgres once": on to Postgres, which glows, and
  // back; "copies it into Redis with a T-T-L … sixty seconds": the sticky note lands on the board
  bead('m1', P_.teal, SRV2); send('m1', [B.W(-250, -85), B.W(-120, -5)], t21('isn\'t'), .7);
  put('miss', 'status', 'A small coral cross: a cache miss.', B.W(-60, -80), { kind: 'fail' }, { y: 60 }); key('miss', 'in', 0, 0); ramp('miss', 'in', t21('miss') - .1, .3, 0, 1, 'eout'); key('miss', 'in', t21('fetches'), 1); key('miss', 'in', t21('fetches') + .3, 0);
  ramp('t-rp', 'draw', t21('fetches') - .3, .4, 0, 1, 'eout');
  bead('m2', P_.teal, RD); send('m2', [B.W(140, -10), B.W(260, -60)], t21('fetches'), .8);
  ramp('pg2', 'glow', t21('postgres', 2) - .1, .3, 0, .8); key('pg2', 'glow', t21('copies'), .8); key('pg2', 'glow', t21('copies') + .4, 0);
  bead('m3', P_.teal, PG2); send('m3', [B.W(260, -60), B.W(140, -10)], t21('copies'), .7);
  ramp('rd', 'note', t21('t-t-l') - .1, .5, 0, 1, 'eout');
  // "serves the next ten thousand users from memory": a quick stream in and out of Redis
  path('serve', 'Requests streaming to Redis and straight back.', B, [[-520, 120], [-300, 100], [-130, 60]], { beads: 6, head: 0 }); flowOn('serve', t21('serves'), t22('at') + .5, 1.6, .4);
  ramp('rd', 'hit', t21('serves') + .2, .2, 0, .7);

  // ═════════ scene 22 · CDN edge nodes (station cdn, panel 03) ═════════
  const C = at('cdn'), BKC = C.W(390, -230), DOMES = [['tokyo', 'Tokyo', C.W(-390, -150)], ['warsaw', 'Warsaw', C.W(-100, 20)], ['new', 'New York', C.W(200, 190)]];
  const VC = fit(C.st, [...box(BKC, 75, 75, 160), ...DOMES.flatMap(([, , d]) => box(d, 100, 100, 110)), ...ends('Object Storage', C.W(400, -110), PX), ...ends('New York', C.W(300, 300), PX, 'z'), C.W(-560, -60), C.W(60, 330)], { pad: .05 }).orbit;
  go(t22('at'), t22('at') + 1.0, VC); hold(t22('at') + 1.0, t23('one'), VC, .95);
  put('bkc', 'bucket', 'Object Storage: the porcelain pail of photos.', BKC, {}, { a: 0, rot: Math.PI / 4 }); key('bkc', 'paper', 0, 1); grow('bkc', t22('at') + .4);
  label('l-bkc', 'Object Storage', C.W(400, -110), t22('at') + .7, { px: PX });
  // "you put a CDN … like Cloudflare or CloudFront": three domes rise; two logos
  DOMES.forEach(([k, n, d], i) => { put(`dome-${k}`, 'cdn', `A CDN edge node in ${n}: a porcelain dome with globe lines.`, d, { r: 80 }, { a: 0 }); grow(`dome-${k}`, t22('at') + .6 + i * .25); });
  label('l-cdn', 'CDN', C.W(-140, -120), t22('cdn'), { px: 30, face: 'strong', along: 'stand', y: 40 }); unlabel('l-cdn', t22('front'));
  logo('lg-cf', 'logo-cloudflare', 'Cloudflare', C.W(-250, -300), t22('cloudflare') - .05, t22('so'), { size: 60 });
  logo('lg-cfr', 'amazon-web-services-logo', 'CloudFront', C.W(-140, -300), t22('cloudfront') - .05, t22('so'), { size: 60 });
  // "in front of your Object Storage": tracks from the bucket to each dome; "the actual JPEG files are cached on edge
  // servers": a photo rides to each dome and stays
  const TR = [[[300, -200], [-60, -180], [-300, -150]], [[300, -170], [100, -60], [-10, 10]], [[320, -150], [260, 40], [250, 140]]];
  TR.forEach((pts, i) => { track(`tc${i}`, 'A teal floor track from object storage to an edge node.', C, pts, { w: 20 }); ramp(`tc${i}`, 'draw', t22('front') + i * .15, .6, 0, 1, 'eout'); });
  DOMES.forEach(([k], i) => { put(`jpg-${k}`, 'photocard', 'A photo, cached at the edge.', BKC, { photo: i === 1 ? 'vibelens-portrait' : 'vibelens-home-photo', w: 58, d: 44 }, { a: 0, y: 2 }); send(`jpg-${k}`, TR[i].map(([u, v]) => C.W(u, v)), t22('jpeg') + i * .3, 1.3, { keep: true }); });
  // "physically close to your users": a few people by each; "in Tokyo, Warsaw, or New York": each dome lights, named
  DOMES.forEach(([k, n, d], i) => {
    const [x, z] = d; put(`ppl-${k}`, 'crowd', `People in ${n}.`, [x + 60, z + 150], { kind: 'people', n: 6, rx: 34, rz: 34, seed: 70 + i, scale: 1.4 }); key(`ppl-${k}`, 'count', 0, 0); ramp(`ppl-${k}`, 'count', t22('close') + i * .15, .4, 0, 1, 'eout');
    const w = k === 'new' ? 'new' : k; ramp(`dome-${k}`, 'glow', t22(w) - .05, .3, 0, 1); key(`dome-${k}`, 'glow', t22(w) + .6, 1); key(`dome-${k}`, 'glow', t22(w) + 1.0, .3);
    label(`l-${k}`, n, [x - 120, z + 60], t22(w), { px: PX, along: 'z' });
  });
  label('l-edge', '15ms EDGE', C.W(-420, 120), t22('users'), { px: PX, color: P_.tealDeep });
  status('hud-edge', 'PHOTOS · 15MS', t22('new'), t23('one') + .7, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 23 · a sticky note, never the filing cabinet (station reads, panel 04) ═════════
  const D = at('reads'), RD4 = D.W(-40, 50), PG4 = D.W(360, -80);
  const VD = fit(D.st, [...box(RD4, 165, 95, 60), ...box(PG4, 85, 70, 150), ...ends('filing cabinet', D.W(380, 110), PX), ...ends('volatile · expensive', D.W(-60, 250), PX), D.W(-560, 0), D.W(380, -330)], { pad: .06 }).orbit;
  go(t23('one'), t23('one') + 1.0, VD); hold(t23('one') + 1.0, END - .9, VD, .95);
  put('rd4', 'redis', 'Redis with its sticky note: the cached copy.', RD4, { note: '60s', note2: 'TTL' }, { a: 0, sc: 1.4 }); grow('rd4', t23('one') + .4, { sc: 1.4 }); key('rd4', 'note', 0, 1);
  label('l-rd4', 'Redis Cache', D.W(-20, 240), t23('one') + .7, { px: PX });
  put('pg4', 'postgres', 'PostgreSQL.', PG4, {}); key('pg4', 'rise', 0, 0); ramp('pg4', 'rise', t23('one') + .4, .7, 0, 1, 'linear'); label('l-pg4', 'PostgreSQL', D.W(380, 70), t23('one') + .8, { px: PX });
  path('feed', 'Requests streaming into Redis from the left.', D, [[-580, 0], [-380, 20], [-200, 30]], { beads: 6, head: 0 }); flowOn('feed', t23('one') + .6, END, 1.2, .5);
  // "why not ditch Postgres completely?": Postgres lifts a little, a coral question mark over it
  key('pg4', 'at.y', 0, 0); key('pg4', 'at.y', t23('ditch'), 0); key('pg4', 'at.y', t23('ditch') + .4, 30, 'eout'); key('pg4', 'at.y', t23('because') - .2, 30); key('pg4', 'at.y', t23('because') + .2, 0, 'eio');
  label('ditch', '?', PG4, t23('ditch'), { px: 46, face: 'strong', along: 'stand', y: 220, color: P_.coralDeep }); unlabel('ditch', t23('because'), .3);
  // "RAM is volatile and expensive"
  label('l-vol', 'volatile · expensive', D.W(-60, 250), t23('volatile'), { px: PX, color: P_.coralDeep });
  unlabel('l-rd4', t23('volatile') - .3, .25);
  ramp('rd4', 'hit', t23('fast') - .1, .25, 0, 1); key('rd4', 'hit', t23('fast') + .5, 1); key('rd4', 'hit', t23('fast') + .9, 0);
  label('l-cost', '$$$', D.W(-200, -170), t23('expensive'), { px: 34, face: 'strong', along: 'stand', y: 60, color: P_.coralDeep }); unlabel('l-cost', t23('sticky'));
  // "If Redis reboots": the note shakes; "cached data can vanish": it fades away
  for (let k = 0; k < 4; k++) { key('rd4', 'note', t23('reboots') + k * .2, 1); key('rd4', 'note', t23('reboots') + k * .2 + .1, .82); }
  key('rd4', 'note', t23('reboots') + .85, 1);
  to('rd4', 'ttl', t23('cached'), 1, .8);
  // "A cache is a sticky note on the counter": the note lands again; "never the filing cabinet": Postgres, named
  key('rd4', 'note', t23('sticky') - .05, 1); key('rd4', 'note', t23('sticky') - .04, 0); key('rd4', 'ttl', t23('sticky') - .04, 1); key('rd4', 'ttl', t23('sticky') - .03, 0);
  ramp('rd4', 'note', t23('sticky'), .5, 0, 1, 'eout');
  label('l-cab', 'filing cabinet', D.W(380, 110), t23('filing'), { px: PX }); unlabel('l-pg4', t23('filing') - .3, .25);
  ramp('pg4', 'glow', t23('never') - .1, .4, 0, .8);
  go(END - .9, END, iso(station('keyword'), 0, 0, 1000));
  settle();
  return 'Cache: storm, Redis, CDN, sticky note (ref flow-ch04, plan v2).';
}
