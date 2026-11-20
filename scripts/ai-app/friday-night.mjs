// Scene 4, friday-night, the first scene of launch@desk (2026-11-20: the creator's comments 33 and 36 with their
// pictures; plan docs/ai-app-million-users/plans/04-08-launch-v3.md, review renders/ai-app/reviews/launch-v3/merged.md).
//  · "Friday night. You build VibeLens": scene 3's pencil drawing of the app peels up off the paper on "build", becomes a
//    slim black phone in the air and lands lying flat (a press, a small hop, a settle); its screen is the same drawing;
//    "VibeLens" printed under it.
//  · "and share the link in a group chat with ten friends": the screen turns to the group chat with the link; on "ten
//    friends" ten small figures are drawn at the right and ten teal beads run to them along five dashed curves. The
//    status note turns 35 ms / HEALTHY (its clay drop) under the fading beads, before the next sentence.
//  · "To make this work, you only need three things": the camera glides to the blueprint view (the creator's picture:
//    the row diagonal, OBJECT STORAGE nearest); "you only need" by hand; on "three" three dashed squares draw in a
//    ripple with their pencil sketches (a wire cube, a dashed cylinder, a bucket), numbers in hand circles above them and
//    hand capitals under them. Scene 5 raises the clay out of them.
import { ROW, RZ, SQ, LZ, NAME, C, BLUEPRINT, PHONE_AWAY, kit } from './row.mjs';
import { END3 } from './vibelens.mjs';

export function build(X) {
  const { T, node, key, S1 } = X, A = 'friday-night', L = S1(A), t = (w) => T(A, w);
  const { cam, out, ink, note } = kit(X);
  // ── the camera: held on the drawing through its rise, back a little to hold the link going out, then the glide to
  // the blueprint view ──
  cam(1.9, END3); cam(2.9, C(232, 0, 30, 46, 1440), 'eio'); cam(5.6, C(236, 0, 30, 46, 1430));
  cam(7.0, BLUEPRINT, 'eio'); cam(L, BLUEPRINT);

  // ── beat 1: the drawing peels up on "build", becomes the phone in the air, lands flat ──
  const tB = t('build'), up = tB + .3, land = up + .2;
  key('phone', 'solid', tB - .02, 0); key('phone', 'solid', up + .02, 1, 'eio');
  key('phone', 'at.y', 0, 0); key('phone', 'at.y', tB - .02, 0); key('phone', 'at.y', up, 46, 'eout'); key('phone', 'at.y', land, 0, 'ein'); key('phone', 'at.y', land + .09, 6, 'eout'); key('phone', 'at.y', land + .18, 0, 'ein');
  key('phone', 'at.rz', 0, 0); key('phone', 'at.rz', tB, 0); key('phone', 'at.rz', up, -.035, 'eout'); key('phone', 'at.rz', land, .012, 'ein'); key('phone', 'at.rz', land + .2, 0, 'eio');
  note('lbl-phone', 'VibeLens, printed under the phone.', 'VibeLens', ROW.phone, LZ, t('vibelens') + .15, { font: 'inter', px: 28, slant: .18, w: 300, dur: .4 });

  // ── beat 2: the group chat; the link going out to ten friends ──
  const tShare = t('share'), tGroup = t('group'), tTen = t('ten');
  key('phone', 'chat', tShare, 0); key('phone', 'chat', tShare + .3, 1, 'eout');
  key('phone', 'title', 0, 0); key('phone', 'title', tGroup, 0); key('phone', 'title', tGroup + .45, 12 / 17); key('phone', 'title', tTen, 12 / 17); key('phone', 'title', tTen + .25, 1);
  key('phone', 'replies', 0, 0);
  const ends = [[536, -150], [584, -76], [602, 0], [584, 76], [536, 150]];
  const smooth = (pts, u) => { const n = pts.length - 1, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, a = pts[Math.max(0, k - 1)], b = pts[k], c = pts[k + 1], d = pts[Math.min(n, k + 2)]; return [0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f)); };
  const fans = ends.map(([ex, ez]) => { const z0 = ez * .32; return [[100, z0], [230, z0 + ez * .3 - 18], [400, ez * .9], [ex - 38, ez]]; });
  const tOut = 5.4, tGone = 5.85;
  fans.forEach((pts, i) => {
    const id = `link-path-${i}`;
    node({ id, type: 'ink', about: 'A dashed curve: the link going out to a friend.', at: { x: 0, y: 0, z: 0 }, params: { pts: pts.map(q => q.map(v => +v.toFixed(1))), w: 2.5, dash: [9, 7], head: 0 } });
    key(id, 'draw', 0, 0); key(id, 'draw', tTen - .15 + i * .05, 0); key(id, 'draw', tTen + .3 + i * .05, 1, 'eio');
    out(id, 'draw', tOut, tGone);
    // two friends at its end, drawn in pencil as the voice says "friends"
    const fid = `friends-${i}`, [ex, ez] = ends[i];
    node({ id: fid, type: 'crowd', about: 'Two small figures drawn in pen: friends in the group chat.', at: { x: ex + 14, y: 0, z: ez }, params: { max: 2, r: 20, size: 26, seed: 11 + i } });
    key(fid, 'n', 0, 0); key(fid, 'n', t('friends') - .12 + i * .05, 0); key(fid, 'n', t('friends') + .2 + i * .05, 1, 'eout');
    out(fid, 'n', tOut + .05, tGone);
  });
  for (let i = 0; i < 10; i++) {
    // two beads a curve, one behind the other; each rolls out (eased) and stops at its friends
    const id = `tap-${i}`, pts = fans[i % 5], ts = +(tTen + .05 + i * .06).toFixed(3), stop = i < 5 ? .97 : .84, dur = .8;
    node({ id, type: 'bead', about: 'A teal bead: the link reaching one of ten friends.', at: { x: pts[0][0], y: 0, z: pts[0][1], sc: .001, a: 0 }, params: { r: 10 } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', ts - .01, 0); key(id, 'at.a', ts, 1);
    key(id, 'at.sc', 0, .001); key(id, 'at.sc', ts, .001); key(id, 'at.sc', ts + .14, 1.12, 'eout'); key(id, 'at.sc', ts + .24, 1, 'eio');
    for (let k = 0; k <= 10; k++) { const u = k / 10, e = 1 - (1 - u) ** 3, [x, z] = smooth(pts, e * stop), tt = +(ts + .08 + u * dur).toFixed(3); key(id, 'at.x', tt, +x.toFixed(1)); key(id, 'at.z', tt, +z.toFixed(1)); }
    key(id, 'at.sc', tOut + i * .02, 1); key(id, 'at.sc', tOut + .3 + i * .02, .001, 'ein'); key(id, 'at.a', tOut + .32 + i * .02, 1); key(id, 'at.a', tOut + .33 + i * .02, 0);
  }
  // the note settles under the fading beads, before the next sentence (review: nothing else moves on "three things")
  key('hud', 'latency', 5.0, 0); key('hud', 'latency', 5.3, 35, 'eout');
  key('hud', 'state', 5.04, 0); key('hud', 'state', 5.05, 1);
  key('hud', 'drop', 5.1, 0); key('hud', 'drop', 5.34, 1, 'ein');
  key('hud', 'flat', 5.33, 0); key('hud', 'flat', 5.42, 1.3, 'eout'); key('hud', 'flat', 5.55, .82, 'eio'); key('hud', 'flat', 5.69, 1.06, 'eio'); key('hud', 'flat', 5.83, 1, 'eio');

  // the phone and its name slide left while the camera is on the blueprints (out of the frame): room for scene 5
  for (const id of ['phone', 'lbl-phone']) { key(id, 'at.x', 0, ROW.phone); key(id, 'at.x', 7.3, ROW.phone); key(id, 'at.x', 8.1, PHONE_AWAY, 'eio'); }
  // ── beat 3: "you only need three things": three numbered blueprints ──
  const tOnly = t('only'), tThree = t('three');
  const rot = BLUEPRINT[3] * Math.PI / 180;
  node({ id: 'n-need', type: 'note', about: 'you only need, by hand, underlined.', at: { x: 520, y: 0, z: -168, rot }, params: { text: 'you only need', font: 'pen', px: 46, w: 420, stand: 0, under: '#2f2b28', nodot: 1 } });
  key('n-need', 'typed', 0, 0); key('n-need', 'typed', tOnly - .15, 0); key('n-need', 'typed', tOnly + .45, 1); key('n-need', 'under', 0, 0); key('n-need', 'under', tOnly + .35, 0); key('n-need', 'under', tOnly + .7, 1, 'eio');
  // the sketches, mm from each square's middle (+z toward the viewer): the creator's picture
  const E = (cx, cz, rx, rz, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
  const sketch = {
    // a wire cube: the front square, the back square up and to the right, hidden edges dashed, the right face hatched
    api: [[[-62, -18], [34, -18], [34, 76], [-62, 76], [-62, -18]], [[-30, -50], [66, -50], [66, 44]], [[-62, -18], [-30, -50]], [[34, -18], [66, -50]], [[34, 76], [66, 44]],
      ['d', [-30, -50], [-30, 44], [66, 44]], ['d', [-62, 76], [-30, 44]], ...[0, 1, 2, 3, 4].map(k => ['h', [38 + k * 6, -6 - k * 6], [38 + k * 6, 66 - k * 6]])],
    // a cylinder all in dashes
    pg: [['d', ...E(0, -46, 58, 18, 0, 2 * Math.PI, 26)], ['d', ...E(0, 60, 58, 18, 0, Math.PI)], ['d', ...E(0, 60, 58, 18, Math.PI, 2 * Math.PI)], ['d', [-58, -46], [-58, 60]], ['d', [58, -46], [58, 60]]],
    // a bucket with a handle, a little shading
    s3: [E(0, -40, 62, 19, 0, 2 * Math.PI, 26), E(0, -33, 54, 15, 0, Math.PI), E(0, 62, 44, 13, 0, Math.PI), ['d', ...E(0, 62, 44, 13, Math.PI, 2 * Math.PI)], [[-62, -40], [-44, 62]], [[62, -40], [44, 62]], E(0, -40, 70, 48, Math.PI * 1.06, Math.PI * 1.94, 12),
      ...[0, 1, 2, 3].map(k => ['h', [30 + k * 7, -20 + k * 4], [24 + k * 6, 58 - k * 2]])],
  };
  ['api', 'pg', 's3'].forEach((k, i) => {
    const x = ROW[k], t0 = +(tThree + i * .15).toFixed(2), id = `sq-${k}`;
    node({ id, type: 'plot', about: `Blueprint ${i + 1}: a dashed square where the ${NAME[k].toLowerCase()} will stand.`, at: { x, y: 0, z: RZ }, params: { w: SQ, d: SQ, bare: 1 } });
    key(id, 'draw', 0, 0); key(id, 'draw', t0, 0); key(id, 'draw', t0 + .5, 1, 'eio'); key(id, 'solid', 0, 0);
    sketch[k].forEach((stroke, j) => {
      const kind = typeof stroke[0] === 'string' ? stroke[0] : '', raw = kind ? stroke.slice(1) : stroke, sid = `${id}-sketch-${j}`;
      // straight runs cut every ~5 mm (the stroke's spline rounds a corner it has only one point at); curves kept
      const dense = (q) => q.length > 6 ? q : q.flatMap((pt, m) => { if (m === q.length - 1) return [pt]; const nx = q[m + 1], n = Math.max(2, Math.round(Math.hypot(nx[0] - pt[0], nx[1] - pt[1]) / 5)); return Array.from({ length: n }, (_, j) => [pt[0] + (nx[0] - pt[0]) * j / n, pt[1] + (nx[1] - pt[1]) * j / n]); });
      const pts = dense(raw);
      node({ id: sid, type: 'ink', about: `The ${NAME[k].toLowerCase()} sketched in pencil in its blueprint.`, at: { x, y: 0, z: RZ }, params: { pts: pts.map(q => q.map(v => +v.toFixed(1))), w: kind === 'h' ? 1.3 : 2.1, head: 0, col: kind === 'h' ? 'rgba(70,64,58,.5)' : 'rgba(58,53,48,.82)', ...(kind === 'd' && { dash: [6, 5] }) } });
      key(sid, 'draw', 0, 0); key(sid, 'draw', t0 + .18 + j * .025, 0); key(sid, 'draw', t0 + .45 + j * .025, 1, 'eio');
    });
    // its number in a hand circle above the square, its name in hand capitals under it
    const nid = `num-${i + 1}`, nx = x + 46, nz = RZ - SQ / 2 - 42;
    node({ id: nid, type: 'note', about: `The number ${i + 1}, by hand, in a circle.`, at: { x: nx, y: .4, z: nz }, params: { text: String(i + 1), font: 'pen', px: 38, w: 70, stand: 0 } });
    key(nid, 'typed', 0, 0); key(nid, 'typed', t0 + .5, 0); key(nid, 'typed', t0 + .62, 1);
    const ring = Array.from({ length: 17 }, (_, m) => { const a = -1.9 + m / 16 * 6.6; return [Math.cos(a) * 23, Math.sin(a) * 20.5]; });
    node({ id: `${nid}-ring`, type: 'ink', about: `A circle drawn round the number ${i + 1}.`, at: { x: nx, y: 0, z: nz }, params: { pts: ring.map(q => q.map(v => +v.toFixed(1))), w: 2.2, head: 0 } });
    key(`${nid}-ring`, 'draw', 0, 0); key(`${nid}-ring`, 'draw', t0 + .45, 0); key(`${nid}-ring`, 'draw', t0 + .8, 1, 'eio');
    note(`hand-${k}`, `${NAME[k]}, by hand, under its blueprint.`, NAME[k], x - 8, LZ - 4, t0 + .55, { px: 38, w: 460, dur: .45 });
  });
  return 'Scene 4 (scripts/ai-app/friday-night.mjs, comments 33/36): the drawing peels up into the phone lying flat on "build", VibeLens under it; the chat and the link out to ten small figures as teal beads; the note 35 ms / HEALTHY under the fading beads; the blueprint view, "you only need", three numbered blueprints with pencil sketches and hand names.';
}
