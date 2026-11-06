// Staging for the web-display hero scene: the signal through the display's cable. Placed where the display is, with
// the display's own face, cable and plug, it lays an orange glowing sleeve over that cable's exact curve (the same
// way the display draws it: from the plug in the board's output, back along the paper and up into the neck). in runs
// the glow from the plug to the monitor, a pale spark at its head; at 1 the whole cable glows. live sends pale sparks
// along it (each whole turn each one runs it once), so a held signal keeps moving.
function build(p) {
  const g = new THREE.Group(), turn = (Number(p.face) || 0) * Math.PI / 180, high = Number(p.plug ?? 10.6);
  const points = Array.isArray(p.cable) && p.cable.length ? p.cable : [[-60, 0], [-120, 0]];
  const R = 2.3, sn = Math.sin(turn), cs = Math.cos(turn), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const spin = (x, z) => [x * cs + z * sn, -x * sn + z * cs];
  const [nx, nz] = spin(0, -17.5), [bx, bz] = spin(0, -1);
  const ground = points.map(([x, z]) => V(x, R, z)), end = ground[ground.length - 1];
  const out = V(nx + bx * 14, R, nz + bz * 14), prev = ground.length > 1 ? ground[ground.length - 2] : out;
  const dir = end.clone().sub(prev).setY(0).normalize(), lift = Math.max(R, high);
  const back = (k, y) => end.clone().addScaledVector(dir, -k).setY(y);
  const way = [back(14, lift), ...(lift > R + 1 ? [back(24, (lift + R) / 2), back(34, R)] : []), ...ground.slice(0, -1).reverse(), out, V(nx + bx * 6, 15, nz + bz * 6), V(nx, 30, nz), V(nx - bx * 3, 30, nz - bz * 3)];
  const curve = new THREE.CatmullRomCurve3(way, false, 'centripetal'), n = Math.max(8, Math.ceil(curve.getLength() / 3));
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, n, R * 1.16, 10, false), glow(P.signal));
  tube.userData.flat = true;
  const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, n, R * 1.9, 10, false), glow(P.signal, .2));
  halo.userData.flat = true;
  const sparkGeo = __shared('cordglow-spark', () => new THREE.SphereGeometry(R * 1.55, 12, 8));
  const head = new THREE.Mesh(sparkGeo, glow(P.signalHot)); head.userData.flat = true;
  const pulses = [0, 1, 2].map(() => { const s = new THREE.Mesh(sparkGeo, glow(P.signalHot)); s.userData.flat = true; g.add(s); return s; });
  g.add(halo, tube, head);
  g.userData = { curve, n, tube, halo, head, pulses };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, k = Math.max(0, Math.min(1, ch.in || 0)), j = Math.round(k * u.n), live = ch.live || 0;
  for (const m of [u.tube, u.halo]) { m.visible = j > 0; m.geometry.setDrawRange(0, j * 60); }
  u.head.visible = j > 0 && j < u.n;
  if (u.head.visible) u.head.position.copy(u.curve.getPointAt(j / u.n));
  u.pulses.forEach((s, i) => {
    const f = live - Math.floor(live) + i / u.pulses.length, e = f - Math.floor(f);
    s.visible = k >= 1 && live > 0;
    if (s.visible) s.position.copy(u.curve.getPointAt(Math.min(1, e)));
  });
}
