// A processor taken apart round its silicon: the substrate with a ring of pins at the bottom, the lid lifted high
// above (the silicon is its own part, placed between them)
function build(p) {
  const g = new THREE.Group(), s = 220, lidY = Number(p.lid) || 86;
  g.add(rbox(s, 4, s, P.part, { r: 4, side: P.partSide }));
  for (let side = 0; side < 4; side++) for (let k = 0; k < 18; k++) {
    const off = -s * .42 + k * s * .84 / 17, ang = side * Math.PI / 2, b = box(2.4, 1.4, 9, P.legs);
    b.position.set(Math.cos(ang) * (s / 2 + 5) - Math.sin(ang) * off, 0, Math.sin(ang) * (s / 2 + 5) + Math.cos(ang) * off); b.rotation.y = -ang; g.add(b);
  }
  const lid = rbox(s * .9, 6, s * .9, P.partTop, { r: 5, bevel: 1.2, side: P.partSide }); lid.position.y = lidY; g.add(lid);
  return g;
}
function update() {}