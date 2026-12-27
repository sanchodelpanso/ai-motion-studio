// The street corner (a Blender model: a block of the city in ceramic and the pavement round it; the pavement's outer
// corner is the node's place, the block lies behind it, toward −x and −z). seam (0 → 1): a hair-thin seam of teal
// light along the foot of the curb, laid outward from the corner.
function build(p) {
  // overcast, in the rain: the block throws no shadow over the street (its contact shading still seats it)
  const g = model(String(p.src), { ready: (root) => root.traverse(q => { if (q.isMesh && !/pavement/.test(q.name)) q.customDepthMaterial = __noShadow; }) }); g.name = 'corner';
  const R = 75, o = 3.5, L = 1700, pts = [];
  for (let x = -L; x < -R; x += 20) pts.push([x, o]);
  for (let a = 90; a >= 0; a -= 6) { const r = a * Math.PI / 180; pts.push([-R + (R + o) * Math.cos(r), -R + (R + o) * Math.sin(r)]); }
  for (let z = -R - 20; z > -L; z -= 20) pts.push([o, z]);
  const n = pts.length - 1, lw = Number(p.lw) || 3.2, pos = new Float32Array((n + 1) * 6), idx = [];
  for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * lw / 2, nz = dx / l * lw / 2, q = pts[i]; pos.set([q[0] + nx, 0, q[1] + nz, q[0] - nx, 0, q[1] - nz], i * 6); if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: P.tealGlow, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  m.position.y = 1.4; m.userData.flat = true; m.userData.noAO = true; m.customDepthMaterial = __noShadow; m.frustumCulled = false; m.renderOrder = 2;
  const halo = pool(P.tealGlow, 700, 0); halo.position.set(-R * .3, .3, -R * .3);
  g.add(m, halo); g.userData.k = { m, halo, n, mid: Math.round(n / 2) };
  return g;
}
function update(g, p, ch) {
  const k = g.userData.k, s = clamp01(ch.seam);
  k.m.visible = s > .004; k.m.material.opacity = Math.min(1, s * 3); k.m.material.color.set(P.tealGlow).multiplyScalar(1 + 1.1 * s);
  // laid outward from the corner: the drawn stretch grows both ways from the middle
  const half = Math.round(ease(s) * k.mid); k.m.geometry.setDrawRange(Math.max(0, k.mid - half) * 6, half * 12);
  k.halo.material.opacity = .2 * s;
}
