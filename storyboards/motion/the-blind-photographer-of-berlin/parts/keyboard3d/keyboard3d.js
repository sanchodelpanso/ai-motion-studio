// A piano's keys on their own, built in 3D, as a piece of an abandoned upright: ivory-white keys a little yellowed and
// uneven, black keys, the dark wooden key slip and cheeks round them, dust. params.white (how many white keys, from a
// C), params.from / params.away ([dx, dz] mm). The keys run along x; the player's side is +z.
// Channels: in (set down), out (slid away), press (one key, params.key (its index), goes down 0 → 1).
function build(p) {
  const n = Math.max(7, Number(p.white) || 15), kw = 23.5, kd = 150, W = n * kw;
  const ivory = new THREE.MeshStandardMaterial({ color: '#e9e1cc', roughness: .4, metalness: 0, envMapIntensity: .8 });
  const ebony = new THREE.MeshStandardMaterial({ color: '#141210', roughness: .32, metalness: 0, envMapIntensity: 1 });
  const wood = new THREE.MeshStandardMaterial({ color: '#2e1a10', roughness: .42, metalness: 0, envMapIntensity: .8 });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const r = DS.rng(DS.seed('keys' + n) * 1000), keys = [];
  for (let i = 0; i < n; i++) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(kw - 1.2, 18, kd), ivory); k.position.set(-W / 2 + (i + .5) * kw, 9 + 26 - r() * 1.2, kd / 2 - 10);
    k.rotation.x = (r() - .5) * .012; k.castShadow = true; k.receiveShadow = true; body.add(k); keys.push(k);
    if ([0, 1, 3, 4, 5].includes(i % 7) && i < n - 1) { const b = new THREE.Mesh(new THREE.BoxGeometry(13, 12, 95), ebony); b.position.set(-W / 2 + (i + 1) * kw, 26 + 18 + 6, 95 / 2 - 10); b.castShadow = true; body.add(b); }
  }
  // the bed under the keys, the rail behind them, the cheeks at the ends, the slip in front
  const bed = new THREE.Mesh(new THREE.BoxGeometry(W + 60, 26, kd + 40), wood); bed.position.set(0, 13, kd / 2 - 20); bed.receiveShadow = true; bed.castShadow = true; body.add(bed);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W + 60, 70, 34), wood); rail.position.set(0, 35, -27); rail.castShadow = true; body.add(rail);
  for (const sd of [-1, 1]) { const cheek = new THREE.Mesh(new THREE.BoxGeometry(30, 60, kd + 40), wood); cheek.position.set(sd * (W / 2 + 15), 30, kd / 2 - 20); cheek.castShadow = true; body.add(cheek); }
  o.userData.k = { body, keys, key: Number(p.key) || 4, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, (1 - e) * 50, k.from[1] * (1 - e) + k.away[1] * out);
  const key = k.keys[Math.min(k.keys.length - 1, k.key)]; if (key) key.rotation.x = DS.clamp01(ch.press ?? 0) * .06;
}
