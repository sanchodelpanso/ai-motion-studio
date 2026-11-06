// The benchmark: a thousand stars orbiting in a disc, glowing points with a bright core, a few warm among the cool
function build(p) {
  const g = new THREE.Group(), n = Number(p.count) || 1000, R = Number(p.r) || 60, geo = __shared('star', () => new THREE.SphereGeometry(.42, 6, 4));
  const warmN = Math.round(n * .12), warm = new THREE.InstancedMesh(geo, glow(P.signalHot), warmN), cool = new THREE.InstancedMesh(geo, glow('#93a6c2'), n - warmN);
  let a = 5; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const m4 = new THREE.Matrix4(); let wi = 0, ci = 0;
  for (let i = 0; i < n; i++) {
    const t = r() * Math.PI * 2, d = Math.pow(r(), .55) * R, arm = Math.sin(t * 2 + d * .06) * R * .13;
    const x = Math.cos(t + d * .02) * (d + arm), z = Math.sin(t + d * .02) * (d + arm), y = (r() - .5) * 4 * (1 - d / R);
    if (i % 8 === 0 && wi < warmN) warm.setMatrixAt(wi++, m4.makeTranslation(x, y, z)); else if (ci < n - warmN) cool.setMatrixAt(ci++, m4.makeTranslation(x, y, z));
  }
  warm.count = wi; cool.count = ci; g.add(warm, cool);
  g.add(new THREE.Mesh(__shared('galcore', () => new THREE.SphereGeometry(R * .022, 12, 8)), glow(P.signalHot)));
  return g;
}
function update() {}