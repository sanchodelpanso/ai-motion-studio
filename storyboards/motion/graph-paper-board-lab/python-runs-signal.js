// A signal from a chip to something it runs (board level, 1 unit = 1 mm): the look's orange wire drawn on along the
// board's top (board: [[x, z], …] in world mm, at y = top), down the board's edge as a short upright glowing strip,
// and on along the paper (paper: [[x, z], …], its first point on the board's edge, at y = 0) to where it arrives, a
// spark at its head while it runs; it stays lit once it has arrived. Place it at the world's origin. in draws it on
// from the chip to the end (0: none, 1: all of it).
function build(p) {
  const g = new THREE.Group(), w = p.width || 1.4, top = p.top ?? 3;
  const a = wire(p.board || [[0, 0], [10, 0]], { width: w, y: top + .06 });
  const b = wire(p.paper || [[10, 0], [20, 0]], { width: w, y: .06 });
  // the drop down the board's edge, facing out of it (+z)
  const [dx, dz] = (p.paper || [[10, 0]])[0];
  const drop = new THREE.Mesh(__shared(`sigDrop${w}x${top}`, () => { const q = new THREE.BoxGeometry(w, top + .12, .25); q.translate(0, -(top + .12) / 2, 0); return q; }), glow(P.signal));
  drop.position.set(dx, top + .06, dz + .14); drop.userData.flat = true;
  g.add(a.group, drop, b.group);
  g.userData = { a, b, drop, top };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, La = u.a.length, Lb = u.b.length, L = La + u.top + Lb, reach = Math.max(0, Math.min(1, ch.in)) * L;
  u.a.draw(reach >= L ? 1 : reach / La);
  const k = Math.max(0, Math.min(1, (reach - La) / u.top));
  u.drop.visible = k > 0; u.drop.scale.y = Math.max(.001, k);
  u.b.draw(reach >= L ? 1 : (reach - La - u.top) / Lb);
}
