// A field of small charcoal clay cubes standing in rows on the paper (2026-11-26, scene 37: "a hundred expensive GPU
// servers running 24 hours a day"): params.cols × params.rows × params.tiers cubes of params.s mm at params.pitch mm (the
// tiers stacked), each with a pale
// chip on its top like the GPU workers. Channel n (0 → 1): how many stand, popping up column by column from the left
// with a small overshoot. Channel lit (0 → 1): their chips lit (running, costing money).
function build(p) {
  const C = Math.max(1, Math.round(Number(p.cols) || 20)), R = Math.max(1, Math.round(Number(p.rows) || 5)), TI = Math.max(1, Math.round(Number(p.tiers) || 1)), pitch = Number(p.pitch) || 46, S = Number(p.s) || 32, col = String(p.color || '#38383b');
  const N = C * R * TI, body = new THREE.BoxGeometry(S, S, S, 1, 1, 1).translate(0, S / 2, 0), chip = new THREE.BoxGeometry(S * .5, S * .08, S * .5).translate(0, S + S * .04, 0);
  const mat = COL.press(DS.mat(col).clone(), .6), cmat = new THREE.MeshStandardMaterial({ color: '#8b8b90', roughness: .6, emissive: new THREE.Color('#e9d9a8'), emissiveIntensity: 0 });
  const cubes = new THREE.InstancedMesh(body, mat, N), chips = new THREE.InstancedMesh(chip, cmat, N); cubes.castShadow = true; cubes.receiveShadow = true; chips.castShadow = false;
  const r = DS.rng(DS.seed('farm' + C + R) * 1000), at = [];
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) { const dx = (r() - .5) * 3, dz = (r() - .5) * 3, rot = (r() - .5) * .12; for (let k = 0; k < TI; k++) at.push([(i - (C - 1) / 2) * pitch + dx, (j - (R - 1) / 2) * pitch + dz, rot + (r() - .5) * .05, k * (S + S * .1)]); }
  const o = new THREE.Group(); o.add(DS.named(cubes, 'farm-cubes')); o.add(DS.named(chips, 'farm-chips')); o.userData.k = { cubes, chips, at, cmat, N, last: -1 };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = DS.clamp01(ch.n ?? 0) * k.N, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  k.cmat.emissiveIntensity = DS.clamp01(ch.lit ?? 0) * .7;
  if (Math.abs(n - k.last) < 1e-4) return; k.last = n;
  for (let i = 0; i < k.N; i++) { const a = DS.clamp01(n - i), s = a <= 0 ? .0001 : a < 1 ? 1 + .18 * Math.sin(a * Math.PI) * (1 - a) - (1 - a) ** 2 : 1, [x, z, rot, y] = k.at[i];
    q.setFromAxisAngle(up, rot); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(Math.max(.0001, s), Math.max(.0001, s), Math.max(.0001, s))); k.cubes.setMatrixAt(i, m); k.chips.setMatrixAt(i, m); }
  k.cubes.instanceMatrix.needsUpdate = true; k.chips.instanceMatrix.needsUpdate = true;
}
