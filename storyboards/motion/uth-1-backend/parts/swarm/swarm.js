// The riders: a crowd of small ink dots flush on the floor, a cloud that narrows to a point. The node's place is the
// point; the cloud lies toward −x (p.len long, p.wide across, p.n dots). in (0 → 1) how many show; flow (mm) the dots
// drift toward the point at a constant speed and pass into it, new ones arriving at the far end.
function build(p) {
  const n = Number(p.n) || 1500, r = rng((Number(p.seed) || 3) * 131);
  const im = new THREE.InstancedMesh(shared('dot', () => new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: P[p.col] || p.col || P.ink, toneMapped: false }), n);
  im.name = 'swarm'; im.frustumCulled = false; im.userData.flat = true; im.userData.noAO = true; im.customDepthMaterial = __noShadow; im.userData.base = new THREE.Color(P[p.col] || p.col || P.ink);
  im.userData.k = { dots: Array.from({ length: n }, () => [r(), (r() + r() + r()) / 1.5 - 1, 2.1 + r() * 1.7, r() * 6.283, r()]), q: new THREE.Object3D() };
  const g = new THREE.Group(); g.add(im); g.userData.im = im; return g;
}
function update(g, p, ch, x) {
  const im = g.userData.im; im.material.color.copy(im.userData.base).multiplyScalar(__S.lit ?? 1);
  const k = im.userData.k, L = Number(p.len) || 620, W = Number(p.wide) || 380, show = clamp01(ch.in), f = (ch.flow || 0) / L, q = k.q, n = k.dots.length;
  for (let i = 0; i < n; i++) {
    const d = k.dots[i], s = ((d[0] + f) % 1 + 1) % 1, env = (s < .2 ? Math.sqrt(s / .2) : Math.pow((1 - s) / .8, 1.85)) * (d[4] > .86 ? 1.55 : 1);
    const sc = d[4] > show ? 0 : d[2] * (Number(p.size) || 1) * Math.min(1, s / .06) * Math.min(1, (1 - s) / .03);
    q.position.set(-L * (1 - s), 1.1, env * W / 2 * d[1] + Math.sin(d[3] + x.t * 1.3) * 2.2 * env); q.scale.setScalar(Math.max(1e-4, sc)); q.updateMatrix(); im.setMatrixAt(i, q.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
}
