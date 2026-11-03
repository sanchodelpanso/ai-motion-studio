// A paper map of a coast: land cut from warm-grey paper, lying a little raised on the board, with places as pins (p.places
// "name:x:z" separated by "|"); in drops the land on, places rises the pins one after another.
function build(p) {
  const g = new THREE.Group(), r = rng(p.seed || 4), w = p.w || 600, d = p.d || 360, pts = [];
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, k = .78 + r() * .22; pts.push([Math.cos(a) * w / 2 * k, Math.sin(a) * d / 2 * k]); }
  const land = slab(pts, 1.6, P.land, P.landEdge); g.add(land);
  const places = String(p.places || '').split('|').filter(Boolean).map(s => { const [name, x, z] = s.split(':'); const m = pin(P.fail, 16); m.position.set(Number(x) || 0, 1.6, Number(z) || 0); g.add(m); return m; });
  g.userData = { land, places };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  settle(u.land, ch.in, 40);
  u.places.forEach((m, i) => rise(m, (ch.places ?? 1) * u.places.length - i));
}
