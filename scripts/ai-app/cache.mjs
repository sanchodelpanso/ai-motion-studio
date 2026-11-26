// The chapter "cache" (scenes 20–23) as one take, cache@desk, joined to queue@desk's last frame (stage.mjs carryFrom).
// Times are on this take's clock (0 = the video's 326.05 s). Built 2026-11-26; plan
// docs/ai-app-million-users/plans/20-23-cache.md, its review renders/ai-app/reviews/cache/merged.md. No sheet from the
// creator for this chapter: Redis is the final map's white tray of mustard sticky notes, left of Postgres.
//  · Scene 20: the belt runs empty; the phone's TRENDING CREATIONS gallery scrolling; the same SELECT slips streaming
//    from the server to Postgres, the question on a callout, x 15,000 / s; Postgres digs, sorts, joins and hands out
//    the same answer three times; DB CPU 99%, red rings.
//  · Scene 21: the Redis tray lands with its tile; DISK 5 ms / RAM 0.05 ms; ask Redis first; a hit: the sticky note
//    answers, Postgres sleeps (zzz); a miss: on to Postgres once, a copy onto the pad, TTL 60 s; the next ten thousand
//    from memory, DB CPU 8%.
//  · Scene 22: the CDN puck in front of the cup, Cloudflare and CloudFront, a paper world map: copies pinned on Tokyo,
//    Warsaw, New York.
//  · Scene 23: "Redis instead of Postgres": RAM $3 / GB against DISK $0.08; on a reboot the sticky note is gone; sticky
//    note and filing cabinet; USERS 50,000.
import { RZ, C } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { GATE } from './pirates.mjs';
import { Q } from './queue.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', BAND = '#efe7d6', PENCIL = 'rgba(58,53,48,.8)', STICKY = '#e8c35a', PAPER = '#fbfaf6';
/** Redis on the front row left of Postgres, its tile at its left; the CDN in front of the cup */
export const R = { x: 400, z: 430, tile: [255, 430] }, CDN = { x: 940, z: 730 };

export function build(X) {
  const { T, node, key, S0 } = X, t20 = (w, n = 0) => T('same-question', w, n), t21 = (w, n = 0) => T('redis', w, n), t22 = (w, n = 0) => T('cdn', w, n), t23 = (w, n = 0) => T('sticky-note', w, n);
  carryFrom(X, 'queue@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, bow, hop, show, hide, land, leave, card, L, clay, thud, send, say, unsay, ring, hud, status, note0 } = K;
  const END = X.L, e0 = X.end0.hud ?? {}, ph = X.I.find(n => n.id === 'phone');
  ph.params = { ...ph.params, overlays: [{ kind: 'oauth', logo: 'logo-google' }, { kind: 'spinner', secs: 12 }, { kind: 'generating' }, { kind: 'grid', title: 'TRENDING CREATIONS', photos: ['vibelens-selfie', 'vibelens-photo'] }] };
  note0([['QUEUE', '', ''], ['DB CPU', '', '%', 90], ['DB CPU', '', '%']], [['HEALTHY', null, 1], ['CRAWLING', '#e0775f', '#a8503c'], ['HEALTHY', null, 1]], { users: e0.users ?? 10000, m1: e0.m1 ?? 9640, m1k: 0, state: 0 });
  const rnd = (() => { let s = 7717; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

  // ── cameras, measured (scripts/ai-app/frame-fit.mjs): chosen by eye, every view of this chapter cut a neighbour. No
  // view keeps the gate, server, belt and front row whole with the phone and the workers out, so scenes 20, 21 and 23
  // play on the whole desk; the gallery beat on the phone and the gate; the CDN beat on the front of the desk ──
  const ALL = [...D.phone, ...D.who, ...D.allowed, ...D.dial, ...D.api, ...D.belt, ...D.w1, ...D.w2, ...D.redis, ...D.pg, ...D.s3, ...D.names];
  const MAPB = box(540, 800, 280, 125, 2), CARDSB = box(1070, 740, 56, 96, 2);
  const V = {
    gate: view([...D.phone, ...D.who, ...D.allowed, ...D.dial, [-330, 0, 226], [-190, 0, 226], [-400, 0, -310], [-60, 0, -270]], [D.api], { pitch: 40 }),
    desk: view(ALL, [], { pitch: 38 }),
    // (measured) no close view of the cup, the puck and the map leaves the gate's dial, the row's names and the
    // second worker out while keeping the note's corner free: the CDN beat plays on the whole desk, its map large
    cdn: view([...ALL, ...D.cdn, ...MAPB, ...CARDSB, [900, 0, 856], [980, 0, 856]], [], { pitch: 40 }),
    desk23: view([...ALL, ...D.cdn, [900, 0, 856], [980, 0, 856]], [], { pitch: 40 }),
  };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .988) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  cam(1.2, X.valueAt('camera', 'orbit', 0)); cam(3.4, V.gate.o, 'eio'); cam(11.6, drift(V.gate.o)); cam(13.6, V.desk.o, 'eio'); cam(78.3, drift(V.desk.o));
  cam(80.2, V.cdn.o, 'eio'); cam(94.3, drift(V.cdn.o)); cam(96.4, V.desk23.o, 'eio'); cam(END, drift(V.desk23.o));

  // ═════════ scene 20 · the same question ═════════
  // the queue's problem is closed: the last tickets go into the workers, its notes are rubbed out
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(i => { const id = `q-${i}`; if (!K.has(id)) return; const t = .15 + i * .09, x = X.valueAt(id, 'at.x', 0); key(id, 'at.x', t, x); key(id, 'at.x', t + .5, 1180, 'ein'); key(id, 'at.sc', t + .4, 1); key(id, 'at.sc', t + .52, .2, 'ein'); hide(id, t + .53); });
  unsay('absorbs', .3); out('n-workers', 'typed', .3, .6); out('a-workers', 'draw', .3, .55);
  for (let i = 0; i < 26; i++) if (K.has(`rush-${i}`)) hide(`rush-${i}`, .05);
  key('hud', 'm1', .2, e0.m1 ?? 9640); key('hud', 'm1', 2.6, 0, 'eio');
  // the waiting user scrolls the public gallery
  const tRedis21 = T('redis', 'redis');
  const tScroll = t20('scrolling'), tFifteen = t20('fifteen'), tAsking = t20('asking'), tGive = t20('give'), tDigs = t20('digs'), tSorts = t20('sorts'), tJoins = t20('joins'), tHands = t20('hands'), tPins = t20('pins'), tNN = t20('ninety-nine');
  key('phone', 'noir', 0, 1); key('phone', 'noir', 1.0, 1); key('phone', 'noir', 1.01, 0);
  key('phone', 'ov', 0, 0); key('phone', 'ov', 1.0, 0); key('phone', 'ov', 1.01, 2.01); key('phone', 'ov', 1.3, 3); key('phone', 'ov', tScroll - .5, 3); key('phone', 'ov', tScroll - .1, 4);
  key('phone', 'ovk', 0, 0); key('phone', 'ovk', 1.3, 0); key('phone', 'ovk', tScroll - .2, .8, 'linear'); key('phone', 'ovk', tScroll - .19, 0); key('phone', 'ovk', 13.4, .9, 'eio');
  say('wait10', 'waiting 10 s...', -230, -290, t20('wait') - .1, [-250, -254], [-258, -196], { bow: -.2, px: 34, w: 320, lag: .5 }); unsay('wait10', tScroll - .3);
  say('scroll', 'scrolling the gallery', -190, -290, tScroll, [-250, -254], [-258, -196], { bow: -.2, px: 34, w: 420, lag: .6 }); unsay('scroll', 11.8);
  // fifteen thousand people, the same question every second
  hud('users', [[tFifteen - .1, 15000, 1.2]]);
  const slipTo = (id, t, pts, dur, o = {}) => {
    if (!K.has(id)) node({ id, type: 'card', about: o.about ?? 'A small paper slip: the same query again, SELECT … LIMIT 50.', at: { x: pts[0][0], y: 0, z: pts[0][1], rot: o.rot ?? -.2, a: 0 }, params: { w: 196, d: 42, color: o.color ?? PAPER, lines: [L(o.text ?? 'SELECT ... LIMIT 50', 13, .56, { face: 'code' })] } });
    key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', t, .4); key(id, 'at.sc', t + .12, 1, 'eout');
    const n = pts.length - 1; pts.forEach(([x, z], i) => { const tt = t + dur * i / n; key(id, 'at.x', tt, x, i === n ? 'ein' : undefined); key(id, 'at.z', tt, z, i === n ? 'ein' : undefined); });
    key(id, 'at.sc', t + dur - .08, 1); key(id, 'at.sc', t + dur, .2, 'ein'); key(id, 'at.a', t + dur, 1); key(id, 'at.a', t + dur + .01, 0);
  };
  const TOPG = [[560, 262], [600, 300], [628, 346]], TOREDIS = [[300, 262], [340, 300], [388, 352]];
  // the stream to Postgres: faster and faster, then bunching when the database crawls, then thinning once Redis answers
  { let t = tAsking, i = 0; while (t < 50.5) { const gap = t < tGive ? .7 : t < tPins ? .34 : t < 37.5 ? .6 : .9, dur = t > tPins && t < 37.5 ? 1.2 : .6; if (t > 37.6 && t < tRedis21 + 1.2) { t += gap; continue; } slipTo(`sl-${i % 12}`, +t.toFixed(3), TOPG, dur); t += gap; i++; } }
  card('ask', 'A paper callout: the question everyone asks, typed in two lines.', { w: 330, d: 110, color: PAPER, lines: [L('top 20 filters', 22, .3, { face: 'code' }), L('top 50 portraits', 22, .7, { face: 'code' })] }, 345, 304, tGive - .2, { rot: -.02, typed: 3.6 });
  say('same', 'the same question', 300, 404, t20('exact') - .1, [420, 404], [552, 392], { bow: -.2, px: 34, w: 360, lag: .6 });
  card('rate', 'A paper strip: how often it is asked.', { w: 300, d: 70, color: PAPER, lines: [L('x {N} / s', 32, .55, { face: 'strong' })] }, 290, 500, t20('every') - .1, { rot: .02 });
  key('rate', 'n', 0, 0); key('rate', 'n', t20('every') + .1, 100); key('rate', 'n', t20('second') + .4, 15000, 'eio');
  // every time: digs, sorts, joins, the same answer
  unsay('same', tDigs - .5); leave('ask', tDigs - .5, { dx: -700, dz: 0 }); leave('rate', tDigs - .45, { dx: -700, dz: 0 });
  key('pg', 'spread', tDigs, 0); key('pg', 'spread', tDigs + .3, 14, 'eout'); key('pg', 'spread', tHands - .2, 14); key('pg', 'spread', tHands + .1, 0, 'eio');
  say('digs', 'digs', 780, 310, tDigs, null, null, { px: 34, w: 140, dur: .25 });
  say('sorts', 'sorts', 780, 350, tSorts, null, null, { px: 34, w: 140, dur: .25 });
  say('joins', 'joins', 780, 390, tJoins, null, null, { px: 34, w: 140, dur: .25 });
  hud('m1k', [[tDigs - .1, 1, .01]]); key('hud', 'm1', tDigs - .12, 0); key('hud', 'm1', tDigs - .1, 40); key('hud', 'm1', tHands, 82, 'eio'); key('hud', 'm1', tNN, 82); key('hud', 'm1', tNN + .5, 99, 'eout');
  [0, 1, 2].forEach(i => { const id = `ans-${i}`, t = tHands + i * .62, ex = 300 + i * 26, ez = 320 + i * 44;
    node({ id, type: 'card', about: 'An answer card out of Postgres: TOP 20 · TOP 50, the same every time.', at: { x: 640, y: 150, z: 400, rot: 0, a: 0 }, params: { w: 210, d: 50, color: PAPER, lines: [L('TOP 20 · TOP 50', 20, .56, { face: 'strong' })] } });
    show(id, t); for (const [tt, x, y, z, e] of [[t, 640, 150, 400], [t + .25, 520, 240, 360, 'eout'], [t + .5, ex, 1.5 + i * 2, ez, 'ein']]) { key(id, 'at.x', tt, x, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, z, e); }
    key(id, 'at.rot', t, 0); key(id, 'at.rot', t + .5, -.1 + i * .09, 'eio'); if (i) { key('pg', 'spread', t - .25, 0); key('pg', 'spread', t - .12, 9, 'eout'); key('pg', 'spread', t + .05, 0, 'eio'); } });
  say('sameans', 'the same answer', 300, 500, t20('exact', 1) - .1, null, null, { px: 34, w: 340, dur: .6 });
  // the CPU pins at 99%
  status(tNN + .5, 1);
  ring('hot-1', 'A red marker ring round Postgres.', Q.pg[0], Q.pg[1] + 6, 112, 104, tPins, { w: 3.4 }); ring('hot-2', 'A second red ring.', Q.pg[0], Q.pg[1] + 6, 126, 116, tNN + .3, { w: 2.8 });
  unsay('digs', tPins - .2); unsay('sorts', tPins - .15); unsay('joins', tPins - .1);

  // ═════════ scene 21 · ask the sticky note first ═════════
  const s21 = S0('redis'), tRedis = t21('redis'), tDisk = t21('disk'), tRam = t21('ram'), tFaster = t21('faster'), tFirst = t21('first'), tHit = t21('hit'), tNever = t21('never'), tMiss = t21('miss'), tFetch = t21('fetches'), tOnce = t21('once'), tCopies = t21('copies'), tTtl = t21('t-t-l'), tServes = t21('serves');
  [0, 1, 2].forEach(i => leave(`ans-${i}`, s21 + i * .05, { dx: -800, dz: 0 })); unsay('sameans', s21);
  // Redis lands on its square, its tile beside it, its name printed
  node({ id: 'sq-redis', type: 'plot', about: 'A thin pencil square: Redis\'s place, left of Postgres.', at: { x: R.x, y: 0, z: R.z }, params: { w: 200, d: 200, bare: 1 } }); show('sq-redis', tRedis - .7); key('sq-redis', 'draw', 0, 0); key('sq-redis', 'draw', tRedis - .7, 0); key('sq-redis', 'draw', tRedis - .2, 1, 'eio'); key('sq-redis', 'solid', 0, 1);
  clay('redis', 'REDIS: a white clay tray with a pad of mustard sticky notes, the cache.', clayParams('ai-redis'), R.x, R.z, { a: 0 }); thud('redis', tRedis - .1, { h: 240, hop: 7 });
  note('nm-redis', 'REDIS, printed under its square.', 'REDIS', R.x, R.z + 157, tRedis + .3, { font: 'inter', px: 28, w: 240, dur: .3 });
  clay('redis-tile', 'Redis\'s own tile: brick clay, its logo raised in white.', clayParams('ai-tile-redis', 84), R.tile[0], R.tile[1], { a: 0 }); thud('redis-tile', tRedis + .45, { h: 200, hop: 5 });
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };
  // disk against RAM: the tags under the pieces' names (on the whole desk there is room there)
  const tag = (id, about, a, b, x, z, t, o = {}) => card(id, about, { w: o.w ?? 150, d: 92, color: PAPER, lines: [L(a, 22, .3, { face: 'strong' }), L(b, o.px ?? 26, .7, { face: 'strong', ...(o.col && { col: o.col }) })] }, x, z, t, { rot: o.rot ?? 0 });
  tag('t-disk', 'A paper tag beside Postgres: DISK, 5 ms.', 'DISK', '5 ms', Q.pg[0], 700, tDisk - .1, { rot: .02, w: 190, px: 32 });
  tag('t-ram', 'A paper tag beside Redis: RAM, 0.05 ms.', 'RAM', '0.05 ms', R.x, 700, tRam - .1, { rot: -.02, w: 190, px: 32 });
  say('fast', '100x faster', 160, 700, tFaster - .3, [240, 700], [296, 700], { bow: -.1, px: 36, w: 260, lag: .5 });
  // ask Redis first
  const c1 = tFirst - 4.2; gone('t-disk', c1); gone('t-ram', c1 + .05); unsay('fast', c1); leave('redis-tile', c1 + .1, { dx: -600, dz: 0, dur: .5 });
  // the sticky notes on the pad: mustard paper, a line by hand
  const PADY = 29, sticky = (id, t, o = {}) => { node({ id, type: 'card', about: 'A mustard sticky note on Redis\'s pad: top 20 · top 50.', at: { x: R.x + 2, y: PADY + 60, z: R.z, rot: .1, a: 0 }, params: { w: 82, d: 78, color: STICKY, lines: [L('top 20', 15, .34, { font: 'pen' }), L('top 50', 15, .68, { font: 'pen' })] } }); land(id, t, { y: PADY, h: 60, rot: o.rot ?? .03, dur: .2 }); };
  sticky('st-1', t21('request') - .3);
  slipTo('ask-1', tFirst - .9, TOREDIS, .8, { about: 'A slip from the server to Redis: the gallery query, asked of the cache first.' });
  say('first', '1. ask Redis', 255, 262, tFirst - .5, [330, 268], [398, 284], { bow: -.15, px: 34, w: 280, lag: .4 });
  // a hit: the note answers, Postgres never wakes
  const back = (id, t, from, o = {}) => { node({ id, type: 'card', about: o.about ?? 'A pale answer card flying back to the server.', at: { x: from[0], y: 40, z: from[1], rot: -.1, a: 0 }, params: { w: 150, d: 40, color: '#e4eddc', lines: [L('TOP 20 · TOP 50', 13, .56, { face: 'strong' })] } }); show(id, t); for (const [tt, x, y, z, e] of [[t, from[0], 60, from[1]], [t + .22, (from[0] + 440) / 2, 130, (from[1] + 150) / 2, 'eout'], [t + .45, 440, 30, 150, 'ein']]) { key(id, 'at.x', tt, x, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, z, e); } key(id, 'at.sc', t + .35, 1); key(id, 'at.sc', t + .46, .2, 'ein'); hide(id, t + .47); };
  unsay('first', tHit - 1.4);
  hop('st-1', tHit, 9, PADY); back('hit-1', tHit + .2, [R.x, R.z]); hop('api', tHit + .65, 5);
  card('s-hit', 'A sage strip: CACHE HIT, 0.05 ms.', { w: 300, d: 66, color: '#dfe8d6', lines: [L('CACHE HIT · 0.05 ms', 24, .55, { face: 'strong', col: '#3f5a36' })] }, 230, 312, tHit - .05, { rot: -.02 });
  say('zzz', 'zzz', 800, 344, tNever, null, null, { px: 40, w: 120, dur: .5 });
  // a miss: the pad is bare, on to Postgres once, a copy back onto the pad, a timer
  leave('s-hit', tMiss - 1.9, { dx: -600, dz: 0 }); unsay('zzz', tMiss - .9);
  { const t = tMiss - 1.7; key('st-1', 'at.y', t, PADY); key('st-1', 'at.y', t + .2, 120, 'eout'); key('st-1', 'at.x', t + .1, R.x + 2); key('st-1', 'at.x', t + .6, -260, 'ein'); hide('st-1', t + .6); }
  slipTo('ask-2', tMiss - 1.2, TOREDIS, .8, { about: 'A second slip to Redis: nothing on the pad this time.' });
  card('s-miss', 'A grey strip: CACHE MISS.', { w: 230, d: 66, color: '#e3e1dc', lines: [L('CACHE MISS', 26, .55, { face: 'strong', col: '#5a5853' })] }, 250, 312, tMiss - .5, { rot: -.02 });
  ink('to-pg', 'A dashed pencil line from Redis on to Postgres: the miss goes to the database.', [[486, 418], [524, 396], [562, 418]], tFetch, .4, { dash: [8, 6], w: 2.6 });
  hop('pg', tFetch + .5, 12); back('fetch-1', tOnce - .3, [Q.pg[0], Q.pg[1] - 60], { about: 'The answer out of Postgres to the server, once.' });
  // the copy onto the pad becomes a sticky note; its timer
  sticky('st-2', tCopies + .25, { rot: -.04 });
  ink('copy-a', 'A short pencil arrow from Postgres back to the pad: the copy.', bow([566, 452], [486, 446], .3), tCopies - .1, .35, { w: 2.6 });
  leave('s-miss', tCopies - .6, { dx: -600, dz: 0 });
  card('ttl', 'A small taped paper timer by the tray: TTL, counting down from 60 s.', { w: 210, d: 72, color: STICKY, lines: [L('TTL  {N} s', 30, .56, { face: 'strong' })] }, 232, 300, tTtl - .1, { rot: -.05 });
  key('ttl', 'n', 0, 60); key('ttl', 'n', t21('sixty') + .3, 60); key('ttl', 'n', tServes, 56, 'linear');
  // the next ten thousand from memory
  out('to-pg', 'draw', tServes - .4, tServes - .1); out('copy-a', 'draw', tServes - .4, tServes - .1); leave('ttl', tServes - .35, { dx: -600, dz: 0 });
  { let t = tServes, i = 0; while (t < 77.0) { slipTo(`mem-${i % 8}`, +t.toFixed(3), TOREDIS, .42); back(`memb-${i}`, t + .4, [R.x, R.z]); hop('st-2', t + .4, 4, PADY); t += .3; i++; } }
  card('mem', 'A paper strip: how many were answered from memory.', { w: 360, d: 68, color: PAPER, lines: [L('FROM MEMORY  {N}', 27, .55, { face: 'strong' })] }, 400, 700, tServes + .1, { rot: .02 });
  key('mem', 'n', 0, 0); key('mem', 'n', tServes + .3, 0); key('mem', 'n', 76.9, 10000, 'eio');
  { const t = 76.7; key('hud', 'm1', t, 99); key('hud', 'm1', t + .5, 8, 'eio'); hud('m1k', [[t + .5, 2, .01]]); status(t + .5, 2); out('hot-1', 'draw', t, t + .4); out('hot-2', 'draw', t + .1, t + .5); }

  // ═════════ scene 22 · photos near the people ═════════
  const s22 = S0('cdn'), tCdn = t22('cdn'), tJpeg = t22('jpeg'), tEdge = t22('edge');
  leave('mem', s22 - .1, { dx: -600, dz: 0 });
  out('nm-belt', 'typed', s22 + .6, s22 + .9); key('nm-belt', 'typed', 95.6, 0); key('nm-belt', 'typed', 96.0, 1);
  clay('cdn', 'CDN: a low concrete clay puck with a raised globe, in front of object storage.', clayParams('ai-cdn'), CDN.x, CDN.z, { a: 0 }); thud('cdn', tCdn - .1, { h: 220, hop: 6 });
  note('nm-cdn', 'CDN, printed under the puck.', 'CDN', CDN.x, CDN.z + 112, tCdn + .3, { font: 'inter', px: 28, w: 160, dur: .25 });
  say('cdnfull', 'Content Delivery Network', 560, 776, t22('content') - .1, [810, 776], [862, 748], { bow: .12, px: 38, w: 500, lag: .9 });
  ink('cdn-link', 'A dashed pencil line from the cup round its name to the puck.', [[1022, 468], [1086, 560], [1000, 664]], t22('front') - .1, .5, { dash: [8, 6], w: 2.6 });
  [['logo-cloudflare', 'Cloudflare', 1070, 694, t22('cloudflare')], ['amazon-web-services-logo', 'CloudFront', 1070, 790, t22('cloudfront')]].forEach(([logo, label, x, z, t], i) => card(`cdn-${i}`, `${label}'s card: a real CDN.`, { w: 112, d: 88, logo, logoAt: [.5, .38, .56], lines: [L(label, 13, .84, { face: 'strong' })] }, x, z, t - .15, { rot: (i ? -.03 : .04) }));
  // the map: copies near the users
  unsay('cdnfull', tJpeg - 1.2);
  node({ id: 'map', type: 'worldmap', about: 'A paper world map: where the users are.', at: { x: 540, y: 0, z: 1500, rot: -.02, a: 0 }, params: { w: 560, d: 250, places: [{ name: 'TOKYO', lon: 139.7, lat: 35.7 }, { name: 'WARSAW', lon: 21, lat: 52.2 }, { name: 'NEW YORK', lon: -74, lat: 40.7 }] } });
  { const t = tJpeg - 1.1; show('map', t); key('map', 'at.z', t, 1500); key('map', 'at.z', t + .6, 800, 'eout'); key('map', 'pins', 0, 0); }
  node({ id: 'jpg', type: 'pcard', about: 'A small photo print: the JPEG out of storage.', at: { x: Q.s3[0], y: 70, z: Q.s3[1], a: 0 }, params: { photo: 'vibelens-selfie', w: 56 } });
  show('jpg', tJpeg); for (const [t, x, y, z, e] of [[tJpeg, Q.s3[0], 80, Q.s3[1]], [tJpeg + .35, Q.s3[0], 200, 560, 'eout'], [tJpeg + .7, CDN.x, 50, CDN.z, 'ein']]) { key('jpg', 'at.x', t, x, e); key('jpg', 'at.y', t, y, e); key('jpg', 'at.z', t, z, e); }
  hop('cdn', tJpeg + .7, 6); hide('jpg', tEdge);
  const MX = (lon) => 540 - 280 + (lon + 180) / 360 * 560, MZ = (lat) => 800 - 125 + (78 - lat) / 134 * 250;
  [['tokyo', 139.7, 35.7], ['warsaw', 21, 52.2], ['new', -74, 40.7]].forEach(([w, lon, lat], i) => { const id = `copy-${i}`, t = t22(w), tx = MX(lon) - 22, tz = MZ(lat) - 30;
    node({ id, type: 'pcard', about: 'A copy of the photo, kept near the users there.', at: { x: CDN.x, y: 50, z: CDN.z, a: 0, sc: .6 }, params: { photo: 'vibelens-selfie', w: 56 } });
    const t0 = tEdge + i * .12; show(id, t0); for (const [tt, x, y, z, e] of [[t0, CDN.x, 60, CDN.z], [t - .25, (CDN.x + tx) / 2, 170, (CDN.z + tz) / 2, 'eout'], [t, tx, 3, tz, 'ein']]) { key(id, 'at.x', tt, x, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, z, e); }
    key('map', 'pins', t - .02, i); key('map', 'pins', t + .15, i + 1, 'eout'); });
  card('load', 'A paper strip under the map: the load time in Tokyo, before and now.', { w: 250, d: 78, color: PAPER, lines: [L('TOKYO LOAD TIME', 15, .3, { face: 'strong' }), L('180 ms to 20 ms', 23, .7, { face: 'strong' })] }, 400, 872, t22('tokyo') + .25, { rot: .02, y: 2.4 });

  // ═════════ scene 23 · never the filing cabinet ═════════
  const s23 = S0('sticky-note'), tWhy = t23('why'), tVol = t23('volatile'), tExp = t23('expensive'), tReboot = t23('reboots'), tVanish = t23('vanish'), tSticky = t23('sticky'), tFiling = t23('filing');
  { const t = s23 + 1.3; leave('map', t, { dz: 700, dur: .5 }); [0, 1, 2].forEach(i => leave(`copy-${i}`, t, { dz: 700, dur: .5 })); leave('load', t, { dz: 600, dur: .5 }); leave('cdn-0', t + .05, { dx: 600, dz: 0 }); leave('cdn-1', t + .1, { dx: 600, dz: 0 }); out('cdn-link', 'draw', t, t + .3); }
  note('instead', 'Redis instead of Postgres, by hand, behind Redis.', 'Redis instead\nof Postgres', 190, 258, tWhy - .2, { px: 34, w: 300, dur: 1.2 });
  ink('instead-a', 'A curved arrow from the words to Redis.', bow([262, 296], [318, 322], .3), tWhy + .9, .25, { w: 2.6 }); ink('instead-b', 'A curved arrow from the words to Postgres.', bow([330, 258], [556, 336], -.3), tWhy + 1.0, .25, { w: 2.6 });
  tag('p-ram', 'A price tag beside Redis: RAM, $3 a GB.', 'RAM', '$3 / GB', R.x, 700, tVol - .3, { rot: -.02, col: '#b23a28', w: 190, px: 32 });
  tag('p-disk', 'A price tag beside Postgres: DISK, $0.08 a GB.', 'DISK', '$0.08 / GB', Q.pg[0], 700, tExp - .2, { rot: .02, w: 210, px: 30 });
  // a reboot: the note is gone
  { const t = tReboot; hop('redis', t, 10); key('redis', 'at.rot', t, 0); key('redis', 'at.rot', t + .1, .05, 'eout'); key('redis', 'at.rot', t + .22, -.04, 'eio'); key('redis', 'at.rot', t + .36, 0, 'eio');
    key('st-2', 'at.y', t + .1, PADY); key('st-2', 'at.y', t + .35, 160, 'eout'); key('st-2', 'at.x', t + .15, R.x + 2); key('st-2', 'at.x', t + .8, -300, 'ein'); key('st-2', 'at.rot', t + .1, -.04); key('st-2', 'at.rot', t + .8, 1.4, 'ein'); hide('st-2', t + .8); }
  say('gone', 'gone', 250, 330, tVanish - .2, [300, 344], [356, 392], { bow: -.25, px: 38, w: 150, lag: .3 });
  // a sticky note on the counter, never the filing cabinet
  { const t = tSticky - .7; out('instead', 'typed', t, t + .35); out('instead-a', 'draw', t, t + .25); out('instead-b', 'draw', t, t + .25); unsay('gone', t); gone('p-ram', t); gone('p-disk', t + .05); }
  sticky('st-3', tSticky - .2, { rot: .05 });
  card('stnote', 'A small paper label beside Redis: sticky note.', { w: 150, d: 66, color: PAPER, lines: [L('sticky', 24, .32, { font: 'pen' }), L('note', 24, .7, { font: 'pen' })] }, R.x, 700, tSticky - .05, { rot: -.03 });
  card('cabinet', 'A small paper label beside Postgres: filing cabinet.', { w: 138, d: 66, color: PAPER, lines: [L('filing', 24, .32, { font: 'pen' }), L('cabinet', 24, .7, { font: 'pen' })] }, Q.pg[0], 700, tFiling - .05, { rot: .03 });
  hud('users', [[tSticky + .6, 50000, 1.0]]);

  holdNote(X, 'hud', 0, END);
  return 'cache@desk (scripts/ai-app/cache.mjs): scenes 20–23: the gallery scrolling, the same SELECT slips streaming to Postgres, digs / sorts / joins and three identical answers, DB CPU 99%; the Redis tray with its tile, DISK 5 ms against RAM 0.05 ms, a hit off the sticky note, a miss to Postgres once and a copy with its TTL, ten thousand from memory, DB CPU 8%; the CDN puck, Cloudflare and CloudFront, copies pinned on Tokyo, Warsaw, New York; RAM $3 / GB, a reboot blows the note away, sticky note and filing cabinet, USERS 50,000.';
}
