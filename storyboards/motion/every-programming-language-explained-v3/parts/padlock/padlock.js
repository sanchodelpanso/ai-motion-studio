// A padlock (chapter 3, scene 14 "the flag that decides whether you are an admin"): a small steel padlock on the paper by
// the code that guards something. open 0 → 1 its shackle springs up and turns; red 0 → 1 its body turns red and blinks
// slowly (the alert is the lock itself).
function __plC(v) { return Math.max(0, Math.min(1, v)); }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.body = rbox(40, 34, 18, '#b9bec4', { r: 4, side: '#8e9399' }); g.add(U.body);
  U.mats = (Array.isArray(U.body.material) ? U.body.material : [U.body.material]).map(m => m.clone()); U.body.material = Array.isArray(U.body.material) ? U.mats : U.mats[0]; U.base = U.mats.map(m => m.color.clone());
  const hole = rbox(6, 10, 2, '#2b2d31', { r: 2 }); hole.position.set(0, 10, 9.2); g.add(hole);
  U.sh = new THREE.Group(); U.sh.position.set(-11, 34, 0); g.add(U.sh);
  const sh = new THREE.Mesh(__shared('plShackle', () => new THREE.TorusGeometry(11, 2.6, 10, 20, Math.PI)), mat('#9da1a8')); sh.position.x = 11; U.sh.add(sh);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, open = __plC(ch.open ?? 0), red = __plC(ch.red ?? 0), on = __plC(ch.on ?? 1), t = Number(x?.t ?? 0);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on));
  const e = open < .5 ? 2 * open * open : 1 - Math.pow(-2 * open + 2, 2) / 2;
  U.sh.position.y = 34 + 12 * e; U.sh.rotation.y = -1.2 * e;
  const k = red * (.72 + .28 * Math.cos(t * Math.PI * 2 / 1.4)), r = new THREE.Color('#c4323b');
  U.mats.forEach((m, i) => { m.color.copy(U.base[i]).lerp(r, Math.round(k * 24) / 24); });
}
