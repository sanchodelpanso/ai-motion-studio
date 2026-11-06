// The look's pointer as a chunky orange arrow (board level, 1 unit = 1 mm): a square shaft and a four-sided head
// pointing straight down, its tip at the node's origin; place it over what it points at and move it with keys on at.y.
// in: 0 not there, 1 there (it is shown whole: it comes into the frame from above on at.y, it never pops).
function build(p) {
  const g = new THREE.Group(), a = pointer(p.len || 34, { col: P.signal });
  g.add(a.group);
  g.userData = { a };
  return g;
}
function update(g, p, ch) {
  g.userData.a.group.visible = ch.in > 0;
}
