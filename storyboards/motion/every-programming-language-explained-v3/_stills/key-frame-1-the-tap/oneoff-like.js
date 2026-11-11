// The like: one small orange dot of light, with a paper-white ring so it reads on any ground (likeDot). on 0 → 1 it
// grows in; lost over 0.5 turns it grey (a like that was lost); r is its size.
function build(p) {
  const g = new THREE.Group(), d = likeDot(Number(p.r) || 2.4); g.add(d);
  const grey = new THREE.Mesh(new THREE.SphereGeometry((Number(p.r) || 2.4) * 1.02, 20, 12), glow('#9a9ea5'));
  grey.position.y = (Number(p.r) || 2.4) * .6; g.add(grey);
  g.userData = { d, grey, core: d.children[1] };
  return g;
}
function update(g, p, ch) {
  const k = ease(ch.on ?? 1), lost = (ch.lost ?? 0) > .5;
  g.scale.setScalar(Math.max(.001, k)); g.visible = k > .01;
  g.userData.core.visible = !lost; g.userData.grey.visible = lost;
  accent(g, !lost);
}
