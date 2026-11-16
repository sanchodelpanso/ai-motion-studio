// A light table on the desk: a slim dark case with a frosted panel that glows warm white when it is switched on, so the
// negatives laid on it read from below (the creator's review: "the warm glow of a lightbox turning on when the negatives
// appear"). params.w, params.d (mm, the panel), params.h (the case's height). Channel on: 0 dark → 1 lit (it flickers
// once as a tube catches); in / out slide it as a sheet does (params.from, params.away).
function build(p) {
  const w = Number(p.w) || 640, d = Number(p.d) || 260, h = Number(p.h) || 18, rim = 14;
  const o = new THREE.Group(), body = new THREE.Group(); o.add(body);
  const caseMesh = DS.box(w + rim * 2, h, d + rim * 2, '#2c2b2a', { bevel: 3 }); body.add(DS.named(caseMesh, 'lightbox-case'));
  const glass = new THREE.MeshStandardMaterial({ color: '#dedbd3', roughness: .55, metalness: 0, emissive: new THREE.Color('#fff2d9'), emissiveIntensity: 0, envMapIntensity: .4 });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, d), glass); panel.rotation.x = -Math.PI / 2; panel.position.y = h + .25; panel.receiveShadow = true;
  body.add(DS.named(panel, 'lightbox-panel'));
  o.userData.k = { body, glass, h, from: Array.isArray(p.from) && p.from.length === 2 ? p.from : [0, 0], away: Array.isArray(p.away) && p.away.length === 2 ? p.away : [0, 900] };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, e = DS.ease.out(DS.clamp01(ch.in ?? 1)), out = DS.ease.inOut(DS.clamp01(ch.out ?? 0));
  k.body.visible = e > .002 && out < .999;
  k.body.position.set(k.from[0] * (1 - e) + k.away[0] * out, 0, k.from[1] * (1 - e) + k.away[1] * out);
  // a tube catching: a quick dip before it settles at full
  const on = DS.clamp01(ch.on ?? 0), flick = on > .15 && on < .45 ? .35 : 1;
  k.glass.emissiveIntensity = .62 * on * flick;
}


