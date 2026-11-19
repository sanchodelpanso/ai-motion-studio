// Scene 1, roadmap-wall, built to the creator's target frame "THE ROADMAP TRAP" (docs/ai-app-million-users/targets/
// README.md, 2026-11-19): seen from the front (yaw 0), a tangle, not a printed chart. It opens on the search: the
// query written by hand at the top, word by word with the voice, the camera close on it. On "a chart that looks like
// this" the camera pulls back and thirty small square clay tiles, each a tool's real logo on its top, drop in all over
// the desk round the LOGIN PAGE card in the middle; thin ink arrows run from them, nearly all converging on that card.
// "Fifty logos. Twenty categories." are written by hand with arrows; each tool the voice names lifts and settles; on
// "sinking feeling" the tangle thickens (arrows between tiles) and the card reads STATUS: OVERWHELMED; question marks on
// "memorize". On "allowed" the LOGIN PAGE card lifts out of the tangle, three times its size, the camera closing in;
// ringed in red on "login". The title THE ROADMAP TRAP top left, the pinned card USERS: ? | top right.
import { TOOLS, LOGO } from './kit.mjs';
import { holdToFrame } from './desk.mjs';
import { build as youDont } from './you-dont.mjs';
import { build as vibeLens } from './vibelens.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// the tiles' clay (muted: never the logo's own hue under it)
const C = { cream: '#ece4d4', sand: '#e0d4bf', ochre: '#d6a85e', sage: '#a7b796', slate: '#8a99ad', concrete: '#c7c6c1', terra: '#b9735c', charcoal: '#46464a' };
const PICK = [['springboot', 'cream'], ['docker', 'sand'], ['kafka', 'ochre'], ['redis', 'sage'], ['kubernetes', 'slate'], ['qdrant', 'concrete'], ['prometheus', 'slate'],
  ['aws', 'cream'], ['grafana', 'charcoal'], ['python', 'sand'], ['go', 'terra'], ['node', 'cream'], ['postgresql', 'sage'], ['mongodb', 'sand'], ['rabbitmq', 'slate'],
  ['elasticsearch', 'ochre'], ['graphql', 'cream'], ['nginx', 'terra'], ['terraform', 'concrete'], ['githubactions', 'cream'], ['jenkins', 'concrete'], ['git', 'sand'],
  ['github', 'sage'], ['datadog', 'cream'], ['linux', 'slate'], ['helm', 'ochre'], ['cloudflare', 'charcoal'], ['celery', 'sand'], ['mysql', 'ochre'], ['sentry', 'concrete']];
const NAMED = [['springboot', 'spring'], ['docker', 'docker'], ['kafka', 'kafka'], ['redis', 'redis'], ['kubernetes', 'kubernetes'], ['qdrant', 'vector'], ['prometheus', 'prometheus']];

export function build(X) {
  const { T, S1, node, key, draw } = X, L = S1('roadmap-wall'), A = 'roadmap-wall', r = rng(20261119);
  const front = (x, y, z, d, p = 50) => [x, y, z, 0, p, d, 20];
  // ── the tiles' places: scattered over the frame (x right, z toward the camera, mm), never on the login card, the
  // query at the top or under the title and the card in the top corners; the named ones kept nearer the middle ──
  const TILE = 92, GAP = 150, spots = [];
  const free = (x, z) => !(Math.abs(x) < 210 && Math.abs(z) < 150) && !(z < -300 && Math.abs(x) < 380) && !(z < -230 && Math.abs(x) > 520) && !(Math.abs(Math.abs(x) - 600) < 190 && z > -300 && z < -40) && spots.every(s => Math.hypot(s.x - x, s.z - z) > GAP);
  for (const [k, c] of PICK) {
    const named = NAMED.some(n => n[0] === k);
    for (let tries = 0; tries < 4000; tries++) {
      const z = Math.round(-380 + r() * (named ? 740 : 860)), x = Math.round((r() - .5) * (named ? 1000 : 1440 - Math.max(0, z) * .4));
      if (free(x, z)) { spots.push({ k, c, x, z, rot: +((r() - .5) * 16).toFixed(1) }); break; }
      if (tries === 3999) throw new Error(`no room for ${k}`);
    }
  }
  // ── beat 1: the query written by hand at the top, each word while it is said ──
  const Q = '"how to learn backend development"', QZ = -470;
  node({ id: 'query', type: 'note', about: 'The search, written by hand: "how to learn backend development", an arrow down into the tangle.', at: { x: 0, y: 0, z: QZ }, params: { text: Q, font: 'pen', px: 44, w: 900, d: 70, arrow: 70 } });
  const QW = ['how', 'to', 'learn', 'backend', 'development'];
  let typed = 1; key('query', 'typed', 0, 0); key('query', 'typed', T(A, 'how') - .05, 1 / Q.length);
  QW.forEach((w, i) => { const a = T(A, w), b = i < QW.length - 1 ? T(A, QW[i + 1]) : a + .45; key('query', 'typed', a, typed / Q.length); typed += w.length + 1; key('query', 'typed', b - .02, Math.min(1, typed / Q.length)); });
  // ── beat 2: on "a chart that looks like this" the tiles drop in, nearest the login card first; the arrows draw ──
  const tThat = T(A, 'that'), tThis = T(A, 'this'), tFifty = T(A, 'fifty');
  const order = [...spots].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  order.forEach((s, i) => {
    const t = TOOLS.find(q => q.key === s.k), id = `tile-${s.k}`, tf = +(tThat + i * (tThis + .5 - tThat) / order.length).toFixed(3);
    node({ id, type: 'block', about: `${t.name}'s tile: a small square clay tile, its real logo on top.`, at: { x: s.x, y: 400, z: s.z, rot: deg(s.rot), a: 0 }, params: { w: TILE, h: 34, d: TILE, color: C[s.c], logo: LOGO(t) } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', tf - .01, 0); key(id, 'at.a', tf, 1);
    key(id, 'at.y', 0, 400); key(id, 'at.y', tf, 400); key(id, 'at.y', tf + .28, 0, 'ein'); key(id, 'at.y', tf + .36, 6, 'eout'); key(id, 'at.y', tf + .44, 0, 'ein');
    s.tf = tf;
  });
  // the login card in the middle, first of all
  node({ id: 'login', type: 'toolcard', about: 'LOGIN PAGE: a paper card, a pencil login form, in the middle of the tangle.', at: { x: 0, y: 1, z: 0, sc: 1.4, a: 0 }, params: { name: 'LOGIN PAGE', sketch: 'login' } });
  key('login', 'at.a', 0, 0); key('login', 'at.a', tThat - .21, 0); key('login', 'at.a', tThat - .2, 1);
  key('login', 'at.y', 0, 300); key('login', 'at.y', tThat - .2, 300); key('login', 'at.y', tThat + .1, 1, 'ein');
  key('login', 'at.z', 0, 4000); key('login', 'at.z', tThat - .21, 4000); key('login', 'at.z', tThat - .2, 0);
  // arrows: from most tiles into the login card (curved, from the tile's edge to the card's), drawn as the tiles land;
  // more between tiles on "sinking feeling"
  const arrow = (id, a, b, bend, t, dur, o = {}) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1, m = [(a[0] + b[0]) / 2 - dz / n * bend * n, (a[1] + b[1]) / 2 + dx / n * bend * n];
    node({ id, type: 'ink', about: o.about ?? 'A thin ink arrow in the tangle.', at: { x: 0, y: 0, z: 0 }, params: { pts: [a, m, b].map(q => q.map(v => Math.round(v))), w: o.w ?? 2.2, y: .3 } });
    draw(id, 'draw', +t.toFixed(3), dur);
  };
  const IN = [];
  spots.forEach((s, i) => {
    if (r() < .2) return;
    const d = Math.hypot(s.x, s.z), ux = -s.x / d, uz = -s.z / d, a = [s.x + ux * 62, s.z + uz * 62], end = Math.abs(ux) > Math.abs(uz) * 1.45 ? 102 / Math.abs(ux) : 70 / Math.abs(uz);
    const e = Math.min(end, 140), bb = [-ux * e, -uz * e];   // on the card's edge, on the tile's side
    arrow(`to-${s.k}`, a, bb, (r() - .5) * .5, s.tf + .3, .6, { about: `An ink arrow from ${s.k}'s tile into the login card.` });
    IN.push(s);
  });
  const tSink = T(A, 'sinking');
  const pairs = [];
  for (const s of spots) { const near = spots.filter(q => q !== s).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (!pairs.some(p => p.includes(s) && p.includes(near))) pairs.push([s, near]); }
  pairs.slice(0, 14).forEach(([s, q], i) => {
    const d = Math.hypot(q.x - s.x, q.z - s.z), ux = (q.x - s.x) / d, uz = (q.z - s.z) / d;
    arrow(`link-${i}`, [s.x + ux * 60, s.z + uz * 60], [q.x - ux * 64, q.z - uz * 64], (r() > .5 ? 1 : -1) * (.25 + r() * .2), tSink + i * .12, .5);
  });
  // ── hand notes with arrows: "50 logos" on "Fifty", "20 categories" on "Twenty"; question marks on "memorize" ──
  const note = (id, text, x, z, t, o = {}) => {
    node({ id, type: 'note', about: o.about ?? text, at: { x, y: 0, z }, params: { text, font: 'pen', px: o.px ?? 36, arrow: o.arrow ?? 50, w: o.w ?? 300 } });
    key(id, 'typed', 0, 0); key(id, 'typed', t, 0); key(id, 'typed', t + .45, 1);
  };
  note('n-fifty', '50 logos', -600, -130, tFifty, { about: 'Fifty logos, written by hand.' });
  note('n-twenty', '20 categories', 600, -130, T(A, 'twenty'), { about: 'Twenty categories, written by hand.' });
  const tMem = T(A, 'memorize');
  ['kafka', 'aws', 'helm'].forEach((k, i) => { const s = spots.find(q => q.k === k); note(`n-q${i}`, i === 1 ? '??' : '?', s.x + 10, s.z - 60, tMem + i * .18, { px: 52, arrow: 0, w: 120, about: 'A question mark: which of these first?' }); });
  // each tool the voice names lifts off the desk and settles back
  for (const [k, word] of NAMED) {
    const id = `tile-${k}`, t = T(A, word);
    key(id, 'at.y', t - .08, 0); key(id, 'at.y', t + .2, 70, 'eout'); key(id, 'at.y', t + .7, 70); key(id, 'at.y', t + 1.1, 0, 'eio');
    key(id, 'at.sc', 0, 1); key(id, 'at.sc', t - .08, 1); key(id, 'at.sc', t + .2, 1.3, 'eout'); key(id, 'at.sc', t + .7, 1.3); key(id, 'at.sc', t + 1.1, 1, 'eio');
  }
  // ── the login card pulls itself out of the tangle on "allowed": up over every tile, three times its size; ringed on
  // "login" ──
  const tOut = T(A, 'allowed') - .1, tUp = T(A, 'build'), LG = { x: 0, z: 0 };
  key('login', 'at.y', tOut, 1); key('login', 'at.y', tOut + .25, 70, 'eout');
  key('login', 'at.sc', 0, 1.4); key('login', 'at.sc', tOut, 1.4); key('login', 'at.sc', tUp, 3, 'eio');
  key('login', 'at.rot', 0, 0);
  // what has been read leaves as the camera closes in: the query, the counts, the title (scene 2 brings its own)
  for (const id of ['query', 'n-fifty', 'n-twenty']) { key(id, 'typed', tOut, 1); key(id, 'typed', tOut + .4, 0); }
  draw('login', 'ring', T(A, 'login') - .05, .5);
  // ── the camera: close on the query while it is written, back to the whole tangle as it lands, a slow push, then
  // onto the login card as it comes up ──
  node({ id: 'camera', type: 'camera', about: 'From the front: close on the search, back to the whole tangle, a slow push, onto the login card.', params: { orbit: front(0, 40, QZ + 40, 1650, 30) } });
  key('camera', 'orbit', 0, front(0, 40, QZ + 40, 1650, 30)); key('camera', 'orbit', tThat - .1, front(0, 40, QZ + 50, 1500, 30), 'eio');
  key('camera', 'orbit', tThis + .6, front(0, 0, 20, 2750), 'eio'); key('camera', 'orbit', tOut, front(0, 0, 10, 2520), 'eio');
  key('camera', 'orbit', tUp + .3, front(0, 60, 0, 1500, 56), 'eio'); key('camera', 'orbit', L, front(0, 60, 0, 1400, 56));
  const two = (X.scenes.some(sc => sc.id === 'you-dont') ? ` ${youDont(X, { LG })}` : '') + (X.scenes.some(sc => sc.id === 'vibelens') ? ` ${vibeLens(X)}` : '');
  // ── the title and the pinned card, held to the frame once the tangle lands (after every camera key is laid); they
  // give way to scene 2's at 24.3, the card in the same place, so only its words change ──
  node({ id: 'title1', type: 'note', about: 'The title, typewriter caps, top left: THE ROADMAP TRAP.', at: { a: 0 }, params: { text: 'THE ROADMAP TRAP', face: 'code', px: 44, scale: 1, stand: 0, w: 640, d: 64, align: 'left' } });
  key('title1', 'typed', 0, 0); key('title1', 'typed', tThis, 0); key('title1', 'typed', tThis + .6, 1); key('title1', 'typed', tOut, 1); key('title1', 'typed', tOut + .4, 0);
  holdToFrame(X, 'title1', tThis, 24.2, { wf: .3, w: 640, aspect: 64 / 640, mx: .025, my: .05, left: true });
  key('title1', 'at.a', 24.2, 1); key('title1', 'at.a', 24.21, 0);
  node({ id: 'hud1', type: 'hud', about: 'The pinned card: USERS: ? | / STATUS: OVERWHELMED.', at: { a: 0 }, params: { texts: ['USERS: ? |', 'STATUS: OVERWHELMED'], w: 400, d: 100, px: 24 } });
  key('hud1', 'rows', 0, 0); key('hud1', 'rows', tThis, 0); key('hud1', 'rows', tThis + .4, 1); key('hud1', 'rows', tSink, 1); key('hud1', 'rows', tSink + .4, 2);
  holdToFrame(X, 'hud1', tThis, 24.28, { wf: .21, w: 432, aspect: 132 / 432, mx: .02, my: .03, slide: [tThis, .4] });
  key('hud1', 'at.a', 24.28, 1); key('hud1', 'at.a', 24.29, 0);
  return `Scene 1 (scripts/ai-app/open.mjs, the creator's target frame "THE ROADMAP TRAP"): the query written by hand with the voice, thirty clay logo tiles dropping in round the LOGIN PAGE card with arrows converging on it, 50 logos / 20 categories by hand, named tools lifting, the tangle thickening on "sinking", the login card lifted and ringed.${two}`;
}
