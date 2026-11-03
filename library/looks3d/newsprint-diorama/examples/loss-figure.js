// A loss as cut-out letter tiles standing in a row on the board (p.text), paper on crimson; in stands the tiles up one after
// another, crumble knocks them over and scatters them, the last first.
function build(p) {
  const g = new THREE.Group(), wd = word(p.text || '$480B', p.size || 40, { paper: P.fail, ink: P.card, seed: 3 });
  g.add(wd.group);
  g.userData = { tiles: wd.tiles, home: wd.tiles.map(t => t.position.clone()) };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, n = u.tiles.length, r = rng(9);
  u.tiles.forEach((t, i) => {
    rise(t, ch.in * (n + 3) / 3 - i / 3);
    const k = Math.max(0, Math.min(1, (ch.crumble ?? 0) * (n + 2) / 2 - (n - 1 - i) / 2)), e = k * k;
    t.position.set(u.home[i].x + (r() - .5) * 40 * e, 0, u.home[i].z + (r() * 30 + 10) * e);
    t.rotation.x = -e * (1.2 + r() * .35);
  });
}
