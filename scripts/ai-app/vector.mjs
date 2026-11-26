// The chapter "vector" (scenes 24–27) as one take, vector@desk, joined to cache@desk's last frame (stage.mjs carryFrom).
// Times are on this take's clock (0 = the video's 439.95 s). Built 2026-11-26; plan
// docs/ai-app-million-users/plans/24-27-vector.md, its review renders/ai-app/reviews/vector/merged.md. The creator's
// final map gives the two new pieces: a frosted glass prism (Embedding) and a hexagonal block with a lavender lid
// (Vector DB), on the front row right of storage. Views are measured (frame-fit.mjs).
//  · Scene 24: two million prints into storage; the phone's search by words or by a picture; Postgres answers a LIKE
//    with 0 rows, exact matches at once; the titles table: Friday Night is the rainy neon portrait, 0 RESULTS.
//  · Scene 25: two dashed squares, Embeddings and Vector database, Qdrant / Pinecone / pgvector; a worker's print into
//    the glass prism, a strip of numbers out of it; the map of meaning, a corner of squared paper, the numbers as one
//    lilac bead on it.
//  · Scene 26: beads gather in clusters, RAINY NEON and PASTEL WATERCOLOR; the phrase from the phone through the prism
//    lands as a white bead among the lilac; the hexagon rises, a ring round the nearest, 18 ms, the prints found.
//  · Scene 27: the map folds into the hexagon; Postgres stays: owner, likes, public; similar to…; beside, not instead.
import { RZ } from './row.mjs';
import { clayParams } from './desk.mjs';
import { carryFrom, holdNote, kit2 } from './stage.mjs';
import { Q } from './queue.mjs';
import { R, CDN } from './cache.mjs';
import { view, box, DESK as D } from './frame-fit.mjs';

const TEAL = '#5fa3b8', RED = '#c7432e', LILAC = '#b3a2cf', SLATE = '#7d8ea3', ORANGE = '#e0a070', GREY = '#a9a7a2', PENCIL = 'rgba(58,53,48,.8)', PAPER = '#fbfaf6';
/** the two new pieces on the front row, and the map of meaning in front of them */
export const E = { x: 1175, z: 430 }, VDB = { x: 1395, z: 430 }, MAP = { x: 500, z: 852, w: 600, d: 300, wall: 72 };

export function build(X) {
  const { T, node, key, S0 } = X, t24 = (w, n = 0) => T('zero-results', w, n), t25 = (w, n = 0) => T('meaning-map', w, n), t26 = (w, n = 0) => T('nearest', w, n), t27 = (w, n = 0) => T('beside-postgres', w, n);
  carryFrom(X, 'cache@desk', { drop: ['hud'] });
  const K = kit2(X), { cam, out, ink, note, bow, hop, show, hide, land, leave, card, L, clay, thud, send, say, unsay, ring, hud, status, note0 } = K;
  const END = X.L, e0 = X.end0.hud ?? {}, ph = X.I.find(n => n.id === 'phone');
  ph.params = { ...ph.params, overlays: [{ kind: 'oauth', logo: 'logo-google' }, { kind: 'spinner', secs: 12 }, { kind: 'generating' }, { kind: 'grid', title: 'TRENDING CREATIONS', photos: ['vibelens-selfie', 'vibelens-photo'] },
    { kind: 'search', query: 'moody rainy anime city', photo: 'vibelens-selfie', button: 'Find Similar Vibes' }, { kind: 'results', title: 'Similar vibes', rows: ['Friday Night', 'Night Walk #4', 'Rainy Tokyo', 'Neon Alley'] }] };
  note0([['DB CPU', '', '%'], ['IMAGES', '', ''], ['SEARCH', '', ' ms']], [['HEALTHY', null, 1], ['NO RESULTS', '#e0775f', '#a8503c'], ['HEALTHY', null, 1]], { users: e0.users ?? 50000, m1: e0.m1 ?? 8, m1k: 0, state: 0 });
  const gone = (id, t) => { key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .22, .01, 'ein'); hide(id, t + .23); };

  // ── cameras, measured: the phone's beat on the phone and the gate, everything else on the whole desk with the two
  // new pieces and the map of meaning ──
  const PRISMB = box(E.x, E.z, 65, 75, 112), HEXB = box(VDB.x, VDB.z, 84, 84, 134), MAPB = box(MAP.x, MAP.z, MAP.w / 2, MAP.d / 2, MAP.wall + 6);
  const ALL = [...D.phone, ...D.who, ...D.allowed, ...D.dial, ...D.api, ...D.belt, ...D.w1, ...D.w2, ...D.redis, ...D.pg, ...D.s3, ...D.cdn, ...D.names, [900, 0, 856], [980, 0, 856]];
  const V = {
    gate: view([...D.phone, ...D.who, ...D.allowed, ...D.dial, [-330, 0, 226], [-190, 0, 226], [-400, 0, -310], [-60, 0, -270]], [D.api], { pitch: 40 }),
    desk: view([...ALL, ...PRISMB, ...HEXB, ...MAPB, [1080, 0, 601], [1490, 0, 601], [200, 0, 1010], [640, 0, 1050], [1250, 0, -300], [1410, 0, -300], [1500, 0, 760], [1510, 0, 1000], [1040, 0, 1000]], [], { pitch: 40 }),
  };
  for (const [k, v] of Object.entries(V)) console.log(`  view ${k}: ${JSON.stringify(v.o)} margin ${Math.round(v.m * 960)} px${v.m < 0 ? '  ← CUTS SOMETHING' : ''}`);
  const drift = (o, k = .99) => [o[0] + 2, o[1], o[2], o[3], o[4], Math.round(o[5] * k), o[6]];
  cam(.6, X.valueAt('camera', 'orbit', 0)); cam(2.4, V.desk.o, 'eio'); cam(5.2, drift(V.desk.o, .997)); cam(7.0, V.gate.o, 'eio'); cam(13.4, drift(V.gate.o)); cam(15.2, V.desk.o, 'eio'); cam(END, drift(V.desk.o, .985));

  // a slip from the server to Postgres, and what comes back out of it
  const slip = (id, about, text, t, o = {}) => { node({ id, type: 'card', about, at: { x: 560, y: 0, z: 262, rot: -.2, a: 0 }, params: { w: (o.w ?? 260) * 1.2, d: 52, color: PAPER, lines: [L(text, (o.px ?? 14) * 1.2, .56, { face: 'code' })] } });
    show(id, t); key(id, 'at.sc', t, .4); key(id, 'at.sc', t + .15, 1, 'eout'); for (const [tt, x, z, e] of [[t, 560, 262], [t + .9, 600, 300], [t + 1.3, 628, 346, 'ein']]) { key(id, 'at.x', tt, x, e); key(id, 'at.z', tt, z, e); } key(id, 'at.sc', t + 1.2, 1); key(id, 'at.sc', t + 1.32, .2, 'ein'); hide(id, t + 1.33); hop('pg', t + 1.3, 6); };
  const answer = (id, about, text, t, x, z, o = {}) => { node({ id, type: 'card', about, at: { x: Q.pg[0], y: 150, z: Q.pg[1] - 30, rot: 0, a: 0 }, params: { w: (o.w ?? 200) * 1.25, d: 66, color: o.color ?? '#dfe8d6', lines: [L(text, 28, .56, { face: 'strong', col: o.col ?? '#3f5a36' })] } });
    show(id, t); for (const [tt, xx, y, zz, e] of [[t, Q.pg[0], 150, Q.pg[1] - 30], [t + .25, (Q.pg[0] + x) / 2, 230, (Q.pg[1] + z) / 2, 'eout'], [t + .5, x, 1.5, z, 'ein']]) { key(id, 'at.x', tt, xx, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, zz, e); } key(id, 'at.rot', t, 0); key(id, 'at.rot', t + .5, o.rot ?? -.04, 'eio'); };

  // ═════════ scene 24 · zero results ═════════
  const tMillion = t24('million'), tTypes = t24('types'), tTaps = t24('taps'), tFind = t24('find'), tWhiffs = t24('whiffs'), tUser = t24('user'), tPosted = t24('posted'), tMeaning = t24('meaning'), tTitled = t24('titled'), tFriday = t24('friday'), tKeyword = t24('keyword'), tZero = t24('zero');
  gone('stnote', .15); gone('cabinet', .2);
  // two million prints rain into storage
  for (let i = 0; i < 9; i++) { const id = `rain-${i}`, t = .5 + i * .3; node({ id, type: 'pcard', about: 'A small print dropping into storage.', at: { x: Q.s3[0] + (i % 3 - 1) * 14, y: 320, z: Q.s3[1], rot: (i % 4 - 1.5) * .3, a: 0 }, params: { photo: i % 2 ? 'vibelens-photo' : 'vibelens-selfie', w: 46 } }); show(id, t); key(id, 'at.y', t, 320); key(id, 'at.y', t + .32, 70, 'ein'); key(id, 'at.sc', t + .25, 1); key(id, 'at.sc', t + .34, .3, 'ein'); hide(id, t + .35); hop('s3', t + .32, 3); }
  card('images', 'A paper tag by storage: how many images it holds.', { w: 270, d: 84, color: PAPER, lines: [L('{N}', 30, .34, { face: 'strong' }), L('IMAGES', 18, .76, { face: 'strong' })] }, 1110, 436, tMillion - .3, { rot: .02 });
  key('images', 'n', 0, 40000); key('images', 'n', tMillion - .1, 40000); key('images', 'n', t24('stylized') + .3, 2000000, 'eio');
  hud('m1k', [[tMillion - .1, 1, .01]]); key('hud', 'm1', tMillion - .12, e0.m1 ?? 8); key('hud', 'm1', tMillion - .1, 40000); key('hud', 'm1', t24('stylized') + .3, 2000000, 'eio');
  // the phone: search by words, or by a picture
  gone('images', 6.6);
  key('phone', 'ov', 6.4, X.valueAt('phone', 'ov', 0) ?? 0); key('phone', 'ov', 6.41, 4.01); key('phone', 'ov', 6.8, 5);
  key('phone', 'ovk', 6.4, X.valueAt('phone', 'ovk', 0) ?? 0); key('phone', 'ovk', 6.41, 0); key('phone', 'ovk', tTypes, 0); key('phone', 'ovk', t24('city') + .4, .5, 'linear'); key('phone', 'ovk', tTaps, .5); key('phone', 'ovk', tTaps + .5, .7, 'linear'); key('phone', 'ovk', tFind, .7); key('phone', 'ovk', tFind + .8, 1, 'eout');
  out('nm-gpu', 'typed', 8.0, 8.3); note('nm-gpu2', 'GPU WORKERS, printed behind the two cubes (the vector database\'s square will take the paper in front).', 'GPU WORKERS', Q.ai[0], -290, 8.6, { font: 'inter', px: 28, w: 340, dur: .4 });
  say('byvibe', 'search by vibe', -230, -290, t24('explore') - .2, [-250, -254], [-258, -196], { bow: -.2, px: 34, w: 340, lag: .5 }); unsay('byvibe', 13.2);
  // Postgres whiffs: a LIKE, 0 rows
  slip('like', 'A typed slip from the server to Postgres: a keyword search of titles.', "title LIKE '%moody rainy%'", tWhiffs - 1.9, { w: 300 });
  answer('rows0', 'Postgres\'s answer: 0 rows.', '0 rows', tWhiffs - .5, 420, 720, { color: '#e3e1dc', col: '#5a5853', w: 170 });
  // exact matches, at once
  gone('rows0', t24('traditional') + .1);
  slip('exact-1', 'A slip: user_id = 402.', 'user_id = 402', tUser - 1.2, { w: 210, px: 15 }); answer('rows1', 'Its answer at once: 1 row.', '1 row', tUser + .15, 400, 720, { w: 170 });
  slip('exact-2', 'A slip: posted > Tuesday.', 'posted > Tuesday', tPosted - 1.0, { w: 230, px: 15 }); answer('rows2', 'Its answer at once: 318 rows.', '318 rows', tPosted + .35, 420, 800, { w: 190, rot: .03 });
  say('exact', 'exact matches', 180, 760, t24('exact') - .1, [262, 760], [290, 760], { bow: .1, px: 40, w: 300, dur: .6, lag: .7 });
  // terrible at meaning
  unsay('exact', t24('they', 1) - .1); say('nomeaning', 'meaning', Q.pg[0] + 60, 720, t24('terrible') - .2, [Q.pg[0] + 30, 690], [Q.pg[0] + 10, 640], { bow: .2, px: 46, w: 240, lag: .5 });
  ink('nomeaning-x', 'A red stroke through the word: it has none.', [[Q.pg[0] - 26, 728], [Q.pg[0] + 60, 718], [Q.pg[0] + 146, 726]], tMeaning - .1, .25, { col: RED, w: 3.4, head: 0, plain: 1 });
  // the titles: Friday Night is the rainy neon portrait; the words do not match
  gone('rows1', tTitled - .5); gone('rows2', tTitled - .45); unsay('nomeaning', tTitled - .5); out('nomeaning-x', 'draw', tTitled - .5, tTitled - .3);
  card('titles', 'A paper list of titles as their creators wrote them.', { w: 360, d: 230, color: PAPER, lines: [L('TITLE', 16, .13, { face: 'strong', col: '#7a7268' }), L('Night Walk #4', 29, .36, { font: 'pen' }), L('Friday Night', 29, .6, { font: 'pen' }), L('Test 2', 29, .84, { font: 'pen' })] }, 280, 780, tTitled - .3, { rot: -.02 });
  ring('fri-ring', 'A pencil ring round the title Friday Night.', 280, 798, 134, 32, tFriday, { col: PENCIL, w: 2.6, y: 2.8 });
  node({ id: 'neon', type: 'pcard', about: 'The picture titled Friday Night: a rainy neon portrait.', at: { x: 560, y: 90, z: 790, rot: .2, a: 0 }, params: { photo: 'vibelens-selfie', w: 150 } }); key('neon', 'noir', 0, 1); land('neon', tFriday + .2, { rot: .05 });
  card('kw', 'A typed slip laid by the list: the words searched for.', { w: 340, d: 58, color: PAPER, lines: [L('moody anime city', 22, .56, { face: 'code' })] }, 250, 950, tKeyword + .9, { rot: .02 });
  card('zero', 'A grey strip: 0 RESULTS.', { w: 280, d: 72, color: '#e3e1dc', lines: [L('0 RESULTS', 32, .56, { face: 'strong', col: '#5a5853' })] }, 590, 950, tZero - .1, { rot: -.02 });
  status(tZero + .3, 1);

  // ═════════ scene 25 · a map of meaning ═════════
  const s25 = S0('meaning-map'), tEmb = t25('embeddings'), tVec = t25('vector'), tWorkers = t25('workers'), tModel = t25('embedding'), tColors = t25('colors'), tList = t25('list'), tCalled = t25('called'), tThink = t25('think'), tCoord = t25('coordinates'), tMulti = t25('multi-dimensional');
  for (const id of ['titles', 'kw', 'zero']) gone(id, s25 + .05); leave('neon', s25 + .05, { dx: -700, dz: 0 }); out('fri-ring', 'draw', s25, s25 + .25);
  // two places on the front row: dashed squares, a pen word under each
  const sq = (id, about, x, z, t) => { node({ id, type: 'plot', about, at: { x, y: 0, z }, params: { w: 190, d: 190, bare: 1 } }); show(id, t); key(id, 'draw', 0, 0); key(id, 'draw', t, 0); key(id, 'draw', t + .5, 1, 'eio'); key(id, 'solid', 0, 0); };
  sq('sq-prism', 'A dashed pencil square on the front row: the embedding model\'s place.', E.x, E.z, tEmb - .5);
  note('w-emb', 'Embeddings, by hand, under the first square.', 'Embeddings', E.x, E.z + 162, tEmb, { px: 34, w: 220, dur: .5 }); note('w-vec', 'Vector database, by hand, beside Embeddings.', 'Vector database', VDB.x + 16, VDB.z + 162, tVec, { px: 34, w: 280, dur: .6 }); out('w-vec', 'typed', t25('here') - .1, t25('here') + .2);
  [['logo-qdrant', 'Qdrant', 1110, t25('quadrant')], ['logo-pinecone', 'Pinecone', 1285, t25('pinecone')], ['logo-postgresql', 'pgvector', 1460, t25('p-g-vector')]].forEach(([logo, label, x, t], i) => { card(`vl-${i}`, `${label}'s card: a real vector database.`, { w: 160, d: 104, logo, logoAt: [.5, .38, .54], lines: [L(label, 17, .82, { face: 'strong' })] }, x, 730, t - .15, { rot: (i - 1) * .04 }); gone(`vl-${i}`, t25('here') - .1 + i * .05); });
  // how it works: a worker finishes a print (the chip at work through the quiet line), the prism rises, the print goes in
  key('ai', 'busy', t25('here'), 0); for (let t = t25('here') + .2; t < tWorkers; t += .8) { key('ai', 'busy', t, .3); key('ai', 'busy', t + .4, 1, 'eio'); key('ai', 'busy', t + .78, .3, 'eio'); } key('ai', 'busy', tWorkers + .4, 0);
  node({ id: 'vp', type: 'pcard', about: 'A finished portrait out of a GPU worker.', at: { x: Q.ai[0] - 60, y: 130, z: Q.ai[1] + 60, rot: -.1, a: 0, sc: .4 }, params: { photo: 'vibelens-selfie', w: 84 } }); key('vp', 'noir', 0, 1);
  { const t = t25('finishes'); show('vp', t); for (const [tt, x, y, z, e] of [[t, Q.ai[0] - 60, 130, Q.ai[1] + 60], [t + .5, 1230, 4, 250, 'eout'], [tModel + .5, 1230, 4, 250], [tModel + 1.0, E.x, 60, E.z - 40, 'eio']]) { key('vp', 'at.x', tt, x, e); key('vp', 'at.y', tt, y, e); key('vp', 'at.z', tt, z, e); } key('vp', 'at.sc', t, .4); key('vp', 'at.sc', t + .4, 1, 'eout'); key('vp', 'at.sc', tModel + .85, 1); key('vp', 'at.sc', tModel + 1.05, .2, 'ein'); hide('vp', tModel + 1.06); }
  node({ id: 'prism', type: 'glass', about: 'EMBEDDING MODEL: a frosted glass prism on the front row; a picture goes in, numbers come out.', at: { x: E.x, y: 0, z: E.z, a: 0 }, params: { w: 130, h: 110, len: 150 } });
  show('prism', tModel - .1); key('prism', 'rise', 0, 0); key('prism', 'rise', tModel - .1, 0); key('prism', 'rise', tModel + .25, 1.08, 'eout'); key('prism', 'rise', tModel + .42, 1, 'eio'); key('prism', 'glow', 0, 0);
  key('sq-prism', 'solid', tModel, 0); key('sq-prism', 'solid', tModel + .4, 1);
  out('w-emb', 'typed', tModel - .3, tModel); note('nm-prism', 'EMBEDDING MODEL, printed under its square on two lines (on one, the row\'s names ran together).', 'EMBEDDING\nMODEL', E.x, E.z + 172, tModel + .3, { font: 'inter', px: 26, w: 180, dur: .4 });
  key('prism', 'glow', tModel + 1.0, 0); key('prism', 'glow', tModel + 1.4, 1, 'eout'); key('prism', 'glow', tCalled + .4, 1); key('prism', 'glow', tCalled + 1.0, 0, 'eio');
  // what it reads in the picture, then a list of numbers
  [['colors', 1150, 668], ['lighting', 1320, 668], ['brushwork', 1170, 716], ['mood', 1330, 716]].forEach(([w, x, z]) => { note(`vw-${w}`, `${w}, by hand.`, w, x, z, t25(w) - .1, { px: 36, w: 200, dur: .3 }); out(`vw-${w}`, 'typed', tList - .5, tList - .25); });
  card('vec', 'A paper strip out of the prism: a long list of numbers, a vector.', { w: 440, d: 58, color: PAPER, lines: [L('[0.82, -0.14, 0.91, 0.07, ...]', 21, .56, { face: 'code' })] }, 1270, 790, tList - .2, { rot: -.01, typed: 1.5, y: 3 });
  say('avec', 'a vector', 1270, 880, tCalled + .3, [1270, 854], [1270, 826], { bow: .1, px: 40, w: 240, lag: .3 });
  // the map of meaning: a corner of squared paper; the numbers become one bead on it
  unsay('avec', tThink + 1.2);
  node({ id: 'map', type: 'gridmap', about: 'The map of meaning: a corner of squared paper, its axes named STYLE, VIBE and ATMOSPHERE; photos are beads on it.', at: { x: MAP.x, y: 0, z: 1700, a: 0 }, params: { w: MAP.w, d: MAP.d, walls: MAP.wall, axes: ['STYLE', 'MOOD', ''], more: '2 of 768 shown', labels: [{ text: 'RAINY NEON', x: 138, z: -132 }, { text: 'PASTEL WATERCOLOR', x: -150, z: 132 }, { text: 'NEAREST 20', x: 196, z: 108 }], ring: [118, -6, 128, 76] } });
  { const t = tThink - .2; show('map', t); key('map', 'at.z', t, 1700); key('map', 'at.z', t + .7, MAP.z, 'eout'); key('map', 'walls', 0, 0); key('map', 'walls', t + .7, 0); key('map', 'walls', t + 1.3, 1.05, 'eout'); key('map', 'walls', t + 1.45, 1, 'eio');
    key('map', 'axes', 0, 0); key('map', 'axes', tCoord - .3, 0); key('map', 'axes', tMulti + .9, 1, 'linear'); key('map', 'more', 0, 0); key('map', 'more', tMulti + .9, 0); key('map', 'more', tMulti + 1.3, 1); key('map', 'labels', 0, 0); key('map', 'ring', 0, 0); }
  const M = (lx, lz) => [MAP.x + lx, MAP.z + lz], bead = (id, about, col, lx, lz, t, o = {}) => { const [x, z] = M(lx, lz); node({ id, type: 'bead', about, at: { x: o.from?.[0] ?? x, y: o.from ? 40 : 230, z: o.from?.[1] ?? z, a: 0 }, params: { r: o.r ?? 18, color: col } }); show(id, t);
    if (o.from) { for (const [tt, xx, y, zz, e] of [[t, o.from[0], 40, o.from[1]], [t + .35, (o.from[0] + x) / 2, 190, (o.from[1] + z) / 2, 'eout'], [t + .7, x, 2, z, 'ein']]) { key(id, 'at.x', tt, xx, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, zz, e); } }
    else { key(id, 'at.y', t, 230); key(id, 'at.y', t + .28, 2, 'ein'); key(id, 'at.y', t + .36, 11, 'eout'); key(id, 'at.y', t + .44, 2, 'ein'); } return id; };
  { const t = t25('map') - .3; key('vec', 'at.sc', t, 1); key('vec', 'at.sc', t + .3, .1, 'ein'); hide('vec', t + .31); bead('v0', 'The picture (the one titled Friday Night), as one lilac bead at its place on the map.', LILAC, 110, -6, t + .25, { from: [1270, 790] });
    say('thisphoto', 'this photo', 500, 1042, t + 1.0, [560, 1030], [600, 846], { bow: .2, px: 36, w: 240, lag: .3 }); unsay('thisphoto', T('nearest', 'neon') - .4); }

  // ═════════ scene 26 · nearest neighbours ═════════
  const tNeon = t26('neon'), tPastel = t26('pastel'), tTypes2 = t26('types'), tConvert = t26('convert'), tCoord2 = t26('coordinates'), tAsk = t26('ask'), tTwenty = t26('twenty'), tMs = t26('milliseconds'), tPulls = t26('pulls');
  const LIL = [[46, -40], [168, -48], [186, 14], [44, 18], [140, 52], [212, -42], [88, -66], [230, -8], [78, 56], [190, 58]], ORA = [[-216, 22], [-150, 8], [-190, 70], [-118, 52], [-246, 76], [-158, 100], [-104, -2], [-230, -22]], GRE = [[246, 110], [-20, 118], [-256, -104], [-60, -112]];
  LIL.slice(0, 2).forEach(([x, z], i) => bead(`l-${i}`, 'A slate bead: a rainy neon picture.', SLATE, x, z, t26('photos') + .2 + i * .5)); ORA.slice(0, 2).forEach(([x, z], i) => bead(`o-${i}`, 'An orange bead: a pastel watercolour.', ORANGE, x, z, t26('similar') + .3 + i * .6)); GRE.forEach(([x, z], i) => bead(`g-${i}`, 'A grey bead: another kind of picture.', GREY, x, z, t26('land') + i * .5, { r: 11 }));
  LIL.slice(2).forEach(([x, z], i) => bead(`l-${i + 2}`, 'A slate bead: a rainy neon picture.', SLATE, x, z, tNeon - .2 + i * .18));
  card('fn-tag', 'A small paper tag by the lilac bead: its title, Friday Night.', { w: 150, d: 40, color: PAPER, lines: [L('"Friday Night"', 15, .56, { font: 'pen' })] }, MAP.x + 110, MAP.z + 186, t26('cluster') + .2, { rot: -.03 }); ink('fn-lead', 'A thin pencil leader from the title tag to the lilac bead.', [[MAP.x + 110, MAP.z + 162], [MAP.x + 104, MAP.z + 80], [MAP.x + 110, MAP.z + 18]], t26('cluster') + .5, .3, { w: 2, head: 0, y: 3 }); gone('fn-tag', tTypes2 - .2); out('fn-lead', 'draw', tTypes2 - .3, tTypes2 - .1); key('map', 'labels', tNeon + .3, 0); key('map', 'labels', tNeon + .7, 1);
  ORA.slice(2).forEach(([x, z], i) => bead(`o-${i + 2}`, 'An orange bead: a pastel watercolour.', ORANGE, x, z, tPastel - .2 + i * .2)); key('map', 'labels', tPastel + .4, 1); key('map', 'labels', tPastel + .8, 2);
  // the phrase from the phone, through the prism, lands as a white bead among the lilac
  node({ id: 'phrase', type: 'card', about: 'A paper strip with the search phrase, on its way from the phone to the prism.', at: { x: -150, y: 0, z: -250, rot: 0, a: 0 }, params: { w: 300, d: 48, color: PAPER, lines: [L('moody rainy anime city', 16, .56, { face: 'code' })] } });
  { const t = tTypes2 + .2; show('phrase', t); for (const [tt, x, z, e] of [[t, -150, -250], [t + .9, 560, -250, 'eio'], [tConvert - .4, 578, 180, 'eio'], [tConvert + .5, 1000, 292, 'eio'], [tConvert + 1.1, E.x, E.z - 60, 'ein']]) { key('phrase', 'at.x', tt, x, e); key('phrase', 'at.z', tt, z, e); } key('phrase', 'at.sc', tConvert + .95, 1); key('phrase', 'at.sc', tConvert + 1.12, .2, 'ein'); hide('phrase', tConvert + 1.13); }
  key('prism', 'glow', tConvert + 1.0, 0); key('prism', 'glow', tConvert + 1.3, 1, 'eout'); key('prism', 'glow', tCoord2 + .9, 1); key('prism', 'glow', tCoord2 + 1.4, 0, 'eio');
  bead('vq', 'The search phrase, as a white bead at its place on the map.', '#f8f6f0', 140, 4, t26('exact') - .3, { from: [E.x, E.z + 96], r: 22 });
  // ask the vector database: it rises on its square; a ring round the nearest
  sq('sq-hex', 'A dashed pencil square on the front row: the vector database\'s place.', VDB.x, VDB.z, tAsk - .7);
  clay('hex', 'VECTOR DATABASE: a hexagonal clay block with a lavender lid, on the front row; it keeps the map of meaning.', clayParams('ai-hex'), VDB.x, VDB.z, { a: 0 }); show('hex', tAsk - .1); key('hex', 'rise', 0, 0); key('hex', 'rise', tAsk - .1, 0); key('hex', 'rise', tAsk + .6, 1);
  key('sq-hex', 'solid', tAsk, 0); key('sq-hex', 'solid', tAsk + .4, 1);
  note('nm-hex', 'VECTOR DATABASE, printed under its square on two lines.', 'VECTOR\nDATABASE', VDB.x, VDB.z + 172, tAsk + .5, { font: 'inter', px: 26, w: 180, dur: .4 });
  ink('hex-map', 'A short pencil line from the hexagon down to the map: the map is what it keeps.', [[VDB.x - 70, 640], [1050, 632], [836, 640], [806, 742]], tAsk + .9, .6, { w: 2.4, head: 0 });
  key('map', 'ring', tTwenty - .1, 0); key('map', 'ring', t26('closest') + .4, 1, 'eio'); key('map', 'labels', t26('closest') + .3, 2); key('map', 'labels', t26('closest') + .7, 3);
  // in milliseconds: the pictures the user meant
  card('ms18', 'A paper strip: 18 ms.', { w: 180, d: 66, color: '#dfe8d6', lines: [L('18 ms', 30, .56, { face: 'strong', col: '#3f5a36' })] }, 940, 960, tMs - .1, { rot: .02 });
  ['v0', 'l-2', 'l-3', 'l-4'].forEach((id, i) => hop(id, tPulls + i * .14, 16, 2));
  card('kw2', 'The same words as before, now with what they bring back.', { w: 380, d: 104, color: PAPER, lines: [L('moody anime city', 22, .3, { face: 'code' }), L('20 results', 30, .72, { face: 'strong', col: '#3f5a36' })] }, 1290, 700, tPulls + .2, { rot: .02 });
  [0, 1, 2].forEach(i => { const id = `found-${i}`, t = tPulls + .3 + i * .22; node({ id, type: 'pcard', about: 'A rainy neon portrait the search found.', at: { x: MAP.x + 70, y: 60, z: MAP.z - 40, rot: 0, a: 0, sc: .3 }, params: { photo: 'vibelens-selfie', w: 132 } }); key(id, 'noir', 0, 1); show(id, t);
    for (const [tt, x, y, z, e] of [[t, MAP.x + 70, 60, MAP.z - 40], [t + .3, 900, 240, 860, 'eout'], [t + .6, 1130 + i * 152, 2, 868 + (i % 2) * 12, 'ein']]) { key(id, 'at.x', tt, x, e); key(id, 'at.y', tt, y, e); key(id, 'at.z', tt, z, e); } key(id, 'at.sc', t, .3); key(id, 'at.sc', t + .3, 1, 'eout'); key(id, 'at.rot', t, 0); key(id, 'at.rot', t + .6, (i - 1) * .1, 'eio'); });
  card('found-name', 'A small paper label under the first print: its title, Friday Night.', { w: 230, d: 54, color: PAPER, lines: [L('"Friday Night"', 24, .56, { font: 'pen' })] }, 1130, 990, t26('title') - .1, { rot: -.02 });
  key('hud', 'm1', tMs - .02, 2000000); hud('m1k', [[tMs, 2, .01]]); key('hud', 'm1', tMs, 18); status(tMs + .2, 2);
  key('phone', 'ov', tPulls, 5); key('phone', 'ov', tPulls + .01, 5.01); key('phone', 'ov', tPulls + .3, 6); key('phone', 'ovk', tPulls, 1); key('phone', 'ovk', tPulls + .01, 0); key('phone', 'ovk', tPulls + 1.6, 1, 'linear');

  // ═════════ scene 27 · beside Postgres, not instead ═════════
  const s27 = S0('beside-postgres'), tVdb = t27('vector'), tNot = t27('not'), tTruth = t27('source'), tOwns = t27('owns'), tLikes = t27('likes'), tPublic = t27('public'), tSpec = t27('specialized'), tBeside = t27('beside'), tSim = t27('similarity');
  [0, 1, 2].forEach(i => gone(`found-${i}`, s27 + .2 + i * .3)); gone('found-name', s27 + .1); gone('ms18', s27 + .9); gone('kw2', s27 + .6); out('hex-map', 'draw', tVdb + .9, tVdb + 1.2);
  // the map folds away into the hexagon: its beads first, then the sheet
  const beads = X.I.filter(n => /^(l|o|g)-\d+$/.test(n.id) || n.id === 'v0' || n.id === 'vq').map(n => n.id);
  beads.forEach((id, i) => { const t = tVdb - .2 + i * .03, x = X.valueAt(id, 'at.x', t) ?? X.I.find(n => n.id === id).at.x, z = X.valueAt(id, 'at.z', t) ?? X.I.find(n => n.id === id).at.z; key(id, 'at.x', t, x); key(id, 'at.z', t, z); key(id, 'at.y', t, 2); key(id, 'at.x', t + .5, VDB.x, 'ein'); key(id, 'at.z', t + .5, VDB.z, 'ein'); key(id, 'at.y', t + .25, 150, 'eout'); key(id, 'at.y', t + .5, 120, 'ein'); hide(id, t + .5); });
  // the map folds away where it lies (lifted, its shadow stayed behind as a grey quad and it crossed the names)
  { const t = tVdb + .9; key('map', 'walls', t, 1); key('map', 'walls', t + .4, 0, 'ein'); key('map', 'labels', t, 3); key('map', 'labels', t + .3, 0); key('map', 'ring', t, 1); key('map', 'ring', t + .3, 0); key('map', 'at.sc', t + .35, 1); key('map', 'at.sc', t + .9, .01, 'ein'); hide('map', t + .91); hop('hex', t + .6, 9); }
  say('stays', 'stays', Q.pg[0] + 4, 700, tNot + .6, [Q.pg[0] - 60, 690], [Q.pg[0] - 70, 640], { bow: -.25, px: 46, w: 180, lag: .3 });
  unsay('stays', tTruth - .55);
  // Postgres: the source of truth
  card('truth', 'A paper card under Postgres: what only it knows about a photo.', { w: 260, d: 150, color: PAPER, lines: [L('owner:  alex', 23, .22, { face: 'code' }), L('likes:  1,204', 23, .5, { face: 'code' }), L('public:  yes', 23, .78, { face: 'code' })] }, Q.pg[0], 724, tTruth - .2, { rot: -.015 });
  key('truth', 'typed', 0, 0); key('truth', 'typed', tOwns - .2, 0); key('truth', 'typed', tOwns + .5, 12 / 36); key('truth', 'typed', tLikes - .1, 12 / 36); key('truth', 'typed', tLikes + .6, 25 / 36); key('truth', 'typed', tPublic - .2, 25 / 36); key('truth', 'typed', tPublic + .5, 1);
  // the vector database: a search engine beside it
  card('search', 'A paper card under the hexagon: what it is for.', { w: 260, d: 110, color: PAPER, lines: [L('similar to ...', 21, .3, { face: 'code' }), L('nearest 20', 21, .7, { face: 'code' })] }, VDB.x - 10, 720, tSpec - .2, { rot: .015, typed: 1.0 });
  ink('beside', 'A dashed pencil line along the front, joining Postgres\'s card and the hexagon\'s.', [[Q.pg[0] + 140, 800], [860, 930], [1100, 930], [VDB.x - 150, 800]], tBeside - .2, .7, { dash: [9, 6], w: 2.6, head: 0 });
  note('n-beside', 'beside, not instead, by hand, under the dashed line.', 'beside, not instead', 990, 990, tBeside + .3, { px: 44, w: 460, dur: .8 });


  holdNote(X, 'hud', 0, END);
  return 'vector@desk (scripts/ai-app/vector.mjs): scenes 24–27: two million prints into storage, the phone\'s search by words or picture, Postgres answering a LIKE with 0 rows and exact matches at once, the titles list and 0 RESULTS; Embeddings and Vector database squares with Qdrant, Pinecone, pgvector; a print into the glass prism, a strip of numbers, the map of meaning (a corner of squared paper) and one lilac bead; clusters RAINY NEON and PASTEL WATERCOLOR, the phrase as a white bead, the hexagon rising, the nearest ringed, 18 ms and the prints found; the map folded into the hexagon, Postgres\'s owner / likes / public, similar to…, beside, not instead.';
}
