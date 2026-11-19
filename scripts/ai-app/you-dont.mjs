// Scene 2, you-dont, on from scene 1 in the same take (docs/ai-app-million-users/plans/02-you-dont.md, v4: v3 after
// review 3, four Sonnet reviewers and the merge). "You don't.": the LOGIN PAGE card's ring wipes and it stays face up
// while every other card flips blank in a wave; the camera rises over the whole chart; the chart is thrown off; the
// login card lies alone at the desk's middle, the camera closing in. Three blank cards slide into a row, flip to Redis,
// Kafka, Kubernetes on "tools" and grow calmly on "roadmaps". Counted by their outages on "every single one" (a tag and
// an arrow into each, "+47 MORE" under them), healed with an ink stitch on "scar". All leave before the cut: a bare desk.
// No cube, no HUD here (2026-11-19, the creator: "this empty cube has 0 value for the viewer"): they arrive where the
// voice names them.
import { TOOLS, LOGO } from './kit.mjs';
import { clayParams } from './desk.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);

export function build(X, { LG }) {
  const { T, S1, node, key, valueAt } = X, A = 'you-dont', L = S1('you-dont');
  const tDont = T(A, "don't");
  // the desk view (the style frames' three-quarter): u to the frame's right, v toward the camera
  const YAW = -30, yr = YAW * Math.PI / 180, R = [Math.cos(yr), 0, -Math.sin(yr)], G = [Math.sin(yr), 0, Math.cos(yr)];
  const W = (u, v) => [+(u * R[0] + v * G[0]).toFixed(1), 0, +(u * R[2] + v * G[2]).toFixed(1)];

  // ── beat 1: the login card's ring wipes, it shrinks to 1.6× and is held above the pile; the rest flip blank ──
  const cards = X.I.filter(n => n.type === 'toolcard' && n.id.startsWith('card-'));
  for (const n of cards) {
    const fx = valueAt(n.id, 'at.x', 20) ?? n.at.x, fz = valueAt(n.id, 'at.z', 20) ?? n.at.z, y = n.at.y;
    const s = +(22.6 + .045 * Math.hypot(fx - LG.x, fz - LG.z) / 100).toFixed(3);
    key(n.id, 'at.rx', 0, 0); key(n.id, 'at.rx', s, 0); key(n.id, 'at.rx', s + .3, deg(180), 'eio');
    key(n.id, 'at.y', s, y); key(n.id, 'at.y', s + .15, y + 50, 'eout'); key(n.id, 'at.y', s + .3, y + 1.3, 'ein');
    // ── beat 2: thrown off with the chart, hidden once out of frame ──
    key(n.id, 'at.x', 23.55, fx); key(n.id, 'at.x', 24.15, fx - 3600, 'ein');
    key(n.id, 'at.a', 0, 1); key(n.id, 'at.a', 24.2, 1); key(n.id, 'at.a', 24.21, 0);
  }
  key('chart', 'at.x', 23.55, 0); key('chart', 'at.x', 24.15, -3600, 'ein');
  key('chart', 'at.a', 0, 1); key('chart', 'at.a', 24.2, 1); key('chart', 'at.a', 24.21, 0);
  // the ring wiped (red means a fault from here on); 3× → 1.6×; held at 150 mm while the wave passes, then lowered
  key('login', 'ring', tDont, 1); key('login', 'ring', tDont + .31, 0, 'eio');
  key('login', 'at.sc', tDont, 3); key('login', 'at.sc', 23.1, 1.6, 'eout');
  key('login', 'at.y', tDont, 70); key('login', 'at.y', tDont + .2, 150, 'eout'); key('login', 'at.y', 22.95, 150); key('login', 'at.y', 23.3, 60, 'eio');
  // it glides to the desk's middle and lies flat as the chart goes
  const [hx, , hz] = W(0, 0);
  key('login', 'at.x', 23.7, LG.x); key('login', 'at.x', 24.2, hx, 'eio');
  key('login', 'at.z', 23.7, LG.z); key('login', 'at.z', 24.2, hz, 'eio');
  key('login', 'at.y', 23.7, 60); key('login', 'at.y', 24.2, 1, 'eio');
  key('login', 'at.rot', 23.7, deg(-1.5)); key('login', 'at.rot', 24.2, yr, 'eio');

  // ── the camera: up over the whole chart (target to its middle), on without a stop into the desk view on the card ──
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  cam(22.55, [LG.x, 0, LG.z, 0, 90, 1380, 20]); cam(23.4, [0, 0, 0, 0, 90, 3400, 20], 'ein');
  cam(24.4, [...W(0, 0), YAW, 35, 1500, 20], 'eout');
  // beat 3: a push that reads, onto the card
  cam(26.7, [...W(0, 0), YAW, 35, 1150, 20], 'eio');
  // beats 4–5: back to the row and its tags, the card behind them
  cam(28.2, [...W(0, 175), YAW, 40, 1750, 20], 'eio'); cam(34.0, [...W(0, 175), YAW, 40, 1700, 20]);
  cam(L, [...W(-200, 0), YAW, 40, 1900, 20], 'ein');

  // ── beat 4: the login card steps back (still 1.6×, drifting); three blank cards slide into the row ──
  const [bx, , bz] = W(0, -190), tNone = T(A, 'none') + .08;
  key('login', 'at.x', tNone, hx); key('login', 'at.x', tNone + .8, bx, 'eio');
  key('login', 'at.z', tNone, hz); key('login', 'at.z', tNone + .8, bz, 'eio');
  // a slow drift, never frozen (±6 mm, ±1°), round wherever it rests
  for (let t = 24.6, k = 0; t < 33.6; t += 1.6, k++) {
    const at = t + .8; if (at > tNone - .1 && at < tNone + .9) continue;
    const [cx, , cz] = at < tNone ? [hx, 0, hz] : [bx, 0, bz], [dx, , dz] = W(k % 2 ? 6 : -6, k % 3 ? 3 : -3);
    key('login', 'at.x', +at.toFixed(2), +(cx + dx).toFixed(1), 'eio'); key('login', 'at.z', +at.toFixed(2), +(cz + dz).toFixed(1), 'eio'); key('login', 'at.rot', +at.toFixed(2), +(yr + deg(k % 2 ? 1 : -1)).toFixed(4), 'eio');
  }
  const ROW = [['redis', -320, 'DATABASE / MELTED'], ['kafka', 0, 'SITE / FROZE'], ['kubernetes', 320, 'SERVER DIED / AT 3 AM']], V = 330, TV = 110;
  const tTools = T(A, 'tools'), tRoad = T(A, 'roadmaps'), COUNT = [T(A, 'every'), T(A, 'single'), T(A, 'one')], tScar = T(A, 'scar');
  ROW.forEach(([k, u, outage], i) => {
    const t = TOOLS.find(q => q.key === k), id = `row-${k}`, [x, , z] = W(u, V), [fx, , fz] = W(u - 1500, V), ta = +(tNone + i * .12).toFixed(3);
    // (style-rules.md, the opening sheet's THE OUTAGE) each tool is a clay tile in its colour, its logo cut in (Blender)
    node({ id, type: 'clay', about: `${t.name}'s clay tile, back from the roadmap: one tool, one outage.`, at: { x: fx, y: 46, z: fz, rot: yr, sc: 1, rx: deg(180), a: 0 }, params: clayParams(`ai-tile-${k}`, 230) });
    key(id, 'at.a', 0, 0); key(id, 'at.a', ta - .01, 0); key(id, 'at.a', ta, 1);
    // in from the left, face down, straight to its place in the row
    key(id, 'at.x', 0, fx); key(id, 'at.x', ta, fx); key(id, 'at.x', ta + .55, x, 'eout'); key(id, 'at.z', 0, fz); key(id, 'at.z', ta, fz); key(id, 'at.z', ta + .55, z, 'eout');
    // flipped face up on "tools", 0.12 s apart
    const tf = +(tTools + i * .12).toFixed(3);
    key(id, 'at.rx', 0, deg(180)); key(id, 'at.rx', tf, deg(180)); key(id, 'at.rx', tf + .3, 0, 'eio');
    key(id, 'at.y', 0, 46); key(id, 'at.y', tf, 46); key(id, 'at.y', tf + .15, 140, 'eout'); key(id, 'at.y', tf + .3, 0, 'ein');
    // grown calmly on "roadmaps", done before "intimidating"
    key(id, 'at.sc', 0, 1); key(id, 'at.sc', tRoad, 1); key(id, 'at.sc', tRoad + .6, 1.12, 'eio');
    // ── beat 5: its outage lands on "every" / "single" / "one", an arrow into it; an ink stitch on "scar" ──
    const tt = COUNT[i], tag = `tag-${k}`, arrow = `arrow-${k}`, [gx, , gz] = W(u, TV);
    // (style-rules.md) the outage written by hand above its tile, two lines, standing, an arrow down into it
    const [l1, l2] = outage.split(' / '); node({ id: tag, type: 'group', about: `The outage ${t.name} answers: ${outage.replace(' / ', ' ')}.`, at: { x: gx, y: 40, z: gz, rot: yr, sc: .001, a: 0 } });
    node({ id: `${tag}-1`, type: 'note', parent: tag, about: l1, at: { x: 0, y: 50, z: 0 }, params: { text: l1, font: 'pen', px: 40, w: 330, d: 60 } });
    node({ id: `${tag}-2`, type: 'note', parent: tag, about: l2, at: { x: 0, y: 0, z: 0 }, params: { text: l2, font: 'pen', px: 40, w: 330, d: 60 } });
    key(tag, 'at.a', 0, 0); key(tag, 'at.a', tt - .01, 0); key(tag, 'at.a', tt, 1);
    key(tag, 'at.sc', 0, .001); key(tag, 'at.sc', tt, .001); key(tag, 'at.sc', tt + .3, 1, 'eout');
    key(tag, 'at.y', 0, 40); key(tag, 'at.y', tt, 40); key(tag, 'at.y', tt + .3, 0, 'eout');
    node({ id: arrow, type: 'ink', about: `An ink arrow from ${outage.replace(' / ', ' ')} into ${t.name}'s card.`, at: { x: W(u, 0)[0], y: 0, z: W(u, 0)[2], rot: yr }, params: { pts: [[0, TV + 30], [8, (TV + 30 + V - 110) / 2], [0, V - 110]], w: 2.6, y: 52 } });
    key(arrow, 'draw', 0, 0); key(arrow, 'draw', tt + .15, 0); key(arrow, 'draw', tt + .5, 1, 'eio');
    const ts = +(tScar + i * .15).toFixed(3);
    // the scar: a short ink stitch drawn on the tile's top-right corner
    const st = `stitch-${k}`, [cx, , cz] = W(u + 80, V - 50);
    node({ id: st, type: 'ink', about: `An ink stitch on ${t.name}'s tile: a healed scar.`, at: { x: cx, y: 0, z: cz, rot: yr }, params: { pts: [[-24, 20], [0, 0], [24, -20]], w: 3.6, y: 53, head: 0 } });
    key(st, 'draw', 0, 0); key(st, 'draw', ts, 0); key(st, 'draw', ts + .35, 1, 'eio');
    key(st, 'draw', 34.35 + i * .1, 1); key(st, 'draw', 34.45 + i * .1, 0);
    // all slide out toward the camera before the cut, in the order they landed
    const tc = +(34.35 + i * .1).toFixed(3), [ox, , oz] = W(u, V + 1300), [qx, , qz] = W(u, TV + 1300);
    key(id, 'at.x', tc, x); key(id, 'at.x', tc + .35, ox, 'ein'); key(id, 'at.z', tc, z); key(id, 'at.z', tc + .35, oz, 'ein');
    key(tag, 'at.x', 0, gx); key(tag, 'at.x', tc, gx); key(tag, 'at.x', tc + .35, qx, 'ein'); key(tag, 'at.z', 0, gz); key(tag, 'at.z', tc, gz); key(tag, 'at.z', tc + .35, qz, 'ein');
    key(arrow, 'draw', tc - .1, 1); key(arrow, 'draw', tc + .1, 0, 'eio');
  });
  // "+47 MORE" under the row on "one": every single one means the whole chart
  const [mx, , mz] = W(0, V + 140), tOne = COUNT[2];
  node({ id: 'more', type: 'note', about: 'An ink note under the row: +47 MORE (the rest of the roadmap\'s tools).', at: { x: mx, y: 0, z: mz, rot: yr }, params: { text: '+47 MORE', font: 'inter', px: 34, w: 320, d: 56 } });
  key('more', 'typed', 0, 0); key('more', 'typed', tOne + .1, 0); key('more', 'typed', tOne + .6, 1); key('more', 'typed', 34.1, 1); key('more', 'typed', 34.4, 0);
  // the login card leaves too, lifted away from the camera out of the frame's top: a bare desk at the cut
  const [ux, , uz] = W(0, -1400);
  key('login', 'at.x', 34.4, bx); key('login', 'at.x', 34.72, ux, 'ein'); key('login', 'at.z', 34.4, bz); key('login', 'at.z', 34.72, uz, 'ein');
  key('login', 'at.y', 34.4, 1); key('login', 'at.y', 34.55, 30, 'eout');
  key('login', 'at.a', 0, 1); key('login', 'at.a', 34.72, 1); key('login', 'at.a', 34.73, 0);
  return 'Scene 2 (scripts/ai-app/you-dont.mjs, plan v4): the ring wiped, every card but LOGIN PAGE flips blank, the chart thrown off, the login card alone, three tools flip back on "tools", their outages counted on "every single one" with arrows and "+47 MORE", ink stitches on "scar", a bare desk at the cut.';
}
