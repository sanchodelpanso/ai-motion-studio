// A padlock (chapter 3, scene 14 "the flag that decides whether you are an admin"): a small steel padlock on the paper by
// the code that guards something. open 0 → 1 its shackle springs up and turns; red 0 → 1 its body turns red and blinks
// slowly (the alert is the lock itself).
function __plC(v) { return Math.max(0, Math.min(1, v)); }
function build(p) {
  const g = new THREE.Group(), U = {};
  // (review 484) a satin body with an eased bevel that catches the key; turning, it becomes the video's alarm red (the
  // red of MANUAL MEMORY), not a pink mix; the shackle a smooth round steel tube with its two legs, no facets
  U.body = rbox(40, 34, 18, '#b9bec4', { r: 4, bevel: 1.2, side: '#8e9399' }); g.add(U.body);
  U.mats = (Array.isArray(U.body.material) ? U.body.material : [U.body.material]).map(m => { const c = m.clone(); if ('roughness' in c) { c.roughness = .34; c.metalness = .08; } if ('clearcoat' in c) { c.clearcoat = .5; c.clearcoatRoughness = .3; } return c; }); U.body.material = Array.isArray(U.body.material) ? U.mats : U.mats[0]; U.base = U.mats.map(m => m.color.clone());
  const hole = rbox(6, 10, 2, '#2b2d31', { r: 2 }); hole.position.set(0, 10, 9.2); g.add(hole);
  U.sh = new THREE.Group(); U.sh.position.set(-11, 34, 0); g.add(U.sh);
  const steel = __shared('plSteel', () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#c3c7cc'), metalness: .92, roughness: .22, clearcoat: .3, envMapIntensity: 1.3 }));
  const sh = new THREE.Mesh(__shared('plShackle2', () => new THREE.TorusGeometry(11, 2.6, 28, 64, Math.PI)), steel); sh.position.x = 11; U.sh.add(sh);
  const leg = (x, l) => { const m = new THREE.Mesh(__shared('plLeg' + l, () => new THREE.CylinderGeometry(2.6, 2.6, l, 28).translate(0, -l / 2, 0)), steel); m.position.x = x; U.sh.add(m); };
  leg(0, 14); leg(22, 5);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, open = __plC(ch.open ?? 0), red = __plC(ch.red ?? 0), on = __plC(ch.on ?? 1), t = Number(x?.t ?? 0);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on) * (Number(p.size) || 1)); // (comment 384) size: how many times its first size
  const e = open < .5 ? 2 * open * open : 1 - Math.pow(-2 * open + 2, 2) / 2;
  U.sh.position.y = 34 + 12 * e; U.sh.rotation.y = -1.2 * e;
  // full red once turned, blinking slowly by its brightness (never back toward the steel)
  const blink = red * .2 * (.5 - .5 * Math.cos(t * Math.PI * 2 / 1.4)), r = new THREE.Color('#e0343f'), rs = new THREE.Color('#b8262f');
  U.mats.forEach((m, i) => { m.color.copy(U.base[i]).lerp(i === 0 && U.mats.length > 1 ? rs : r, Math.round(red * 24) / 24).multiplyScalar(1 - Math.round(blink * 40) / 40); });
}
