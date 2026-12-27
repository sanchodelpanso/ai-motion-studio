// A cardboard dial on a small stand: a round face with a pointer, a plate per notch around its upper half
// (params.notches, left to right) and a title plate under it (params.title). Channel notch: where the pointer is (0, 1,
// 2…; between whole values it turns).
function build(p) {
  const o = new THREE.Group(), N = p.notches || ['', ''], R = p.r ?? 170;
  const stand = new THREE.Mesh(boxUV(box(R * 2.4, 40, 120, 0, 20, 0)), card(P.wall, 1)); stand.castShadow = stand.receiveShadow = true; o.add(stand);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 14, 64), card(P.plate, 1)); face.rotation.x = Math.PI / 2; face.position.set(0, 40 + R, 0); face.castShadow = true; o.add(face);
  const hub = named(new THREE.Group(), 'pointer'); hub.position.set(0, 40 + R, 10); o.add(hub);
  const needle = new THREE.Mesh(box(10, R * .85, 6, 0, R * .42, 0), inkMat()); hub.add(needle); const cap = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 10, 24), inkMat()); cap.rotation.x = Math.PI / 2; hub.add(cap);
  o.userData.ang = N.map((_, k) => (N.length === 1 ? 0 : (-70 + 140 * k / (N.length - 1))) * Math.PI / 180);
  N.forEach((t, k) => { const a = o.userData.ang[k], pl = plate(p.pw ?? 190, 58, [t], { depth: 3, name: `notch${k}` }); pl.position.set(Math.sin(a) * R * 1.95, 40 + R + Math.cos(a) * R * 1.55, 4); o.add(pl);
    const tick = new THREE.Mesh(box(5, 24, 4, 0, 0, 0), inkMat()); tick.position.set(Math.sin(a) * R * .9, 40 + R + Math.cos(a) * R * .9, 8); tick.rotation.z = -a; o.add(tick); });
  if (p.title) { const tl = standing(R * 2.4, 70, [p.title], .2, { name: 'title' }); tl.position.set(0, 0, 110); o.add(tl); }
  o.userData.hub = hub;
  return o;
}
function update(o, p, ch) {
  const A = o.userData.ang, n = Math.max(0, Math.min(A.length - 1, ch.notch ?? 0)), a = Math.floor(n), b = Math.min(A.length - 1, a + 1), f = n - a;
  o.userData.hub.rotation.set(0, 0, -(A[a] + (A[b] - A[a]) * f));
}
