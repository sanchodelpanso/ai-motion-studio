// Bots: a loose cluster of small crimson robots (a Blender model, p.n of them within p.r mm of the node's place, all
// facing p.face radians). in (0 → 1) they land one by one; out (0 → 1) they go out one by one, the far ones first.
function build(p) {
  const n = Number(p.n) || 10, R = Number(p.r) || 120, r = rng((Number(p.seed) || 5) * 71), g = new THREE.Group(), spots = []; g.name = 'bots';
  for (let tries = 0; spots.length < n && tries < 4000; tries++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, x = Math.cos(a) * d, z = Math.sin(a) * d * .82; if (spots.every(s => Math.hypot(s[0] - x, s[1] - z) > 46)) spots.push([x, z]); }
  spots.sort((a, b) => (a[1] - a[0]) - (b[1] - b[0]));
  g.userData.kids = spots.map(([x, z], i) => { const b = model(String(p.src)); b.position.set(x, 0, z); b.rotation.y = (Number(p.face) || 0) + (r() - .5) * .5; b.userData.s = .62 + r() * .3; b.userData.ph = r() * 6.283; g.add(b); return b; });
  return g;
}
function update(g, p, ch, x) {
  const kids = g.userData.kids, n = kids.length, i0 = clamp01(ch.in) * n, o0 = clamp01(ch.out) * n;
  kids.forEach((b, i) => {
    const a = snap(clamp01(i0 - i)), gone = eio(clamp01(o0 - i)), s = b.userData.s * a * (1 - gone);
    b.visible = s > .01; b.scale.setScalar(Math.max(.001, s)); b.position.y = (1 - a) * 40 + Math.max(0, Math.sin(x.t * 5.2 + b.userData.ph)) * 3.2 * a * (1 - gone);
  });
}
