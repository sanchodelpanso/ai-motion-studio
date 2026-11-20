// Scene 4, friday-night, the first scene of launch@desk, built to the creator's pictures of it (2026-11-20: "THE GROUP
// CHAT LINK", "THE BLUEPRINT PLOTS"; the wooden table under the paper left out; plan style-rules.md §0 throughout).
//  · "Friday night. You build VibeLens and share the link in a group chat with ten friends": the phone, come from the
//    middle of scene 3, shows the group chat with the link; on "ten friends" the link goes out as ten teal beads
//    along five dashed curves fanning to the right. The status note falls and is pinned: USERS 10, LATENCY –,
//    LAUNCHING.
//  · "To make this work, you only need three things": "you only need" by hand, underlined; three numbered blueprint
//    squares drawn in pencil-ink, each with its piece sketched in it (a wire cube, a cylinder, a bucket) and its name
//    under it (API SERVER, POSTGRESQL, OBJECT STORAGE). LATENCY 35 ms, HEALTHY (the clay drop).
// The clay pieces land on their blueprints as scene 5 begins (the creator's third picture): the cube and Postgres are
// made by scenes 5 and 6, the bucket here. Times on the take's clock (0 = the video's 53.78 s).
import { W, ROT, AIM, clayParams } from './desk.mjs';

export function build(X) {
  const { T, node, key, S1 } = X, A = 'friday-night', L = S1(A);
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e), t = (w) => T(A, w);
  const out = (id, ch, t0, t1, from = 1) => { key(id, ch, t0, from); key(id, ch, t1, 0, 'eio'); };
  // the camera: on out of scene 3 onto the phone; back a little as the beads go out; over to the three blueprints
  cam(1.4, AIM(-1265, 10, 172, 1350, 26), 'eio'); cam(3.9, AIM(-1050, 40, 90, 1750, 40), 'eio'); cam(5.6, AIM(-1030, 40, 90, 1700, 40));
  cam(6.7, AIM(80, 40, 40, 3150, 50), 'eio'); cam(L, AIM(90, 40, 40, 3050, 50));

  // ── beat 1: the group chat on the phone; the link goes out to ten friends as teal beads ──
  const tShare = t('share'), tGroup = t('group'), tTen = t('ten');
  key('phone', 'chat', 0, 0); key('phone', 'chat', tShare, 0); key('phone', 'chat', tShare + .4, 1, 'eout');
  key('phone', 'title', 0, 0); key('phone', 'title', tGroup, 0); key('phone', 'title', tGroup + .45, 12 / 17); key('phone', 'title', tTen, 12 / 17); key('phone', 'title', tTen + .25, 1);
  key('phone', 'replies', 0, 0);
  const P = (u, v) => { const [x, , z] = W(u, v); return [x, z]; };
  const fans = [[-120, -300], [-60, -150], [0, 0], [60, 150], [110, 300]].map(([dv, end], i) => { const a = P(-1140, dv * .4), m1 = P(-930, dv * .9 - 60), m2 = P(-680, end - 50), b = P(-500, end); return [a, m1, m2, b]; });
  const smooth = (pts, u) => { const n = pts.length - 1, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(n, k + 2)]; return [0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f)); };
  fans.forEach((pts, i) => {
    const id = `link-path-${i}`;
    node({ id, type: 'ink', about: 'A dashed curve: the link going out to a friend.', at: { x: 0, y: 0, z: 0 }, params: { pts: pts.map(q => q.map(v => +v.toFixed(1))), w: 2.6, dash: [9, 7], head: 0, dots: 0 } });
    key(id, 'draw', 0, 0); key(id, 'draw', tTen - .2 + i * .06, 0); key(id, 'draw', tTen + .35 + i * .06, 1, 'eio');
    out(id, 'draw', 6.2, 6.6);
  });
  for (let i = 0; i < 10; i++) {
    // two beads a curve, one behind the other; each rolls out (eased) and stops at its curve's end
    const id = `tap-${i}`, pts = fans[i % 5], ts = +(tTen + .05 + i * .07).toFixed(3), stop = i < 5 ? 1 : .55, dur = .9;
    node({ id, type: 'bead', about: 'A teal bead: the link reaching one of ten friends.', at: { x: pts[0][0], y: 0, z: pts[0][1], sc: .001, a: 0 }, params: { r: 11 } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', ts - .01, 0); key(id, 'at.a', ts, 1);
    key(id, 'at.sc', 0, .001); key(id, 'at.sc', ts, .001); key(id, 'at.sc', ts + .15, 1.12, 'eout'); key(id, 'at.sc', ts + .25, 1, 'eio');
    for (let k = 0; k <= 10; k++) { const u = k / 10, e = 1 - (1 - u) ** 3, [x, z] = smooth(pts, e * stop), tt = +(ts + .1 + u * dur).toFixed(3); key(id, 'at.x', tt, +x.toFixed(1)); key(id, 'at.z', tt, +z.toFixed(1)); }
    key(id, 'at.sc', 6.2 + i * .02, 1); key(id, 'at.sc', 6.5 + i * .02, .001, 'ein'); key(id, 'at.a', 6.52 + i * .02, 1); key(id, 'at.a', 6.53 + i * .02, 0);   // gone before the blueprints
  }

  // ── beat 2: "you only need three things": three numbered blueprints ──
  const tOnly = t('only'), tThree = t('three'), tThings = t('things');
  const [nx, , nz] = W(140, -470);
  node({ id: 'n-need', type: 'note', about: 'you only need, by hand, underlined.', at: { x: nx, y: 0, z: nz, rot: ROT }, params: { text: 'you only need', font: 'pen', px: 50, w: 480, stand: 0, under: '#2f2b28', nodot: 1 } });
  key('n-need', 'typed', 0, 0); key('n-need', 'typed', tOnly - .1, 0); key('n-need', 'typed', tOnly + .5, 1); key('n-need', 'under', 0, 0); key('n-need', 'under', tOnly + .4, 0); key('n-need', 'under', tOnly + .75, 1, 'eio');
  key('n-need', 'ok', 0, 0); key('n-need', 'typed', L + .1, 1); key('n-need', 'typed', L + .4, 0); key('n-need', 'under', L + .1, 1); key('n-need', 'under', L + .35, 0);
  const PL = [['slot', -560, 120, 'API SERVER', 'cube'], ['slot-2', 140, 120, 'POSTGRESQL', 'cyl'], ['slot-3', 840, 120, 'OBJECT STORAGE', 'bucket']];   // in a row across the frame
  const sketch = {
    // a wire cube: the front square, the back square up and to the right (its hidden edges dashed), the connectors
    cube: [[[-55, -10], [35, -10], [35, 78], [-55, 78], [-55, -10]], [[-27, -38], [63, -38], [63, 50]], [[-55, -10], [-27, -38]], [[35, -10], [63, -38]], [[35, 78], [63, 50]], ['d', [-27, -38], [-27, 50], [63, 50]], ['d', [-55, 78], [-27, 50]]],
    cyl: (() => { const e = (cz, rz, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * 58, cz + Math.sin(a) * rz]; }); return [e(-50, 18, 0, 2 * Math.PI, 24), e(62, 18, 0, Math.PI), ['d', ...e(62, 18, Math.PI, 2 * Math.PI)], [[-58, -50], [-58, 62]], [[58, -50], [58, 62]]]; })(),
    bucket: (() => { const e = (cz, rx, rz, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * rx, cz + Math.sin(a) * rz]; }); return [e(-42, 64, 20, 0, 2 * Math.PI, 24), e(-34, 56, 16, 0, Math.PI), e(66, 46, 14, 0, Math.PI), ['d', ...e(66, 46, 14, Math.PI, 2 * Math.PI)], [[-64, -42], [-46, 66]], [[64, -42], [46, 66]], e(-42, 70, 46, Math.PI * 1.08, Math.PI * 1.92, 12)]; })(),
  };
  PL.forEach(([id, u, v, name, kind], i) => {
    const [x, , z] = W(u, v), t0 = +(tThree + .02 + i * .2).toFixed(2);
    node({ id, type: 'plot', about: `Blueprint ${i + 1}: a dashed square where the ${name.toLowerCase()} will land.`, at: { x, y: 0, z, rot: ROT }, params: { w: 300, d: 300, bare: 1 } });
    key(id, 'draw', 0, 0); key(id, 'draw', t0, 0); key(id, 'draw', t0 + .4, 1, 'eio');
    // its piece sketched in pencil-ink (hidden edges dashed); the sketch goes as the clay lands on it (scene 5)
    sketch[kind].forEach((stroke, j) => {
      const dashed = stroke[0] === 'd', raw = dashed ? stroke.slice(1) : stroke, sid = `${id}-sketch-${j}`;
      const pts = kind === 'cube' || raw.length === 2 ? raw.flatMap((q, k) => k === raw.length - 1 ? [q] : Array.from({ length: 6 }, (_, m) => [q[0] + (raw[k + 1][0] - q[0]) * m / 6, q[1] + (raw[k + 1][1] - q[1]) * m / 6])) : raw;
      node({ id: sid, type: 'ink', about: `The ${name.toLowerCase()} sketched in its blueprint.`, at: { x, y: 0, z, rot: ROT }, params: { pts, w: 2.4, head: 0, ...(dashed && { dash: [6, 5] }) } });
      key(sid, 'draw', 0, 0); key(sid, 'draw', t0 + .15 + j * .03, 0); key(sid, 'draw', t0 + .38 + j * .03, 1, 'eio');
      const tl = L + .12 + i * .2; key(sid, 'draw', tl + .2, 1); key(sid, 'draw', tl + .45, 0, 'eio');
    });
    // its number in a hand-drawn circle at the top-left corner, and its name under the square
    const [cx, , cz] = W(u - 300, v - 285), nid = `num-${i + 1}`;   // outside the square: a note inside it lay under its paper layer
    node({ id: nid, type: 'note', about: `The number ${i + 1}, by hand.`, at: { x: cx, y: 1.2, z: cz, rot: ROT }, params: { text: String(i + 1), font: 'pen', px: 46, w: 90, stand: 0 } });
    key(nid, 'typed', 0, 0); key(nid, 'typed', t0, 0); key(nid, 'typed', t0 + .15, 1);
    const ring = Array.from({ length: 17 }, (_, k) => { const a = -1.9 + k / 16 * 6.6; return [Math.cos(a) * 30, Math.sin(a) * 26]; });
    node({ id: `${nid}-ring`, type: 'ink', about: `A circle drawn round the number ${i + 1}.`, at: { x: cx, y: 0, z: cz, rot: ROT }, params: { pts: ring, w: 2.4, head: 0 } });
    key(`${nid}-ring`, 'draw', 0, 0); key(`${nid}-ring`, 'draw', t0 + .05, 0); key(`${nid}-ring`, 'draw', t0 + .4, 1, 'eio');
    const [lx, , lz] = W(u, v + 340), lid = `n-${id}`;
    node({ id: lid, type: 'note', about: `${name}, by hand, under its blueprint.`, at: { x: lx, y: 1.2, z: lz, rot: ROT }, params: { text: name, font: 'pen', px: 42, w: 460, stand: 0 } });
    key(lid, 'typed', 0, 0); key(lid, 'typed', t0 + .3, 0); key(lid, 'typed', t0 + .75, 1);
  });
  // the bucket: lands on its blueprint as scene 5 begins (the cube and Postgres are scene 5's and 6's)
  const [bx, , bz] = W(840, 120), tb = +(L + .52).toFixed(3);
  node({ id: 'bucket', type: 'clay', about: 'S3 storage: a concrete clay bucket on blueprint 3.', at: { x: bx, y: 700, z: bz, rot: ROT, a: 0 }, params: clayParams('ai-bucket') });
  key('bucket', 'at.a', 0, 0); key('bucket', 'at.a', tb - .01, 0); key('bucket', 'at.a', tb, 1);
  key('bucket', 'at.y', 0, 700); key('bucket', 'at.y', tb, 700); key('bucket', 'at.y', tb + .33, 0, 'ein'); key('bucket', 'at.y', tb + .41, 6, 'eout'); key('bucket', 'at.y', tb + .5, 0, 'ein');
  return 'Scene 4 (scripts/ai-app/friday-night.mjs, the creator\'s pictures): the group chat and the link going out to ten friends as teal beads on dashed curves; "you only need", three numbered blueprints with their pieces sketched (cube, cylinder, bucket) and named; the status note LAUNCHING then 35 ms HEALTHY; the clay lands on the blueprints as scene 5 begins.';
}
