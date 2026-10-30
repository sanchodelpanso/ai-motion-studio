// A ring of pale silos (the board's capacitors) round the chip; count raises them one at a time,
// clockwise (seen from above) from the far-left one.
function build(p) {
  const g = new THREE.Group();
  const n = Math.max(1, Math.round(p.count != null ? p.count : 10));
  const R = p.radius != null ? p.radius : 16;
  const sr = p.siloR != null ? p.siloR : 2.2;
  const sh = p.siloH != null ? p.siloH : 9;
  const a0 = -Math.PI * 3 / 4; // far-left (−x, −z)
  const silos = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + i * Math.PI * 2 / n; // increasing a with z toward the viewer runs clockwise from above
    const s = at(silo(sr, sh), Math.cos(a) * R, 0, Math.sin(a) * R);
    s.visible = false; s.scale.y = .001;
    g.add(s);
    silos.push(s);
  }
  g.userData = { silos };
  return g;
}

function update(g, p, ch) {
  const u = g.userData, c = Math.max(0, Math.min(u.silos.length, ch.count || 0));
  for (let i = 0; i < u.silos.length; i++) rise(u.silos[i], c - i);
}
