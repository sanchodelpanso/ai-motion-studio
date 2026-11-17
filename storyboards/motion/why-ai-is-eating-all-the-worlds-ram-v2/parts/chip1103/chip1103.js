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
  const pinG = new THREE.BoxGeometry(.5, .25, 2.2);
  if (cpu) { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = new THREE.Mesh(pinG, gold); a.position.set(-W * .4 + i * W * .1, .5, s * (D / 2 + .8)); spin.add(a); const b = new THREE.Mesh(pinG, gold); b.rotation.y = Math.PI / 2; b.position.set(s * (W / 2 + .8), .5, -D * .4 + i * D * .1); spin.add(b); } }
  else for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(.55, .25, 2.6), gold); a.position.set(-W * .43 + i * W * .107, 1.3, s * (D / 2 + 1.1)); spin.add(a); const leg = new THREE.Mesh(new THREE.BoxGeometry(.5, 2, .25), gold); leg.position.set(a.position.x, .35, s * (D / 2 + 2.3)); spin.add(leg); }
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
