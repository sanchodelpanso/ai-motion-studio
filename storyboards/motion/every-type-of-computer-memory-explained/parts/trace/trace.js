// A path laid on a board or the paper (chapter 4: the long way to memory). style gold: a flat gold trace, the copper
// line a byte travels along; style dots: a dotted coral path, a request on its way, its dots marching along it (run).
// params.pts: its points, [x, y, z] mm from its place (y lifts a point, so a path can run down the ladder's steps);
// grow draws it on from its start, tail takes it up from its start.
const UNIT = new THREE.BoxGeometry(1, 1, 1);
function track(p) {
  const raw = Array.isArray(p.pts) && p.pts.length > 1 ? p.pts : [[0, 0, 0], [100, 0, 0]];
  const pts = raw.map(q => new THREE.Vector3(+q[0] || 0, +q[1] || 0, +q[2] || 0)), at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, at, L: at[at.length - 1] };
}
function pointAt(T, d, out) {
  const { pts, at } = T; let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const a = at[i - 1], b = at[i], k = b > a ? Math.max(0, Math.min(1, (d - a) / (b - a))) : 0;
  return out.copy(pts[i - 1]).lerp(pts[i], k);
}
function build(p) {
  const o = new THREE.Group(), T = track(p), w = p.width ?? 2;
  o.userData.T = T;
  if (p.style === 'dots') {
    const gap = p.gap > 0 ? p.gap : w * 2.4, n = Math.max(1, Math.floor(T.L / gap) + 2);
    const g = new THREE.CylinderGeometry(w / 2, w / 2, w * .35, 20); g.translate(0, w * .175, 0);
    const m = new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 1.1, roughness: .4 });
    const im = named(new THREE.InstancedMesh(g, m, n), 'dots'); im.castShadow = false; im.receiveShadow = true; o.add(im);
    o.userData.dots = { im, gap, n };
  } else {
    const gold = metal(P.gold, .24), segs = [];
    for (let i = 1; i < T.pts.length; i++) {
      const s = new THREE.Mesh(UNIT, gold); s.castShadow = false; s.receiveShadow = true; o.add(s);
      segs.push({ s, a: T.at[i - 1], b: T.at[i], p0: T.pts[i - 1], p1: T.pts[i] });
    }
    o.userData.segs = segs; o.userData.w = w;
  }
  return o;
}
const __v = new THREE.Vector3(), __m = new THREE.Matrix4(), __q = new THREE.Quaternion(), __s = new THREE.Vector3(), __e = new THREE.Euler();
function update(o, p, ch) {
  const u = o.userData, T = u.T, g = Math.max(0, Math.min(1, ch.grow ?? 1)) * T.L, t = Math.max(0, Math.min(1, ch.tail || 0)) * T.L;
  if (u.dots) {
    const { im, gap, n } = u.dots, w = p.width ?? 2, off = ((ch.run || 0) % 1 + 1) % 1 * gap;
    for (let i = 0; i < n; i++) {
      const d = i * gap + off - gap; let sc = 0;
      if (d >= t && d <= g && d >= 0 && d <= T.L) sc = Math.min(1, (g - d) / (gap * .6) + .25, (d - t) / (gap * .6) + .25);
      pointAt(T, Math.max(0, Math.min(T.L, d)), __v); __v.y += .2;
      im.setMatrixAt(i, __m.compose(__v, __q.identity(), __s.set(Math.max(.001, sc), Math.max(.001, sc), Math.max(.001, sc))));
    }
    im.instanceMatrix.needsUpdate = true; o.visible = g > t;
    return;
  }
  for (const S of u.segs) {
    const a = Math.max(S.a, t), b = Math.min(S.b, g), len = S.b - S.a;
    if (b <= a || len <= 0) { S.s.visible = false; continue; }
    S.s.visible = true;
    const pa = S.p0.clone().lerp(S.p1, (a - S.a) / len), pb = S.p0.clone().lerp(S.p1, (b - S.a) / len), dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z;
    const flat = Math.hypot(dx, dz), L = Math.hypot(flat, dy) + (b === S.b && S.b < T.L ? u.w : 0);
    S.s.position.set((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + .15, (pa.z + pb.z) / 2);
    S.s.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, flat), 'YXZ');
    S.s.scale.set(Math.max(.01, L), .3, u.w);
  }
}
