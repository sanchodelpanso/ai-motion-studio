function build(p) {
  const g = new THREE.Group(), L = 200, H = 30, W = 86;
  g.add(rbox(L, H, W, '#86937a', { r: 2, bevel: .6, side: '#5f6854' }));
  const tray = rbox(132, 3, 24, '#2f3337', { r: 1.2, bevel: .3, side: '#24272a' }); tray.position.set(-24, H, -8); g.add(tray);
  const bits = String(p.bits || '00000000');
  for (let k = 0; k < 8; k++) { const on = bits[k] === '1'; const b = rbox(12, 3, 16, on ? '#e07a5c' : '#7d8895', { r: .8, bevel: .3 }); b.position.set(-24 - 52.5 + k * 15, H + 3, -8); g.add(b); }
  const op = rbox(44, 12, 30, '#c9a24e', { r: 1.2, bevel: .4, side: '#a2803a' }); op.position.set(70, H, -8); g.add(op);
  const opF = ink(44, 30, (c, w, h) => txt(c, p.op || 'ADD', w / 2, h / 2 + .5, 16, { col: '#26282c', align: 'center', base: 'middle' }), { ppu: 30, lit: false });
  opF.position.set(70, H + 12.1, -8); g.add(opF);
  const face = ink(L, H - 6, (c, w, h) => txt(c, 'CONTROL UNIT', w / 2, h / 2 + .5, 16, { col: '#f1e9d3', align: 'center', base: 'middle' }), { ppu: 30, lit: false });
  face.rotation.x = Math.PI / 2; face.position.set(0, H / 2, W / 2 + .08); g.add(face);
  return g;
}
function update(g, p, ch) {}
