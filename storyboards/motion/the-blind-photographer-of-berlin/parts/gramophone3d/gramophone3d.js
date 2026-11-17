// A horn gramophone built in 3D: a varnished wooden case with a crank, a felt platter turning a black record with a
// red label, a tonearm resting on it, a brass horn flaring up and forward from the back. The horn opens toward the
// node's +z. params.scale (1: a case 220 mm wide), params.from / params.away ([dx, dz] mm).
// Channels: in (set down), out (slid away), spin (the record's turns: key it up steadily).
function lathe(profile, seg) { return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), seg || 64); }
function build(p) {
  const s = Number(p.scale) || 1;
  const wood = new THREE.MeshStandardMaterial({ color: '#5a3018', roughness: .35, metalness: 0, envMapIntensity: .9 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d6ad62', roughness: .3, metalness: .6, envMapIntensity: 1.3 });
  const vinyl = new THREE.MeshStandardMaterial({ color: '#121212', roughness: .22, metalness: .1, envMapIntensity: 1.2 });
  const felt = new THREE.MeshStandardMaterial({ color: '#3b5a3a', roughness: 1 });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const g = new THREE.Group(); g.scale.setScalar(s); body.add(g);
  const box = new THREE.Mesh(new THREE.BoxGeometry(220, 104, 220), wood); box.position.y = 52; box.castShadow = true; box.receiveShadow = true; g.add(box);
  const lidRim = new THREE.Mesh(new THREE.BoxGeometry(228, 8, 228), wood); lidRim.position.y = 108; lidRim.castShadow = true; g.add(lidRim);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(232, 10, 232), wood); plinth.position.y = 5; g.add(plinth);
  const deck = new THREE.Group(); deck.position.set(0, 112, 8); g.add(deck);
  deck.add(new THREE.Mesh(new THREE.CylinderGeometry(88, 88, 5, 64), felt));
  const rec = new THREE.Group(); rec.position.y = 3.2; deck.add(rec);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(86, 86, 1.6, 96), vinyl); disc.castShadow = true; rec.add(disc);
  // the label, and a pale stripe so the turn reads
  const label = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 1.8, 48), new THREE.MeshStandardMaterial({ color: '#a8352a', roughness: .6 })); rec.add(label);
  const mark = new THREE.Mesh(new THREE.BoxGeometry(22, 1.9, 4), new THREE.MeshStandardMaterial({ color: '#e6d6b0', roughness: .6 })); mark.position.x = 13; rec.add(mark);
  for (const r of [40, 52, 64, 76]) { const groove = new THREE.Mesh(new THREE.TorusGeometry(r, .35, 4, 96), vinyl); groove.rotation.x = Math.PI / 2; groove.position.y = .9; rec.add(groove); }
  // the tonearm from the back right corner, its head on the record
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 120, 16), brass); arm.position.set(52, 14, -40); arm.rotation.set(Math.PI / 2, 0, .9); deck.add(arm);
  const sbox = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 12, 24), brass); sbox.position.set(10, 12, -2); sbox.rotation.z = Math.PI / 2; deck.add(sbox);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 22, 20), brass); post.position.set(92, 8, -84); deck.add(post);
  // the horn: a bent neck rising behind the case, then a flare opening forward and up
  const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(92, 120, -84), new THREE.Vector3(96, 200, -110), new THREE.Vector3(60, 250, -90), new THREE.Vector3(20, 262, -40)]), 40, 9, 16), brass);
  neck.castShadow = true; g.add(neck);
  const prof = []; for (let i = 0; i <= 30; i++) { const t = i / 30; prof.push([9 + 110 * Math.pow(t, 3.2), t * 230]); }
  const horn = new THREE.Mesh(lathe(prof, 72), new THREE.MeshStandardMaterial({ color: '#d6ad62', roughness: .32, metalness: .6, envMapIntensity: 1.3, side: THREE.DoubleSide }));
  horn.position.set(20, 262, -40); horn.rotation.set(Math.PI / 2 - .5, 0, 0); horn.castShadow = true; g.add(DS.named(horn, 'horn'));
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 60, 10), brass); crank.position.set(126, 60, 20); crank.rotation.z = Math.PI / 2; g.add(crank);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 22, 16), wood); knob.position.set(158, 72, 20); g.add(knob);
  o.userData.k = { body, rec, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, (1 - e) * 60, k.from[1] * (1 - e) + k.away[1] * out);
  k.rec.rotation.y = -(Number(ch.spin) || 0) * Math.PI * 2;
}
