// A cluster of long barns with slate roofs, turned with the plots; in raises them.
function build(p) {
  const g = new THREE.Group(), r = rng(p.seed || 3), n = p.count || 3;
  for (let i = 0; i < n; i++) { const b = barn(16 + r() * 10, 6 + r() * 2, 3.5 + r() * 1.5); at(b, (r() - .5) * 8, 0, i * 9.5 - n * 4.5); g.add(b); }
  return g;
}
function update(g, p, ch) { rise(g, ch.in); }
