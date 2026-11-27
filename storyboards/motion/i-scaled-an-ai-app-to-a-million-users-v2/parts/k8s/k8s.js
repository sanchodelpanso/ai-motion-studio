// Kubernetes (sheet 03): a porcelain tower: a plinth on four buttress feet, a teal band, a capstone, and a ship's wheel
// lying on its top. spin (turns) turns the wheel; glow (0 → 1) lights its band; busy (0 → 1) the band pulses brighter.
function build(p) {
  const s = Number(p.size) || 120, o = new THREE.Group();
  const lower = slab(s, s * .62, s, mat(P.clay), { r: s * .1, b: s * .06, bb: s * .03 }); o.add(lower);
  // buttress feet: a slanted wedge out from the middle of each side
  for (let i = 0; i < 4; i++) {
    // each side's wedge sits toward one end of it, turning round the tower (the sheet shows one near each outer corner)
    const a = i * Math.PI / 2, g = new THREE.Group(); g.add(plate([[0, 0], [s * .22, 0], [s * .04, s * .5], [0, s * .5]], s * .2, mat(P.clay), { r: 3, b: 2.4 }));
    g.rotation.y = a - Math.PI / 2; g.position.set(Math.sin(a) * s / 2 - Math.cos(a) * s * .26, 0, Math.cos(a) * s / 2 - Math.sin(a) * s * .26); o.add(g);
  }
  const bm = mat(P.teal, { own: true });
  const band = slab(s * .86, s * .16, s * .86, bm, { r: s * .08, b: s * .03, bb: s * .03 }); band.position.y = s * .62; o.add(band);
  const cap = slab(s * .8, s * .22, s * .8, mat(P.clay), { r: s * .1, b: s * .06, bb: s * .03 }); cap.position.y = s * .78; o.add(cap);
  // the wheel: a rim, eight spokes with handles, a hub
  const wheel = new THREE.Group(); wheel.name = 'k8s-wheel';
  const wm = mat('#a3b0ab'), R = s * .3;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 3.2, 12, 64), wm); rim.rotation.x = Math.PI / 2; wheel.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R * .55, 2.2, 10, 48), wm); rim2.rotation.x = Math.PI / 2; wheel.add(rim2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); wheel.add(rod([x * 6, 0, z * 6], [x * R * 1.28, 0, z * R * 1.28], 2.4, wm)); const knob = ball(4, wm); knob.position.set(x * R * 1.3, 0, z * R * 1.3); wheel.add(knob); }
  const hub = disc(9, 6, wm, { b: 2, bb: 1 }); hub.position.y = -3; wheel.add(hub);
  wheel.position.y = s + 5; o.add(wheel);
  o.userData.k = { wheel, bm }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, gl = clamp01(ch.glow ?? 0), busy = clamp01(ch.busy ?? 0);
  k.wheel.rotation.y = -(ch.spin ?? 0) * Math.PI * 2;
  k.bm.emissive.set(P.tealGlow); k.bm.emissiveIntensity = Math.max(gl * .35, busy * .5);
}
