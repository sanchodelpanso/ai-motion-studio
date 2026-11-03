// A heatsink (board level): a dark base with thin silver fins along x; in raises the fins one after another, lift raises it apart above what it cools.
function build(p) {
  const hs = heatsink(p.w || 60, p.d || 50, p.h || 28, p.fins || 14), g = new THREE.Group();
  g.add(hs.group);
  g.userData = hs;
  return g;
}
function update(g, p, ch) {
  const u = g.userData, n = u.fins.length;
  u.group.visible = ch.in > 0;
  u.fins.forEach((f, i) => rise(f, ch.in * (n + 4) / 4 - i / 4));
  lift(u.group, ch.lift, (p.h || 28) * 1.6);
}
