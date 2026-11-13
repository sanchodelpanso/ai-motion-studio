function build(p) {
  const g = new THREE.Group();
  for (const ln of p.lines || []) {
    const pts = ln.pts, col = ln.ink ? '#26282c' : P.signal, r = ln.r ?? .8;
    for (let i = 1; i < pts.length; i++) g.add(rod(pts[i - 1], pts[i], r, col));
    if (ln.arrow !== false) {
      const a = new THREE.Vector3(...pts[pts.length - 2]), b = new THREE.Vector3(...pts[pts.length - 1]), d = b.clone().sub(a).normalize();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 3.2, r * 8, 18), mat(col));
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); cone.position.copy(b.clone().sub(d.clone().multiplyScalar(r * 4))); g.add(cone);
    }
  }
  return g;
}
function update(g, p, ch) {}
