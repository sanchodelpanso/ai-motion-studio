// Scene 1, roadmap-wall, as one shot straight down onto the desk (scripts/ai-app-board.mjs). It opens on a search
// (2026-11-19, the creator: the first frame showed the finished chart while the voice was still saying "If you have
// ever searched…"): a paper search sheet, the caret blinking, "how to learn backend development" typed word by word with
// the voice, three results on "you have probably seen", the first carrying the roadmap as its picture, which grows out
// of it onto the desk on "that looks like this" while the camera pulls back. The chart lands bare; on "Fifty" all fifty
// tool cards (real logos) flood in from the edges and the count types itself. Each tool the voice names lifts off the
// chart and settles back. Then a slow push to 135% toward the half-buried LOGIN PAGE card, ringed in red on "login".
import { TOOLS, CATS, LOGO } from './kit.mjs';
import { build as youDont } from './you-dont.mjs';
import { build as vibeLens } from './vibelens.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function build(X) {
  const { T, S1, node, key, steps, draw } = X, L = S1('roadmap-wall'), A = 'roadmap-wall', r = rng(20261119);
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
  // ── the search first (2026-11-19, the creator: "opening should be like search"): "If you have ever searched" on an
  // empty search box, the query typed word by word with the voice, results on "you have probably seen", the roadmap as
  // the first result's picture, growing out of it onto the desk on "that looks like this" ──
  const SW = 1000, SD = 640, Q = 'how to learn backend development';
  node({ id: 'search', type: 'searchcard', about: 'A web search on paper: the query typed, three results, the first with the roadmap as its picture.', at: { x: 0, y: 0, z: 0 },
    params: { w: SW, d: SD, query: Q, results: [
      { url: 'learnbackend.guide › roadmap', title: 'Backend Developer Roadmap 2026', text: 'Every tool and every category, in the order to learn them.', thumb: 1 },
      { url: 'devpath.blog › backend', title: 'How to learn backend development (the complete guide)', text: 'Start with a language, then frameworks, databases, caching, queues, containers…' },
      { url: 'stackcareer.net › tools', title: 'The 50 tools every backend developer must know', text: 'Docker, Kafka, Redis, Kubernetes, Prometheus and 45 more.' },
    ] } });
  // the caret blinks in the empty box while "If you have ever searched" is said
  const tHow = T(A, 'how');
  key('search', 'caret', 0, 1); for (let t = .45; t < tHow; t += .45) { key('search', 'caret', t - .01, (Math.round(t / .45) % 2) ? 1 : 0); key('search', 'caret', t, (Math.round(t / .45) % 2) ? 0 : 1); }
  key('search', 'caret', tHow, 1);
  // the query, each word typed while it is said
  const QW = ['how', 'to', 'learn', 'backend', 'development'];
  let typed = 0; key('search', 'typed', 0, 0);
  QW.forEach((w, i) => { const a = T(A, w), b = i < QW.length - 1 ? T(A, QW[i + 1]) : a + .5; key('search', 'typed', a, typed); typed += w.length + (i < QW.length - 1 ? 1 : 0); key('search', 'typed', b - .02, typed); });
  const tYou = T(A, 'you', 1);
  key('search', 'caret', tYou - .01, 1); key('search', 'caret', tYou, 0);
  // the results, the first with the picture, on "you have probably seen"
  key('search', 'results', 0, 0); key('search', 'results', tYou, 0); key('search', 'results', tYou + 1.3, 3);
  // the roadmap is that picture: shrunk into the first result's room, then growing out of it onto the desk
  const TH = { x: SW / 2 - 60 - 170, z: 174 + 95.6 - SD / 2, sc: 340 / CW }, tThat = T(A, 'that'), tFull = T(A, 'this') + .2;
  // the search sheet goes once the roadmap covers it
  key('search', 'at.y', 0, 0); key('search', 'at.y', tFull + .05, 0); key('search', 'at.y', tFull + .1, -60);
  node({ id: 'chart', type: 'roadmap', about: 'A generic printed backend roadmap: twenty categories, printed lines, a typed count. First the search result\'s picture, then on the desk.', at: { x: TH.x, y: .6, z: TH.z, sc: .001 },
    params: { w: CW, d: CD, title: 'BACKEND DEVELOPER ROADMAP', sub: 'EVERY TOOL · EVERY CATEGORY · 2026 EDITION', cats: at, links } });
  key('chart', 'at.sc', 0, .001); key('chart', 'at.sc', tYou, .001); key('chart', 'at.sc', tYou + .35, TH.sc, 'eout'); key('chart', 'at.sc', tThat, TH.sc); key('chart', 'at.sc', tFull, 1, 'eio');
  key('chart', 'at.x', 0, TH.x); key('chart', 'at.x', tThat, TH.x); key('chart', 'at.x', tFull, 0, 'eio');
  key('chart', 'at.z', 0, TH.z); key('chart', 'at.z', tThat, TH.z); key('chart', 'at.z', tFull, 0, 'eio');
  // the count, typed on "Fifty": the tools rolled up to fifty, then the categories to twenty
  steps('chart', 'n', [[T(A, 'fifty') - .05, 50]], .8, 'eout');
  steps('chart', 'c', [[T(A, 'twenty') - .05, 20]], .6, 'eout');

  // ── the cards: none before "Fifty" (the chart lands bare); then all fifty flood in from the edges through "Fifty
  // logos. Twenty categories.", every named one down before "Spring" ──
  const NAMED = [['springboot', 'spring'], ['docker', 'docker'], ['kafka', 'kafka'], ['redis', 'redis'], ['kubernetes', 'kubernetes'], ['qdrant', 'vector'], ['prometheus', 'prometheus']];
  const late = cards.map(c => ({ c, o: r() })).sort((a, b) => a.o - b.o).map(x => x.c);
  const t0 = T(A, 'fifty') - .3, t1 = T(A, 'categories') + .1;
  const when = Array.from({ length: late.length }, (_, i) => t0 + i * (t1 - t0) / (late.length - 1));
  let order = 0;
  const y0 = 1.4, dy = .7;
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
  node({ id: 'login', type: 'toolcard', about: 'A small card half buried under the others: LOGIN PAGE, a pencil login form.', at: { x: 520, y: 1, z: 372, rot: deg(-4) }, params: { name: 'LOGIN PAGE', sketch: 'login' } });
  // it slides in first with the flood (from the bottom), so it is under every card that lands near it
  // (2026-11-19, the creator: "login page in the end … more focused, now it's just shown in a pile of logos") on
  // "allowed" it pulls itself out of the pile: up over every card (the top one lies at ~37 mm), three times its size,
  // straightened, while the camera closes in on it; ringed on "login"
  const tOut = T(A, 'allowed') - .1, tUp = T(A, 'build'), LG = { x: 470, z: 318 };
  key('login', 'at.z', 0, 372 + 1100); key('login', 'at.z', t0 - .15, 372 + 1100); key('login', 'at.z', t0 + .6, 372, 'eout'); key('login', 'at.z', tOut, 372); key('login', 'at.z', tUp, LG.z, 'eio');
  key('login', 'at.x', 0, 520); key('login', 'at.x', tOut, 520); key('login', 'at.x', tUp, LG.x, 'eio');
  key('login', 'at.y', 0, 1); key('login', 'at.y', tOut, 1); key('login', 'at.y', tOut + .25, 70, 'eout');
  key('login', 'at.sc', 0, 1); key('login', 'at.sc', tOut, 1); key('login', 'at.sc', tUp, 3, 'eio');
  key('login', 'at.rot', 0, deg(-4)); key('login', 'at.rot', tOut, deg(-4)); key('login', 'at.rot', tUp, deg(-1.5), 'eio');
  draw('login', 'ring', T(A, 'login') - .05, .5);

  // ── the camera: the whole chart, pushed to 135% and drifting toward the login card ──
  // first close on the search sheet, easing toward the first result's picture; pulling back as the roadmap grows out of
  // it; then the slow push
  node({ id: 'camera', type: 'camera', about: 'Straight down: close on the search, back as the roadmap grows out of the result, then a slow push from 100% to 135%.', params: { orbit: [0, 0, -228, 0, 90, 1650, 20] } });
  // the search box central while it is typed into (a slow push, never still); down to the results as they come
  key('camera', 'orbit', 0, [0, 0, -228, 0, 90, 1650, 20]); key('camera', 'orbit', tYou, [0, 0, -218, 0, 90, 1540, 20], 'eio');
  key('camera', 'orbit', tYou + 1.3, [50, 0, -20, 0, 90, 1960, 20], 'eio'); key('camera', 'orbit', tThat - .1, [100, 0, -25, 0, 90, 1840, 20], 'eio');
  key('camera', 'orbit', tFull + .15, [0, 0, 0, 0, 90, 3300, 20], 'eio'); key('camera', 'orbit', tOut, [48, 0, 32, 0, 90, 2560, 20], 'eio');
  // onto the login card as it comes up, still drifting in to the end
  key('camera', 'orbit', tUp + .3, [LG.x, 0, LG.z, 0, 90, 1500, 20], 'eio'); key('camera', 'orbit', L, [LG.x, 0, LG.z, 0, 90, 1380, 20]);
  const two = (X.scenes.some(sc => sc.id === 'you-dont') ? ` ${youDont(X, { LG })}` : '') + (X.scenes.some(sc => sc.id === 'vibelens') ? ` ${vibeLens(X)}` : '');
  return 'Scene 1 (scripts/ai-app/open.mjs): a paper search typed with the voice, the roadmap growing out of the first result, fifty real logos flooding in on "Fifty", named tools lifting, the count on "Fifty", a slow push, then the LOGIN PAGE card pulled out of the pile, three times its size, the camera onto it, ringed on "login".' + two;
}
