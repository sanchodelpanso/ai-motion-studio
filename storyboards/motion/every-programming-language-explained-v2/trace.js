// A signal running along the board: a thin glowing amber line along pts [[x, z], …] lying on the board, drawn on as run
// goes 0 → 1 with a bright spark at its head
function build(p) {
  const g = new THREE.Group(), w = wire(p.pts || [[0, 0], [40, 0]], { width: 2, y: .3 }); g.add(w.group);
  g.userData = { w };
  return g;
}
function update(g, p, ch) { g.userData.w.draw(Math.max(0, Math.min(1, ch.run ?? 1))); }
