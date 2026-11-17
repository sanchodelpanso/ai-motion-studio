// A small red flag on a thin wooden stick, built in 3D and stuck upright into what it stands on (a cut-out on a print:
// "the triumphant frame"). params.h (the stick, mm), params.fw / params.fh (the cloth, mm), params.col.
// Channels: in (pushed in from above), out (pulled out and away, params.away [dx, dz]), wave (the cloth's ripple: key it
// up steadily, one per ripple).
function build(p) {
  const h = Number(p.h) || 130, fw = Number(p.fw) || 72, fh = Number(p.fh) || 46;
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, h, 12), new THREE.MeshStandardMaterial({ color: '#b48a5a', roughness: .6 }));
  stick.position.y = h / 2; stick.castShadow = true; body.add(stick);
  const geo = new THREE.PlaneGeometry(fw, fh, 24, 6); geo.translate(fw / 2 + 1.6, h - fh / 2 - 2, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: p.col || '#b8241c', roughness: .65, side: THREE.DoubleSide }));
  cloth.castShadow = true; cloth.material.shadowSide = THREE.DoubleSide; body.add(DS.named(cloth, 'flag'));
  o.userData.k = { body, cloth, base: Float32Array.from(geo.attributes.position.array), fw, h, away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, -900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.away[0] * out, (1 - e) * 120 + out * 160, k.away[1] * out);
  const w = (Number(ch.wave) || 0) * Math.PI * 2, pos = k.cloth.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = k.base[i * 3] - 1.6, f = x / k.fw; pos.array[i * 3 + 2] = Math.sin(f * 5 - w) * 4.5 * f; pos.array[i * 3 + 1] = k.base[i * 3 + 1] - f * f * 3; }
  pos.needsUpdate = true; k.cloth.geometry.computeVertexNormals();
}
