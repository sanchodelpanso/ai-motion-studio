// A cluster of electrolytic capacitors (board level): cream cans with lavender or blue tops, in loose rows over w × d; in raises them one by one.
function build(p) {
  const n = p.count || 12, w = p.w || 50, d = p.d || 30, r = rng(p.seed || 5), g = new THREE.Group(), caps = [];
  const cols = Math.ceil(Math.sqrt(n * w / d)), rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const rad = 2.6 + r() * 2.2, c = cap(rad, rad * (1.4 + r() * .8), r() < (p.blue ?? .25) ? P.blue : P.lavender);
    at(c, -w / 2 + ((i % cols) + .5) * w / cols + (r() - .5) * 2, 0, -d / 2 + (Math.floor(i / cols) + .5) * d / rows + (r() - .5) * 2);
    g.add(c); caps.push(c);
  }
  g.userData = { caps };
  return g;
}
function update(g, p, ch) {
  const caps = g.userData.caps;
  caps.forEach((c, i) => rise(c, ch.in * (caps.length + 2) / 3 - i / 3));
}
