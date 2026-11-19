// Scene 1, roadmap-wall, as one shot straight down onto the desk (scripts/ai-app-board.mjs): a generic printed backend
// roadmap lies on the desk, twenty charcoal category labels joined by a snaking printed line, a tangle of dashed links
// across it, and fifty tool cards with real logos round their labels. Twenty cards are there from the first frame; the
// other thirty slide in from the nearest edge and settle, thickest while "Fifty logos. Twenty categories." is said.
// The count types itself on "Fifty". Each tool the voice names lifts off the chart and settles back. The camera pushes
// from the whole chart (100%) to 135%, drifting a little toward the bottom right, where a half-buried LOGIN PAGE card
// is ringed in red on "login".
import { TOOLS, CATS, LOGO } from './kit.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function build(X) {
  const { T, L, node, key, steps, draw } = X, A = 'roadmap-wall', r = rng(20261119);
  // ── the chart: 2000 × 1125 mm (16:9), the categories in a snake of five rows of four ──
  const CW = 2000, CD = 1125, COLS = [-750, -250, 250, 750], ROWS = [-350, -165, 20, 205, 390];
  const at = CATS.map((name, i) => { const row = Math.floor(i / 4), c = i % 4; return { name, x: COLS[row % 2 ? 3 - c : c], z: ROWS[row] }; });
  // each tool's card round its label: up to five slots, a little uneven
  const SLOTS = [[-140, -62], [140, -62], [-140, 62], [140, 62], [0, -110]], cards = [];
  for (const [ci, c] of at.entries()) TOOLS.filter(t => t.cat === ci).forEach((t, k) => {
    const [dx, dz] = SLOTS[k];
    cards.push({ t, x: Math.round(c.x + dx + (r() - .5) * 26), z: Math.round(c.z + dz + (r() - .5) * 20), rot: +((r() - .5) * 12).toFixed(1) });
  });
  if (cards.length !== 50) throw new Error(`${cards.length} cards, not 50`);
  // the printed lines: the snake through the labels, a branch out to each card, and dashed links that cross the chart
  const links = [];
  for (let i = 0; i < at.length - 1; i++) {
    const a = at[i], b = at[i + 1];
    if (a.z === b.z) links.push({ pts: [[a.x, a.z], [(a.x + b.x) / 2, a.z + (i % 2 ? 26 : -26)], [b.x, b.z]] });
    else { const side = a.x > 0 ? 940 : -940; links.push({ pts: [[a.x, a.z], [side, a.z + 10], [side, b.z - 10], [b.x, b.z]] }); }
  }
  for (const c of cards) { const h = at[c.t.cat]; links.push({ pts: [[h.x, h.z], [(h.x + c.x) / 2 + (c.z - h.z) * .2, (h.z + c.z) / 2], [c.x, c.z]], w: 1.2 }); }
  const CROSS = [['CONTAINERS', 'CI/CD'], ['CACHING', 'SQL DATABASES'], ['VECTOR DATABASES', 'SEARCH'], ['ORCHESTRATION', 'CLOUD'], ['MONITORING', 'TRACING'], ['APIS & AUTH', 'WEB SERVERS'],
    ['LANGUAGES', 'CONTAINERS'], ['FRAMEWORKS', 'APIS & AUTH'], ['CLOUD', 'INFRA AS CODE'], ['NOSQL', 'SEARCH'], ['VERSION CONTROL', 'CI/CD'], ['OPERATING SYSTEMS', 'CONTAINERS'], ['MESSAGE QUEUES', 'ORCHESTRATION'], ['LANGUAGES', 'MONITORING']];
  for (const [p, q] of CROSS) { const a = at.find(c => c.name === p), b = at.find(c => c.name === q), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, n = Math.hypot(b.x - a.x, b.z - a.z) || 1, bend = (r() - .5) * .6 * n;
    links.push({ pts: [[a.x, a.z], [mx - (b.z - a.z) / n * bend, mz + (b.x - a.x) / n * bend], [b.x, b.z]], dash: 1 }); }
  node({ id: 'chart', type: 'roadmap', about: 'A generic printed backend roadmap: twenty categories, printed lines, a typed count.', at: { x: 0, z: 0 },
    params: { w: CW, d: CD, title: 'BACKEND DEVELOPER ROADMAP', sub: 'EVERY TOOL · EVERY CATEGORY · 2026 EDITION', cats: at, links } });
  // the count, typed on "Fifty": the tools rolled up to fifty, then the categories to twenty
  steps('chart', 'n', [[T(A, 'fifty') - .05, 50]], .8, 'eout');
  steps('chart', 'c', [[T(A, 'twenty') - .05, 20]], .6, 'eout');

  // ── the cards: the named ones and thirteen more from the start, the other thirty arriving ──
  const NAMED = [['springboot', 'spring'], ['docker', 'docker'], ['kafka', 'kafka'], ['redis', 'redis'], ['kubernetes', 'kubernetes'], ['qdrant', 'vector'], ['prometheus', 'prometheus']];
  const rest = cards.filter(c => !NAMED.some(([k]) => k === c.t.key)).map(c => ({ c, o: r() })).sort((a, b) => a.o - b.o).map(x => x.c);
  const first = new Set([...NAMED.map(([k]) => k), ...rest.slice(0, 13).map(c => c.t.key)]), late = rest.slice(13);
  // thirty arrivals: eight while the first line is said, twelve through "Fifty logos. Twenty categories.", ten after
  const t0 = T(A, 'fifty'), t1 = T(A, 'categories') + .6;
  const when = [...Array.from({ length: 8 }, (_, i) => 1.4 + i * (t0 - 1.9) / 8), ...Array.from({ length: 12 }, (_, i) => t0 - .1 + i * (t1 - t0) / 12), ...Array.from({ length: 10 }, (_, i) => t1 + .5 + i * 0.85)];
  let order = 0;
  const y0 = 1.4, dy = .7;
  for (const c of cards.filter(c => first.has(c.t.key))) {
    node({ id: `card-${c.t.key}`, type: 'toolcard', about: `${c.t.name}'s card.`, at: { x: c.x, y: +(y0 + order++ * dy).toFixed(2), z: c.z, rot: deg(c.rot) }, params: { logo: LOGO(c.t), name: c.t.name, word: c.t.word } });
  }
  late.forEach((c, i) => {
    const id = `card-${c.t.key}`, t = +when[i].toFixed(3), horiz = Math.abs(c.x) / (CW / 2) > Math.abs(c.z) / (CD / 2);
    const fx = horiz ? c.x + Math.sign(c.x) * 1500 : c.x + (r() - .5) * 200, fz = horiz ? c.z + (r() - .5) * 160 : c.z + Math.sign(c.z || 1) * 1100, y = +(y0 + order++ * dy).toFixed(2);
    node({ id, type: 'toolcard', about: `${c.t.name}'s card, sliding in from the edge.`, at: { x: fx, y, z: fz, rot: deg(c.rot + (r() > .5 ? 14 : -14)) }, params: { logo: LOGO(c.t), name: c.t.name, word: c.t.word } });
    key(id, 'at.x', 0, fx); key(id, 'at.x', t, fx); key(id, 'at.x', t + .75, c.x, 'eout');
    key(id, 'at.z', 0, fz); key(id, 'at.z', t, fz); key(id, 'at.z', t + .75, c.z, 'eout');
    key(id, 'at.rot', 0, deg(c.rot + (fx > c.x ? 14 : -14))); key(id, 'at.rot', t + .1, deg(c.rot + (fx > c.x ? 14 : -14))); key(id, 'at.rot', t + .85, deg(c.rot), 'eout');
  });
  // each tool the voice names lifts off the chart and settles back
  for (const [k, word] of NAMED) {
    const id = `card-${k}`, n = X.I.find(x => x.id === id), y = n.at.y, t = T(A, word);
    key(id, 'at.y', 0, y); key(id, 'at.y', t - .08, y); key(id, 'at.y', t + .2, y + 110, 'eout'); key(id, 'at.y', t + .7, y + 110); key(id, 'at.y', t + 1.15, y, 'eio');
    // (2026-11-19, frames) 42 mm did not read from straight above: higher, and a little larger as it comes up
    key(id, 'at.sc', 0, 1); key(id, 'at.sc', t - .08, 1); key(id, 'at.sc', t + .2, 1.16, 'eout'); key(id, 'at.sc', t + .7, 1.16); key(id, 'at.sc', t + 1.15, 1, 'eio');
  }
  // the login page: a small card half under Linux's, bottom right, ringed in red on "login"
  node({ id: 'login', type: 'toolcard', about: 'A small card half buried under the others: LOGIN PAGE, a pencil login form.', at: { x: 520, y: .9, z: 372, rot: deg(-4) }, params: { name: 'LOGIN PAGE', sketch: 'login' } });
  draw('login', 'ring', T(A, 'login') - .05, .5);

  // ── the camera: the whole chart, pushed to 135% and drifting toward the login card ──
  node({ id: 'camera', type: 'camera', about: 'Straight down onto the chart; a slow push from 100% to 135%.', params: { orbit: [0, 0, 0, 0, 90, 3300, 20] } });
  key('camera', 'orbit', 0, [0, 0, 0, 0, 90, 3300, 20]); key('camera', 'orbit', L, [60, 0, 40, 0, 90, Math.round(3300 / 1.35), 20], 'eio');
  return 'Scene 1 (scripts/ai-app/open.mjs): the backend roadmap straight down, fifty real logos, thirty sliding in, named tools lifting, the count on "Fifty", a 135% push to the half-buried LOGIN PAGE card ringed on "login".';
}
