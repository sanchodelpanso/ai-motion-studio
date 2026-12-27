// The outline of a thing that is still missing (a model, p.src, drawn as lines of teal light only): the free car the
// code has yet to find. in (0 → 1) the lines are drawn.
function build(p) {
  const g = new THREE.Group(), k = { lines: [] }; g.name = 'ghost';
  model(String(p.src), { ready: (grp, m) => {
    m.traverse(q => {
      if (!q.isMesh) return;
      const M = new THREE.Matrix4(); for (let o = q; o; o = o === m ? null : o.parent) { o.updateMatrix(); M.premultiply(o.matrix); }
      const geo = new THREE.EdgesGeometry(q.geometry, Number(p.angle) || 24).applyMatrix4(M);
      const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(P.tealGlow).multiplyScalar(1.5), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      l.frustumCulled = false; l.userData.noInk = true; l.userData.noAO = true; l.renderOrder = 4; g.add(l); k.lines.push(l);
    });
  } });
  const halo = pool(P.tealGlow, Number(p.pool) || 520, 0); g.add(halo); k.halo = halo; g.userData.k = k; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, a = clamp01(ch.in);
  for (const l of k.lines) { l.visible = a > .01; l.material.opacity = .85 * Math.min(1, a * 1.5); l.geometry.setDrawRange(0, Math.floor(l.geometry.attributes.position.count * a / 2) * 2); }
  k.halo.material.opacity = .16 * a;
}
