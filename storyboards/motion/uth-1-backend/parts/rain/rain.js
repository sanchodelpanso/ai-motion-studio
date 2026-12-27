// Reports falling: small dots that fall at a constant speed onto a place p.w × p.d at height p.top, from p.h above it
// (p.n of them; p.col, or p.glow k: dots of light). in (0 → 1) how many fall; fall (mm) how far they have fallen;
// swing (0 → 1) the whole shower moves over by p.dx, p.dz and lands at p.top2. heap (0 → 1): the dots that could not be
// put away lie in a growing heap (p.heap of them, p.hr wide, p.hh high) on the place the shower lands on.
function build(p) {
  const n = Number(p.n) || 400, hn = Number(p.heap) || 0, r = rng((Number(p.seed) || 2) * 53), col = P[p.col] || p.col || P.ink;
  const m = p.glow ? new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(Number(p.glow)), toneMapped: false }) : mat(col, { rough: .55, env: .3, own: true });
  const im = new THREE.InstancedMesh(shared('raindot', () => new THREE.SphereGeometry(1, 14, 10)), m, n + hn);
  im.frustumCulled = false; im.castShadow = !p.glow; if (p.glow) { im.userData.flat = true; im.userData.noAO = true; im.customDepthMaterial = __noShadow; }
  const R = Number(p.hr) || 200, HH = Number(p.hh) || 90;
  const rest = Array.from({ length: hn }, () => { const a = r() * 6.2832, rr = Math.sqrt(r()) * R; return [Math.cos(a) * rr, (1 - rr / R) * HH * Math.pow(r(), .6), Math.sin(a) * rr * .72, .8 + r() * .5]; }).sort((a, b) => a[1] - b[1]);
  const g = new THREE.Group(); g.name = 'rain'; g.add(im);
  g.userData.k = { im, n, hn, rest, q: new THREE.Object3D(), seeds: Array.from({ length: n }, () => [r() - .5, r() - .5, r(), .75 + r() * .6, r()]) };
  return g;
}
function update(g, p, ch) {
  const k = g.userData.k, q = k.q, W = Number(p.w) || 400, D = Number(p.d) || 300, H = Number(p.h) || 700, top = Number(p.top) || 0, size = Number(p.size) || 5, IN = clamp01(ch.in), sw = eio(clamp01(ch.swing));
  const ox = sw * (Number(p.dx) || 0), oz = sw * (Number(p.dz) || 0), ty = top + sw * ((Number(p.top2) || top) - top), f = (ch.fall || 0) / H, kw = 1 + sw * ((Number(p.w2) || W) / W - 1);
  for (let i = 0; i < k.n; i++) {
    const d = k.seeds[i], s = ((d[2] + f) % 1 + 1) % 1;
    q.position.set(ox + d[0] * W * kw, ty + H * (1 - s), oz + d[1] * D * kw); q.scale.setScalar(d[4] < IN ? Math.max(1e-4, size * d[3] * Math.min(1, s / .04, (1 - s) / .015)) : 1e-4); q.updateMatrix(); k.im.setMatrixAt(i, q.matrix);
  }
  const shown = clamp01(ch.heap) * k.hn;
  for (let j = 0; j < k.hn; j++) { const d = k.rest[j]; if (p.heapAt === 'start') q.position.set(d[0], top + size * .8 + d[1], d[2]); else q.position.set(ox + d[0] * (sw > .5 ? kw : 1), ty + size * .8 + d[1], oz + d[2] * (sw > .5 ? kw : 1)); q.scale.setScalar(Math.max(1e-4, size * d[3] * snap(clamp01(shown - j)))); q.updateMatrix(); k.im.setMatrixAt(k.n + j, q.matrix); }
  k.im.instanceMatrix.needsUpdate = true;
  if (!p.glow) k.im.material.color.set(P[p.col] || p.col || P.ink);
}
