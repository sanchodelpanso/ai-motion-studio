// Coins (a Blender model drawn many times): stacks standing in a row along x (p.stacks "3|4|5|6" high, p.gap apart),
// and a stream of the same coins leaving in an arc to p.dx, p.dz. stacks (1 → 0): the standing coins go, from the top
// down. rate (0 → 1) how many are in the stream; pour (mm) how far they have gone: a constant speed.
function build(p) {
  const hs = String(p.stacks || '3|4|5|6').split('|').map(Number), gapX = Number(p.gap) || 105, T = 8.5, r = rng(31), k = { q: new THREE.Object3D(), rest: [], n: Number(p.n) || 80 };
  hs.forEach((h, s) => { for (let j = 0; j < h; j++) k.rest.push([(s - (hs.length - 1) / 2) * gapX + (r() - .5) * 3.5, j * T, (r() - .5) * 3.5, j / h]); });
  k.seeds = Array.from({ length: k.n }, () => [r(), r(), r(), r(), Math.floor(r() * hs.length)]);
  k.hs = hs; k.gapX = gapX;
  const g = instanced(String(p.src), k.rest.length + k.n, (im) => { k.im = im; });
  g.name = 'coins'; g.userData.k = k; return g;
}
function update(g, p, ch) {
  const k = g.userData.k; if (!k.im) return;
  const q = k.q, keep = clamp01(ch.stacks), rate = clamp01(ch.rate), L = Number(p.len) || 520, dx = Number(p.dx) || 420, dz = Number(p.dz) || 40, f = (ch.pour || 0) / L, y0 = Number(p.y) || 0;
  k.rest.forEach((d, i) => { q.position.set(d[0], y0 + d[1], d[2]); q.rotation.set(0, 0, 0); q.scale.setScalar(d[3] < keep ? 1 : 1e-4); q.updateMatrix(); k.im.setMatrixAt(i, q.matrix); });
  for (let i = 0; i < k.n; i++) {
    const d = k.seeds[i], s = ((d[0] + f) % 1 + 1) % 1, sx = (d[4] - (k.hs.length - 1) / 2) * k.gapX, top = y0 + k.hs[d[4]] * 8.5;
    q.position.set(sx + (dx - sx) * s + (d[1] - .5) * 30 * s, top * (1 - s) + Math.sin(s * Math.PI) * (130 + d[2] * 70), (dz + (d[3] - .5) * 90) * s);
    q.rotation.set(s * 5 * (d[1] - .5), 0, s * 6 * (d[2] - .3)); q.scale.setScalar(d[3] < rate ? Math.max(1e-4, Math.min(1, s / .05, (1 - s) / .06)) : 1e-4); q.updateMatrix(); k.im.setMatrixAt(k.rest.length + i, q.matrix);
  }
  k.im.instanceMatrix.needsUpdate = true;
}
