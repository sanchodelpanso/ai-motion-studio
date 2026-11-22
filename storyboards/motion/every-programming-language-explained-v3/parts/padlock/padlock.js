// The admin flag (chapter 3, scene 14 "the flag that decides whether you are an admin"; creator, comment 555: the padlock
// read as a lock where the voice says flag): a small toggle switch on the paper, a dark satin base with a cream label
// "is_admin" and its two settings, 0 NO and 1 YES; a steel lever leaning to NO. open 0 → 1 the lever flips over to YES
// (its knob lit: a switch that is on); red 0 → 1 the label turns the alarm red and blinks slowly (it flipped by mistake).
// (The type keeps its name, padlock, and its channels, so the scene's clips drive it as before.)
function __plC(v) { return Math.max(0, Math.min(1, v)); }
const __plLean = .62;
function build(p) {
  const g = new THREE.Group(), U = {};
  const base = rbox(54, 5, 40, P.board, { r: 3.5, bevel: .8, side: P.boardSide }); g.add(base);
  // the label: the flag's name and its two settings, printed on a cream card set into the base
  U.label = ink(48, 34, (c, w, d, s) => {
    const red = s.red || 0, on = s.on || 0;
    c.fillStyle = red > .5 ? P.wrong : P.card; rr(c, 0, 0, w, d, 2.4); c.fill();
    const ink2 = red > .5 ? P.card : P.ink;
    // the slot at the back with its two settings at its ends, the flag's name large at the front
    c.fillStyle = red > .5 ? 'rgba(0,0,0,.35)' : P.board; rr(c, w / 2 - 11, 6.3, 22, 3.4, 1.7); c.fill();
    const mark = (x, big, small, lit) => { c.globalAlpha = lit ? 1 : .4; txt(c, big, x, 7.2, 6, { font: 'mono', weight: 600, col: ink2, align: 'center', base: 'middle' }); txt(c, small, x, 12.6, 3.2, { font: 'mono', weight: 500, col: ink2, align: 'center', base: 'middle' }); c.globalAlpha = 1; };
    mark(5.5, '0', 'NO', on < .5); mark(w - 5.5, '1', 'YES', on >= .5);
    txt(c, 'is_admin', w / 2, 25, 8, { font: 'mono', weight: 500, col: ink2, align: 'center', base: 'middle' });
  }, { ppu: 14, lit: false, state: { red: 0, on: 0 } });
  U.label.position.set(0, 5.05, 0); U.label.material.depthWrite = false; U.label.castShadow = false; g.add(U.label);
  // the lever: a steel stem and its knob, pivoting in the slot (left: NO, right: YES)
  U.lever = new THREE.Group(); U.lever.position.set(0, 5.2, -9); g.add(U.lever);
  const steel = __shared('plSteel', () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#c3c7cc'), metalness: .92, roughness: .22, clearcoat: .3, envMapIntensity: 1.3 }));
  const stem = new THREE.Mesh(__shared('plStem2', () => new THREE.CylinderGeometry(1.1, 1.5, 13, 24).translate(0, 6.5, 0)), steel); U.lever.add(stem);
  U.knobMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#c3c7cc'), metalness: .6, roughness: .3, clearcoat: .4 });
  U.knob = new THREE.Mesh(__shared('plKnob2', () => new THREE.SphereGeometry(2.6, 28, 18)), U.knobMat); U.knob.position.y = 13.5; U.lever.add(U.knob);
  U.steel = new THREE.Color('#c3c7cc');
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); U.label.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch, x) {
  const U = g.userData, open = __plC(ch.open ?? 0), red = __plC(ch.red ?? 0), on = __plC(ch.on ?? 1), t = Number(x?.t ?? 0);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on) * (Number(p.size) || 1)); // (comment 384) size: how many times its first size
  // the flip: an eased throw with a small overshoot as it lands on YES
  const e = open < .5 ? 2 * open * open : 1 - Math.pow(-2 * open + 2, 2) / 2, over = Math.sin(Math.PI * open) * .08 * (open > .5 ? 1 : 0);
  U.lever.rotation.z = __plLean - 2 * __plLean * e - over;
  U.knobMat.color.copy(U.steel).lerp(new THREE.Color(P.signal), Math.round(e * 20) / 20);
  U.knobMat.emissive = U.knobMat.emissive || new THREE.Color(0, 0, 0); U.knobMat.emissive.set(P.signal).multiplyScalar(.35 * e);
  // red: the label turns the alarm red once flipped by mistake, blinking slowly by its brightness
  const blink = red > .5 ? (.5 - .5 * Math.cos(t * Math.PI * 2 / 1.4)) : 0;
  reink(U.label, { red: red > .5 ? 1 : 0, on: e >= .5 ? 1 : 0 });
  U.label.material.color = U.label.material.color || new THREE.Color(1, 1, 1); U.label.material.color.setScalar(1 - Math.round(blink * .18 * 40) / 40);
}
