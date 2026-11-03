// The farmstead: the dark chip on its pale yard, ringed by silos; in raises the chip, silos raises them one by one.
function build(p) {
  const g = new THREE.Group(), w = p.size || 34, n = p.silos || 10, r = rng(p.seed || 7);
  g.add(box(w + 46, .6, w + 34, P.yard));
  const c = chip(w, 3.6, 12); c.position.y = .6; g.add(c);
  const silos = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * .9 + i / (n - 1) * Math.PI * 1.25, rad = w * .5 + 12 + (i % 2) * 4;
    const s = silo(3.6 + r() * 1.2, 9 + r() * 6); at(s, Math.cos(a) * rad, .6, Math.sin(a) * rad * .85); g.add(s); silos.push(s);
  }
  const shed = barn(9, 6, 3.5); at(shed, w * .5 + 14, .6, w * .5 + 6); g.add(shed);
  g.userData = { chip: c, silos, shed };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  rise(u.chip, ch.in); rise(u.shed, ch.in);
  u.silos.forEach((s, i) => rise(s, ch.silos * u.silos.length - i));
}
