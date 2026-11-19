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

// (the creator's picture, "make colours for brands match the ref, where possible") a brand with a strong colour of its
// own gets a tile of that colour, muted like fired clay, its logo raised in white; the others a cream, sand or charcoal
// tile with the logo raised in the brand's colour. [key, tile, logo colour or null for its own]
const W_ = '#f6f2e8', K_ = '#26262a';
const PICK = [
  ['kubernetes', '#6c86b8', W_], ['postgresql', '#6f86a6', W_], ['helm', '#4a5687', W_], ['istio', '#7186b3', W_], ['datadog', '#8068a3', W_], ['sentry', '#5a4f73', W_],
  ['springboot', '#86ab74', W_], ['node', '#7ba06c', W_], ['nginx', '#5f9a70', W_], ['django', '#41695a', W_], ['fastapi', '#4f9f93', W_], ['go', '#6cabb9', W_],
  ['rabbitmq', '#d1814f', W_], ['git', '#c96a52', W_], ['ubuntu', '#cf6a4a', W_], ['ansible', '#c2564b', W_], ['gitlab', '#d4885a', W_],
  ['aws', '#3a3a3e', W_], ['github', '#46464a', W_], ['grafana', '#46464a', null], ['cloudflare', '#46464a', null],
  ['redis', '#d6a85e', null], ['linux', '#d6a85e', K_], ['opentelemetry', '#d6a85e', K_], ['jwt', '#d6a85e', K_],
  ['docker', '#ece4d4', null], ['kafka', '#ece4d4', null], ['prometheus', '#ece4d4', null], ['python', '#e0d4bf', null], ['mongodb', '#ece4d4', null], ['elasticsearch', '#e0d4bf', null],
  ['graphql', '#ece4d4', null], ['terraform', '#c7c6c1', null], ['githubactions', '#ece4d4', null], ['jenkins', '#c7c6c1', null], ['celery', '#e0d4bf', null], ['mysql', '#ece4d4', null],
  ['qdrant', '#c7c6c1', null], ['express', '#e0d4bf', null], ['traefik', '#c7c6c1', null], ['sqlite', '#ece4d4', null], ['cassandra', '#e0d4bf', null], ['envoy', '#ece4d4', null],
  ['argo', '#c7c6c1', null], ['googlecloud', '#ece4d4', null]];
// fired clay under a warm key reads more saturated than its hex: every tile colour pulled a quarter toward its own grey
const mute = (hex, k = .26) => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), l = .3 * v[0] + .59 * v[1] + .11 * v[2]; return '#' + v.map(c => Math.round(c + (l - c) * k).toString(16).padStart(2, '0')).join(''); };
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
    cells.push({ x, z, d: Math.hypot(x, z * 1.4) });
  }
  cells.sort((a, b) => a.d - b.d);
  const tools = [...PICK.filter(([k]) => NAMED.some(n => n[0] === k)), ...PICK.filter(([k]) => !NAMED.some(n => n[0] === k)).map(q => ({ q, o: r() })).sort((a, b) => a.o - b.o).map(x => x.q)];
  cells.slice(0, Math.min(cells.length, tools.length)).forEach((c, i) => {
    const [k, col, lc] = tools[i];
    spots.push({ k, c: col, lc, x: Math.round(c.x + (r() - .5) * 70), z: Math.round(c.z + (r() - .5) * 50), rot: +((r() - .5) * 24).toFixed(1) });
  });
  // ── beat 1: the query written by hand at the top, each word while it is said ──
  const Q = '"how to learn backend development"', QZ = -470;
  node({ id: 'query', type: 'note', about: 'The search, written by hand: "how to learn backend development", an arrow down into the tangle.', at: { x: 0, y: 0, z: QZ }, params: { text: Q, font: 'pen', px: 44, w: 900, d: 70, arrow: 70, stand: 0 } });
  const QW = ['how', 'to', 'learn', 'backend', 'development'];
  let typed = 1; key('query', 'typed', 0, 0); key('query', 'typed', T(A, 'how') - .05, 1 / Q.length);
  QW.forEach((w, i) => { const a = T(A, w), b = i < QW.length - 1 ? T(A, QW[i + 1]) : a + .45; key('query', 'typed', a, typed / Q.length); typed += w.length + 1; key('query', 'typed', b - .02, Math.min(1, typed / Q.length)); });
  // ── beat 2: on "a chart that looks like this" the tiles drop in, nearest the login card first; the arrows draw ──
  const tThat = T(A, 'that'), tThis = T(A, 'this'), tFifty = T(A, 'fifty');
  const order = [...spots].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  // (the creator's comment 19: "dropping more professional, with the best animation principles … when they touch the
  // ground a smooth stabilizing") each tile falls accelerating, a little turned; on impact it presses flat and wide,
  // rebounds tall with a small hop, and settles in two smaller swings while its turn and tilt come to rest; they land
  // in a ripple out from the card (overlapping action). Its dir (its own space) is the way scene 2 sweeps it.
  order.forEach((s, i) => {
    const t = TOOLS.find(q => q.key === s.k), id = `tile-${s.k}`, tf = +(tThat + i * (tThis + .5 - tThat) / order.length).toFixed(3), ti = +(tf + .34).toFixed(3);
    const d = Math.hypot(s.x, s.z) || 1, wx = s.x / d, wz = s.z / d, th = s.rot * Math.PI / 180, dir = [+(wx * Math.cos(th) - wz * Math.sin(th)).toFixed(3), +(wx * Math.sin(th) + wz * Math.cos(th)).toFixed(3)];
    const sg = i % 2 ? 1 : -1, r0 = deg(s.rot);
    node({ id, type: 'block', about: `${t.name}'s tile: a small square clay tile, its real logo raised on top.`, at: { x: s.x, y: 300, z: s.z, rot: r0, a: 0 }, params: { w: TILE, h: 38, d: TILE, color: mute(s.c), logo: LOGO(t), dir, ...(s.lc && { logoCol: s.lc }) } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', tf - .01, 0); key(id, 'at.a', tf, 1);
    key(id, 'at.y', 0, 300); key(id, 'at.y', tf, 300); key(id, 'at.y', ti, 0, 'ein'); key(id, 'at.y', ti + .08, 0); key(id, 'at.y', ti + .18, 7, 'eout'); key(id, 'at.y', ti + .29, 0, 'ein');
    key(id, 'squash', 0, 0); key(id, 'squash', ti - .02, -.06); key(id, 'squash', ti + .06, .26, 'eout'); key(id, 'squash', ti + .17, -.1, 'eio'); key(id, 'squash', ti + .29, .05, 'eio'); key(id, 'squash', ti + .39, -.018, 'eio'); key(id, 'squash', ti + .5, 0, 'eio');
    key(id, 'at.rot', 0, +(r0 + sg * .4).toFixed(4)); key(id, 'at.rot', tf, +(r0 + sg * .4).toFixed(4)); key(id, 'at.rot', ti + .1, +(r0 - sg * .05).toFixed(4), 'eout'); key(id, 'at.rot', ti + .42, r0, 'eio');
    key(id, 'at.rz', 0, 0); key(id, 'at.rz', ti, 0); key(id, 'at.rz', ti + .08, sg * .05, 'eout'); key(id, 'at.rz', ti + .2, -sg * .025, 'eio'); key(id, 'at.rz', ti + .38, 0, 'eio');
    s.tf = tf; s.dir = [wx, wz];
  });
  // the login card in the middle, first of all
  node({ id: 'login', type: 'toolcard', about: 'LOGIN PAGE: a paper card, a pencil login form, in the middle of the tangle.', at: { x: 0, y: 1, z: 0, sc: 2, a: 0 }, params: { name: 'LOGIN PAGE', sketch: 'login' } });
  key('login', 'at.a', 0, 0); key('login', 'at.a', tThat - .21, 0); key('login', 'at.a', tThat - .2, 1);
  key('login', 'at.y', 0, 300); key('login', 'at.y', tThat - .2, 300); key('login', 'at.y', tThat + .1, 1, 'ein');
  key('login', 'at.z', 0, 4000); key('login', 'at.z', tThat - .21, 4000); key('login', 'at.z', tThat - .2, 0);
  // arrows: from most tiles into the login card (curved, from the tile's edge to the card's), drawn as the tiles land;
  // more between tiles on "sinking feeling"
  // (the creator's comment 20: "write arrows while we narrate the frameworks, and make sure lines never go under a
  // clay block") every arrow is a curve checked against every tile's footprint and the card: the first bend that
  // clears them all is taken, an arrow with none is left out. They are drawn from "Spring Boot" to "Prometheus": a
  // named tool's arrow on its own word, the rest spread between.
  const bez = (a, m, b, n = 12) => { const c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2]; return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]; }); };
  // a tile's footprint is its own turned square (a named tool's a little larger: it grows when it lifts), with a margin
  const FOOT = spots.map(q => { const th = q.rot * Math.PI / 180; return { q, c: Math.cos(th), s: Math.sin(th), h: (NAMED.some(n => n[0] === q.k) ? 62 : 52.5) + 9 }; });
  const clear = (pts, skip, card) => pts.every(([x, z], i) => FOOT.every(f => { if (skip.includes(f.q)) return true; const dx = x - f.q.x, dz = z - f.q.z; return Math.max(Math.abs(dx * f.c - dz * f.s), Math.abs(dx * f.s + dz * f.c)) > f.h; }) && (card || i > pts.length - 3 || !(Math.abs(x) < 136 && Math.abs(z) < 100)));
  // (2026-11-20, the creator's second picture: "arrows should do more loops") an arrow wanders: through one or two of
  // the free places between the tiles (the corners where four tiles' gaps meet), set off to a side of the straight
  // way, and at some of them it curls once round a small loop before going on; a smooth curve through those points,
  // still checked against every tile's footprint and the card. A plain bend is the fallback.
  const NODES = []; for (let j = 0; j <= 6; j++) for (let i = 0; i <= 9; i++) { const x = -855 + i * 190, z = -385 + j * 170, room = Math.min(...spots.map(q => Math.hypot(q.x - x, q.z - z))); if (room > 96 && !(Math.abs(x) < 215 && Math.abs(z) < 165) && !(z < -400 && Math.abs(x) < 430) && Math.abs(x) < 860 && z < 640) NODES.push([x, z, Math.min(54, room - 72)]); }
  const smooth = (P, n = 9) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3))); } } out.push(P[P.length - 1]); return out; };
  const wander = (a, b, skip) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    const near = NODES.map(q => { const t = ((q[0] - a[0]) * ux + (q[1] - a[1]) * uz) / L, off = (q[0] - a[0]) * -uz + (q[1] - a[1]) * ux; return { q, t, off }; }).filter(o => o.t > .12 && o.t < .88 && Math.abs(o.off) < 300);
    for (let tries = 0; tries < 60 && near.length; tries++) {
      const n = L > 420 && r() < .55 ? 2 : 1, pick = Array.from({ length: n }, () => near[Math.floor(r() * near.length)]).sort((p, q) => p.t - q.t);
      if (n === 2 && (pick[0] === pick[1] || pick[1].t - pick[0].t < .2)) continue;
      const P = [a]; let prev = a, looped = false;
      for (const w of pick) {
        const c = w.q;
        if (!looped && r() < .65) {                     // once round a loop that fills this gap: it comes in along its
          // own way (a lead-in), turns a little more than once round the gap's middle, and leaves along the tangent
          const d0 = [c[0] - prev[0], c[1] - prev[1]], dl = Math.hypot(d0[0], d0[1]) || 1, d = [d0[0] / dl, d0[1] / dl], sg = r() > .5 ? 1 : -1, rho = c[2] * (.8 + r() * .2);
          const p0 = [c[0] - sg * rho * -d[1], c[1] - sg * rho * d[0]], ph = Math.atan2(p0[1] - c[1], p0[0] - c[0]);
          P.push([p0[0] - d[0] * rho * 1.3, p0[1] - d[1] * rho * 1.3]);
          // one turn, drawing in a little as it goes (a hand's loop crosses itself once, it does not retrace a ring)
          const turns = .9 + r() * .12, K = 10; let last = p0, an = ph;
          for (let k = 0; k <= K; k++) { const f = k / K, rr = rho * (1 - .2 * f); an = ph + sg * f * turns * 6.283; last = [c[0] + Math.cos(an) * rr, c[1] + Math.sin(an) * rr]; P.push(last); }
          const tg = [-Math.sin(an) * sg, Math.cos(an) * sg]; P.push([last[0] + tg[0] * rho * 1.3, last[1] + tg[1] * rho * 1.3]);
          looped = true;
        } else P.push([c[0], c[1]]);
        prev = c;
      }
      P.push(b);
      const pts = smooth(P);
      if (clear(pts, skip, false)) return pts;
    }
    return null;
  };
  const route = (a, b, skip, card) => {
    const w = r() < .75 ? wander(a, b, skip) : null; if (w) return w;
    const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1, first = r() > .5 ? 1 : -1;
    for (const k of [.1, .2, .32, .45, .6]) for (const sgn of [first, -first]) { const bend = k * sgn, m = [(a[0] + b[0]) / 2 - dz / n * bend * n, (a[1] + b[1]) / 2 + dx / n * bend * n], pts = bez(a, m, b); if (clear(pts, skip, card)) return pts; }
    return null;
  };
  const arrow = (id, pts, t, dur, o = {}) => { node({ id, type: 'ink', about: o.about ?? 'A thin ink arrow in the tangle.', at: { x: 0, y: 0, z: 0 }, params: { pts: pts.map(q => q.map(v => +v.toFixed(1))), w: o.w ?? 2.7, y: .3 } }); draw(id, 'draw', +t.toFixed(3), dur); };
  const tA0 = T(A, 'spring') - .2, tA1 = T(A, 'prometheus') + .7, made = [];
  spots.forEach((s) => {
    if (r() < .12 && !NAMED.some(n => n[0] === s.k)) return;
    const d = Math.hypot(s.x, s.z), ux = -s.x / d, uz = -s.z / d, a = [s.x + ux * 66, s.z + uz * 66], end = Math.abs(ux) > Math.abs(uz) * 1.43 ? 132 / Math.abs(ux) : 96 / Math.abs(uz);
    const e = Math.min(end, 190), pts = route(a, [-ux * e, -uz * e], [s], false);
    if (pts) made.push({ id: `to-${s.k}`, pts, s, about: `An ink arrow from ${s.k}'s tile into the login card, round every other tile.` });
  });
  const pairs = [];
  for (let t = 0; pairs.length < 16 && t < 4000; t++) {
    const s = spots[Math.floor(r() * spots.length)], q = spots[Math.floor(r() * spots.length)], d = Math.hypot(q.x - s.x, q.z - s.z);
    if (s === q || d < 240 || d > 620 || pairs.some(p => p.includes(s) && p.includes(q))) continue;
    const ux = (q.x - s.x) / d, uz = (q.z - s.z) / d, pts = route([s.x + ux * 66, s.z + uz * 66], [q.x - ux * 72, q.z - uz * 72], [s, q], false);
    if (pts) { pairs.push([s, q]); made.push({ id: `link-${pairs.length - 1}`, pts, about: 'An ink arrow from one tool to another, round every other tile.' }); }
  }
  const rest = made.filter(m => !(m.s && NAMED.some(n => n[0] === m.s.k)));
  made.forEach((m) => { const named = m.s && NAMED.find(n => n[0] === m.s.k), t = named ? T(A, named[1]) - .05 : tA0 + (rest.indexOf(m) + .5) / rest.length * (tA1 - tA0); arrow(m.id, m.pts, t, m.pts.length > 30 ? .9 : .6, { about: m.about }); });
  const tSink = T(A, 'sinking');
  // ── hand notes with arrows: "50 logos" on "Fifty", "20 categories" on "Twenty"; question marks on "memorize" ──
  const note = (id, text, x, z, t, o = {}) => {
    node({ id, type: 'note', about: o.about ?? text, at: { x, y: 0, z }, params: { text, font: 'pen', px: o.px ?? 36, arrow: o.arrow ?? 50, w: o.w ?? 300, stand: 0 } });
    key(id, 'typed', 0, 0); key(id, 'typed', t, 0); key(id, 'typed', t + .45, 1);
  };
  // (the creator's comment 28: "remove question marks") no marks over the tools: the tangle itself is the overwhelm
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
  for (const id of ['query']) { key(id, 'typed', tOut, 1); key(id, 'typed', tOut + .4, 0); }
  // (the creator's comment: "remove red outline") no ring: the card lifting out of the tangle is the emphasis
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
