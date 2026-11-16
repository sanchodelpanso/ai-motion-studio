// One tower of HBM, large (sheet C1's exploded tower): a base die and twelve memory dies stacked on it, each thinner than
// paper in life, with columns of through-silicon wires running straight down through all of them. params.s its size
// (mm across, default 60). Channels: open (the floors lift apart, top first, 0 → 1), draw (the blueprint turn: the dies go
// cream with ink edges, the wires light cyan, 0 → 1), glow (the whole tower glows coral: HBM made for AI, 0 → 1), crack
// (one die cracks and slides aside, 0 → 1), up (it rises into place from below, 0 → 1), floors (how many memory dies
// it has: an early tower is 4 high, 1 → 12).
function build(p) {
  const S = Number(p.s) || 60, T = S * .055, o = new THREE.Group(), g = DS.named(new THREE.Group(), 'hbm-tower'); o.add(g);
  const dieM = new THREE.MeshPhysicalMaterial({ color: '#30394c', roughness: .3, metalness: .35, clearcoat: .5, emissive: DS.color('ai'), emissiveIntensity: 0 });
  const baseM = new THREE.MeshPhysicalMaterial({ color: '#23262b', roughness: .4, metalness: .3, emissive: DS.color('ai'), emissiveIntensity: 0 });
  const edgeM = new THREE.LineBasicMaterial({ color: '#2a241d', transparent: true, opacity: 0 });
  const dieG = new ADD.RoundedBoxGeometry(S, T, S * 1.15, 1, T * .2).translate(0, T / 2, 0), edgeG = new THREE.EdgesGeometry(new THREE.BoxGeometry(S, T, S * 1.15).translate(0, T / 2, 0));
  const floors = [];
  for (let j = 0; j < 13; j++) {
    const f = new THREE.Group(), base = j === 0;
    const m = new THREE.Mesh(base ? new ADD.RoundedBoxGeometry(S * 1.08, T * 1.8, S * 1.22, 1, T * .3).translate(0, T * .9, 0) : dieG, base ? baseM : dieM); m.castShadow = m.receiveShadow = true; f.add(m);
    const e = new THREE.LineSegments(base ? new THREE.EdgesGeometry(new THREE.BoxGeometry(S * 1.08, T * 1.8, S * 1.22).translate(0, T * .9, 0)) : edgeG, edgeM); f.add(e);
    g.add(DS.named(f, j ? `hbm-die-${j}` : 'hbm-base')); floors.push(f);
  }
  // the through-silicon wires: thin columns at a grid of points, gold, lit cyan in the drawing
  const wireM = new THREE.MeshStandardMaterial({ color: DS.color('contact'), roughness: .3, metalness: .8, emissive: DS.color('tech'), emissiveIntensity: 0 });
  const wires = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(S * .018, S * .018, 1, 8).translate(0, .5, 0), wireM); w.position.set(-S * .25 + a * S * .25, 0, -S * .3 + b * S * .3); g.add(w); wires.push(w); }
  o.userData.k = { g, floors, dieM, baseM, edgeM, wireM, wires, S, T };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, open = DS.ease.inOut(DS.clamp01(ch.open ?? 0)), draw = DS.clamp01(ch.draw ?? 0), glow = DS.clamp01(ch.glow ?? 0), crack = DS.clamp01(ch.crack ?? 0), up = DS.ease.out(DS.clamp01(ch.up ?? 1));
  k.g.visible = up > .002; k.g.position.y = -(1 - up) * k.S * 1.5; k.g.scale.setScalar(Math.max(.001, .4 + .6 * up));
  const gap = k.T * 1.15 + open * k.S * .17;
  let top = 0;
  const nf = Math.max(1, Math.min(12, ch.floors ?? 12));
  k.floors.forEach((f, j) => {
    const y = j === 0 ? 0 : k.T * 1.8 + (j - 1) * gap; f.position.y = y; f.visible = j <= Math.ceil(nf); if (f.visible) top = y + k.T;
    if (j && j === Math.ceil(nf)) f.scale.set(1, Math.max(.05, nf - Math.floor(nf) || 1), 1); else f.scale.set(1, 1, 1);
    // the cracking die: the fourth, sliding aside and tipping
    if (j === 4) { f.position.x = DS.ease.out(crack) * k.S * 1.1; f.rotation.set(0, 0, crack * .35); f.position.y = y - crack * y * .8; }
  });
  for (const w of k.wires) { w.scale.y = Math.max(.001, top); }
  k.dieM.color.set('#30394c').lerp(new THREE.Color('#efe3c6'), draw); k.dieM.metalness = .35 * (1 - draw); k.dieM.transparent = draw > .01; k.dieM.opacity = 1 - draw * .35;
  k.baseM.color.set('#23262b').lerp(new THREE.Color('#e6d7b6'), draw);
  k.edgeM.opacity = draw;
  k.wireM.emissiveIntensity = draw * 1.3; k.wireM.color.set(DS.color('contact')).lerp(new THREE.Color(DS.color('tech')), draw);
  k.dieM.emissiveIntensity = glow * .55; k.baseM.emissiveIntensity = glow * .3;
}
