// Dozens of faint layers rising into the dark above the code layers: the thousands of languages. Each is a thin outline
// the size of a code layer, tipped as they are, fainter the higher it is; rise brings them up one after another
function build(p) {
  const g = new THREE.Group(), n = Number(p.count) || 36, gap = Number(p.gap) || 12, layers = [];
  const geo = __shared('stratum', () => new THREE.EdgesGeometry(new THREE.BoxGeometry(150, .8, 96).translate(0, 0, -48)));
  for (let i = 0; i < n; i++) {
    const base = .34 * Math.pow(1 - i / n, 1.4);
    const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#7d8a98', transparent: true, opacity: base, fog: false }));
    l.position.set(Math.sin(i * 2.3) * 6, i * gap, Math.cos(i * 1.7) * 5); l.rotation.set(-1.2 + Math.PI / 2, Math.sin(i * .9) * .05, 0);
    l.userData.base = base; l.userData.y0 = i * gap; g.add(l); layers.push(l);
  }
  g.userData = { layers, n };
  return g;
}
function update(g, p, ch) {
  const r = Math.max(0, ch.rise ?? 1) * g.userData.n;
  g.userData.layers.forEach((l, i) => { const f = Math.max(0, Math.min(1, r - i)); l.visible = f > 0; l.material.opacity = l.userData.base * f; l.position.y = l.userData.y0 - (1 - f) * 14; });
}
