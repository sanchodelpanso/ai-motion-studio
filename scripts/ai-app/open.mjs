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
import { build as youDont } from './you-dont.mjs';
import { build as vibeLens } from './vibelens.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// the tiles' clay (muted: never the logo's own hue under it)
const C = { cream: '#ece4d4', sand: '#e0d4bf', ochre: '#d6a85e', sage: '#a7b796', slate: '#8a99ad', concrete: '#c7c6c1', terra: '#b9735c', charcoal: '#46464a' };
const PICK = [['sqlite', 'sage'], ['cassandra', 'cream'], ['jwt', 'ochre'], ['envoy', 'cream'], ['istio', 'sand'], ['argo', 'concrete'], ['opentelemetry', 'ochre'], ['googlecloud', 'cream'], ['fastapi', 'cream'], ['django', 'sage'], ['express', 'sand'], ['traefik', 'concrete'], ['ansible', 'sand'], ['gitlab', 'cream'], ['ubuntu', 'charcoal'], ['springboot', 'cream'], ['docker', 'sand'], ['kafka', 'ochre'], ['redis', 'sage'], ['kubernetes', 'slate'], ['qdrant', 'concrete'], ['prometheus', 'slate'],
  ['aws', 'cream'], ['grafana', 'charcoal'], ['python', 'sand'], ['go', 'terra'], ['node', 'cream'], ['postgresql', 'sage'], ['mongodb', 'sand'], ['rabbitmq', 'slate'],
  ['elasticsearch', 'ochre'], ['graphql', 'cream'], ['nginx', 'terra'], ['terraform', 'concrete'], ['githubactions', 'cream'], ['jenkins', 'concrete'], ['git', 'sand'],
  ['github', 'sage'], ['datadog', 'cream'], ['linux', 'slate'], ['helm', 'ochre'], ['cloudflare', 'charcoal'], ['celery', 'sand'], ['mysql', 'ochre'], ['sentry', 'concrete']];
const NAMED = [['springboot', 'spring'], ['docker', 'docker'], ['kafka', 'kafka'], ['redis', 'redis'], ['kubernetes', 'kubernetes'], ['qdrant', 'vector'], ['prometheus', 'prometheus']];

export function build(X) {
  const { T, S1, node, key, draw } = X, L = S1('roadmap-wall'), A = 'roadmap-wall', r = rng(20261119);
  const front = (x, y, z, d, p = 50) => [x, y, z, 0, p, d, 20];
  // ── the tiles' places (the creator's second picture: a dense tangle filling the frame): a jittered grid over the whole
  // frame, one tile a cell, the middle left to the LOGIN PAGE card, the query's place at the top and two cells for the
  // hand counts; the tools the voice names nearest the middle ──
  const TILE = 105, spots = [], cells = [];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) {
    const x = -760 + i * 190, z = -300 + j * 170;
    if (Math.abs(x) < 260 && Math.abs(z) < 190) continue;          // the login card
    if (j === 0 && x === 0) continue;                               // under the query
    if ((x === -760 && z === -130) || (x === 760 && z === -130)) continue;   // the hand counts
    cells.push({ x, z, d: Math.hypot(x, z * 1.4) });
  }
  cells.sort((a, b) => a.d - b.d);
  const tools = [...PICK.filter(([k]) => NAMED.some(n => n[0] === k)), ...PICK.filter(([k]) => !NAMED.some(n => n[0] === k)).map(q => ({ q, o: r() })).sort((a, b) => a.o - b.o).map(x => x.q)];
  cells.slice(0, Math.min(cells.length, tools.length)).forEach((c, i) => {
    const [k, col] = tools[i];
    spots.push({ k, c: col, x: Math.round(c.x + (r() - .5) * 70), z: Math.round(c.z + (r() - .5) * 50), rot: +((r() - .5) * 24).toFixed(1) });
  });
  // ── beat 1: the query written by hand at the top, each word while it is said ──
  const Q = '"how to learn backend development"', QZ = -470;
  node({ id: 'query', type: 'note', about: 'The search, written by hand: "how to learn backend development", an arrow down into the tangle.', at: { x: 0, y: 0, z: QZ }, params: { text: Q, font: 'pen', px: 44, w: 900, d: 70, arrow: 70, stand: 40 } });
  const QW = ['how', 'to', 'learn', 'backend', 'development'];
  let typed = 1; key('query', 'typed', 0, 0); key('query', 'typed', T(A, 'how') - .05, 1 / Q.length);
  QW.forEach((w, i) => { const a = T(A, w), b = i < QW.length - 1 ? T(A, QW[i + 1]) : a + .45; key('query', 'typed', a, typed / Q.length); typed += w.length + 1; key('query', 'typed', b - .02, Math.min(1, typed / Q.length)); });
  // ── beat 2: on "a chart that looks like this" the tiles drop in, nearest the login card first; the arrows draw ──
  const tThat = T(A, 'that'), tThis = T(A, 'this'), tFifty = T(A, 'fifty');
  const order = [...spots].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  order.forEach((s, i) => {
    const t = TOOLS.find(q => q.key === s.k), id = `tile-${s.k}`, tf = +(tThat + i * (tThis + .5 - tThat) / order.length).toFixed(3);
    node({ id, type: 'block', about: `${t.name}'s tile: a small square clay tile, its real logo on top.`, at: { x: s.x, y: 400, z: s.z, rot: deg(s.rot), a: 0 }, params: { w: TILE, h: 38, d: TILE, color: C[s.c], logo: LOGO(t) } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', tf - .01, 0); key(id, 'at.a', tf, 1);
    key(id, 'at.y', 0, 400); key(id, 'at.y', tf, 400); key(id, 'at.y', tf + .28, 0, 'ein'); key(id, 'at.y', tf + .36, 6, 'eout'); key(id, 'at.y', tf + .44, 0, 'ein');
    s.tf = tf;
  });
  // the login card in the middle, first of all
  node({ id: 'login', type: 'toolcard', about: 'LOGIN PAGE: a paper card, a pencil login form, in the middle of the tangle.', at: { x: 0, y: 1, z: 0, sc: 2, a: 0 }, params: { name: 'LOGIN PAGE', sketch: 'login' } });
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
    if (r() < .5) return;   // (the creator: "loosen some arrows so it's not that messy")
    const d = Math.hypot(s.x, s.z), ux = -s.x / d, uz = -s.z / d, a = [s.x + ux * 66, s.z + uz * 66], end = Math.abs(ux) > Math.abs(uz) * 1.43 ? 132 / Math.abs(ux) : 96 / Math.abs(uz);
    const e = Math.min(end, 190), bb = [-ux * e, -uz * e];   // on the card's edge, on the tile's side
    arrow(`to-${s.k}`, a, bb, (r() > .5 ? 1 : -1) * (.12 + r() * .4), s.tf + .3, .6, { about: `An ink arrow from ${s.k}'s tile into the login card.` });
    IN.push(s);
  });
  const tSink = T(A, 'sinking');
  const pairs = [];
  for (let t = 0; pairs.length < 10 && t < 2000; t++) { const s = spots[Math.floor(r() * spots.length)], q = spots[Math.floor(r() * spots.length)], d = Math.hypot(q.x - s.x, q.z - s.z); if (s !== q && d > 240 && d < 760 && !pairs.some(p => p.includes(s) && p.includes(q))) pairs.push([s, q]); }
  pairs.forEach(([s, q], i) => {
    const d = Math.hypot(q.x - s.x, q.z - s.z), ux = (q.x - s.x) / d, uz = (q.z - s.z) / d;
    arrow(`link-${i}`, [s.x + ux * 66, s.z + uz * 66], [q.x - ux * 70, q.z - uz * 70], (r() > .5 ? 1 : -1) * (.25 + r() * .3), i < 4 ? spots.find(x => x === s).tf + .5 : tSink + (i - 4) * .15, .5);
  });
  // ── hand notes with arrows: "50 logos" on "Fifty", "20 categories" on "Twenty"; question marks on "memorize" ──
  const note = (id, text, x, z, t, o = {}) => {
    node({ id, type: 'note', about: o.about ?? text, at: { x, y: 0, z }, params: { text, font: 'pen', px: o.px ?? 36, arrow: o.arrow ?? 50, w: o.w ?? 300, stand: 24 } });
    key(id, 'typed', 0, 0); key(id, 'typed', t, 0); key(id, 'typed', t + .45, 1);
  };
  note('n-fifty', '50 logos', -760, -75, tFifty, { about: 'Fifty logos, written by hand.' });
  note('n-twenty', '20 categories', 740, -75, T(A, 'twenty'), { about: 'Twenty categories, written by hand.' });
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
  key('login', 'at.sc', 0, 2); key('login', 'at.sc', tOut, 2); key('login', 'at.sc', tUp, 3, 'eio');
  key('login', 'at.rot', 0, 0);
  // what has been read leaves as the camera closes in: the query, the counts, the title (scene 2 brings its own)
  for (const id of ['query', 'n-fifty', 'n-twenty']) { key(id, 'typed', tOut, 1); key(id, 'typed', tOut + .4, 0); }
  draw('login', 'ring', T(A, 'login') - .05, .5);
  // ── the camera: close on the query while it is written, back to the whole tangle as it lands, a slow push, then
  // onto the login card as it comes up ──
  node({ id: 'camera', type: 'camera', about: 'From the front: close on the search, back to the whole tangle, a slow push, onto the login card.', params: { orbit: front(0, 40, QZ + 40, 1650, 30) } });
  key('camera', 'orbit', 0, front(0, 40, QZ + 40, 1650, 30)); key('camera', 'orbit', tThat - .1, front(0, 40, QZ + 50, 1500, 30), 'eio');
  // (the creator's comment: "move camera top down")
  key('camera', 'orbit', tThis + .6, front(0, 0, 90, 3500, 74), 'eio'); key('camera', 'orbit', tOut, front(0, 0, 70, 3250, 74), 'eio');
  key('camera', 'orbit', tUp + .3, front(0, 60, 0, 1500, 66), 'eio'); key('camera', 'orbit', L, front(0, 60, 0, 1400, 66));
  const two = (X.scenes.some(sc => sc.id === 'you-dont') ? ` ${youDont(X, { LG })}` : '') + (X.scenes.some(sc => sc.id === 'vibelens') ? ` ${vibeLens(X)}` : '');
  // (2026-11-19, the creator) no heading and no USERS card here: nobody uses the app yet
  return `Scene 1 (scripts/ai-app/open.mjs, the creator's target frame "THE ROADMAP TRAP"): the query written by hand with the voice, thirty clay logo tiles dropping in round the LOGIN PAGE card with arrows converging on it, 50 logos / 20 categories by hand, named tools lifting, the tangle thickening on "sinking", the login card lifted and ringed.${two}`;
}
