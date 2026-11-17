// A Soviet box of matches built in 3D: a card box with dark striking strips down its long sides and a printed label on
// top (СПИЧКИ, typed in code). params.w (mm), params.label (the label's word), params.from / params.away ([dx, dz] mm).
// Channels: in (dropped onto the desk), out (slid away).
function build(p) {
  const w = Number(p.w) || 52, d = w * .7, h = w * .3;
  const card = new THREE.MeshStandardMaterial({ color: '#c9b48f', roughness: .85 });
  const strip = new THREE.MeshStandardMaterial({ color: '#3a2418', roughness: 1 });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [card, card, card, card, strip, strip]); box.position.y = h / 2; box.castShadow = true; box.receiveShadow = true; body.add(box);
  const label = DS.print(w - 2, d - 2, (c, W, D) => {
    c.fillStyle = '#efe4c8'; c.fillRect(0, 0, W, D);
    c.fillStyle = '#b3291f'; c.fillRect(0, 0, W, D * .18); c.fillRect(0, D * .82, W, D * .18);
    // a flame over the word
    c.fillStyle = '#c8461f'; c.beginPath(); c.moveTo(W * .5, D * .24); c.quadraticCurveTo(W * .62, D * .4, W * .5, D * .52); c.quadraticCurveTo(W * .38, D * .4, W * .5, D * .24); c.fill();
    DS.text(c, String(p.label || 'СПИЧКИ'), W / 2, D * .72, D * .15, { font: 'plexcyr', face: 'strong', col: '#1d1a17', align: 'center' });
  }, { ppu: 14, depthWrite: true, rough: .8, state: null });
  label.position.y = h + .15; label.receiveShadow = true; body.add(DS.named(label, 'label'));
  o.userData.k = { body, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, (1 - e) * 60, k.from[1] * (1 - e) + k.away[1] * out);
  k.body.rotation.y = (1 - e) * .5;
}
