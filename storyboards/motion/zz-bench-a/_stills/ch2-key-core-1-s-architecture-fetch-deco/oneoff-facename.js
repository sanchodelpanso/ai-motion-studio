function build(p) {
  const g = new THREE.Group();
  const m = ink(p.w || 60, p.h || 14, (c, w, h) => txt(c, p.text || 'ALU', w / 2, h / 2 + .3, p.size || 11, { font: 'cond', weight: 800, col: p.col || P.ink, align: 'center', base: 'middle', track: .08 }), { ppu: 30, lit: false });
  m.rotation.x = Math.PI / 2; g.add(m);
  return g;
}
function update(g, p, ch) {}
