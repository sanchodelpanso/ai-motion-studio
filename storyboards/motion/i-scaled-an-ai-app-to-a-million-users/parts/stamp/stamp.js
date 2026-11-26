// A rubber stamp that moves by itself (no hand): a charcoal clay block with a round grip, a thin dark sole (2026-11-26,
// scene 11: the wristband "signed with a secret stamp"). params.w, params.d (the block, mm). Moved by its node's place.
function build(p) {
  const W = Number(p.w) || 62, D = Number(p.d) || 62, o = new THREE.Group(), col = '#3f3f44';
  const mat = () => COL.press(DS.mat(col).clone(), .5);
  const sole = new THREE.Mesh(new THREE.CylinderGeometry(W * .5, W * .5, 5, 40), DS.mat('#2b2a2e')); sole.position.y = 2.5; sole.castShadow = true; o.add(DS.named(sole, 'stamp-sole'));
  const body = new THREE.Mesh(new THREE.LatheGeometry([[0, 5], [W * .54, 5], [W * .56, 9], [W * .54, 22], [W * .4, 28], [W * .2, 34], [W * .15, 48], [W * .17, 62], [W * .3, 70], [W * .36, 80], [W * .33, 90], [W * .2, 96], [0, 97]].map(([r, y]) => new THREE.Vector2(r, y)), 44), mat()); body.castShadow = true; body.receiveShadow = true; o.add(DS.named(body, 'stamp-body'));
  const sh = COL.softShadow(W * 1.1, D * .9, { round: 1, alpha: .6, blur: 7, off: 8 }); o.add(DS.named(sh, 'stamp-shadow')); o.userData.sh = sh;
  return o;
}
function update(o) { COL.keepOnDesk(o.userData.sh, o); }
