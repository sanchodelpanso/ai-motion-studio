// The stacked AI memory (HBM), one of the four 3D objects: twelve thin grey memory layers on a darker base die, with
// coral wires running straight down through all of them. Lifted it floats tilted toward the camera, turning slowly.
// Channels: lift, spin (as the other 3D objects), layers (how many have dropped in, 0 → 12: the next falls from
// above), wires (the wires lit, 0 → 1), crack (one layer cracks, 0 → 1), dark (the whole stack goes dead grey, 0 → 1).
function build(p) {
  const W = Number(p.w) || 11, D = Number(p.d) || 10, LT = .62, n = 12;
  const o = new THREE.Group(), tilt = DS.named(new THREE.Group(), 'hbm-tilt'), spin = DS.named(new THREE.Group(), 'hbm');
  o.add(tilt); tilt.add(spin);
  const base = DS.box(W * 1.08, .9, D * 1.08, '#3a3b3f', { bevel: .08 }); spin.add(DS.named(base, 'hbm-base'));
  const layers = [];
  for (let i = 0; i < n; i++) {
    const m = DS.box(W, LT * .62, D, i % 2 ? '#b9bcc2' : '#7d8188', { bevel: .04 }); m.position.y = .9 + i * LT; spin.add(DS.named(m, `hbm-layer-${i + 1}`)); layers.push(m);
    m.traverse(q => { if (q.isMesh) { q.castShadow = true; q.material = q.material.clone(); q.material.userData.owner = q.uuid; } });
  }
  // the wires: a grid of thin coral rods through the stack, glowing when lit
  const wm = new THREE.MeshStandardMaterial({ color: '#c8644c', emissive: '#e07a5c', emissiveIntensity: 0, roughness: .5, metalness: .1 });
  const wires = new THREE.Group(), H = .9 + n * LT;
  // showing on the faces the camera sees (the far face and the right, as the stack tips toward the camera) as lines running straight down
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, H, 8), wm); r.position.set(-W * .39 + i * W * .13, H / 2, -D / 2 - .05); wires.add(r); const q = r.clone(); q.position.set(W / 2 + .05, H / 2, -D * .39 + i * D * .13); wires.add(q); }
  wires.visible = false; spin.add(DS.named(wires, 'hbm-wires'));
  // the crack: a jagged dark line across layer 11's face
  const crack = DS.print(W * 1.02, D * 1.02, (c, w, h, s) => { if (!(s?.k > 0)) return; c.strokeStyle = 'rgba(20,16,14,.95)'; c.lineWidth = .32; c.beginPath(); const pts = [[0, h * .35], [w * .22, h * .48], [w * .35, h * .3], [w * .52, h * .55], [w * .7, h * .38], [w, h * .62]]; COL.reveal(c, [pts], s.k, (cc, q) => { cc.beginPath(); q.forEach(([x, y], i2) => i2 ? cc.lineTo(x, y) : cc.moveTo(x, y)); cc.stroke(); }); }, { ppu: 40, y: .9 + 10 * LT + LT * .82 + .02, lit: false, state: { k: 0 } });
  crack.renderOrder = 5; spin.add(crack);
  o.userData.k = { tilt, spin, layers, wires, wm, crack, LT, H };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, L = DS.clamp01(ch.lift ?? 0), E = L * L * (3 - 2 * L);
  k.tilt.position.y = E * (Number(p.float) || 9); k.tilt.rotation.x = E * (Number(p.tilt) || .5);
  k.spin.rotation.y = (Number(ch.spin) || 0) * Math.PI * 2;
  const n = Math.max(0, Math.min(12, Number(ch.layers ?? 12))), dark = DS.clamp01(ch.dark ?? 0);
  k.layers.forEach((m, i) => {
    const f = Math.max(0, Math.min(1, n - i)); m.visible = f > 0;
    // a layer falls from above into its place as its turn comes
    m.position.y = .9 + i * k.LT + (1 - f) * (1 - f) * 14;
    m.traverse(q => { if (q.isMesh) q.material.color.set(dark > 0 ? new THREE.Color(i % 2 ? '#b9bcc2' : '#7d8188').lerp(new THREE.Color('#4a4b4e'), dark) : (i % 2 ? '#b9bcc2' : '#7d8188')); });
  });
  const w = DS.clamp01(ch.wires ?? 0); k.wires.visible = w > 0 && n >= 12; k.wm.emissiveIntensity = w * 1.4 * (1 - dark);
  DS.reprint(k.crack, { k: Math.round(DS.clamp01(ch.crack ?? 0) * 30) / 30 }); k.crack.visible = n >= 11;
}
