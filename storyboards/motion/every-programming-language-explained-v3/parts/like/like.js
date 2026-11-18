// The like: one small orange dot of light, with a paper-white ring so it reads on any ground (likeDot). on 0 → 1 it
// grows in; lost over 0.5 turns it grey (a like that was lost); r is its size, size a multiple of it set per frame
// of the video (wider frames need a bigger dot).
function build(p) {
  const g = new THREE.Group(), d = likeDot(Number(p.r) || 2.4); g.add(d);
  const grey = new THREE.Mesh(new THREE.SphereGeometry((Number(p.r) || 2.4) * 1.02, 20, 12), glow(P.memorySide));
  grey.position.y = (Number(p.r) || 2.4) * .6; g.add(grey);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), transparent: true, opacity: 1, depthWrite: false }));
  ring.position.y = .3; ring.userData.flat = true; g.add(ring);
  g.userData = { d, grey, core: d.children[1], ring, R: Number(p.r) || 2.4 };
  return g;
}
function update(g, p, ch) {
  const k = ease(ch.on ?? 1), lost = (ch.lost ?? 0) > .5;
  // size: how big it is seen (a multiple of r), a channel because this scale is set here every frame
  g.scale.setScalar(Math.max(.001, k) * Math.max(.1, ch.size ?? 1)); g.visible = k > .01;
  g.userData.core.visible = !lost; g.userData.grey.visible = lost;
  accent(g, !lost);
  // ring 0 → 1: an orange ring opening from the dot's rim to about two and a half times its size and fading (a pulse);
  // once per whole number (twice over 0 → 2; a ring per layer crossed over 0 → 4)
  const rk = (ch.ring ?? 0) % 1, u = g.userData;
  u.ring.visible = (ch.ring ?? 0) > 0 && rk > .01 && rk < .99;
  u.ring.scale.setScalar(u.R * (1.3 + rk * 2.0)); u.ring.material.opacity = 1 - rk;
}
