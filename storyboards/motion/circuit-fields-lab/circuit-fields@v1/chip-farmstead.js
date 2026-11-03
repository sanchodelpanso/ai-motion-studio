// The chip farmstead: a pale yard slab, a dark chip package rising out of it, pale pins (low sheds) sliding out
// from its edges. yard raises the slab; in raises the package; pins grows the pins outward.
function build(p) {
  const Y = p.yard || 36, w = p.chipW || 24, h = p.chipH || 4, n = Math.max(1, Math.round(p.pins || 12)), slab = .3;
  const g = new THREE.Group();

  const yard = box(Y, slab, Y, P.yard);
  g.add(yard);

  // the look's chip: its first two children are the package and its top; the rest are the pins
  const c = chip(w, h, n);
  const parts = c.children.slice();
  const pkg = new THREE.Group(); pkg.position.y = slab;
  const pinGroup = new THREE.Group(); pinGroup.position.y = slab;
  const pins = [];
  parts.forEach((m, i) => {
    c.remove(m);
    if (i < 2) { pkg.add(m); return; }
    pinGroup.add(m);
    const px = m.position.x, pz = m.position.z;
    // a pin lies along x if it sits beyond the package's x edges, else along z
    const alongX = Math.abs(px) > w / 2, s = alongX ? Math.sign(px) : Math.sign(pz);
    pins.push({ m, alongX, s, px, pz, len: 1.8 });
  });
  g.add(pkg); g.add(pinGroup);

  g.userData = { yard, pkg, pinGroup, pins, w };
  return g;
}

function update(g, p, ch) {
  const u = g.userData;
  rise(u.yard, ch.yard || 0);
  rise(u.pkg, ch.in || 0);

  const k = Math.max(0, Math.min(1, ch.pins || 0)), e = 1 - Math.pow(1 - k, 3);
  const show = e > .001 && (ch.in || 0) > 0;
  u.pinGroup.visible = show;
  if (!show) return;
  const half = u.w / 2;
  for (const q of u.pins) {
    const l = Math.max(.001, e);
    const c = half + q.len * l / 2;
    if (q.alongX) { q.m.scale.set(l, 1, 1); q.m.position.set(q.s * c, 0, q.pz); }
    else { q.m.scale.set(1, 1, l); q.m.position.set(q.px, 0, q.s * c); }
  }
}
