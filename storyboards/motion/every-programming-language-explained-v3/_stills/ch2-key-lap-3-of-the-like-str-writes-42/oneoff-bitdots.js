function build(p) {
  const g = new THREE.Group(), bits = String(p.bits || '00000000'), d = p.dir || [0, 1], s = p.gap || 5;
  for (let k = 0; k < 8; k++) {
    const on = bits[k] === '1', R = on ? 3.8 : 2.4;
    const m = new THREE.Mesh(__shared('bitDot' + R, () => new THREE.SphereGeometry(R, 18, 12)), on ? glow(P.signal) : mat('#59626b'));
    m.position.set((k - 3.5) * s * d[0], R + .6, (k - 3.5) * s * d[1]); g.add(m);
  }
  return g;
}
function update(g, p, ch) {}
