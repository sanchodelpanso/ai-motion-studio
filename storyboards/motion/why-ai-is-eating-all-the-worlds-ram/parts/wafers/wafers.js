// The wafers of the opening: a stack of mirror-bright, patterned wafers (300 mm) piling up on the table, each new one
// sliding out of an oven's door (params.from: where the door is, from the stack's foot, [x, y, z] mm) and landing on top.
// Channel n: how many lie on the stack (between whole numbers the next one is on its way); params.max the most it
// holds; params.gap their spacing (a little more than a real wafer, so the pile reads). Channel eat: wafers taken off the
// top, one after another, toward params.to (the AI racks), 0 → n. params.straight: each wafer square, not turned (its dies line up).
// params.stream (2026-11-16, review): a stream instead of one wafer at a time: each wafer takes that many counts of n
// to travel, so several are on their way at once and none jumps; params.path [[x, y, z] × 4] its way from the stack's
// foot: deep inside the oven (where it grows in), the oven's mouth, the open door's tip, and over the stack.
// params.rack (2026-11-16, review, sheet B): the stack stands in a cobalt pan between four knurled grey posts, one
// narrow stack of the sheets' rack, and travels with it.
function build(p) {
  const max = Math.max(1, Number(p.max) || 120), o = new THREE.Group();
  const im = new THREE.InstancedMesh(RAM.waferGeo(), RAM.waferMat(true), max); im.castShadow = true; im.receiveShadow = true; im.count = 0;
  o.add(DS.named(im, 'wafer-stack'));
  const fly = DS.named(RAM.wafer(true), 'wafer-flying'); fly.visible = false; o.add(fly);
  const off = DS.named(RAM.wafer(true), 'wafer-leaving'); off.visible = false; o.add(off);
  const L = Math.max(0, Number(p.stream) || 0), flies = [];
  for (let i = 0; i < Math.ceil(L) + 1 && L > 0; i++) { const m = DS.named(RAM.wafer(true), `wafer-stream-${i + 1}`); m.visible = false; o.add(m); flies.push(m); }
  const path = Array.isArray(p.path) && p.path.length === 4 ? p.path.map(a => new THREE.Vector3(...a.map(Number))) : null;
  let base = 0;
  if (p.rack) {
    // the pan: the trays' cobalt pan, the stack on its floor; four knurled posts at its corners, a little taller than the stack
    const rack = DS.named(new THREE.Group(), 'wafer-rack'); o.add(rack);
    const pan = new THREE.Mesh(RAM.trayGeo(), DS.mat('memory')); pan.castShadow = pan.receiveShadow = true; rack.add(DS.named(pan, 'wafer-rack-pan'));
    base = RAM.trayGeo().userData.floorTop ?? 3;
    const postH = Number(p.rack) > 1 ? Number(p.rack) : max * (Number(p.gap) || 2.4) + 30;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = DS.cyl(8, postH, 'metal.steel', { seg: 14 }); post.position.set(sx * 176, 0, sz * 176); post.castShadow = true; rack.add(post);
      for (let r = 1; r < postH / 9; r++) { const ring = new THREE.Mesh(DS.shared('waferRackKnurl', () => new THREE.TorusGeometry(8.1, .9, 5, 14)), DS.mat('graphite.400')); ring.rotation.x = Math.PI / 2; ring.position.set(sx * 176, r * 9, sz * 176); rack.add(ring); }
      const cap = DS.cyl(10, 6, 'graphite.700', { seg: 14 }); cap.position.set(sx * 176, postH, sz * 176); rack.add(cap);
    }
    for (const sz of [-1, 1]) { const rail = DS.box(352, 6, 6, 'memory', { bevel: 1 }); rail.position.set(0, postH - 14, sz * 176); rack.add(rail); }
  }
  // each wafer's turn on the stack (the same draws as update's), so a streaming one lands already turned to it
  const ang = [], rr = DS.rng(5); for (let i = 0; i < max; i++) { ang.push(rr() * 6.283); rr(); rr(); }
  o.userData.k = { im, fly, off, flies, L, path, base, ang, max, gap: Number(p.gap) || 2.4, from: Array.isArray(p.from) ? p.from.map(Number) : [0, 160, -420], to: Array.isArray(p.to) ? p.to.map(Number) : [400, 300, -300], seen: -1 };
  return o;
}
// where a streaming wafer is at u (0 → 1) along its way, and how it is turned
const __wv = new THREE.Vector3();
function streamAt(k, u, top, out) {
  const [P0, P1, P2, P3] = k.path;
  if (u < .3) { const e = u / .3; out.lerpVectors(P0, P1, e); return 0; }
  if (u < .72) { const e = (u - .3) / .42; out.lerpVectors(P1, P2, e); return -Math.atan2(P2.y - P1.y, Math.hypot(P2.z - P1.z, P2.x - P1.x)); }
  // off the door's tip and down onto the stack, as a weight falls: out first, then down
  const e = (u - .72) / .28, ty = top;
  out.set(P2.x + (P3.x - P2.x) * DS.ease.out(e), P2.y + (ty - P2.y) * e * e + Math.sin(Math.PI * e) * 18, P2.z + (P3.z - P2.z) * DS.ease.out(e));
  return Math.sin(Math.PI * e) * .16;
}
function update(o, p, ch) {
  const k = o.userData.k, eat = Math.max(0, ch.eat ?? 0), n = Math.max(0, Math.min(k.max, (ch.n ?? 0))), whole = Math.max(0, Math.floor(n) - Math.floor(eat)), f = n - Math.floor(n);
  if (k.seen !== whole) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), r = DS.rng(5);
    for (let i = 0; i < whole; i++) {
      const a0 = r() * 6.283, x0 = (r() - .5) * 4, z0 = (r() - .5) * 4, a = p.straight ? 0 : a0, dx = p.straight ? 0 : x0, dz = p.straight ? 0 : z0;
      k.im.setMatrixAt(i, m.compose(v.set(dx, k.base + i * k.gap, dz), q.setFromEuler(e.set(0, a, 0)), s));
    }
    k.im.count = whole; k.im.instanceMatrix.needsUpdate = true; k.seen = whole;
  }
  if (k.L > 0 && k.path) {
    // the stream: wafer j is on its way while n runs from max(0, j + 1 − L) to j + 1, and lands as n reaches j + 1
    k.fly.visible = false;
    let used = 0;
    for (let j = Math.floor(n); j < Math.min(k.max, Math.floor(n) + Math.ceil(k.L) + 1) && used < k.flies.length; j++) {
      const s0 = Math.max(0, j + 1 - k.L), u = (n - s0) / (j + 1 - s0);
      if (u <= 0 || u >= 1) continue;
      const m = k.flies[used++], tilt = streamAt(k, u, k.base + j * k.gap, m.position);
      m.visible = true; m.rotation.set(tilt, (p.straight ? 0 : k.ang[j]) - (1 - u) * .8, 0);
      m.scale.setScalar(Math.min(1, .2 + u / .12 * .8));
    }
    for (let i = used; i < k.flies.length; i++) k.flies[i].visible = false;
  } else {
    // the next wafer on its way from the door: out along the floor of the oven, then over onto the stack
    k.fly.visible = f > .001 && n < k.max;
    if (k.fly.visible) {
      const e = DS.ease.inOut(f), [fx, fy, fz] = k.from, ty = k.base + whole * k.gap;
      k.fly.position.set(fx * (1 - e), fy + (ty - fy) * e + Math.sin(Math.PI * e) * 60, fz * (1 - e));
      k.fly.rotation.set(Math.sin(Math.PI * e) * .12, e * 1.3, 0);
    }
  }
  // the top wafer leaving toward the racks
  const ef = eat - Math.floor(eat);
  k.off.visible = ef > .001 && whole > 0;
  if (k.off.visible) {
    const e = DS.ease.inOut(ef), [tx, ty, tz] = k.to, y0 = k.base + whole * k.gap;
    k.off.position.set(tx * e, y0 + (ty - y0) * e + Math.sin(Math.PI * e) * 80, tz * e);
    k.off.rotation.set(0, e * .8, -Math.sin(Math.PI * e) * .3);
  }
}
