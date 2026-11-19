// Scene 2, you-dont, on from scene 1 in the same take (docs/ai-app-million-users/plans/02-you-dont.md, v4: v3 after
// review 3, four Sonnet reviewers and the merge). "You don't.": the LOGIN PAGE card's ring wipes and it stays face up
// while every other card flips blank in a wave; the camera rises over the whole chart; the chart is thrown off; the
// login card lies alone at the desk's middle, the camera closing in. Three blank cards slide into a row, flip to Redis,
// Kafka, Kubernetes on "tools" and grow calmly on "roadmaps". Counted by their outages on "every single one" (a tag and
// an arrow into each, "+47 MORE" under them), healed with an ink stitch on "scar". All leave before the cut: a bare desk.
// No cube, no HUD here (2026-11-19, the creator: "this empty cube has 0 value for the viewer"): they arrive where the
// voice names them.
import { TOOLS, LOGO } from './kit.mjs';
import { clayParams, GLB, holdToFrame } from './desk.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);

export function build(X, { LG }) {
  const { T, S1, node, key, valueAt } = X, A = 'you-dont', L = S1('you-dont');
  const tDont = T(A, "don't");
  // the desk view (the style frames' three-quarter): u to the frame's right, v toward the camera
  const YAW = -30, yr = YAW * Math.PI / 180, R = [Math.cos(yr), 0, -Math.sin(yr)], G = [Math.sin(yr), 0, Math.cos(yr)];
  const W = (u, v) => [+(u * R[0] + v * G[0]).toFixed(1), 0, +(u * R[2] + v * G[2]).toFixed(1)];

  // ── beat 1: the login card's ring wipes, it shrinks to 1.6× and is held above the tangle; every tile flips blank in a
  // wave out from it, the arrows and notes wipe ──
  const tiles = X.I.filter(n => n.id.startsWith('tile-'));
  for (const n of tiles) {
    const fx = n.at.x, fz = n.at.z, s = +(22.6 + .045 * Math.hypot(fx - LG.x, fz - LG.z) / 100).toFixed(3);
    key(n.id, 'at.rx', 0, 0); key(n.id, 'at.rx', s, 0); key(n.id, 'at.rx', s + .3, deg(180), 'eio');
    key(n.id, 'at.y', s, 0); key(n.id, 'at.y', s + .15, 60, 'eout'); key(n.id, 'at.y', s + .3, 34, 'ein');
    // ── beat 2: thrown off to the left, hidden once out of frame ──
    key(n.id, 'at.x', 23.55, fx); key(n.id, 'at.x', 24.15, fx - 3600, 'ein');
    key(n.id, 'at.a', 24.2, 1); key(n.id, 'at.a', 24.21, 0);
  }
  for (const n of X.I.filter(n => n.type === 'ink' && /^(to|link)-/.test(n.id))) { key(n.id, 'draw', 22.75, 1); key(n.id, 'draw', 23.2, 0, 'eio'); }
  for (const n of X.I.filter(n => n.id.startsWith('n-q'))) { key(n.id, 'typed', 22.7, 1); key(n.id, 'typed', 23.1, 0); }
  // the ring wiped (red means a fault from here on); 3× → 1.6×; held at 150 mm while the wave passes, then lowered
  key('login', 'ring', tDont, 1); key('login', 'ring', tDont + .31, 0, 'eio');
  key('login', 'at.sc', tDont, 3); key('login', 'at.sc', 23.1, 1.6, 'eout');
  key('login', 'at.y', tDont, 70); key('login', 'at.y', tDont + .2, 150, 'eout'); key('login', 'at.y', 22.95, 150); key('login', 'at.y', 23.3, 60, 'eio');
  // ── from beat 2 on, the creator's target frame (docs/ai-app-million-users/targets/02-you-dont.png): one row seen from
  // the front, the LOGIN PAGE card at its left, three puffy clay tiles (Redis, Kafka, Kubernetes) with their names under
  // them and their outages written above with arrows down, stitched scars on "scar", a dotted line and "+47 MORE" under
  // the row; the title YOU DON'T top left, the pinned card USERS: ? | / STATUS: YOU DON'T top right. World places (x
  // right, z toward the camera, mm) for a camera straight on (yaw 0).
  const ROWZ = 0, CX = -60, front = (x, y, z, d, p = 28) => [x, y, z, 0, p, d, 20];
  // the card glides to the middle and lies flat as the chart goes; on "none" it steps to the row's left end
  key('login', 'at.x', 23.7, LG.x); key('login', 'at.x', 24.2, 0, 'eio');
  key('login', 'at.z', 23.7, LG.z); key('login', 'at.z', 24.2, ROWZ, 'eio');
  key('login', 'at.y', 23.7, 60); key('login', 'at.y', 24.2, 1, 'eio');
  key('login', 'at.rot', 23.7, deg(-1.5)); key('login', 'at.rot', 24.2, 0, 'eio');
  const tNone = T(A, 'none') + .08;
  key('login', 'at.x', tNone, 0); key('login', 'at.x', tNone + .7, -470, 'eio');
  // ── the camera: up over the whole chart, then down to the front view of the row, a slow push, still moving at the cut ──
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  cam(22.55, front(0, 60, 0, 1400, 56)); cam(23.4, front(0, 0, 0, 2500, 50), 'eio');
  cam(24.4, front(0, 30, 20, 1250, 44), 'eout'); cam(26.7, front(0, 30, 20, 1150, 44), 'eio');
  cam(28.0, front(-50, 40, 0, 1900, 40), 'eio'); cam(34.0, front(-50, 40, 0, 1800, 40));
  cam(L, front(-50, 40, 0, 1700, 40));
  // ── the title and the pinned card, held to the frame from beat 3 ──
  node({ id: 'title2', type: 'note', about: 'The title, typewriter caps, top left: YOU DON\'T.', at: { a: 0 }, params: { text: 'YOU DON\'T', face: 'code', px: 44, scale: 1, stand: 0, w: 420, d: 64, align: 'left' } });
  key('title2', 'typed', 0, 0); key('title2', 'typed', 24.3, 0); key('title2', 'typed', 24.8, 1); key('title2', 'typed', 34.3, 1); key('title2', 'typed', 34.6, 0);
  holdToFrame(X, 'title2', 24.3, L, { wf: .2, w: 420, aspect: 64 / 420, mx: .025, my: .05, left: true });
  node({ id: 'hud2', type: 'hud', about: 'The pinned card: USERS: ? | / STATUS: YOU DON\'T.', at: { a: 0 }, params: { texts: ['USERS: ? |', 'STATUS: YOU DON\'T'], w: 400, d: 100, px: 24 } });
  key('hud2', 'rows', 0, 2);
  for (const id of ['hud2', 'title2']) { key(id, 'at.a', L, 1); key(id, 'at.a', L + .01, 0); }
  holdToFrame(X, 'hud2', 24.3, L, { wf: .21, w: 432, aspect: 132 / 432, mx: .02, my: .03 });
  // ── beat 4: three puffy tiles drop into the row on "tools", their names under them, the dotted line ──
  const ROW = [['redis', -220, 'DB MELTED'], ['kafka', 60, 'SITE FROZE'], ['kubernetes', 340, 'SERVER DIED\nAT 3 AM']];
  const tTools = T(A, 'tools'), COUNT = [T(A, 'every'), T(A, 'single'), T(A, 'one')], tScar = T(A, 'scar');
  node({ id: 'rowline', type: 'dashline', about: 'A dotted ink line under the row.', at: { x: -560, y: 0, z: 205 }, params: { len: 1000, w: 3, dash: [2, 11] } });
  key('rowline', 'draw', 0, 0); key('rowline', 'draw', tTools, 0); key('rowline', 'draw', tTools + .9, 1, 'eio'); key('rowline', 'draw', 34.3, 1); key('rowline', 'draw', 34.6, 0);
  ROW.forEach(([k, x, outage], i) => {
    const t = TOOLS.find(q => q.key === k), id = `row-${k}`, tf = +(tTools - .1 + i * .15).toFixed(3);
    node({ id, type: 'clay', about: `${t.name}'s tile: a square puffy clay pillow, no logo.`, at: { x, y: 500, z: ROWZ, a: 0 }, params: { model: GLB(`ai-pillow-${k}`), base: 150, w: 150, color: '#c9b9a0' } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', tf - .01, 0); key(id, 'at.a', tf, 1);
    key(id, 'at.y', 0, 500); key(id, 'at.y', tf, 500); key(id, 'at.y', tf + .3, 0, 'ein'); key(id, 'at.y', tf + .38, 8, 'eout'); key(id, 'at.y', tf + .46, 0, 'ein');
    const nm = `name-${k}`;
    node({ id: nm, type: 'note', about: `${t.name}'s name under its tile.`, at: { x, y: 0, z: ROWZ + 135 }, params: { text: t.name.toUpperCase(), font: 'inter', px: 28 } });
    key(nm, 'typed', 0, 0); key(nm, 'typed', tf + .2, 0); key(nm, 'typed', tf + .6, 1); key(nm, 'typed', 34.3, 1); key(nm, 'typed', 34.6, 0);
    // ── beat 5: its outage above it with an arrow down, on "every" / "single" / "one"; two stitched scars on "scar" ──
    const tg = `tag-${k}`, tt = COUNT[i];
    node({ id: tg, type: 'note', about: `The outage ${t.name} answers: ${outage.replace('\n', ' ')}.`, at: { x, y: 95, z: ROWZ - 90 }, params: { text: outage, font: 'pen', px: 34, arrow: 60 } });
    key(tg, 'typed', 0, 0); key(tg, 'typed', tt, 0); key(tg, 'typed', tt + .4, 1); key(tg, 'typed', 34.3, 1); key(tg, 'typed', 34.6, 0);
    const ts = +(tScar + i * .15).toFixed(3);
    for (const [j, dx, dz, r] of [[0, 30, -30, .5], [1, -38, 32, .3]]) {
      const sid = `stitch-${k}-${j}`;
      node({ id: sid, type: 'mark', about: `A stitched scar on ${t.name}'s tile.`, at: { x: x + dx, y: 77, z: ROWZ + dz, rot: r }, params: { kind: 'stitch', size: 62 } });
      key(sid, 'k', 0, 0); key(sid, 'k', ts + j * .12, 0); key(sid, 'k', ts + j * .12 + .4, 1, 'eio'); key(sid, 'k', 34.3, 1); key(sid, 'k', 34.6, 0);
    }
    // they leave before the cut, thrown off to the right as the chart was, the last one first, their scars with them
    const tc = +(34.3 + (2 - i) * .08).toFixed(3);
    key(id, 'at.x', 0, x); key(id, 'at.x', tc, x); key(id, 'at.x', tc + .35, x + 1800, 'ein');
    for (const [j, dx] of [[0, 30], [1, -38]]) { const sid = `stitch-${k}-${j}`; key(sid, 'at.x', 0, x + dx); key(sid, 'at.x', tc, x + dx); key(sid, 'at.x', tc + .35, x + dx + 1800, 'ein'); }
  });
  // "+47 MORE" under the middle on "one"
  const tOne = COUNT[2];
  node({ id: 'more', type: 'note', about: '+47 MORE: the rest of the roadmap\'s tools.', at: { x: 60, y: 0, z: 280 }, params: { text: '+47 MORE', font: 'inter', px: 34 } });
  key('more', 'typed', 0, 0); key('more', 'typed', tOne + .1, 0); key('more', 'typed', tOne + .6, 1); key('more', 'typed', 34.1, 1); key('more', 'typed', 34.4, 0);
  // the login card leaves too, lifted away: a bare desk at the cut
  key('login', 'at.x', 34.42, -470); key('login', 'at.x', 34.75, 1500, 'ein');
  key('login', 'at.a', 0, 1); key('login', 'at.a', 34.76, 1); key('login', 'at.a', 34.77, 0);
  return 'Scene 2 (scripts/ai-app/you-dont.mjs, the creator\'s target frame): the ring wiped, every card but LOGIN PAGE flips blank, the chart thrown off; YOU DON\'T and the pinned card; a front-view row of the login card and three puffy clay tiles named under, outages above with arrows, stitched scars on "scar", a dotted line and "+47 MORE".';
}
