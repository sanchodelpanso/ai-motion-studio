// The metal stack over a patch of silicon (cells or transistor level): layers of metal lines, each running across the one below, orange and cream in turn, thinner near the silicon and wider above, joined by grey vias; in builds it up layer by layer, explode lifts the layers apart.
function build(p) {
  const w = p.w || 160, d = p.d || 160, n = p.layers || 6, r = rng(p.seed || 6), g = new THREE.Group(), layers = [];
  g.add(silicon(w, d, 4));
  for (let i = 0; i < n; i++) {
    const pitch = 6 + i * 3.5, width = pitch * .45, across = i % 2 === 0, L = new THREE.Group();
    L.add(lines(Math.floor((across ? w : d) / pitch), across ? d : w, width, 1.6 + i * .5, pitch, i % 2 ? P.metal2 : P.metal, across));
    const vias = []; for (let k = 0; k < 40; k++) vias.push([(r() - .5) * (w - 10), (r() - .5) * (d - 10)]);
    const v = posts(vias, width * .35, 6, P.grey); v.position.y = -6; L.add(v);
    L.userData.base = 10 + i * 7; L.position.y = L.userData.base; g.add(L); layers.push(L);
  }
  g.userData = { layers };
  return g;
}
function update(g, p, ch) {
  const L = g.userData.layers;
  L.forEach((l, i) => { settle(l, ch.in * (L.length + 1) - i, 30, l.userData.base); if (ch.in >= 1) lift(l, ch.explode, i * 22 + 10, l.userData.base); });
}
