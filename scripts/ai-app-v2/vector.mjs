// Vector (scenes 24–27, 439.9–557.0 s), take vector@paper: the creator's chapter 05 flow (refs/flow-ch05-embeddings.png):
// keyword (24, panel 01), prism (25, panel 02), simmap (26, panel 03), topk (27, panel 04 drawn as the plan's merge
// asks: the two stores side by side). Plan v2.
import { station, P, iso, fit, box, ends, kit, P_ } from './stage.mjs';

export function build(X) {
  const { T } = X, key = X.key, K = kit(X), { camera, hold, go, put, show, ramp, to, run, drop, grow, gone, label, unlabel, send, bead, logo, status, settle } = K;
  const t24 = (w, n) => T('zero-results', w, n), t25 = (w, n) => T('meaning-map', w, n), t26 = (w, n) => T('nearest', w, n), t27 = (w, n) => T('beside-postgres', w, n);
  const END = X.L, PX = 22;
  const at = (name) => { const st = station(name), W = (u, v) => P(st, u, v); return { st, W, R: (pts) => pts.map(([u, v]) => { const [x, z] = W(u, v); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }) }; };
  const path = (id, about, s, pts, o = {}) => { put(id, 'path', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.col ?? P_.teal, beadR: o.r ?? 7, ...(o.head === 0 && { head: 0 }) }); key(id, 'draw', 0, 0); key(id, 'beads', 0, 0); return id; };
  const track = (id, about, s, pts, o = {}) => { put(id, 'track', about, s.st, { points: s.R(pts), color: o.col ?? P_.teal, w: o.w ?? 24 }); key(id, 'draw', 0, 0); return id; };
  const sink = (id, ch, t) => { key(id, ch, t, X.valueAt(id, ch, t) ?? 1); key(id, ch, t + .35, 0, 'ein'); };

  // ═════════ scene 24 · keyword search fails (station keyword, panel 01) ═════════
  const A = at('keyword'), BAR = A.W(-240, -130), PG = A.W(230, -40), CR = A.W(-430, 200), CARD = A.W(330, 190);
  const VA = fit(A.st, [...box(PG, 90, 75, 150), ...box(CR, 140, 140, 30), ...ends('moody rainy anime city', BAR, 22, 'z'), ...box(CARD, 75, 60, 10), ...ends('0 EXACT MATCHES', A.W(440, -180), 22, 'stand', 200), ...ends('Friday Night', A.W(330, 300), PX), ...ends('2M images', A.W(-130, 330), PX), A.W(-430, 340)], { pad: .05 }).orbit;
  camera(iso(A.st, 0, 0, 1000)); go(.05, .9, VA); hold(.9, t25('this'), VA, .95);
  // "At fifty thousand users … two million stylized images in the community gallery"
  put('crowd', 'crowd', 'Fifty thousand users: a crowd of little ink figures.', CR, { kind: 'people', n: 260, rx: 130, rz: 130, seed: 81, scale: 1.3 }); key('crowd', 'count', 0, 0); ramp('crowd', 'count', t24('at') + .3, .8, 0, 1, 'eout'); run('crowd', 'walk', 0, END, .5);
  label('l-users', '50K users', A.W(-430, 340), t24('users'), { px: PX });
  status('hud-50k', '50K USERS', t24('users'), t24('returns'), { color: P_.teal, ink: '#f7f3ea' });
  for (let k = 0; k < 4; k++) { put(`stack${k}`, 'photocard', 'Stylized images in the gallery: a stack of photo cards.', A.W(-130, 250), { photo: k % 2 ? 'vibelens-portrait' : 'vibelens-home-photo', w: 84, d: 64 }, { a: 0, y: k * 6, rot: (k - 1.5) * .12 }); drop(`stack${k}`, t24('million') + k * .12, { h: 60, y: k * 6 }); key(`stack${k}`, 'noir', 0, k % 2 ? .6 : 0); }
  label('l-2m', '2M images', A.W(-130, 330), t24('images'), { px: PX });
  // "Someone types moody rainy anime city": the search bar types it; Postgres stands at the right
  put('bar', 'search', 'The search bar: "moody rainy anime city".', BAR, { query: 'moody rainy anime city', px: 20 }, { a: 0, rot: Math.PI / 2 }); grow('bar', t24('someone')); key('bar', 'type', 0, 0); ramp('bar', 'type', t24('moody'), 1.6, 0, 1, 'linear');
  put('pg', 'postgres', 'PostgreSQL.', PG, {}); key('pg', 'rise', 0, 0); ramp('pg', 'rise', t24('someone') + .2, .8, 0, 1, 'linear');
  label('l-pg', 'PostgreSQL', A.W(250, 100), t24('someone') + .6, { px: PX });
  // "And PostgreSQL completely whiffs": a request to it comes back with nothing; question marks over the crowd
  path('ask', 'The search sent to PostgreSQL.', A, [[-150, -150], [0, -170], [140, -110]], { beads: 1 }); ramp('ask', 'draw', t24('postgresql') - .3, .5, 0, 1, 'eout'); key('ask', 'beads', t24('postgresql'), 1); run('ask', 'flow', t24('postgresql'), t24('traditional'), .9);
  put('whiff', 'status', 'A coral cross: nothing found.', A.W(150, -160), { kind: 'fail' }, { y: 160 }); key('whiff', 'in', 0, 0); ramp('whiff', 'in', t24('whiffs'), .3, 0, 1, 'eout'); sink('whiff', 'in', t24('brilliant'));
  [[-480, 160], [-400, 110], [-350, 230]].forEach(([u, v], k) => { label(`qm${k}`, '?', A.W(u, v), t24('whiffs') + k * .15, { px: 36, face: 'strong', along: 'stand', y: 60 }); unlabel(`qm${k}`, t24('brilliant') + .2); });
  // "brilliant at exact matches: finding user ID four-oh-two, or photos posted after Tuesday": one at a time, ticked
  put('exact', 'status', 'A teal tick: an exact match found.', A.W(390, -40), { kind: 'ok' }, { y: 0 }); key('exact', 'in', 0, 0); ramp('exact', 'in', t24('exact') - .05, .3, 0, 1, 'eout');
  label('l-id', 'user_id = 402', A.W(400, 40), t24('user'), { px: PX, color: P_.tealDeep }); unlabel('l-id', t24('photos') - .2, .25);
  label('l-tue', 'posted > Tuesday', A.W(400, 40), t24('photos'), { px: PX, color: P_.tealDeep }); unlabel('l-tue', t24('terrible'), .3); sink('exact', 'in', t24('terrible'));
  // "titled their rainy neon portrait Friday Night": the card; "a keyword search for moody anime city returns zero results"
  put('card', 'photocard', 'A rainy neon portrait titled "Friday Night".', CARD, { photo: 'vibelens-portrait', w: 120, d: 92 }, { a: 0, rot: -.15 }); key('card', 'in', 0, 0); key('card', 'noir', 0, 1); show('card', t24('rainy', 1)); ramp('card', 'in', t24('rainy', 1), .4, 0, 1, 'eout');
  label('l-fri', 'Friday Night', A.W(330, 300), t24('friday'), { px: PX });
  run('ask', 'flow', t24('keyword'), END, .9);
  label('zero', '0 EXACT MATCHES', A.W(440, -180), t24('zero'), { px: 24, face: 'strong', along: 'stand', y: 200, color: P_.coralDeep });
  status('hud-0', 'STATUS · 0 RESULTS', t24('returns') + .1, t25('this') + .7);

  // ═════════ scene 25 · the embedding prism (station prism, panel 02) ═════════
  const B = at('prism'), EM = B.W(-90, 10), VDB = B.W(390, -60), CL = B.W(-170, 260);
  const VB = fit(B.st, [...box(EM, 160, 100, 160), ...box(VDB, 80, 80, 150), ...box(CL, 60, 60, 40), ...ends('Vector Database', B.W(400, 90), PX), ...ends('Embedding model', B.W(-90, 160), PX), B.W(-500, 180), B.W(150, -300), B.W(-350, -230)], { pad: .05 }).orbit;
  go(t25('this'), t25('this') + 1.0, VB); hold(t25('this') + 1.0, t26('photos') - .05, VB, .95);
  // "branch away from the classic roadmap": a floor track forks: one way to a plain block (the classic), one on
  track('fk0', 'A floor track coming in.', B, [[-520, 170], [-330, 150]], { col: P_.inkSoft, w: 20 }); ramp('fk0', 'draw', t25('modern'), .5, 0, 1, 'eout');
  track('fk1', 'The classic branch, to a plain block.', B, [[-330, 160], [-230, 235]], { col: P_.inkSoft, w: 20 }); ramp('fk1', 'draw', t25('branch'), .4, 0, 1, 'eout');
  put('classic', 'block', 'A plain porcelain block: the classic roadmap.', CL, { w: 90, h: 40, d: 90, top: 'classic' }, { a: 0 }); grow('classic', t25('classic') - .1);
  track('fk2', 'The AI branch, on toward the vector database.', B, [[-330, 140], [-220, 80]], { w: 20 }); ramp('fk2', 'draw', t25('branch') + .3, .4, 0, 1, 'eout');
  // "Embeddings and Vector Databases like Quadrant, Pinecone, or P-G-vector": the hexagon rises, three logos
  put('vdb', 'vectordb', 'The Vector Database: a porcelain hexagonal column, teal and coral bands.', VDB, {}, { rot: Math.PI / 4 }); key('vdb', 'rise', 0, 0); ramp('vdb', 'rise', t25('vector') - .1, .9, 0, 1, 'linear');
  label('l-vdb', 'Vector Database', B.W(400, 90), t25('databases'), { px: PX });
  [['logo-qdrant', 'Qdrant', 'quadrant'], ['logo-pinecone', 'Pinecone', 'pinecone'], ['logo-postgresql', 'pgvector', 'p-g-vector']].forEach(([a, n, w], k) => logo(`lg25-${k}`, a, n, B.W(220 + k * 95, -270 + k * 8), t25(w) - .05, t25('here') + .6, { size: 58 }));
  for (const id of ['fk1']) sink(id, 'draw', t25('when')); gone('classic', t25('when'));
  // "runs it through an embedding model": the prism stands, its picture card slides in; it lights
  put('em', 'embed', 'The embedding model: a frosted glass prism, a picture card at its left, numbers at its right.', EM, { size: 150 }, { a: 0, sc: 1.2 }); grow('em', t25('photo') - .2, { sc: 1.2 });
  key('em', 'in', 0, 0); key('em', 'out', 0, 0); key('em', 'glow', 0, 0);
  label('l-em', 'Embedding model', B.W(-90, 160), t25('embedding'), { px: PX });
  ramp('em', 'in', t25('runs'), 1.0, 0, 1); ramp('em', 'glow', t25('embedding'), .5, 0, 1);
  // "its colors, lighting, brushwork, mood": four words light round it
  [['colors', -330, -160], ['lighting', -230, -250], ['brushwork', 60, -270], ['mood', 170, -180]].forEach(([w, u, v], k) => { label(`vibe${k}`, w, B.W(u, v), t25(w), { px: 22, along: 'stand', y: 40, color: P_.tealDeep }); unlabel(`vibe${k}`, t25('think') + k * .1); });
  // "a long list of numbers called a vector": the numbers come out; the vector on a slab
  ramp('em', 'out', t25('long'), 1.0, 0, 1);
  put('vec', 'block', 'The vector: a slab printed [0.82, -0.41, 0.95, …].', B.W(160, 60), { w: 210, h: 12, d: 60, top: '[0.82, -0.41, 0.95, …]', face: 'code' }, { a: 0, rot: -Math.PI / 4 }); grow('vec', t25('numbers'));
  label('l-vec', 'vector', B.W(150, 150), t25('vector', 1), { px: PX, color: P_.tealDeep });
  // "GPS coordinates in a giant multi-dimensional map of meaning": the slab rides the track into the vector database
  track('t-v', 'A teal floor track from the prism to the vector database.', B, [[60, 80], [300, -10]]); ramp('t-v', 'draw', t25('think'), .5, 0, 1, 'eout');
  send('vec', [B.W(160, 60), B.W(310, -20)], t25('gps'), 1.4, { keep: true, pop: false });
  gone('vec', t25('map') - .1); ramp('vdb', 'scan', t25('map') - .1, 1.2, 0, 1); ramp('vdb', 'glow', t25('map'), .4, 0, .6);
  unlabel('l-vec', t25('map'));

  // ═════════ scene 26 · the similarity map (station simmap, panel 03) ═════════
  const C = at('simmap'), CLU = C.W(0, 40);
  const TG = [CLU[0] - 135, CLU[1] + 75], PG3 = [CLU[0] + 285, CLU[1] - 210];
  const VC = fit(C.st, [...box(TG, 150, 130, 230), ...box(PG3, 130, 110, 215), ...ends('rainy neon Tokyo', C.W(-170, 190), PX), ...ends('pastel watercolours', C.W(400, 140), PX), ...ends('similar = close', C.W(120, 250), PX), ...ends('moody rainy anime city', C.W(-150, -300), 22, 'stand', 0)], { pad: .06 }).orbit;
  go(t26('photos') - .05, t26('photos') + .95, VC); hold(t26('photos') + .95, t27('notice') - .1, VC, .95);
  put('map', 'cluster', 'The map of meaning: photos as pins, a teal neighbourhood and a porcelain one; a teal crystal for the search.', CLU, { seed: 9, near: 5, query: [-70, 30], groups: [{ col: P_.teal, n: 11, at: [-90, 50], spread: 95, h: [60, 150] }, { col: '#d9d1c0', n: 9, at: [190, -140], spread: 85, h: [60, 140] }] }, { a: 0, sc: 1.5 });
  key('map', 'query', 0, 0); key('map', 'links', 0, 0); key('map', 'pick', 0, 0); grow('map', t26('photos'), { sc: 1.5, dur: .7 });
  label('l-map', 'similar = close', C.W(120, 250), t26('next'), { px: PX });
  label('l-tokyo', 'rainy neon Tokyo', C.W(-170, 190), t26('tokyo'), { px: PX, color: P_.tealDeep });
  label('l-pastel', 'pastel watercolours', C.W(400, 140), t26('pastel'), { px: PX });
  // "we convert their search phrase into coordinates on the exact same map": the crystal comes, the phrase over it
  ramp('map', 'query', t26('convert'), .6, 0, 1, 'eout');
  label('l-query', 'moody rainy anime city', C.W(-150, -300), t26('moody'), { px: 22, along: 'stand', y: 0, color: P_.ink });
  // "Which twenty images are geographically closest": lines to the nearest; "pulls back the exact aesthetic": they glow
  ramp('map', 'links', t26('which'), 1.2, 0, 1, 'eout');
  ramp('map', 'pick', t26('pulls'), .5, 0, 1);
  status('hud-near', '20 CLOSEST · MILLISECONDS', t26('milliseconds'), t27('notice') + .6, { color: P_.teal, ink: '#f7f3ea' });

  // ═════════ scene 27 · beside Postgres, not instead (station topk, panel 04) ═════════
  const D = at('topk'), V4 = D.W(-200, -20), PG4 = D.W(220, -60), RES = D.W(240, 210), PH4 = D.W(-500, 180);
  const VD = fit(D.st, [...box(V4, 80, 80, 150), ...box(PG4, 90, 75, 150), ...box(RES, 160, 60, 20), ...box(PH4, 85, 45, 300, 1), ...ends('Vector DB', D.W(-200, 120), PX), ...ends('PostgreSQL', D.W(360, 120), PX), D.W(480, -200), ...ends('20 closest photo IDs', D.W(0, -230), 20)], { pad: .05 }).orbit;
  go(t27('notice') - .1, t27('notice') + .9, VD); hold(t27('notice') + .9, END - .9, VD, .96);
  put('v4', 'vectordb', 'The Vector Database.', V4, {}, { rot: Math.PI / 4 }); key('v4', 'rise', 0, 0); ramp('v4', 'rise', t27('notice'), .8, 0, 1, 'linear');
  put('pg4', 'postgres', 'PostgreSQL.', PG4, {}); key('pg4', 'rise', 0, 0); ramp('pg4', 'rise', t27('notice') + .2, .8, 0, 1, 'linear');
  label('l-v4', 'Vector DB', D.W(-200, 120), t27('vector') - .1, { px: PX });
  label('l-pg4', 'PostgreSQL', D.W(360, 120), t27('postgres'), { px: PX });
  // "Postgres holds the source of truth: who owns the photo, how many likes it has, whether it's public"
  label('l-truth', 'source of truth', D.W(250, -260), t27('source'), { px: 22, along: 'stand', y: 40, face: 'strong' });
  [['owner', 'owns'], ['likes', 'likes'], ['public', 'public']].forEach(([s, w], k) => label(`row${k}`, s, D.W(380, -110 + k * 38), t27(w), { px: 20, align: 'left' }));
  // "a specialized search engine sitting beside it": a search runs the loop: phone → vector DB → the closest IDs →
  // Postgres → the matching photos → back to the phone
  put('ph4', 'phone', 'The VibeLens phone standing: the search came from here.', PH4, { screen: 'home', stand: true }, { rot: 1.0, a: 0 }); grow('ph4', t27('notice') + .3);
  track('t1', 'A teal floor track from the phone to the vector database.', D, [[-430, 120], [-290, 50]]); ramp('t1', 'draw', t27('specialized') - .3, .4, 0, 1, 'eout');
  track('t2', 'A teal floor track: the closest IDs to Postgres.', D, [[-90, -110], [120, -150]]); ramp('t2', 'draw', t27('search'), .4, 0, 1, 'eout');
  label('l-ids', '20 closest photo IDs', D.W(0, -230), t27('search') + .2, { px: 20, color: P_.tealDeep });
  track('t3', 'A teal floor track from Postgres to the matching photos.', D, [[260, 60], [250, 140]]); ramp('t3', 'draw', t27('beside'), .4, 0, 1, 'eout');
  for (let k = 0; k < 3; k++) { put(`res${k}`, 'photocard', 'A matching photo: rainy, neon.', D.W(150 + k * 95, 210 + k * 18), { photo: k === 1 ? 'vibelens-home-photo' : 'vibelens-portrait', w: 84, d: 64 }, { a: 0, rot: -.1 }); key(`res${k}`, 'in', 0, 0); key(`res${k}`, 'noir', 0, 1); show(`res${k}`, t27('built')); ramp(`res${k}`, 'in', t27('built') + k * .15, .35, 0, 1, 'eout'); ramp(`res${k}`, 'glow', t27('similarity') + k * .12, .3, 0, .8); }
  bead('b1', P_.teal, PH4); send('b1', [D.W(-430, 120), D.W(-270, 40)], t27('specialized'), .7);
  ramp('v4', 'scan', t27('engine'), .8, 0, 1);
  bead('b2', P_.teal, V4); send('b2', [D.W(-90, -110), D.W(120, -150)], t27('sitting'), .8);
  ramp('pg4', 'glow', t27('beside') - .1, .3, 0, .7);
  bead('b3', P_.teal, PG4); send('b3', [D.W(260, 60), D.W(250, 150)], t27('built') - .2, .6);
  status('hud-match', '50K USERS · 20 CLOSEST', t27('ai'), END - .3, { color: P_.teal, ink: '#f7f3ea' });
  go(END - .9, END, iso(station('ceiling'), 0, 0, 1000));
  settle();
  return 'Vector: keyword fails, the prism, the map of meaning, beside Postgres (ref flow-ch05, plan v2).';
}
