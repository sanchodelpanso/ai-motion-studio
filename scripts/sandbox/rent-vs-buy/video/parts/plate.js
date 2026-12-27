// A cardboard plate standing on the table with one or two printed lines (params.lines). Channels: up (0 lying flat on
// the table → 1 standing), face (0 its blank back to the camera → 1 its print).
function build(p) {
  const o = new THREE.Group(), pivot = named(new THREE.Group(), 'pivot'), pl = standing(p.w ?? 300, p.h ?? 100, p.lines || [''], p.lean ?? .15);
  pivot.add(pl); o.add(pivot); o.userData.pivot = pivot; o.userData.pl = pl; return o;
}
function update(o, p, ch) {
  const up = ch.up ?? 1, face = ch.face ?? 1, v = o.userData.pivot;
  v.rotation.set(-(1 - up) * Math.PI / 2 * .98, Math.PI * (1 - eio(face)), 0); v.visible = up > .001 || true; v.scale.setScalar(up > .001 ? 1 : .0001);
}
