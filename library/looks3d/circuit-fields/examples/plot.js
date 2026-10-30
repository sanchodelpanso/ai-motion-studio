// A ploughed plot: a w × d field of soil, its furrows running at turn degrees; plow draws its rows on, in raises it.
function build(p) {
  const g = new THREE.Group(), w = p.w || 60, d = p.d || 40;
  const base = box(w, .5, d, p.light ? P.soilLight : P.soil); g.add(base);
  const f = furrows(w, d, (p.turn || 0) * Math.PI / 180, p.pitch || 2.4, P.furrow); f.group.position.y = .5; g.add(f.group);
  g.userData.ridges = f.ridges; g.userData.rows = f.rows;
  return g;
}
function update(g, p, ch) {
  rise(g, ch.in);
  g.userData.ridges.count = Math.round(Math.max(0, Math.min(1, ch.plow)) * g.userData.rows);
}
