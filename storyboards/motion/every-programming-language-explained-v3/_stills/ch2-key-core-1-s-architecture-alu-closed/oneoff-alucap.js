function build(p) {
  const g = new THREE.Group(), x0 = -132, x1 = 114, H = 44, W = 134;
  const lid = rbox(x1 - x0, H, W, '#86937a', { r: 1.6, bevel: .5, side: '#5f6854' }); lid.position.x = (x0 + x1) / 2; g.add(lid);
  const name = ink(120, 50, (c, w, h) => txt(c, 'ALU', w / 2, h / 2 + .5, 34, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .1 }), { ppu: 30 });
  name.position.set((x0 + x1) / 2 - 10, H + .12, -6); g.add(name);
  const ops = ink(150, 16, (c, w, h) => txt(c, 'ADD · SUB · AND · OR', w / 2, h / 2 + .3, 9, { font: 'cond', weight: 800, col: '#3b4236', align: 'center', base: 'middle', track: .08 }), { ppu: 30 });
  ops.position.set((x0 + x1) / 2 - 10, H + .12, 38); g.add(ops);
  return g;
}
function update(g, p, ch) {}
