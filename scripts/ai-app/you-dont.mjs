// Scene 2, you-dont, on from scene 1 in the same take, built to the creator's four-frame picture of it (2026-11-19,
// "Problem First, Tool Second": put the failure on the desk first, then drop the tool on it). On "You don't." every
// tile is swept off the paper away from the LOGIN PAGE card (ink arrows pushing outward), which shrinks to the top
// middle; the open workspace: one pencil rectangle, and the pinned card USERS: 1 / LATENCY: 35 ms / ● HEALTHY. Then
// three failures written in marker, each underlined in red with a red dot: DATABASE MELTED, SITE FROZE, 3 AM SPIKE,
// a dotted square under each. Then the tools drop into the squares, sage REDIS, mustard KAFKA, slate KUBERNETES,
// logos and names cut into their tops, an arrow from each failure to its tool, and each dot turns sage; +47 MORE in
// marker under them. All of it leaves before the cut: a bare desk for scene 3.
// The creator's new lines for this scene ("Learning tools before you've felt the problem is backwards." / "… built to
// stop one exact thing from breaking.") are not voiced yet: the beats sit on "backwards" and "stop" when those words
// are spoken, and until then on the recorded lines' "beginners" and "every".
import { GLB } from './desk.mjs';
import { holdToFrame } from './desk.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function build(X, { LG }) {
  const { T, S1, node, key, draw } = X, A = 'you-dont', L = S1('you-dont');
  const Tw = (w, fb) => { try { return T(A, w); } catch { return fb; } };
  const tDont = T(A, "don't"), tBack = Tw('backwards', T(A, 'beginners')), tStop = Tw('stop', T(A, 'every'));
  const front = (x, y, z, d, p = 44) => [x, y, z, 0, p, d, 20], cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  const ink = (id, about, pts, t, dur, o = {}) => { node({ id, type: 'ink', about, at: { x: o.x ?? 0, y: 0, z: o.z ?? 0 }, params: { pts, w: o.w ?? 2.4, y: .4, ...(o.col && { col: o.col }), ...(o.dash && { dash: o.dash }), ...(o.head === 0 && { head: 0 }) } }); key(id, 'draw', 0, 0); key(id, 'draw', t, 0); key(id, 'draw', t + dur, 1, 'eio'); return id; };
  // a hand-drawn rectangle: dense points along each side, so the smoothed ink keeps its corners (a little wobble)
  const R0 = rng(5), rectPts = (w, d, n = 7) => { const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]], pts = []; for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) { const f = i / n, [a, b] = [c[s], c[s + 1]]; pts.push([+(a[0] + (b[0] - a[0]) * f + (i ? (R0() - .5) * 1.6 : 0)).toFixed(1), +(a[1] + (b[1] - a[1]) * f + (i ? (R0() - .5) * 1.6 : 0)).toFixed(1)]); } pts.push(c[4]); return pts; };
  const out = (id, ch, t0, t1, from = 1) => { key(id, ch, t0, from); key(id, ch, t1, 0, 'eio'); };

  // ── beat 1: the sweep (the creator's comment 23: "wiped out a bit later, when the camera has zoomed out, so we see
  // the effect like on the ref, ideally with motion blur … with the core rules of animation"). The camera pulls back
  // over the whole tangle first; then every tile winds up a little toward the card (anticipation) and is thrown off
  // away from it, accelerating, ghosts trailing behind it (the blocks' smear), nearest first; the arrows wipe ──
  const tS = +(tDont + .8).toFixed(3);
  const tiles = X.I.filter(n => n.id.startsWith('tile-'));
  for (const n of tiles) {
    const fx = n.at.x, fz = n.at.z, d = Math.hypot(fx - LG.x, fz - LG.z) || 1, ux = (fx - LG.x) / d, uz = (fz - LG.z) / d;
    const s = +(tS + d / 900 * .32).toFixed(3), back = 16;
    key(n.id, 'at.x', s, fx); key(n.id, 'at.x', s + .16, +(fx - ux * back).toFixed(1), 'eout'); key(n.id, 'at.x', s + .7, +(fx + ux * 2700).toFixed(1), 'ein');
    key(n.id, 'at.z', s, fz); key(n.id, 'at.z', s + .16, +(fz - uz * back).toFixed(1), 'eout'); key(n.id, 'at.z', s + .7, +(fz + uz * 2700).toFixed(1), 'ein');
    key(n.id, 'squash', s, 0); key(n.id, 'squash', s + .16, .1, 'eout'); key(n.id, 'squash', s + .3, -.06, 'eio'); key(n.id, 'squash', s + .5, 0);
    key(n.id, 'smear', 0, 0); key(n.id, 'smear', s + .2, 0); key(n.id, 'smear', s + .42, 1, 'ein');
    key(n.id, 'at.a', s + .71, 1); key(n.id, 'at.a', s + .72, 0);
  }
  for (const n of X.I.filter(n => n.type === 'ink' && /^(to|link)-/.test(n.id))) out(n.id, 'draw', tS - .1, tS + .2);
  for (const n of X.I.filter(n => n.id.startsWith('n-q'))) out(n.id, 'typed', tS - .1, tS + .1);
  // ink arrows pushing outward from the card while the tiles go (the picture's first frame)
  [[-1, -.55], [-1, .05], [-.8, .7], [1, -.55], [1, .1]].forEach(([ux, uz], i) => {
    const l = Math.hypot(ux, uz), a = [ux / l * 300, uz / l * 215], b = [ux / l * 560, uz / l * 420];
    // (the creator's comment 29: "animate arrows with the swipe, in parallel; now they appear too fast and too early")
    // all five drawn together over the tiles' flight, and wiped once the last tile has gone
    const id = ink(`sweep-${i}`, 'An ink arrow pushing outward from the card: the clutter swept away.', [a, [(a[0] + b[0]) / 2 + uz * 26, (a[1] + b[1]) / 2 - ux * 26], b], tS + .22, .68, { w: 3 });
    out(id, 'draw', tS + 1.02, tS + 1.3);
  });
  // the card stays, large, while the tiles go; then it shrinks to the top middle
  const CZ = -360, tM0 = +(tS + 1.15).toFixed(3), tM1 = +(tS + 2.0).toFixed(3);
  key('login', 'at.sc', tM0, 3); key('login', 'at.sc', tM1, 1.5, 'eio');
  key('login', 'at.y', tM0, 70); key('login', 'at.y', tM1, 1, 'eio');
  key('login', 'at.z', tM0, LG.z); key('login', 'at.z', tM1, CZ, 'eio');
  key('login', 'at.x', tDont, LG.x); key('login', 'at.rot', tDont, 0);
  // ── the camera: back over the whole tangle before the sweep, then down to the open sheet, a slow push to the cut ──
  cam(tDont, front(0, 60, 0, 1400, 66)); cam(tS - .05, front(0, 0, 60, 3000, 68), 'eio'); cam(tM0, front(0, 0, 50, 2900, 66)); cam(tM1 + .2, front(0, 0, -90, 1950, 44), 'eio'); cam(tStop - .2, front(0, 0, -70, 1880, 44));
  cam(tStop + .9, front(0, 0, 10, 2120, 44), 'eio'); cam(34.0, front(0, 0, 20, 2040, 44)); cam(L, front(0, 20, 30, 1900, 42), 'eio');

  // ── beat 2, the open workspace: one pencil rectangle on the clear paper; the pinned card ──
  const RZ = 130;
  const rect = ink('workspace', 'A pencil rectangle on the open paper: the workspace.', rectPts(760, 220, 10), tM1, .6, { z: RZ, w: 1.6, col: '#8b847a', head: 0 });
  const mid = ink('workspace-mid', 'A dashed pencil line down the rectangle\'s middle.', [[0, RZ - 105], [1, RZ], [0, RZ + 105]], tM1 + .4, .4, { w: 1.4, col: '#8b847a', head: 0, dash: [6, 8] });
  out(rect, 'draw', tBack + .4, tBack + .8); out(mid, 'draw', tBack + .2, tBack + .5);
  // (the creator's comment 26) the note falls flat onto the paper at the top right, its words already on it, and
  // settles; the pin comes down and sticks; the status drop falls and spreads like half-liquid clay
  const HX = 470, HZ = -300, tN = tM1, tL = +(tN + .42).toFixed(3);
  node({ id: 'hud2', type: 'hud', about: 'A paper note pinned on the desk: USERS 1, LATENCY 35 ms, STATUS a sage clay drop HEALTHY.', at: { x: HX, y: 320, z: HZ, rot: deg(-4), a: 0 }, params: { desk: 1, lines: ['users', 'latency', 'state'], w: 290, d: 160, px: 10.5 } });
  key('hud2', 'at.a', 0, 0); key('hud2', 'at.a', tN - .01, 0); key('hud2', 'at.a', tN, 1);
  key('hud2', 'at.y', 0, 320); key('hud2', 'at.y', tN, 320); key('hud2', 'at.y', tL, 0, 'ein'); key('hud2', 'at.y', tL + .1, 5, 'eout'); key('hud2', 'at.y', tL + .22, 0, 'ein');
  key('hud2', 'at.rz', 0, .07); key('hud2', 'at.rz', tN, .07); key('hud2', 'at.rz', tL, -.02, 'eio'); key('hud2', 'at.rz', tL + .25, 0, 'eio');
  key('hud2', 'at.rot', 0, deg(-11)); key('hud2', 'at.rot', tN, deg(-11)); key('hud2', 'at.rot', tL + .2, deg(-4), 'eout');
  key('hud2', 'rows', 0, 3); key('hud2', 'users', 0, 1); key('hud2', 'latency', 0, 35); key('hud2', 'state', 0, 0);
  key('hud2', 'pin', 0, 0); key('hud2', 'pin', tL + .2, 0); key('hud2', 'pin', tL + .42, 1, 'ein');
  key('hud2', 'drop', 0, 0); key('hud2', 'drop', tL + .6, 0); key('hud2', 'drop', tL + .85, 1, 'ein');
  key('hud2', 'flat', 0, 0); key('hud2', 'flat', tL + .84, 0); key('hud2', 'flat', tL + .93, 1.3, 'eout'); key('hud2', 'flat', tL + 1.06, .82, 'eio'); key('hud2', 'flat', tL + 1.2, 1.06, 'eio'); key('hud2', 'flat', tL + 1.34, 1, 'eio');
  key('hud2', 'at.z', 34.3, HZ); key('hud2', 'at.z', 34.7, HZ - 1200, 'ein'); key('hud2', 'at.a', L, 1); key('hud2', 'at.a', L + .01, 0);

  // ── beat 3: three failures, each underlined in red with a red dot, a dotted square under each ──
  const COLS = [-330, 0, 330], TZ = -110, SZ = 120;
  // (the creator: less saturated, as the picture; Redis in its brand's red, muted)
  const FAIL = [['DATABASE\nMELTED', 'redis', '#a27a72'], ['SITE FROZE', 'kafka', '#c3ab86'], ['3 AM SPIKE', 'kubernetes', '#8f98a3']];
  FAIL.forEach(([text, k, col], i) => {
    const x = COLS[i], t0 = +(tBack + i * .25).toFixed(3), tag = `fail-${k}`;
    node({ id: tag, type: 'note', about: `A failure written in marker and underlined in red: ${text.replace('\n', ' ')}.`, at: { x, y: 0, z: TZ }, params: { text, font: 'pen', px: 52, w: 330, under: '#c7432e', stand: 0 } });   // (the creator: on the paper; labels in the hand's capitals, as the DB MELTED picture)
    key(tag, 'typed', 0, 0); key(tag, 'typed', t0, 0); key(tag, 'typed', t0 + .4, 1);
    key(tag, 'under', 0, 0); key(tag, 'under', t0 + .35, 0); key(tag, 'under', t0 + 1.0, 1.045, 'eio'); key(tag, 'under', t0 + 1.14, .985, 'eio'); key(tag, 'under', t0 + 1.26, 1, 'eio');   // the ball rolls (a hair past the end and back), the line is its trail
    const sq = ink(`square-${k}`, 'A dotted square under the failure: where its tool will land.', rectPts(210, 180, 8), t0 + .5, .5, { x, z: SZ, w: 2.2, col: '#6f685f', head: 0, dash: [2.5, 8] });
    // ── beat 4: the tool drops into its square; an arrow from the failure to it; the dot turns sage ──
    const td = +(tStop + i * .25).toFixed(3), id = `tool-${k}`;
    node({ id, type: 'clay', about: `${k === 'redis' ? 'Redis' : k === 'kafka' ? 'Kafka' : 'Kubernetes'}: a clay block, its logo and name cut into its top, the tool built for that failure.`, at: { x, y: 600, z: SZ, a: 0 }, params: { model: GLB(`ai-tile-${k}`), base: 190, w: 180, color: col } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', td - .01, 0); key(id, 'at.a', td, 1);
    key(id, 'at.y', 0, 600); key(id, 'at.y', td, 600); key(id, 'at.y', td + .3, 0, 'ein'); key(id, 'at.y', td + .37, 6, 'eout'); key(id, 'at.y', td + .44, 0, 'ein');
    out(sq, 'draw', td + .3, td + .5);
    const ar = ink(`fail-arrow-${k}`, 'A short ink arrow from the failure down to its tool.', [[0, 0], [3, 28], [0, 52]], td + .35, .3, { x, z: TZ + (i === 0 ? 62 : 42), w: 2.6 });
    key(tag, 'ok', 0, 0); key(tag, 'ok', td + .4, 0); key(tag, 'ok', td + .7, 1, 'eio');
    // they all leave before the cut: the tool lifts away, the failure and its arrow wipe
    const tc = +(34.25 + i * .07).toFixed(3);
    key(id, 'at.y', tc, 0); key(id, 'at.y', tc + .4, 900, 'ein'); key(id, 'at.a', tc + .41, 1); key(id, 'at.a', tc + .42, 0);
    out(tag, 'typed', tc, tc + .25); out(tag, 'under', tc, tc + .2); out(ar, 'draw', tc, tc + .2);
  });
  // +47 MORE in marker under the row, short ink rays either side
  const tM = +(tStop + 1.2).toFixed(3);
  node({ id: 'more', type: 'note', about: '+47 MORE: the rest of the roadmap\'s tools, each built for its own failure.', at: { x: 0, y: 0, z: 360 }, params: { text: '+47 MORE', font: 'pen', px: 78, w: 520, stand: 0 } });   // (the creator: on the paper, not facing the camera)
  key('more', 'typed', 0, 0); key('more', 'typed', tM, 0); key('more', 'typed', tM + .5, 1); out('more', 'typed', 34.2, 34.45);
  [-1, 1].forEach(sd => [-.35, 0, .35].forEach((a, j) => {
    // short dashes fanning out beside the words, each its own stroke (never meeting in a point)
    const x0 = sd * 270, dz = (j - 1) * 26, id = ink(`ray-${sd > 0 ? 'r' : 'l'}${j}`, 'A short ink ray beside +47 MORE.', [[0, dz], [sd * 22, dz * 1.35], [sd * 44, dz * 1.7]], tM + .3 + j * .05, .2, { x: x0, z: 345, w: 2.2, head: 0 });
    out(id, 'draw', 34.2, 34.4);
  }));
  // the card leaves upward last: a bare desk at the cut
  key('login', 'at.z', 34.4, CZ); key('login', 'at.z', 34.72, -1600, 'ein');
  key('login', 'at.a', 0, 1); key('login', 'at.a', 34.73, 1); key('login', 'at.a', 34.74, 0);
  return 'Scene 2 (scripts/ai-app/you-dont.mjs, the creator\'s four-frame picture): the tiles swept off away from LOGIN PAGE, the open workspace and USERS: 1 / 35 ms / HEALTHY, DATABASE MELTED / SITE FROZE / 3 AM SPIKE underlined in red with red dots over dotted squares, then Redis, Kafka and Kubernetes clay blocks dropped in, each dot turning sage, +47 MORE; all cleared before the cut.';
}
