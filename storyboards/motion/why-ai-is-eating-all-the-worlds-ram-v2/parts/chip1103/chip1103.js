// Intel's 1103 (1970), one of the four 3D objects: an 18-pin chip of white ceramic with a gold lid and gold pins, its
// maker's logo and number on the lid (never purple). kind 'cpu': a processor instead (a dark square package, gold pins
// round it). Flat on the desk it is its own print; lifted it floats tilted toward the camera and turns slowly.
// params.logo (asset), params.text (the number), params.kind. Channels: lift, spin.
function build(p) {
  const cpu = p.kind === 'cpu', W = cpu ? 30 : 23, D = cpu ? 30 : 8.6, T = cpu ? 2.4 : 2.6;
  const o = new THREE.Group(), tilt = DS.named(new THREE.Group(), 'chip-tilt'), spin = DS.named(new THREE.Group(), 'chip');
  o.add(tilt); tilt.add(spin);
  const body = DS.box(W, T, D, cpu ? '#3b3a38' : '#f2eee6', { bevel: .25 }); body.position.y = 1.2; spin.add(DS.named(body, 'chip-body'));
  body.traverse(q => { if (q.isMesh) q.castShadow = true; });
  const gold = DS.mat('#d4b06a', { material: 'gold' });
  const lidW = cpu ? 14 : 9.6, lidD = cpu ? 14 : 6.2, lid = new THREE.Mesh(new THREE.BoxGeometry(lidW, .25, lidD), gold); lid.position.set(cpu ? 0 : -2.4, 1.2 + T + .12, 0); spin.add(lid);
  // (2026-11-18, notes 461–463: "a bit better fidelity") real package detail: a ceramic seam between two layers, a
  // pin-1 notch and dot, a lid that sits in a shallow frame, side-brazed pins that widen at the shoulder and narrow to a
  // tip, and for the processor a green substrate under a dark package with a gold-ringed die, two rows of finer pins
  const pin = (x, z, s, rot) => {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(new THREE.BoxGeometry(.9, .22, 1.3), gold); sh.position.set(0, 1.25, s * .55); g.add(sh);
    const bend = new THREE.Mesh(new THREE.BoxGeometry(.9, .7, .22), gold); bend.position.set(0, .95, s * 1.2); g.add(bend);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.45, 1.5, .2), gold); leg.position.set(0, -.1, s * 1.2); g.add(leg);
    g.position.set(x, 0, z); if (rot) g.rotation.y = rot; spin.add(g);
  };
  const line = (w, d, y, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .12, d), DS.mat(col, { roughness: .7 })); m.position.y = y; spin.add(m); return m; };
  if (cpu) {
    const sub = DS.box(W + 3, .7, D + 3, '#2f5a3e', { bevel: .15 }); sub.position.y = .5; spin.add(sub);
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { pin(-W * .45 + i * W * .075, s * (D / 2 + 1.5), s); pin(s * (W / 2 + 1.5), -D * .45 + i * D * .075, 1, s * Math.PI / 2); }
    const ring = new THREE.Mesh(new THREE.BoxGeometry(lidW + 1.6, .2, lidD + 1.6), gold); ring.position.y = 1.2 + T + .02; spin.add(ring);
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .12, 20), gold); dot.position.set(-W * .38, 1.2 + T + .06, -D * .38); spin.add(dot);
  } else {
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) pin(-W * .43 + i * W * .107, s * (D / 2), s);
    line(W + .05, D + .05, 1.2 + T * .45, '#d9d2c4');                       // the seam between the two ceramic layers
    const frame = new THREE.Mesh(new THREE.BoxGeometry(lidW + 1, .14, lidD + 1), DS.mat('#c9a35c', { material: 'gold' })); frame.position.set(-2.4, 1.2 + T + .04, 0); spin.add(frame);
    const notch = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .2, 24, 1, false, 0, Math.PI), DS.mat('#b9b1a2', { roughness: .8 })); notch.rotation.y = -Math.PI / 2; notch.position.set(-W / 2 + .02, 1.2 + T + .02, 0); spin.add(notch);
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .1, 16), DS.mat('#8f8676', { roughness: .8 })); dot.position.set(W / 2 - 1.4, 1.2 + T + .05, D / 2 - 1.4); spin.add(dot);
  }
  const id = p.logo || '';
  const mark = DS.print(lidW - .6, lidD - .6, (c, w, h, s) => { const a = DS.asset(id), bare = String(p.text ?? '1103') === ''; if (bare) { if (a) DS.logo(c, id, w * .08, h * .18, w * .84, h * .64); return; } if (a) DS.logo(c, id, w * .08, h * .1, w * .84, h * .45); DS.text(c, String(p.text ?? '1103'), w / 2, h * .86, h * .26, { face: 'numeral', col: '#3a2e1c', align: 'center' }); }, { ppu: 30, y: 1.2 + T + .26, state: { r: DS.ready(id) } });
  mark.position.x = lid.position.x; mark.renderOrder = 3; spin.add(mark);
  if (!cpu && String(p.text ?? '1103') !== '') { const tx = DS.print(W - lidW - 3, D * .7, (c, w, h) => DS.text(c, 'C' + String(p.text ?? '1103'), w / 2, h * .62, h * .3, { face: 'numeral', col: '#5a5246', align: 'center' }), { ppu: 30, y: 1.2 + T + .02 }); tx.position.x = lid.position.x + lidW / 2 + (W - lidW - 3) / 2 + .6; spin.add(tx); }
  o.userData.k = { tilt, spin, mark, id };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, L = DS.clamp01(ch.lift ?? 0), E = L * L * (3 - 2 * L);
  k.tilt.position.y = E * (Number(p.float) || 9); k.tilt.rotation.x = E * (Number(p.tilt) || .55);
  k.spin.rotation.y = (Number(ch.spin) || 0) * Math.PI * 2;
  DS.reprint(k.mark, { r: DS.ready(k.id) });
}
