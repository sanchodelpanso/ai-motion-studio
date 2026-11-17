// A censor's pair of scissors built in 3D, lying over the desk: two steel blades crossing at a screw, black lacquered
// finger loops. The blades point along the node's +x (turn it with at.rot); the node is the screw. params.len (the
// blades' length from the screw, mm), params.lift (how high it rides over the desk: over a strip, above the strip),
// params.from / params.away ([dx, dz] mm), params.path [[dx, dz], …]: a glide on channel u.
// Channels: in (slid in), out (slid away), open (0 shut → 1 open, about 34°: a cut is open going back to 0), u.
function blade(len, mirror) {
  // one blade and its arm and loop, as a flat outline in x–z (+z away from the cutting edge), extruded 1.6 mm up
  const m = mirror ? -1 : 1, s = new THREE.Shape();
  s.moveTo(-8, -1.2 * m); s.lineTo(len, -.2 * m);
  s.quadraticCurveTo(len * .6, 5.5 * m, 0, 7.5 * m);
  // the arm runs back into the loop (a lacquered ring laid over its end)
  s.lineTo(-30, 9 * m); s.quadraticCurveTo(-42, 10 * m, -51, 12.5 * m); s.lineTo(-52, 6 * m);
  s.quadraticCurveTo(-40, 2.5 * m, -8, -1.2 * m);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: .4, bevelSize: .5, bevelSegments: 2, curveSegments: 28 });
  g.rotateX(Math.PI / 2);
  return g;
}
function build(p) {
  const len = Number(p.len) || 120, lift = Number(p.lift) || 6;
  const steel = new THREE.MeshStandardMaterial({ color: '#e2e4e7', roughness: .26, metalness: .6, envMapIntensity: 1.4 });
  const lacquer = new THREE.MeshStandardMaterial({ color: '#141312', roughness: .3, metalness: .2, envMapIntensity: 1 });
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const pair = new THREE.Group(); pair.position.y = lift; body.add(pair);
  const halves = [false, true].map((mirror, i) => {
    const h = new THREE.Group(); h.position.y = i * 2.2;
    const m = new THREE.Mesh(blade(len, mirror), steel); m.castShadow = true; m.receiveShadow = true; h.add(m);
    // the loop's lacquer over the steel
    const ring = new THREE.Mesh(new THREE.TorusGeometry(12.3, 3, 10, 40), lacquer); ring.rotation.x = Math.PI / 2; ring.position.set(-62, .8, 18 * (mirror ? -1 : 1)); ring.castShadow = true; h.add(ring);
    pair.add(h); return h;
  });
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5.6, 20), steel); screw.position.y = 1.6; pair.add(screw);
  o.userData.k = { body, halves, path: Array.isArray(p.path) && p.path.length > 1 ? p.path : null, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [900, 0] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  let gx = 0, gz = 0;
  if (k.path) { const u = DS.clamp01(ch.u ?? 0) * (k.path.length - 1), i = Math.min(k.path.length - 2, Math.floor(u)), f = u - i, a = k.path[i], b = k.path[i + 1]; gx = a[0] + (b[0] - a[0]) * f; gz = a[1] + (b[1] - a[1]) * f; }
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out + gx, (1 - e) * 30, k.from[1] * (1 - e) + k.away[1] * out + gz);
  const a = DS.clamp01(ch.open ?? 0) * .3;
  k.halves[0].rotation.y = -a; k.halves[1].rotation.y = a;
}
