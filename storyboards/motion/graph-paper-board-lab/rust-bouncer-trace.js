// A signal running along a path on the floor (board or die level): the look's wire, a flat glowing orange line with a
// soft halo, held just over the floor (y), along points [[x, z], …] from the node's origin, bending at 45° as the look's
// traces do. run draws it on behind a bright spark from its first point to its last, and clears it as the spark
// arrives (0 and 1: nothing), as the look's signals do.
function build(p) {
  const pts = Array.isArray(p.points) && p.points.length >= 2 ? p.points : [[0, 0], [40, 0]];
  const w = wire(pts.map(q => [Number(q[0]), Number(q[1])]), { width: Number(p.width) || 2.4, y: Number(p.y) || .08 });
  const g = new THREE.Group();
  g.add(w.group);
  g.userData = { w };
  return g;
}
function update(g, p, ch) {
  const k = ch.run || 0;
  g.userData.w.draw(k > 0 && k < 1 ? k : 0);
}
