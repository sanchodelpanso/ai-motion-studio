// One cache line: 64 bytes fetched as one, the row around the byte that was asked for. A pale shallow tray (10.4 mm
// square) holding 8 × 8 coral cubes (0.9 mm, on a 1.2 mm pitch), each like the byte (coral resin with a glow of its
// own). read runs 0 → 64: the core reads along it, row by row, each cube flaring white and lifting as it is read, then
// settling a shade darker: read, already there.
const N = 8, PITCH = 1.2, CUBE = .9, TW = N * PITCH + 1, TH = .45, RIM = .4;
function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'cache-line'); o.add(root);
  const pale = mat('#f3c4b0', { rough: .45, env: .6 });
  root.add(named(rbox(TW, TH, TW, pale, { r: .2 }), 'tray'));
  for (const [x, z, w, d] of [[-(TW - RIM) / 2, 0, RIM, TW], [(TW - RIM) / 2, 0, RIM, TW], [0, -(TW - RIM) / 2, TW, RIM], [0, (TW - RIM) / 2, TW, RIM]]) root.add(at(rbox(w, .5, d, pale, { r: .15 }), x, TH, z));
  const g = new ADD.RoundedBoxGeometry(CUBE, CUBE, CUBE, 2, .14); g.translate(0, CUBE / 2, 0);
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: P.coral, emissiveIntensity: .9, roughness: .3 });
  const im = named(new THREE.InstancedMesh(g, m, N * N), 'bytes'); im.castShadow = true; im.receiveShadow = true; root.add(im);
  const c = new THREE.Color(P.coral);
  for (let i = 0; i < N * N; i++) im.setColorAt(i, c);
  o.userData.im = im;
  return o;
}
const __m = new THREE.Matrix4(), __q = new THREE.Quaternion(), __p = new THREE.Vector3(), __s = new THREE.Vector3(), __c = new THREE.Color(), __h = new THREE.Color();
function update(o, p, ch) {
  const im = o.userData.im, r = Math.max(0, Math.min(N * N + 2, ch.read || 0)), base = new THREE.Color(P.coral), hot = new THREE.Color('#fff0e8');
  for (let i = 0; i < N * N; i++) {
    const row = Math.floor(i / N), col = i % N, k = r - i, fl = k > 0 && k < 1.6 ? Math.sin(Math.PI * k / 1.6) : 0;
    __p.set((col - (N - 1) / 2) * PITCH, TH + fl * 1.5, (row - (N - 1) / 2) * PITCH);
    im.setMatrixAt(i, __m.compose(__p, __q.identity(), __s.setScalar(1 + fl * .45)));
    im.setColorAt(i, __c.copy(base).lerp(hot, fl).multiplyScalar(k >= 1.6 ? .78 : 1));
  }
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
}
