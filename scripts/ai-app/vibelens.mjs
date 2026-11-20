// Scene 3, vibelens, on from scene 2 in the same take, built to the creator's four pictures of it (2026-11-20; plan
// docs/ai-app-million-users/style-rules.md §0 checked throughout: words on the paper, drawn strokes, soft shadows,
// eased motion, no headings, nothing early). Seen from the front (yaw 0); one sheet of paper, three places on it.
//  · "instead of memorizing a list of definitions": a typed DEFINITIONS sheet slides in at the left.
//  · "build a tiny weekend project … VibeLens": an arrow from the sheet to the right, where the phone slides in and
//    its screen fills; "A tiny weekend project…" by hand; the status note falls and is pinned (USERS 1, IDLE).
//  · "watch it go viral, from ten users": the sheet is swept off; the camera moves right; three hand-drawn graphs
//    (API, Postgres, Storage) rise; a dashed arrow to a handful of tiny figures; "From 10 users…" (USERS 10).
//  · "to one million": the handful becomes a sea, teal request beads run along dashed arrows into it; "…to one
//    million", "A massive scaling challenge!" under a marker swatch (USERS counts to 1,000,000, OVERLOADED).
//  · "Every time the app is about to die": the camera moves back left; the pieces still to come as faint dashed
//    outlines (API Server, PostgreSQL); APP DIES / SERVER CRASHES (CRASHING).
//  · "we unlock the exact backend tool built to save it": an arrow to the padlocked BACKEND TOOL square, which opens;
//    "Every time it breaks, we unlock the tool to save it!".
//  · "Let's launch": "Stage 1: Weekend Launch", LIVE on the phone, the camera closes on it (scene 4 starts there).
import { stand, holdToDesk } from './desk.mjs';

const deg = d => d * Math.PI / 180;
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** the status note's words, shared with the launch take's carry (it starts on this scene's last frame) */
export const STATUS3 = { desk: 1, lines: ['users', 'state'], states: [['IDLE'], ['GROWING'], ['OVERLOADED', '#f0a650'], ['CRASHING', '#e0775f'], ['LAUNCHING']], w: 310, d: 112, px: 10.5 };
export const NOTE_AT = { sx: .74, sy: .7 };

export function build(X) {
  const { T, S1, node, key } = X, A = 'vibelens', L = S1(A), r = rng(303), tEvery0 = T(A, 'every');
  const front = (x, y, z, d, p = 48) => [x, y, z, 0, p, d, 20], cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  const t = (w, n = 0) => T(A, w, n);
  const out = (id, ch, t0, t1, from = 1) => { key(id, ch, t0, from); key(id, ch, t1, 0, 'eio'); };
  const ink = (id, about, pts, t0, dur, o = {}) => { node({ id, type: 'ink', about, at: { x: o.x ?? 0, y: 0, z: o.z ?? 0 }, params: { pts: pts.map(q => q.map(v => +v.toFixed(1))), w: o.w ?? 3, ...(o.col && { col: o.col }), ...(o.dash && { dash: o.dash }), ...(o.head === 0 && { head: 0 }) } }); key(id, 'draw', 0, 0); key(id, 'draw', t0, 0); key(id, 'draw', t0 + dur, 1, 'eio'); return id; };
  const note = (id, about, text, x, z, t0, o = {}) => { node({ id, type: 'note', about, at: { x, y: 0, z, rot: o.rot ?? 0 }, params: { text, font: 'pen', px: o.px ?? 40, w: o.w ?? 420, stand: 0, ...(o.col && { col: o.col }), ...(o.hl && { hl: o.hl }), ...(o.under && { under: o.under }) } }); key(id, 'typed', 0, 0); key(id, 'typed', t0, 0); key(id, 'typed', t0 + (o.dur ?? Math.min(1.1, .05 * text.length + .25)), 1); return id; };
  const R0 = rng(7), rectPts = (w, d, n = 8) => { const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]], pts = []; for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) { const f = i / n, [a, b] = [c[s], c[s + 1]]; pts.push([a[0] + (b[0] - a[0]) * f + (i ? (R0() - .5) * 1.4 : 0), a[1] + (b[1] - a[1]) * f + (i ? (R0() - .5) * 1.4 : 0)]); } pts.push(c[4]); return pts; };

  // ── the camera: the sheet; the sheet and the phone; right over the graphs and the crowd, wider for the million;
  // back left for the crash and the tool; at the end onto the phone, where the launch take begins ──
  cam(35.2, front(-300, 0, 40, 1750, 52), 'eout'); cam(37.6, front(-280, 0, 40, 1700, 52));
  cam(39.0, front(-150, 40, 50, 1950, 48), 'eio'); cam(42.7, front(-140, 40, 50, 1880, 48));
  cam(43.9, front(560, 0, 40, 2000, 50), 'eio'); cam(45.6, front(600, 0, 40, 1950, 50));
  cam(46.3, front(560, 0, 70, 2500, 52), 'eio'); cam(47.15, front(560, 0, 70, 2440, 52));
  cam(48.0, front(-650, 0, 40, 2000, 48), 'eio'); cam(52.4, front(-640, 0, 40, 1920, 48));
  cam(L, [0, 150, 40, 0, 28, 1500, 20], 'eio');

  // ── beat 1: the DEFINITIONS sheet slides in at the left, typed as the voice says it ──
  const SX = -470, SZ = 40;
  node({ id: 'sheet', type: 'sheet', about: 'A typed sheet headed DEFINITIONS: the list you would memorise.', at: { x: -1700, y: 0, z: SZ, rot: deg(5), a: 0 },
    params: { title: 'DEFINITIONS', w: 380, d: 480, lines: ['API: an interface between two programs', 'CACHE: a store of answers kept close', 'QUEUE: a line of jobs waiting their turn', 'CONTAINER: a package of code and all it needs'] } });
  key('sheet', 'at.a', 0, 0); key('sheet', 'at.a', 34.84, 0); key('sheet', 'at.a', 34.85, 1);
  key('sheet', 'at.x', 0, -1700); key('sheet', 'at.x', 34.85, -1700); key('sheet', 'at.x', 35.55, SX + 12, 'eout'); key('sheet', 'at.x', 35.75, SX, 'eio');
  key('sheet', 'at.rot', 34.85, deg(-4)); key('sheet', 'at.rot', 35.75, deg(5), 'eout');
  key('sheet', 'typed', 0, 0); key('sheet', 'typed', t('definitions') - .1, 0); key('sheet', 'typed', 37.6, 1);
  // swept off to the left on "And watch": wind-up, then thrown
  key('sheet', 'at.x', 42.85, SX); key('sheet', 'at.x', 43.0, SX + 18, 'eout'); key('sheet', 'at.x', 43.5, -2000, 'ein'); key('sheet', 'at.a', 43.51, 1); key('sheet', 'at.a', 43.52, 0);

  // ── beat 2: the arrow, the phone, the note, the screen ──
  const tb = t('build');
  const toPhone = ink('to-phone', 'An arrow from the definitions to the phone: build instead.', [[-270, 40], [-200, -10], [-130, 10], [-95, 45]], tb - .05, .55, { w: 3.4 });
  out(toPhone, 'draw', 42.85, 43.2);
  const lean = deg(68), py = +(Math.sin(lean) * 180 + 1).toFixed(1), st = stand(0, lean);
  node({ id: 'phone', type: 'phone', about: 'The phone running VibeLens: black outline, white screen, the photo, the filter chips.', at: { x: 900, y: py, z: 0, ...st, a: 0 }, params: { photo: 'vibelens-selfie', w: 180, h: 360 } });
  key('phone', 'at.a', 0, 0); key('phone', 'at.a', tb + .19, 0); key('phone', 'at.a', tb + .2, 1);
  key('phone', 'at.x', 0, 900); key('phone', 'at.x', tb + .2, 900); key('phone', 'at.x', tb + .75, -14, 'eout'); key('phone', 'at.x', tb + 1.0, 0, 'eio');   // slides in, overshoots a hair, settles
  const ph = (ch, t0, v, d = .3) => { key('phone', ch, t0, 0); key('phone', ch, t0 + d, v, 'eout'); };
  key('phone', 'photo', 0, 0); ph('photo', t('photo'), 1);
  key('phone', 'chips', 0, 0); key('phone', 'chips', t('filter'), 0); key('phone', 'chips', t('filter') + .6, 3);
  key('phone', 'app', 0, 0); ph('app', t('vibelens'), 1, .4);
  key('phone', 'pick', 0, 0); key('phone', 'tap', 0, 0);
  let was = 0; for (const [tt, k] of [[41.5, 3], [t('watch'), 2], [44.3, 1]]) { key('phone', 'pick', tt - .01, was); key('phone', 'pick', tt, k); was = k; key('phone', 'tap', tt - .01, 1); key('phone', 'tap', tt, 0); key('phone', 'tap', tt + .4, 1); }
  key('phone', 'launch', 0, 0); key('phone', 'launch', t("let's"), 0); key('phone', 'launch', t('launch'), 1);
  const tiny = note('n-tiny', 'A tiny weekend project, by hand, an arrow to the phone.', 'A tiny weekend\nproject...', 250, 260, t('weekend') - .05, { px: 38, w: 380 });
  const tinyA = ink('a-tiny', 'An arrow from the note to the phone.', [[170, 225], [130, 190], [112, 140]], t('weekend') + .5, .35);
  out(tiny, 'typed', 42.85, 43.15); out(tinyA, 'draw', 42.85, 43.1);
  // the status note: falls flat at the top right, its words on it, pinned; held to that place on the paper
  const tN = +(t('project') + .1).toFixed(2), tL = +(tN + .42).toFixed(2);
  node({ id: 'hud3', type: 'hud', about: 'A paper note pinned on the desk: USERS and STATUS (IDLE, GROWING, OVERLOADED, CRASHING, LAUNCHING).', at: { x: 0, y: 320, z: 0, a: 0 }, params: STATUS3 });
  holdToDesk(X, 'hud3', tN, L, NOTE_AT);
  key('hud3', 'at.a', 0, 0); key('hud3', 'at.a', tN - .01, 0); key('hud3', 'at.a', tN, 1);
  key('hud3', 'at.y', 0, 320); key('hud3', 'at.y', tN, 320); key('hud3', 'at.y', tL, 0, 'ein'); key('hud3', 'at.y', tL + .1, 5, 'eout'); key('hud3', 'at.y', tL + .22, 0, 'ein');
  key('hud3', 'at.rz', 0, .07); key('hud3', 'at.rz', tN, .07); key('hud3', 'at.rz', tL, -.02, 'eio'); key('hud3', 'at.rz', tL + .25, 0, 'eio');
  key('hud3', 'pin', 0, 0); key('hud3', 'pin', tL + .2, 0); key('hud3', 'pin', tL + .42, 1, 'ein');
  key('hud3', 'rows', 0, 2);
  key('hud3', 'users', 0, 1); key('hud3', 'users', t('ten'), 1); key('hud3', 'users', t('ten') + .35, 10, 'eout');
  key('hud3', 'users', t('million') - .3, 10); key('hud3', 'users', t('million') + .7, 1000000, 'ein');
  key('hud3', 'users', 47.3, 1000000); key('hud3', 'users', 47.7, 10, 'eio');
  // STATUS steps: IDLE → GROWING on "viral" → OVERLOADED with the million → CRASHING on "die" → LAUNCHING on "launch"
  key('hud3', 'state', 0, 0);
  for (const [tt, from, to] of [[t('viral'), 0, 1], [t('million') + .3, 1, 2], [t('die'), 2, 3], [t('launch'), 3, 4]]) { key('hud3', 'state', tt - .01, from); key('hud3', 'state', tt, to); }

  // ── beat 3: three graphs rise; a handful of figures; "From 10 users…" ──
  const tv = t('viral'), tTen = t('ten'), tMil = t('million');
  const GX = 380, graphs = [['API', -250, [[0, 0], [.12, .1], [.22, .06], [.34, .22], [.45, .18], [.58, .38], [.7, .34], [.84, .62], [1, .82]]], ['Postgres', -50, [[0, 0], [.15, .12], [.3, .2], [.42, .16], [.55, .36], [.68, .44], [.8, .4], [1, .74]]], ['Storage', 150, [[0, 0], [.18, .02], [.2, .22], [.4, .24], [.42, .44], [.62, .46], [.64, .66], [.84, .68], [.86, .86], [1, .88]]]];
  const gIds = [];
  graphs.forEach(([label, gz, data], i) => {
    const t0 = +(tv + .1 + i * .28).toFixed(2), W = 210, H = 120, x0 = GX - W / 2, z0 = gz + H / 2;
    gIds.push(ink(`g-${i}-y`, `${label}'s graph: its upright axis.`, [[x0, z0 + 4], [x0 - 1, z0 - H / 2], [x0, z0 - H - 6]], t0, .3, { w: 2.6 }));
    gIds.push(ink(`g-${i}-x`, `${label}'s graph: its level axis.`, [[x0 - 4, z0], [x0 + W / 2, z0 + 1], [x0 + W + 8, z0]], t0 + .05, .3, { w: 2.6 }));
    gIds.push(ink(`g-${i}-line`, `${label}'s graph: a line rising, the load as users come.`, data.map(([u, v]) => [x0 + 6 + u * (W - 14), z0 - 4 - v * (H - 10)]), t0 + .3, .9, { w: 3, head: 0 }));
    gIds.push(note(`g-${i}-name`, `${label}, the graph's name.`, label, GX - 10, gz - 4 - H * .62, t0, { px: 36, w: 260 }));
  });
  node({ id: 'crowd', type: 'crowd', about: 'A crowd drawn by hand: ten small figures, then a million (a sea of them).', at: { x: 870, y: 0, z: 10 }, params: { max: 900, r: 320, size: 13, seed: 4 } });
  key('crowd', 'n', 0, 0); key('crowd', 'n', tTen - .05, 0); key('crowd', 'n', tTen + .5, 10 / 900, 'eout');
  key('crowd', 'n', tMil - .05, 10 / 900); key('crowd', 'n', tMil + 1.0, 1, 'ein');
  const toCrowd = ink('a-crowd', 'A dashed arrow from the graphs to the users.', [[520, -60], [620, -140], [740, -60], [800, 0]], tTen - .3, .5, { dash: [9, 7], w: 2.8 });
  const ten = note('n-ten', 'From 10 users, by hand.', 'From 10 users...', 700, 240, tTen + .1, { px: 40, w: 420 });
  // the graphs go as the million comes (they were the ten's): faded together
  for (const id of gIds) { const ch = id.endsWith('-name') ? 'typed' : 'draw'; out(id, ch, tMil - .25, tMil + .2); }
  out(toCrowd, 'draw', tMil - .25, tMil + .1); out(ten, 'typed', tMil - .2, tMil + .1);

  const tClr = 47.2;   // the million's pieces go once it has been seen, as the camera turns back
  // ── beat 4: the million: request beads run along dashed arrows from the phone into the crowd ──
  const paths = [[[110, -140], [260, -230], [420, -150], [560, -120]], [[120, -40], [300, -80], [460, -20], [560, -20]], [[120, 60], [290, 90], [440, 40], [565, 70]], [[110, 150], [270, 230], [430, 200], [560, 160]]];
  paths.forEach((pts, i) => { const id = ink(`a-req-${i}`, 'A dashed arrow: requests running from the app to the users.', pts, tMil + .02 + i * .07, .5, { dash: [10, 7], w: 2.8, ...(i % 2 ? {} : { col: '#4f8f9a' }) }); out(id, 'draw', tClr, tClr + .3); });
  const along = (pts, u) => { const n = pts.length - 1, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(n, k + 2)]; return [0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f)); };
  for (let b = 0; b < 10; b++) {
    const id = `bead-${b}`, pts = paths[b % 4], tStart = +(tMil + .25 + b * .09).toFixed(2), dur = .85 + r() * .25;
    node({ id, type: 'bead', about: 'A teal bead: one request from a user.', at: { x: pts[0][0], y: 0, z: pts[0][1], a: 0 }, params: { r: 9 } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', tStart - .01, 0); key(id, 'at.a', tStart, 1);
    for (let k = 0; k <= 10; k++) { const u = k / 10, e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, [x, z] = along(pts, e), tt = +(tStart + u * dur).toFixed(3); key(id, 'at.x', tt, +x.toFixed(1)); key(id, 'at.z', tt, +z.toFixed(1)); }
    key(id, 'at.a', +(tStart + dur).toFixed(3), 1); key(id, 'at.a', +(tStart + dur + .01).toFixed(3), 0);   // into the crowd
  }
  const mil = note('n-mil', '…to one million, by hand.', '...to one million', 930, 410, tMil + .25, { px: 40, w: 420 });
  const milA = ink('a-mil', 'An arrow from the note up to the crowd.', [[930, 380], [945, 345], [935, 300]], tMil + .45, .3);
  const big = note('n-big', 'A massive scaling challenge, under a marker swatch.', 'A massive scaling challenge!', 420, 360, tMil + .55, { px: 40, w: 560, hl: '#f2d36b' });
  // they go, the crowd too, as the camera turns back for the crash
  out(mil, 'typed', tClr, tClr + .25); out(milA, 'draw', tClr, tClr + .25); out(big, 'typed', tClr, tClr + .3);
  key('crowd', 'n', tClr, 1); key('crowd', 'n', tClr + .5, 0, 'ein');

  // ── beat 5: the pieces still to come, faint; the crash ──
  const tEvery = t('every'), tDie = t('die'), tUn = t('unlock');
  for (const [id, label, x, z] of [['ghost-api', 'API Server', -900, 240], ['ghost-pg', 'PostgreSQL', -520, -280]]) {
    ink(`${id}-box`, `A faint dashed outline: where the ${label} will go.`, rectPts(200, 140), 47.8, .6, { x, z, w: 1.8, col: '#b8b0a4', head: 0, dash: [7, 6] });
    note(`${id}-name`, `${label}, faint, in its outline.`, label, x - 30, z - 48, 48.0, { px: 22, w: 200, col: 'rgba(140,132,122,.75)' });
  }
  node({ id: 'crash', type: 'mark', about: 'A terracotta starburst: APP DIES, SERVER CRASHES.', at: { x: -870, y: 0, z: -30 }, params: { kind: 'burst', size: 250, col: '#b9634b', text: 'APP DIES\nSERVER\nCRASHES' } });
  key('crash', 'k', 0, 0); key('crash', 'k', tDie - .1, 0); key('crash', 'k', tDie + .25, 1, 'eout');
  // ── beat 6: an arrow to the padlocked BACKEND TOOL square, which opens; the note ──
  node({ id: 'slot', type: 'plot', about: 'A dashed square with a padlock, BACKEND TOOL in it: the tool built to save the app.', at: { x: -520, y: 0, z: 100 }, params: { w: 230, d: 210, label: 'BACKEND TOOL', centred: 1 } });
  key('slot', 'draw', 0, 0); key('slot', 'draw', tDie + .2, 0); key('slot', 'draw', tDie + .7, 1, 'eio');
  key('slot', 'open', 0, 0); key('slot', 'open', tUn + .2, 0); key('slot', 'open', tUn + .55, 1, 'eout');
  key('slot', 'done', 0, 0);
  key('slot', 'label', 0, 0); key('slot', 'label', t('backend') - .05, 0); key('slot', 'label', t('tool') + .25, 1);
  ink('a-unlock', 'An arrow from the crash to the tool: the crash unlocks it.', [[-745, -70], [-665, -70], [-620, -10], [-640, 20]], tUn - .1, .45, { w: 3.2 });
  note('n-every', 'Every time it breaks, we unlock the tool to save it, by hand.', 'Every time it breaks, we\nunlock the tool to save it!', -860, 360, t('exact'), { px: 36, w: 560, dur: 1.3 });
  ink('a-every', 'An arrow from the note up to the tool.', [[-640, 335], [-600, 290], [-560, 240]], t('save') - .1, .35);
  // ── beat 7: Stage 1, the launch ──
  note('n-stage', 'Stage 1: Weekend Launch, by hand, underlined.', 'Stage 1:\nWeekend Launch', -880, -320, t("let's") - .25, { px: 40, w: 420, under: '#b9634b' });
  key('n-stage', 'under', 0, 0); key('n-stage', 'under', t('launch'), 0); key('n-stage', 'under', t('launch') + .45, 1, 'eio');
  // all of it goes as the camera closes on the phone: the launch take begins on the phone and the note
  const o0 = 53.05, o1 = 53.45;
  for (const id of ['ghost-api-box', 'ghost-pg-box', 'a-unlock', 'a-every']) out(id, 'draw', o0, o1);
  for (const id of ['ghost-api-name', 'ghost-pg-name', 'n-every', 'n-stage']) out(id, 'typed', o0, o1);
  key('n-stage', 'under', o0, 1); key('n-stage', 'under', o1, 0, 'eio');
  key('crash', 'k', o0, 1); key('crash', 'k', o1, 0, 'eio');
  for (const ch of ['draw', 'open', 'label']) { key('slot', ch, o0, 1); key('slot', ch, o1, 0, 'eio'); }
  return 'Scene 3 (scripts/ai-app/vibelens.mjs, the creator\'s four pictures): DEFINITIONS, an arrow to the phone, "A tiny weekend project…", the status note pinned; graphs rising and "From 10 users…" to a sea of figures with request beads, "A massive scaling challenge!"; the crash, the faint pieces to come, the BACKEND TOOL unlocked, "Every time it breaks…", "Stage 1: Weekend Launch".';
}
