// Round hay bales scattered over a w × d stretch of a plot; in raises them.
function build(p) {
  const g = new THREE.Group(), r = rng(p.seed || 5), w = p.w || 50, d = p.d || 30;
  for (let i = 0; i < (p.count || 6); i++) { const h = hay(); at(h, (r() - .5) * w, .5, (r() - .5) * d, r() * Math.PI); g.add(h); }
  return g;
}
function update(g, p, ch) { rise(g, ch.in); }
