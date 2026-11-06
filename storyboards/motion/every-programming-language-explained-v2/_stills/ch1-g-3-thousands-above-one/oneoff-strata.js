// Dozens of faint layers rising into the dark, each a thin outline the size of a code panel, tilted as the panels
// are, fading the higher they go
function build(p) {
  const g = new THREE.Group(), n = Number(p.count) || 40, gap = Number(p.gap) || 8;
  const geo = __shared('stratum', () => new THREE.EdgesGeometry(new THREE.BoxGeometry(150, .8, 96).translate(0, 0, -48)));
  for (let i = 0; i < n; i++) {
    const m = new THREE.LineBasicMaterial({ color: '#7d8a98', transparent: true, opacity: .34 * Math.pow(1 - i / n, 1.4), fog: false });
    const l = new THREE.LineSegments(geo, m); l.position.set(Math.sin(i * 2.3) * 6, i * gap, Math.cos(i * 1.7) * 5); l.rotation.set(-1.2 + Math.PI / 2, Math.sin(i * .9) * .05, 0); g.add(l);
  }
  return g;
}
function update() {}