// Scene 2, you-dont, on from scene 1 in the same take (docs/ai-app-million-users/plans/02-you-dont.md, v2 after the
// four reviewers' first pass): "You don't." The LOGIN PAGE card stays face up while every other card flips face down
// in a ripple out from it; the chart is thrown off the desk with the cards riding on it; the login card lies down at the
// desk's middle and the wooden block drops onto it (the thing you wanted to build becomes the app's one box). The HUD
// slides in, held to the frame top right, and types USERS: 1 · LATENCY: 35 ms · HEALTHY by "secret". Redis, Kafka and
// Kubernetes slide into a row at the front; counted on "every single one"; on "scar" an outage tag lands behind each,
// an ink arrow runs from it into the card, a red stitch closes along the card's edge. They clear before the cut.
import { TOOLS, LOGO } from './kit.mjs';

const deg = d => +(d * Math.PI / 180).toFixed(4);

export function build(X, { LG }) {
  const { T, S0, L, node, key, valueAt } = X, A = 'you-dont', s0 = S0(A);
  const tDont = T(A, "don't");
  // ── beat 1: the login card shrinks back above the pile, face up; every other card flips face down, rippling out ──
  const cards = X.I.filter(n => n.type === 'toolcard' && n.id.startsWith('card-'));
  let last = 0;
  for (const n of cards) {
    const fx = valueAt(n.id, 'at.x', 20) ?? n.at.x, fz = valueAt(n.id, 'at.z', 20) ?? n.at.z, y = n.at.y;
    const s = +(22.6 + .015 * Math.hypot(fx - LG.x, fz - LG.z) / 100).toFixed(3); last = Math.max(last, s + .3);
    key(n.id, 'at.rx', 0, 0); key(n.id, 'at.rx', s, 0); key(n.id, 'at.rx', s + .3, deg(180), 'eio');
    // lifted 50 mm mid-flip so no edge swings through the chart; face down it sits 1.3 mm higher (its body now under it)
    key(n.id, 'at.y', s, y); key(n.id, 'at.y', s + .15, y + 50, 'eout'); key(n.id, 'at.y', s + .3, y + 1.3, 'ein');
    // ── beat 2: thrown off with the chart ──
    key(n.id, 'at.x', 23.1, fx); key(n.id, 'at.x', 23.75, fx - 2600, 'ein');
    key(n.id, 'at.a', 0, 1); key(n.id, 'at.a', 23.8, 1); key(n.id, 'at.a', 23.81, 0);
  }
  if (last > 23.16) throw new Error(`the ripple ends at ${last}, after the throw`);
  key('login', 'at.y', tDont, 70); key('login', 'at.y', tDont + .31, 80, 'eout'); key('login', 'at.y', 23.2, 80); key('login', 'at.y', 23.8, .6, 'eio');
  key('login', 'at.sc', tDont, 3); key('login', 'at.sc', tDont + .31, 1, 'eout');
  key('login', 'at.x', 23.2, LG.x); key('login', 'at.x', 23.8, 0, 'eio');
  key('login', 'at.z', 23.2, LG.z); key('login', 'at.z', 23.8, 0, 'eio');
  key('login', 'at.rot', 23.2, deg(-1.5)); key('login', 'at.rot', 23.8, 0, 'eio');
  key('login', 'at.a', 0, 1); key('login', 'at.a', 24.02, 1); key('login', 'at.a', 24.03, 0);
  key('chart', 'at.x', 23.1, 0); key('chart', 'at.x', 23.75, -2600, 'ein');
  key('chart', 'at.a', 0, 1); key('chart', 'at.a', 23.8, 1); key('chart', 'at.a', 23.81, 0);
  // the block drops onto the login card (it covers it whole: 150 mm over 120 × 84)
  node({ id: 'cube', type: 'block', about: 'The app\'s one server: a sand-coloured wooden block at the desk\'s middle.', at: { x: 0, y: 1200, z: 0, a: 0 }, params: { w: 150 } });
  key('cube', 'at.a', 0, 0); key('cube', 'at.a', 23.74, 0); key('cube', 'at.a', 23.75, 1);
  key('cube', 'at.y', 0, 1200); key('cube', 'at.y', 23.75, 1200); key('cube', 'at.y', 24.0, 0, 'ein'); key('cube', 'at.y', 24.07, 6, 'eout'); key('cube', 'at.y', 24.15, 0, 'ein');

  // ── the camera: up over the whole chart, then down to the desk view, onto the row, back out for scene 3 ──
  // (2026-11-19, frames against style-queue.png) the desk view turned to the frames' three-quarter: the camera front
  // left (yaw -30), so the block shows its lit left face and its front, as the frame's API SERVER cube does
  const YAW = -30, yr = YAW * Math.PI / 180, R = [Math.cos(yr), 0, -Math.sin(yr)], G = [Math.sin(yr), 0, Math.cos(yr)];
  // a place on the desk in the view's own terms: u to the frame's right, v toward the camera (mm from the block)
  const W = (u, v) => [+(u * R[0] + v * G[0]).toFixed(1), 0, +(u * R[2] + v * G[2]).toFixed(1)];
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  cam(22.55, [LG.x, 0, LG.z, 0, 90, 1380, 20]); cam(23.1, [0, 0, 0, 0, 90, 3400, 20], 'eio');
  cam(23.3, [0, 0, 0, 0, 90, 3400, 20]); cam(24.3, [0, 0, 0, YAW, 35, 2300, 20], 'eio');
  cam(27.2, [0, 0, 0, YAW, 35, 2200, 20]);
  // onto the row at the front: far enough forward that the block leaves the frame's top (it steps back, whole)
  cam(28.6, [...W(0, 670), YAW, 35, 1400, 20], 'eio'); cam(33.9, [...W(0, 670), YAW, 35, 1350, 20]);
  cam(L, [...W(0, 90), YAW, 35, 1750, 20], 'ein');

  // ── beat 3: the HUD, held to the frame top right (19% of its width, 4.5% / 6% margins), facing the eye ──
  node({ id: 'hud', type: 'hud', about: 'The HUD card: USERS, LATENCY, status. Held to the frame top right by keys made from the camera.', at: { x: 0, y: 0, z: 0, a: 0 } });
  const WF = .19, SY = 1 - .12 - WF * 16 / 9, SX = t => t <= 24.1 ? 1.6 : t >= 24.5 ? 1 - .09 - WF : 1.6 + (1 - .09 - WF - 1.6) * (1 - Math.pow(1 - (t - 24.1) / .4, 3));
  for (let t = 24.0; t <= L + 1e-6; t = +(t + .1).toFixed(2)) {
    const [tx, ty, tz, yawD, pitchD, dist, lens] = valueAt('camera', 'orbit', t), y = yawD * Math.PI / 180, p = pitchD * Math.PI / 180;
    const d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], E = [tx + d[0] * dist, ty + d[1] * dist, tz + d[2] * dist];
    const f = d.map(v => -v), up = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)];
    const r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    const tv = Math.tan(lens / 2 * Math.PI / 180), th = tv * 16 / 9, D = .45 * dist, sx = SX(t);
    const P = [0, 1, 2].map(k => E[k] + D * (f[k] + sx * th * r[k] + SY * tv * up[k]));
    // its face turned to the eye, its right along the frame's right: the rotation's columns, as Euler XYZ (three.js)
    const nv = [E[0] - P[0], E[1] - P[1], E[2] - P[2]], nl = Math.hypot(...nv), n = nv.map(v => v / nl);
    const rn = r[0] * n[0] + r[1] * n[1] + r[2] * n[2], ra = r.map((v, k) => v - rn * n[k]), rl = Math.hypot(...ra), X1 = ra.map(v => v / rl);
    const Z1 = [X1[1] * n[2] - X1[2] * n[1], X1[2] * n[0] - X1[0] * n[2], X1[0] * n[1] - X1[1] * n[0]];
    // m = [X1 n Z1] as columns: m13 = Z1[0], m23 = Z1[1], m33 = Z1[2], m12 = n[0], m11 = X1[0]
    const ry = Math.asin(Math.max(-1, Math.min(1, Z1[0]))), rx = Math.atan2(-Z1[1], Z1[2]), rz = Math.atan2(-n[0], X1[0]);
    key('hud', 'at.rot', t, +ry.toFixed(4));
    key('hud', 'at.x', t, +P[0].toFixed(1)); key('hud', 'at.y', t, +P[1].toFixed(1)); key('hud', 'at.z', t, +P[2].toFixed(1));
    key('hud', 'at.rx', t, +rx.toFixed(4)); key('hud', 'at.rz', t, +rz.toFixed(4)); key('hud', 'at.sc', t, +(2 * WF * D * th / 300).toFixed(4));
  }
  key('hud', 'at.a', 0, 0); key('hud', 'at.a', 23.99, 0); key('hud', 'at.a', 24.0, 1);
  key('hud', 'rows', 0, 0); key('hud', 'rows', 24.5, 0); key('hud', 'rows', 25.0, 3);

  // ── beat 4: three tools slide into a row at the front, the block small behind them ──
  const ROW = [['redis', -270, -2, 'DB MELTED'], ['kafka', 0, 1, 'SITE FROZE'], ['kubernetes', 270, 2, '3 AM SPIKE']], V = 750, TV = 580, rot0 = yr;
  const t4 = T(A, 'tools') - .08, tInt = T(A, 'intimidating'), COUNT = [T(A, 'every'), T(A, 'single'), T(A, 'one')], tScar = T(A, 'scar');
  ROW.forEach(([k, u, rot, outage], i) => {
    const t = TOOLS.find(q => q.key === k), id = `row-${k}`, ta = +(t4 + i * .15).toFixed(3), r0 = rot + (i % 2 ? -8 : 8);
    const [x, , z] = W(u, V), [fx, , fz] = W(u, V + 1400), [gx, , gz] = W(u, TV);
    node({ id, type: 'toolcard', about: `${t.name}'s card, back in a row at the front: an answer to one outage.`, at: { x: fx, y: 0, z: fz, rot: rot0 + deg(r0), sc: 1.4, a: 0 }, params: { logo: LOGO(t), name: t.name, word: t.word } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', ta - .01, 0); key(id, 'at.a', ta, 1);
    key(id, 'at.z', 0, fz); key(id, 'at.z', ta, fz); key(id, 'at.z', ta + .6, z, 'eout'); key(id, 'at.x', 0, fx); key(id, 'at.x', ta, fx); key(id, 'at.x', ta + .6, x, 'eout');
    // a small shudder on "intimidating", then each straightened and picked out in turn on "every single one"
    const tc = COUNT[i], ts = +(tInt + i * .1).toFixed(3);
    key(id, 'at.rot', 0, rot0 + deg(r0)); key(id, 'at.rot', ta + .1, rot0 + deg(r0)); key(id, 'at.rot', ta + .7, rot0 + deg(rot), 'eout');
    key(id, 'at.rot', ts, rot0 + deg(rot)); key(id, 'at.rot', ts + .1, rot0 + deg(rot + 1.5)); key(id, 'at.rot', ts + .2, rot0 + deg(rot - 1.5)); key(id, 'at.rot', ts + .3, rot0 + deg(rot), 'eout');
    key(id, 'at.rot', tc, rot0 + deg(rot)); key(id, 'at.rot', tc + .4, rot0, 'eout');
    key(id, 'at.y', 0, 0); key(id, 'at.y', tc, 0); key(id, 'at.y', tc + .2, 15, 'eout'); key(id, 'at.y', tc + .6, 0, 'eio');
    key(id, 'at.sc', 0, 1.4); key(id, 'at.sc', tc, 1.4); key(id, 'at.sc', tc + .4, 1.5, 'eout');
    // ── beat 5: the outage lands first, an arrow from it into the tool, then the stitch ──
    const tt = +(tScar + i * .2).toFixed(3), tag = `tag-${k}`, arrow = `arrow-${k}`;
    node({ id: tag, type: 'outage', about: `The outage ${t.name} answers: ${outage}.`, at: { x: gx, y: 40, z: gz, rot: rot0, sc: .001, a: 0 }, params: { text: outage, w: 220, d: 56 } });
    key(tag, 'at.a', 0, 0); key(tag, 'at.a', tt - .01, 0); key(tag, 'at.a', tt, 1);
    key(tag, 'at.sc', 0, .001); key(tag, 'at.sc', tt, .001); key(tag, 'at.sc', tt + .3, 1, 'eout');
    key(tag, 'at.y', 0, 40); key(tag, 'at.y', tt, 40); key(tag, 'at.y', tt + .3, 0, 'eout');
    node({ id: arrow, type: 'ink', about: `An ink arrow from ${outage} into ${t.name}'s card.`, at: { ...Object.fromEntries([['x', W(u, 0)[0]], ['z', W(u, 0)[2]]]), y: 0, rot: rot0 }, params: { pts: [[0, TV + 36], [9, (TV + 36 + V - 66) / 2], [0, V - 66]], w: 4, y: .3 } });
    key(arrow, 'draw', 0, 0); key(arrow, 'draw', tt + .25, 0); key(arrow, 'draw', tt + .55, 1, 'eio');
    key(id, 'scar', 0, 0); key(id, 'scar', tt + .55, 0); key(id, 'scar', tt + .95, 1, 'eio');
    // cleared before the cut, in the order they landed: each slides back out toward the camera the way it came
    // (2026-11-19, frames: shrinking in the air left specks with shadows); the arrow taken back first
    const tc2 = +(34.1 + i * .12).toFixed(3), [ox, , oz] = W(u, V + 1300), [qx, , qz] = W(u, TV + 1300);
    key(id, 'at.x', tc2, x); key(id, 'at.x', tc2 + .4, ox, 'ein'); key(id, 'at.z', tc2, z); key(id, 'at.z', tc2 + .4, oz, 'ein');
    key(tag, 'at.x', 0, gx); key(tag, 'at.x', tc2, gx); key(tag, 'at.x', tc2 + .4, qx, 'ein'); key(tag, 'at.z', 0, gz); key(tag, 'at.z', tc2, gz); key(tag, 'at.z', tc2 + .4, qz, 'ein');
    key(arrow, 'draw', tc2 - .1, 1); key(arrow, 'draw', tc2 + .15, 0, 'eio');
  });
  return 'Scene 2 (scripts/ai-app/you-dont.mjs): the cards flip face down round the face-up LOGIN PAGE card, the chart is thrown off, the login card becomes the wooden block, the HUD held top right, three tools in a row at the front, each outage tag → arrow → red stitch, cleared before the cut.';
}
