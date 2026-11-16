// The wafers of the opening: a stack of mirror-bright, patterned wafers (300 mm) piling up on the table, each new one
// sliding out of an oven's door (params.from: where the door is, from the stack's foot, [x, y, z] mm) and landing on top.
// Channel n: how many lie on the stack (between whole numbers the next one is on its way); params.max the most it
// holds; params.gap their spacing (a little more than a real wafer, so the pile reads). Channel eat: wafers taken off the
// top, one after another, toward params.to (the AI racks), 0 → n. params.straight: each wafer square, not turned (its dies line up).
function build(p) {
  const max = Math.max(1, Number(p.max) || 120), o = new THREE.Group();
  const im = new THREE.InstancedMesh(RAM.waferGeo(), RAM.waferMat(true), max); im.castShadow = true; im.receiveShadow = true; im.count = 0;
  o.add(DS.named(im, 'wafer-stack'));
  const fly = DS.named(RAM.wafer(true), 'wafer-flying'); fly.visible = false; o.add(fly);
  const off = DS.named(RAM.wafer(true), 'wafer-leaving'); off.visible = false; o.add(off);
  o.userData.k = { im, fly, off, max, gap: Number(p.gap) || 2.4, from: Array.isArray(p.from) ? p.from.map(Number) : [0, 160, -420], to: Array.isArray(p.to) ? p.to.map(Number) : [400, 300, -300], seen: -1 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, eat = Math.max(0, ch.eat ?? 0), n = Math.max(0, Math.min(k.max, (ch.n ?? 0))), whole = Math.max(0, Math.floor(n) - Math.floor(eat)), f = n - Math.floor(n);
  if (k.seen !== whole) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), r = DS.rng(5);
    for (let i = 0; i < whole; i++) {
      const a0 = r() * 6.283, x0 = (r() - .5) * 4, z0 = (r() - .5) * 4, a = p.straight ? 0 : a0, dx = p.straight ? 0 : x0, dz = p.straight ? 0 : z0;
      k.im.setMatrixAt(i, m.compose(v.set(dx, i * k.gap, dz), q.setFromEuler(e.set(0, a, 0)), s));
    }
    k.im.count = whole; k.im.instanceMatrix.needsUpdate = true; k.seen = whole;
  }
  // the next wafer on its way from the door: out along the floor of the oven, then over onto the stack
  k.fly.visible = f > .001 && n < k.max;
  if (k.fly.visible) {
    const e = DS.ease.inOut(f), [fx, fy, fz] = k.from, ty = whole * k.gap;
    k.fly.position.set(fx * (1 - e), fy + (ty - fy) * e + Math.sin(Math.PI * e) * 60, fz * (1 - e));
    k.fly.rotation.set(Math.sin(Math.PI * e) * .12, e * 1.3, 0);
  }
  // the top wafer leaving toward the racks
  const ef = eat - Math.floor(eat);
  k.off.visible = ef > .001 && whole > 0;
  if (k.off.visible) {
    const e = DS.ease.inOut(ef), [tx, ty, tz] = k.to, y0 = whole * k.gap;
    k.off.position.set(tx * e, y0 + (ty - y0) * e + Math.sin(Math.PI * e) * 80, tz * e);
    k.off.rotation.set(0, e * .8, -Math.sin(Math.PI * e) * .3);
  }
}
