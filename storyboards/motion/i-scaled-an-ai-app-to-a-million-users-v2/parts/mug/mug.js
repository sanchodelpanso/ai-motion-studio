// A coffee mug (sheet 03's story props: the coffee-shop analogy, a long night): porcelain, coffee in it, its handle to
// the right. steam (0 → 1, loops) wisps rise; full (0 → 1) how much coffee is left.
function build(p) {
  const r = 30, h = 62, wall = 4, o = new THREE.Group();
  o.add(lathe([[0, 0], [r - 3, 0], [r, 3], [r, h - 2], [r - .8, h], [r - wall + .8, h], [r - wall, h - 2], [r - wall, wall], [0, wall]], mat(P.clay), { seg: 72 }));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(15, 4.6, 14, 40, Math.PI * 1.25), mat(P.clay)); handle.rotation.z = -Math.PI * .62; handle.position.set(r + 4, h * .5, 0); o.add(handle);
  const coffee = disc(r - wall - .2, 1.5, mat('#5b4334'), { b: .4, bb: .2, edges: false }); coffee.position.y = h - 12; coffee.name = 'mug-coffee'; o.add(coffee);
  const steam = new THREE.Group(); steam.name = 'mug-steam';
  for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j <= 12; j++) { const u = j / 12; pts.push([(i - 1) * 9 + Math.sin(u * 6 + i) * 4, h + 6 + u * 46, Math.cos(u * 5 + i) * 3]); } const t = tube(pts, 1.3, mat('#ffffff', { transparent: true, opacity: .5 })); t.userData.noInk = true; t.userData.noAO = true; steam.add(t); }
  o.add(steam); o.userData.k = { steam, coffee, h }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, st = ch.steam ?? 0, full = clamp01(ch.full ?? 1);
  k.coffee.position.y = 6 + (k.h - 18) * full; k.coffee.visible = full > .02;
  k.steam.visible = st > 0; const f = st - Math.floor(st); k.steam.position.y = f * 14; k.steam.children.forEach(t => { t.material.opacity = .5 * Math.sin(f * Math.PI); });
}
