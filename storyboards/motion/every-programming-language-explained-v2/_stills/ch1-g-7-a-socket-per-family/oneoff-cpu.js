// The one processor all four programs run on: a black package with a gold lid lit from within, its foot glowing,
// warm light spilling onto the board, and an amber trace coming in from each program
function build(p) {
  const g = new THREE.Group(), s = 56;
  g.add(rbox(s, 3, s, P.part, { r: 2.5, side: P.partSide }));
  const hero = p.hero !== 'no';
  const lid = rbox(s * .8, 3.6, s * .8, hero ? P.hero : P.partTop, { r: 3, bevel: 1, side: hero ? P.heroSide : P.partSide }); lid.position.y = 3;
  if (hero) { const gm = new THREE.MeshStandardMaterial({ color: P.hero, emissive: '#ff8a1f', emissiveIntensity: .3, roughness: .3, metalness: .55, flatShading: true }); lid.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(() => gm) : gm; }); }
  // a quiet chip's lid is matte, so the key light reads its name instead of washing it out
  if (!hero) lid.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); for (const m of [].concat(o.material)) { m.roughness = .7; m.metalness = .15; } } });
  g.add(lid);
  const label = String(p.label || 'CPU'), pr = printed(s * .7, s * .3, label, { color: hero ? P.heroInk : P.chalk, size: label.length > 5 ? 6 : 9, weight: 800 }); pr.position.y = 6.66; g.add(pr);
  if (hero) {
    g.add(outline(s * .82, s * .82, 1, { col: P.signalHot, y: 6.72 }));
    g.add(outline(s * 1.1, s * 1.1, 2.2, { col: P.signalHot, y: .4 }));
    const L = new THREE.PointLight('#ffa64a', 6000, 240, 2); L.position.set(0, 1, 0); g.add(L);
  }
  for (const pt of (p.inputs || [])) {
    const x = pt[0], z = pt[1], mid = z * .5;
    const w = wire([[x, z], [x, mid], [x * .3, mid * .35], [0, -s * .55]], { width: 2.2, y: .3 }); w.draw(p.run === undefined ? 1 : Number(p.run)); g.add(w.group);
  }
  return g;
}
function update() {}