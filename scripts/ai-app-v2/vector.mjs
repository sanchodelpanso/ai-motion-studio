// Vector (scenes 24–27, 439.9–557.0 s), take vector@paper: the creator's chapter 05 flow (refs/flow-ch05-embeddings.png),
// each station laid out on its panel's own pixels and framed as it is (stage.mjs panel()): keyword (24, panel 01),
// prism (25, panel 02), simmap (26, panel 03), topk (27, panel 04). Pieces arrive on their words (plan v2); counts on
// screen follow the voice (50K users).
import { station, panel, iso, kit, P_, ENTRY_O, PITCH, FACE } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, hop, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t24 = (w, n) => T('zero-results', w, n), t25 = (w, n) => T('meaning-map', w, n), t26 = (w, n) => T('nearest', w, n), t27 = (w, n) => T('beside-postgres', w, n);
  const END = X.L, LX = 13;
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 9, ...(o.head === 0 && { head: 0 }), dash: o.dash ?? 9 }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const flowOn = (id, t, t1, rate = .5, dur = .7) => { ramp(id, 'draw', t, dur, 0, 1, 'eout'); key(id, 'beads', t + dur * .6, 0); key(id, 'beads', t + dur * .6 + .01, 1); run(id, 'flow', t + dur * .6, t1, rate); };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.rel(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };
  const tag = (id, text, at, t, o = {}) => label(id, text, at, t, { px: o.px ?? LX, along: 'stand', y: o.y ?? 0, face: o.face ?? 'code', ...(o.color && { color: o.color }) });

  // ═════════ scene 24 · keyword search fails (panel 01) ═════════
  const A = panel('keyword', 322), R = A.R;
  camera(A.view(1.08)); hold(0, t25('this') - .02, A.view(1.08), .95);
  // "At fifty thousand users … two million stylized images": the crowd at the bottom left; a stack of photos
  put('crowd', 'crowd', 'Fifty thousand users: big ink figures, some amber.', R(130, 335), { kind: 'people', n: 50, rx: 165, rz: 165, seed: 81, scale: 2.4 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t24('at') + .2, .8, 0, 1, 'eout'); run('crowd', 'walk', 0, END, .5);
  put('crowd2', 'crowd', 'More users: amber figures.', R(150, 340), { kind: 'people', n: 18, rx: 155, rz: 155, seed: 83, scale: 2.4, color: P_.mustardDeep }); key('crowd2', 'count', 0, 0); ramp('crowd2', 'count', t24('users') + .1, .7, 0, 1, 'eout'); run('crowd2', 'walk', 0, END, .5);
  tag('l-users', '50K Users', R(385, 298), t24('users'), { px: 15 });
  status('hud-50k', '50K USERS', t24('users'), t24('returns'), { color: P_.teal, ink: '#f7f3ea' });
  for (const k of [0, 1, 2]) X.allow(`hidden|stack${k}|stack3`, 'a pile of photo cards: they lie on one another by design, the top one whole');
  for (let k = 0; k < 4; k++) { put(`stack${k}`, 'photocard', 'Stylized images in the gallery: a stack of photo cards.', R(560, 70), { photo: k % 2 ? 'vibelens-portrait' : 'vibelens-home-photo', w: 70, d: 54 }, { a: 0, y: k * 5, rot: (k - 1.5) * .12 }); drop(`stack${k}`, t24('million') + k * .12, { h: 90, y: k * 5 }); key(`stack${k}`, 'noir', 0, k % 2 ? .6 : 0); }
  tag('l-2m', '2M images', R(560, 120), t24('images'));
  // "Someone types moody rainy anime city": the long search bar, lying, types it
  put('bar', 'search', 'The search bar: "moody rainy anime city".', R(150, 142), { query: 'moody rainy anime city', px: 17 }, { a: 0, rot: Math.PI / 2 }); grow('bar', t24('someone')); key('bar', 'type', 0, 0); ramp('bar', 'type', t24('moody'), 1.6, 0, 1, 'linear');
  put('pg', 'postgres', 'PostgreSQL.', R(450, 205), { small: false }, { sc: .82 }); key('pg', 'rise', 0, 0); ramp('pg', 'rise', t24('someone') + .2, .8, 0, 1, 'linear');
  tag('l-pg', 'PostgreSQL', R(445, 250), t24('someone') + .6, { px: 15 });
  for (const id of ['stack0', 'stack1', 'stack2', 'stack3']) gone(id, t24('someone') + .1); unlabel('l-2m', t24('someone'));
  // "PostgreSQL completely whiffs": the search goes to it; question marks over the crowd
  path('ask', 'The search sent to PostgreSQL.', A, [[262, 95], [310, 102], [388, 148]], { col: P_.coralSoft, bead: P_.coral, beads: 1, r: 10 }); ramp('ask', 'draw', t24('postgresql') - .3, .5, 0, 1, 'eout'); key('ask', 'beads', t24('postgresql'), 1); run('ask', 'flow', t24('postgresql'), END, .5);
  [[110, 255], [180, 232], [250, 250], [60, 268]].forEach(([x, y], k) => { tag(`qm${k}`, '?', R(x, y), t24('whiffs') + k * .12, { px: 20, face: 'strong' }); });
  // "brilliant at exact matches: finding user ID four-oh-two, or photos posted after Tuesday": one at a time, ticked
  ramp('pg', 'glow', t24('exact') - .05, .3, 0, .8); key('pg', 'glow', t24('terrible') - .1, .8); key('pg', 'glow', t24('terrible') + .3, 0, 'eio'); K.nudge('pg', t24('four-oh-two')); K.nudge('pg', t24('tuesday'));
  tag('l-id', 'user_id = 402', R(580, 112), t24('user'), { color: P_.tealDeep });
  unlabel('l-id', t24('photos') - .2, .25);
  tag('l-tue', 'posted > Tuesday', R(580, 112), t24('photos'), { color: P_.tealDeep }); unlabel('l-tue', t24('terrible'), .3);
  // "titled their rainy neon portrait Friday Night": the card below right; "returns zero results": 0 EXACT MATCHES
  put('card', 'photocard', 'A rainy neon portrait: neon_night.jpg, titled "Friday Night".', R(575, 262), { photo: 'vibelens-portrait', w: 70, d: 54 }, { a: 0, rot: -.1 }); key('card', 'in', 0, 0); key('card', 'noir', 0, 1); show('card', t24('rainy', 1)); ramp('card', 'in', t24('rainy', 1), .4, 0, 1, 'eout');
  tag('l-file', 'neon_night.jpg', R(575, 300), t24('rainy', 1) + .3);
  tag('l-fri', '"Friday Night"', R(575, 318), t24('friday'), { color: P_.inkSoft });
  K.nudge('pg', t24('keyword'));
  tag('zero1', '0 EXACT', R(585, 150), t24('zero') - .1, { px: 20, face: 'strong', color: P_.coralDeep }); tag('zero2', 'MATCHES', R(585, 174), t24('zero'), { px: 20, face: 'strong', color: P_.coralDeep });
  status('hud-0', 'STATUS · 0 RESULTS', t24('returns') + .1, t25('this') + .6);

  // ═════════ scene 25 · the embedding prism (panel 02) ═════════
  const B = panel('prism', 322), Q = B.R;
  hop(t25('this'), t25('this') + 1.1, B.view(1.08)); hold(t25('this') + 1.1, t26('photos') - .05, B.view(1.08), .95);
  // "branch away from the classic roadmap": a fork at the bottom: one way to a plain block, one on to the database
  track('fk0', 'A floor track coming in.', B, [[60, 205], [300, 205]], { col: P_.inkSoft, w: 22 }); ramp('fk0', 'draw', t25('modern'), .6, 0, 1, 'eout');
  track('fk1', 'The classic branch, down to a plain block.', B, [[306, 214], [368, 268]], { col: P_.inkSoft, w: 22 }); ramp('fk1', 'draw', t25('branch'), .4, 0, 1, 'eout');
  put('classic', 'block', 'A plain porcelain block: the classic roadmap.', Q(418, 296), { w: 110, h: 34, d: 110, top: 'classic', face: 'code', px: 16 }, { a: 0 }); grow('classic', t25('classic') - .1);
  track('fk2', 'The new branch, on to the vector database.', B, [[310, 198], [505, 192]], { col: P_.teal, w: 22 }); ramp('fk2', 'draw', t25('embeddings') - .1, .6, 0, 1, 'eout');
  // "Embeddings and Vector Databases like Quadrant, Pinecone, or P-G-vector": the hexagon rises; its logos
  put('vdb', 'vectordb', 'The Vector Database: a porcelain hexagonal column, teal and coral bands.', Q(575, 192), {}, { rot: Math.PI / 4, sc: .82 }); key('vdb', 'rise', 0, 0); ramp('vdb', 'rise', t25('vector') - .1, .9, 0, 1, 'linear');
  tag('l-vdb1', 'Vector', Q(575, 238), t25('databases'), { px: 17 }); tag('l-vdb2', 'Database', Q(575, 258), t25('databases') + .2, { px: 17 });
  [['logo-qdrant', 'Qdrant', 'quadrant'], ['logo-pinecone', 'Pinecone', 'pinecone'], ['logo-postgresql', 'pgvector', 'p-g-vector']].forEach(([a, n, w], k) => logo(`lg25-${k}`, a, n, Q(400 + k * 55, 40 + k * 4), t25(w) - .05, t25('here') + .6, { size: 44 }));
  sink('fk1', 'draw', t25('when')); gone('classic', t25('when')); sink('fk0', 'draw', t25('when')); sink('fk2', 'draw', t25('when'));
  // "When a photo finishes rendering": the photo at the left; "runs it through an embedding model": the prism
  put('photo', 'photocard', 'A finished photo.', Q(112, 128), { photo: 'vibelens-portrait', w: 76, d: 58 }, { a: 0, rot: -.15 }); key('photo', 'in', 0, 0); show('photo', t25('photo') - .2); ramp('photo', 'in', t25('photo') - .2, .4, 0, 1, 'eout');
  label('l-photo', 'photo', Q(95, 168), t25('photo'), { px: 17 });
  put('em', 'embed', 'The embedding model: a frosted glass prism.', Q(265, 205), { size: 150 }, { a: 0, sc: 1.05 }); grow('em', t25('background') - .2, { sc: 1.05 }); key('em', 'in', 0, 0); key('em', 'out', 0, 0); key('em', 'glow', 0, 0);
  label('l-em', 'Embedding', Q(215, 262), t25('embedding'), { px: 17 });
  track('t-in', 'A pale arrow: the photo into the prism.', B, [[160, 160], [210, 178]], { col: P_.tealSoft, w: 14 }); ramp('t-in', 'draw', t25('runs') - .2, .3, 0, 1, 'eout');
  
  ramp('em', 'in', t25('runs'), 1.0, 0, 1); ramp('em', 'glow', t25('embedding'), .5, 0, 1);
  // "its colors, lighting, brushwork, mood": four words round it
  [['colors', 90, 230], ['lighting', 200, 40], ['brushwork', 345, 52], ['mood', 380, 118]].forEach(([w, x, y], k) => { tag(`vibe${k}`, w, Q(x, y), t25(w), { px: 15, color: P_.tealDeep }); unlabel(`vibe${k}`, t25('think') + k * .1); });
  // "a long list of numbers called a vector": numbers out; the vector on a slab, named embedding_vec
  ramp('em', 'out', t25('long'), 1.0, 0, 1);
  put('vec', 'block', 'The vector: a slab printed [0.82, -0.41, 0.95].', Q(360, 240), { w: 150, h: 10, d: 44, top: '[0.82, -0.41, 0.95]', face: 'code' }, { a: 0 }); grow('vec', t25('numbers'));
  label('l-vec', 'embedding_vec', Q(420, 196), t25('vector', 1), { px: 16 });
  // "GPS coordinates in a giant multi-dimensional map of meaning": the slab rides the teal track to the database
  track('t-v', 'A teal floor track from the vector toward the vector database.', B, [[400, 250], [470, 300], [510, 322]], { w: 26 }); ramp('t-v', 'draw', t25('think'), .5, 0, 1, 'eout');
  send('vec', [Q(360, 240), Q(470, 262)], t25('gps'), 1.4, { keep: true, pop: false });
  gone('vec', t25('map') - .1); ramp('vdb', 'scan', t25('map') - .1, 1.2, 0, 1); ramp('vdb', 'glow', t25('map'), .4, 0, .6);

  // ═════════ scene 26 · the similarity map (panel 03) ═════════
  const C = panel('simmap', 345), S = C.R, off = ([px, py]) => C.rel([[px, py]])[0];
  hop(t26('photos') - .05, t26('photos') + 1.05, C.view(1.08)); hold(t26('photos') + 1.05, t27('notice') - .1, C.view(1.08), .95);
  // the axes, drawn as two ink arrows on the paper (unnamed: the voice names the neighbourhoods, not the axes)
  put('ax1', 'path', 'An ink axis on the paper.', C.st, { points: C.rel([[60, 222], [330, 340]]), color: P_.ink, beads: 0, dash: 400 }); key('ax1', 'draw', 0, 0); ramp('ax1', 'draw', t26('photos'), .8, 0, 1, 'eout');
  put('ax2', 'path', 'An ink axis on the paper.', C.st, { points: C.rel([[330, 340], [640, 212]]), color: P_.ink, beads: 0, dash: 400 }); key('ax2', 'draw', 0, 0); ramp('ax2', 'draw', t26('photos') + .2, .8, 0, 1, 'eout');
  put('map', 'cluster', 'The map of meaning: photos as pins, a teal neighbourhood and a coral one; a teal crystal for the search.', C.st, { seed: 9, near: 6, query: off([276, 250]), groups: [{ col: P_.teal, n: 12, at: off([240, 268]), spread: 80, h: [60, 140] }, { col: P_.coral, n: 7, at: off([455, 250]), spread: 56, h: [100, 175] }] }, { a: 0 });
  key('map', 'query', 0, 0); key('map', 'links', 0, 0); key('map', 'pick', 0, 0); grow('map', t26('land') - .3, { dur: .8 });
  tag('l-space', 'similarity space', S(240, 352), t26('next'), { px: 14 });
  tag('l-tokyo', 'rainy neon Tokyo', S(120, 300), t26('tokyo'), { px: 15, color: P_.tealDeep });
  tag('l-pastel', 'pastel watercolours', S(556, 302), t26('pastel'), { px: 15, color: P_.coralDeep });
  // "we convert their search phrase into coordinates on the exact same map": the crystal; the phrase over it
  ramp('map', 'query', t26('convert'), .6, 0, 1, 'eout');
  tag('l-query', '"moody rainy anime city"', S(285, 78), t26('moody'), { px: 14 });
  // "Which twenty images are geographically closest": lines to the nearest; "pulls back the exact aesthetic": they glow
  ramp('map', 'links', t26('which'), 1.2, 0, 1, 'eout'); ramp('map', 'pick', t26('pulls'), .5, 0, 1);
  status('hud-near', '20 CLOSEST · MILLISECONDS', t26('milliseconds'), t27('notice') + .5, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 27 · beside Postgres, not instead (panel 04) ═════════
  const D = panel('topk', 345), U = D.R;
  hop(t27('notice') - .1, t27('notice') + 1.0, D.view(1.08)); hold(t27('notice') + 1.0, END - 1.0, D.view(1.08), .95);
  put('crowd4', 'crowd', 'Users: big ink figures at the top left.', U(70, 100), { kind: 'people', n: 34, rx: 110, rz: 110, seed: 91, scale: 2.2 }); key('crowd4', 'count', 0, 0); ramp('crowd4', 'count', t27('notice'), .8, 0, 1, 'eout'); run('crowd4', 'walk', 0, END, .5);
  tag('l-u4', '50K Users', U(120, 172), t27('notice') + .5);
  put('srv4', 'server', 'API Server: a small porcelain block.', U(240, 145), {}, { a: 0, sc: .3, rot: Math.PI / 2 }); grow('srv4', t27('notice') + .3, { sc: .3 });
  [[[160, 80], [210, 105], [232, 128]], [[160, 115], [205, 128], [228, 138]]].forEach((pts, k) => { path(`in${k}`, 'Searches from the users to the server.', D, pts, { col: P_.coralSoft, bead: P_.teal, beads: 1, r: 7 }); flowOn(`in${k}`, t27('notice') + .6 + k * .1, END, .5); });
  // "A Vector Database does not replace Postgres": the two stand side by side
  put('v4', 'vectordb', 'The Vector Database.', U(430, 135), {}, { rot: Math.PI / 4, sc: .72 }); key('v4', 'rise', 0, 0); ramp('v4', 'rise', t27('notice'), .8, 0, 1, 'linear');
  put('pg4', 'postgres', 'PostgreSQL: the metadata.', U(585, 150), { small: false }, { sc: .62 }); key('pg4', 'rise', 0, 0); ramp('pg4', 'rise', t27('notice') + .2, .8, 0, 1, 'linear');
  K.name('l-v4', 'Vector DB', 'v4', t27('vector') - .1, { px: 14, side: '+z', gap: -16 });
  tag('l-pg4a', 'Postgres · metadata', U(562, 150), t27('postgres'), { px: 14, y: 118 }); K.rel('l-pg4a', { role: 'name', of: 'pg4' });
  // "Postgres holds the source of truth: who owns the photo, how many likes it has, whether it's public"
  put('truth', 'table', 'Postgres\'s fields on a standing card: the source of truth, owner, likes, public.', U(515, 318), { title: 'source of truth', cols: ['owner', 'likes', 'public'], rows: [['ana', '1.2k', 'yes']], w: 210, h: 86, stand: 1, tilt: PITCH }, { rot: FACE, a: 0, rel: { role: 'payload', of: 'pg4' } });
  show('truth', t27('source') - .1); key('truth', 'in', 0, 0); key('truth', 'in', t27('source') - .1, 0); key('truth', 'in', t27('source') + .35, 1); K.gone('truth', t27('vector', 1) - .1);
  key('truth', 'write', 0, 0); key('truth', 'write', t27('owns'), 0); key('truth', 'write', t27('public') + .3, 1, 'linear');
  // "a specialized search engine sitting beside it": the loop: server → vector DB → Postgres → the matching photos → phone
  put('ph4', 'phone', 'The VibeLens phone.', U(100, 300), { screen: 'home', stand: true }, { rot: .9, a: 0, sc: .42 }); grow('ph4', t27('notice') + .4, { sc: .42 });
  tag('l-ph4', 'VibeLens Phone', U(110, 335), t27('notice') + .7);
  put('frame', 'block', 'A porcelain frame holding the matching photos.', U(350, 248), { w: 190, h: 10, d: 80, r: 10 }, { a: 0, rot: -Math.PI / 4 + .15 }); grow('frame', t27('built') - .4);
  for (let k = 0; k < 3; k++) { put(`res${k}`, 'photocard', 'A matching photo: rainy, neon.', U(305 + k * 45, 270 - k * 22), { photo: k === 1 ? 'vibelens-home-photo' : 'vibelens-portrait', w: 50, d: 64 }, { a: 0, y: 10, rot: -Math.PI / 4 + .15 }); key(`res${k}`, 'in', 0, 0); key(`res${k}`, 'noir', 0, 1); show(`res${k}`, t27('built') + k * .15); ramp(`res${k}`, 'in', t27('built') + k * .15, .35, 0, 1, 'eout'); ramp(`res${k}`, 'glow', t27('similarity') + k * .12, .3, 0, .8); }
  K.link('t1', 'srv4', 'v4', { kind: 'track', w: 22 }); ramp('t1', 'draw', t27('specialized') - .3, .5, 0, 1, 'eout');
  label('l-ids', 'Top-K IDs', U(352, 70), t27('search'), { px: 13, along: 'z' });
  K.link('t2', 'v4', 'pg4', { kind: 'track', w: 18 }); ramp('t2', 'draw', t27('sitting'), .4, 0, 1, 'eout');
  K.link('t3', 'pg4', 'frame', { kind: 'track', w: 22 }); ramp('t3', 'draw', t27('beside'), .4, 0, 1, 'eout');
  // (the result arrow needs no words: the photos arriving in the frame say it)
  K.link('t4', 'frame', 'ph4', { kind: 'track', w: 22 }); ramp('t4', 'draw', t27('built'), .5, 0, 1, 'eout');
  bead('b1', P_.teal, U(262, 150), { r: 10 }); send('b1', K.linkPts('t1'), t27('specialized'), .8);
  ramp('v4', 'scan', t27('engine'), .8, 0, 1);
  bead('b2', P_.teal, U(520, 140), { r: 9 }); send('b2', K.linkPts('t2'), t27('sitting'), .5);
  ramp('pg4', 'glow', t27('beside') - .1, .3, 0, .7);
  bead('b3', P_.teal, U(560, 265), { r: 10 }); send('b3', K.linkPts('t3'), t27('beside') + .2, .6);
  status('hud-match', '50K USERS · TOP-K MATCH', t27('ai'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  hop(END - 1.0, END, iso(station('ceiling'), 0, 0, ENTRY_O));
  settle();
  return 'Vector on the creator\'s chapter 05 panels, laid out on their own pixels and framed as they are.';
}
