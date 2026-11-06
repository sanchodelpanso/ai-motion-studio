// Electricity as a physical thing: tiny golden sparks racing along a path [[x, y, z], …] (closed: a loop), in lanes
// parallel lanes gap apart (a bus, its copper rails drawn when rails is yes), n to a lane at speed units a second on
// the clock (t0: the take's start in the video), each a hot core with a short fading tail. flow is how many run (0
// none, 1 all, joining in a random order, so a stream thickens and thins); with flash [x, y, z, w, d] a plate there
// flashes each time a spark arrives (the pins it enters, the circuit it hits). Solid under the x-ray: the current is
// what the x-ray shows.
function build(p) {
  const g = new THREE.Group(), closed = p.closed === 'yes';
  const pts = (p.pts || [[0, 0, 0], [40, 0, 0]]).map(q => new THREE.Vector3(q[0], q[1], q[2]));
  if (closed) pts.push(pts[0].clone());
  const lanes = Math.max(1, Math.round(Number(p.lanes) || 1)), gap = Number(p.gap) || 1.2, n = Math.max(1, Math.round((Number(p.n) || 6) * (closed ? 3 : 1)));
  const size = Number(p.size) || .8, r = rng(Number(p.seed) || 7);
  // a lane: the path moved sideways in the ground plane by its place in the bus, measured along its length
  const lane = off => {
    const q = pts.map((v, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b.x - a.x, dz = b.z - a.z;
      if (closed && (i === 0 || i === pts.length - 1)) { const a2 = pts[pts.length - 2], b2 = pts[1]; dx = b2.x - a2.x; dz = b2.z - a2.z; }
      const l = Math.hypot(dx, dz) || 1;
      return new THREE.Vector3(v.x - dz / l * off, v.y, v.z + dx / l * off);
    });
    const at = [0];
    for (let i = 1; i < q.length; i++) at.push(at[i - 1] + q[i].distanceTo(q[i - 1]));
    return { q, at, L: at[at.length - 1] || 1 };
  };
  const paths = Array.from({ length: lanes }, (_, k) => lane((k - (lanes - 1) / 2) * gap));
  if (p.rails === 'yes') {
    const copper = new THREE.MeshBasicMaterial({ color: new THREE.Color('#4a3416'), fog: false });
    for (const path of paths) for (let i = 1; i < path.q.length; i++) {
      const a = path.q[i - 1], b = path.q[i], len = a.distanceTo(b), m = new THREE.Mesh(new THREE.BoxGeometry(len + gap * .3, .08, Math.max(.12, gap * .28)), copper);
      m.position.set((a.x + b.x) / 2, Math.min(a.y, b.y) - .25, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.userData.flat = true; g.add(m);
    }
  }
  const coreG = new THREE.SphereGeometry(size * .2, 8, 5), tailG = new THREE.SphereGeometry(size * .13, 6, 4);
  const sparks = [];
  paths.forEach((path, k) => {
    for (let i = 0; i < n; i++) {
      const core = new THREE.Mesh(coreG, glow(P.signalHot)), tail = [.55, .28].map(o => new THREE.Mesh(tailG, glow(P.signal, o)));
      tail.forEach((t, j) => t.scale.setScalar(1 - j * .25));
      for (const m of [core, ...tail]) { m.userData.flat = true; m.visible = false; g.add(m); }
      sparks.push({ core, tail, path, phase: (i + r() * .7) / n, order: r(), jitter: .7 + r() * .6 });
    }
  });
  let flash = null;
  if (Array.isArray(p.flash)) {
    const [x, y, z, w, d] = p.flash.map(Number);
    const plate = new THREE.Group(), e = Math.max(.12, Math.min(w, d) * .05), bm = glow(P.signal, .85);
    for (const [bw, bd, ox, oz] of [[w + e, e, 0, -d / 2], [w + e, e, 0, d / 2], [e, d, -w / 2, 0], [e, d, w / 2, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, .1, bd), bm); b.position.set(ox, .12, oz); b.userData.flat = true; plate.add(b); }
    const halo = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2 * size, .04, d + 1.2 * size), glow(P.signal, .14));
    for (const m of [plate, halo]) { m.position.set(x, y, z); m.userData.flat = true; m.visible = false; g.add(m); }
    flash = { plate, halo };
  }
  g.userData = { solid: true, sparks, flash, speed: Number(p.speed) || 40, t0: Number(p.t0) || 0, closed, size };
  return g;
}
const sparkAt = (path, s, out) => {
  let i = 1;
  while (i < path.at.length - 1 && path.at[i] < s) i++;
  const a = path.q[i - 1], b = path.q[i], f = (s - path.at[i - 1]) / ((path.at[i] - path.at[i - 1]) || 1);
  return out.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
};
function update(g, p, ch, x) {
  const u = g.userData, flow = Math.max(0, Math.min(1, ch.flow ?? 1)), t = u.t0 + x.t;
  let hit = 0;
  for (const s of u.sparks) {
    const on = s.order < flow * 1.0001, L = s.path.L, v = u.speed * s.jitter;
    const f = ((s.phase + t * v / L) % 1 + 1) % 1, head = f * L;
    s.core.visible = on;
    if (on) sparkAt(s.path, head, s.core.position);
    s.tail.forEach((m, j) => {
      let back = head - (j + 1) * u.size * .3;
      if (back < 0 && u.closed) back += L;
      m.visible = on && back >= 0;
      if (m.visible) sparkAt(s.path, back, m.position);
    });
    // how lately it arrived at the path's end: f of its length ago, at its speed
    if (on && !u.closed) hit += Math.exp(-(f * L / v) * 9);
  }
  if (u.flash) {
    const k = Math.min(1, hit);
    u.flash.plate.visible = k > .3; u.flash.halo.visible = k > .06;
    u.flash.halo.scale.set(1 + .25 * k, 1, 1 + .25 * k);
  }
}
