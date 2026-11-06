// Staging only, for the value example's scene (not one of the look's examples): a glowing signal wire lying on what it
// runs over, the look's wire along points [[x, z], …] (from the node's origin) at height y (just above a board's top:
// 3.06), width wide. in draws it on from its first point, a spark at its head; at 1 it lies there whole and glowing.
function build(p) {
  const g = new THREE.Group(), w = wire(p.points || [[-60, 0], [60, 0]], { width: Number(p.width) || 1.8, y: Number(p.y) || .06 });
  g.add(w.group);
  g.userData = { w };
  return g;
}
function update(g, p, ch) {
  g.userData.w.draw(ch.in);
}
