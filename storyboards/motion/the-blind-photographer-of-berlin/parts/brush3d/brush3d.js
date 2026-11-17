// A retoucher's fine brush built in 3D, held over the desk: a long black lacquered handle, a nickel ferrule, a tuft of
// dark sable drawn to a point. The node is the tip (touching the paper); the handle rises back along -x at params.angle°.
// params.len (mm), params.path [[dx, dz], …] (a glide on channel u), params.from / params.away ([dx, dz] mm).
// Channels: in (slid in), out (slid away), u, dab (the tip lifts 0 → 1, a few mm).
function lathe(profile, seg) { return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), seg || 32); }
function build(p) {
  const len = Number(p.len) || 180, ang = (Number(p.angle) || 32) * Math.PI / 180;
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const tilt = new THREE.Group(); tilt.rotation.z = Math.PI / 2 - ang; body.add(tilt);
  // built along +y from the tip, then laid back at the angle
  const hair = new THREE.Mesh(lathe([[0, 0], [1.6, 4], [2.6, 10], [2.7, 13], [0, 13]]), new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: .9 }));
  const ferrule = new THREE.Mesh(lathe([[0, 12], [2.9, 12], [3.4, 26], [0, 26]]), new THREE.MeshStandardMaterial({ color: '#dcdcd8', metalness: .6, roughness: .28, envMapIntensity: 1.3 }));
  const handle = new THREE.Mesh(lathe([[0, 25], [3.6, 25], [4.4, 50], [3.8, len * .8], [2.2, len], [0, len + 1]]), new THREE.MeshStandardMaterial({ color: '#141212', roughness: .25, metalness: .1, envMapIntensity: 1 }));
  for (const m of [hair, ferrule, handle]) { m.castShadow = true; tilt.add(m); }
  o.userData.k = { body, tilt, path: Array.isArray(p.path) && p.path.length > 1 ? p.path : null, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [700, 300] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  let gx = 0, gz = 0;
  if (k.path) { const u = DS.clamp01(ch.u ?? 0) * (k.path.length - 1), i = Math.min(k.path.length - 2, Math.floor(u)), f = u - i, a = k.path[i], b = k.path[i + 1]; gx = a[0] + (b[0] - a[0]) * f; gz = a[1] + (b[1] - a[1]) * f; }
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out + gx, 1.5 + (1 - e) * 40 + DS.clamp01(ch.dab ?? 0) * 6, k.from[1] * (1 - e) + k.away[1] * out + gz);
}
