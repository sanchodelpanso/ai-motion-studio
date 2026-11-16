// An AI model, as the video draws it (ai-needs-memory): a wide field of tiny number tiles lying on a sheet, every tile a
// number, and, to write each word, a copy of the whole field streaming off it in one long ribbon into the chip
// (params.to: the chip's place from the field's middle, [x, y, z]). Channel stream: 0 → 1 the first word's pass, 1 → 2
// the next (each pass the ribbon runs from the field into the chip and ends). params.cols × params.rows tiles.
function build(p) {
  const cols = Number(p.cols) || 26, rows = Number(p.rows) || 14, pitch = Number(p.pitch) || 17, o = new THREE.Group();
  const W = cols * pitch, D = rows * pitch, r = DS.rng(31);
  const sheet = DS.sheet(W + 40, D + 40, (c, cw, cd) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = 20 + i * pitch, y = 20 + j * pitch; c.fillStyle = '#f7f1e3'; DS.rr(c, x + 1, y + 1, pitch - 2, pitch - 2, 1.5); c.fill();
      c.strokeStyle = 'rgba(40,32,24,.25)'; c.lineWidth = .3; c.stroke();
      const v = (r() * 2 - 1).toFixed(2).replace('0.', '.');
      DS.text(c, v, x + pitch / 2, y + pitch / 2, pitch * .26, { face: 'code', col: '#4a4038', align: 'center', base: 'middle' });
    }
  }, { ppu: 6, color: '#efe6d2', curl: 2 });
  o.add(DS.named(sheet, 'model-sheet'));
  const N = cols * rows, tileG = DS.shared('modelTile', () => new ADD.RoundedBoxGeometry(pitch * .8, 1.2, pitch * .8, 1, .4).translate(0, .6, 0));
  const im = new THREE.InstancedMesh(tileG, new THREE.MeshStandardMaterial({ color: '#f7efe0', emissive: DS.color('ai'), emissiveIntensity: .25, roughness: .5 }), N);
  im.castShadow = true; im.count = 0; o.add(DS.named(im, 'model-ribbon'));
  const to = Array.isArray(p.to) ? p.to.map(Number) : [420, 50, -100];
  o.userData.k = { im, cols, rows, pitch, W, D, N, to };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, s = Math.max(0, ch.stream ?? 0), f = s - Math.floor(s), m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  let c = 0;
  if (f > .001) {
    for (let idx = 0; idx < k.N; idx++) {
      const i = idx % k.cols, j = Math.floor(idx / k.cols), order = 1 - (i / k.cols) * .7 - (j / k.rows) * .3;   // the tiles nearest the chip go first
      const u = DS.clamp01(f * 1.6 - (1 - order) * .6); if (u <= 0 || u >= 1) continue;
      const x0 = -k.W / 2 + (i + .5) * k.pitch, z0 = -k.D / 2 + (j + .5) * k.pitch, [tx, ty, tz] = k.to, e = DS.ease.inOut(u);
      const x = x0 + (tx - x0) * e, y = 2 + Math.sin(Math.PI * e) * 70 + (ty - 2) * e, z = z0 + (tz - z0) * e, s1 = 1 - e * .7;
      m.compose(v.set(x, y, z), q, sc.set(s1, 1, s1)); k.im.setMatrixAt(c++, m);
    }
  }
  k.im.count = c; k.im.instanceMatrix.needsUpdate = true;
}
