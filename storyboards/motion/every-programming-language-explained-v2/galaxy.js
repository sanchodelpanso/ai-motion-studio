// The benchmark: a thousand stars orbiting in a disc, glowing points with a bright core, a few warm among the cool;
// it turns slowly on the clock (t0: the scene's start in the video, so it turns on unbroken); in grows it from its core
function build(p) {
  const g = new THREE.Group(), disc = new THREE.Group(), n = Number(p.count) || 1000, R = Number(p.r) || 60, geo = __shared('star', () => new THREE.SphereGeometry(.42, 6, 4));
  const warmN = Math.round(n * .12), warm = new THREE.InstancedMesh(geo, glow(P.signalHot), warmN), cool = new THREE.InstancedMesh(geo, glow('#93a6c2'), n - warmN);
  const r = rng(5), m4 = new THREE.Matrix4(); let wi = 0, ci = 0;
  for (let i = 0; i < n; i++) {
    const t = r() * Math.PI * 2, d = Math.pow(r(), .55) * R, arm = Math.sin(t * 2 + d * .06) * R * .13;
    const x = Math.cos(t + d * .02) * (d + arm), z = Math.sin(t + d * .02) * (d + arm), y = (r() - .5) * 4 * (1 - d / R);
    if (i % 8 === 0 && wi < warmN) warm.setMatrixAt(wi++, m4.makeTranslation(x, y, z)); else if (ci < n - warmN) cool.setMatrixAt(ci++, m4.makeTranslation(x, y, z));
  }
  warm.count = wi; cool.count = ci; disc.add(warm, cool);
  disc.add(new THREE.Mesh(__shared('galcore', () => new THREE.SphereGeometry(1, 12, 8)), glow(P.signalHot)));
  disc.children[2].scale.setScalar(R * .022);
  g.add(disc);
  g.userData = { disc, t0: Number(p.t0) || 0 };
  return g;
}
function update(g, p, ch, x) {
  const u = g.userData, k = Math.max(0, Math.min(1, ch.in ?? 1));
  u.disc.visible = k > .001; u.disc.scale.setScalar(Math.max(.001, ease(k))); u.disc.rotation.y = (u.t0 + x.t) * .06;
}
