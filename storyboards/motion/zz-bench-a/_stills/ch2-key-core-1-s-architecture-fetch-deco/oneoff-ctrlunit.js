function build(p) {
  const g = new THREE.Group(), L = 220, H = 24, W = 90;
  const ON = '#e07a5c', OFF = '#7d8895';
  g.add(rbox(L, H, W, '#86937a', { r: 1.4, bevel: .5, side: '#5f6854' }));
  const tray = rbox(134, 4, 22, '#2f3337', { r: 1, bevel: .3, side: '#24272a' }); tray.position.set(-36, H, -16); g.add(tray);
  const bits = String(p.bits || '10110010');
  for (let k = 0; k < 8; k++) { const b = rbox(12, 3, 13, bits[k] === '1' ? ON : OFF, { r: .8, bevel: .3 }); b.position.set(-36 - 52.5 + k * 15, H + 4, -16); g.add(b); }
  g.add(rod([33, H + 4, -16], [52, H + 4, -16], .7, P.signal));
  const op = rbox(32, 9, 22, '#c9a24e', { r: 1.2, bevel: .4, side: '#a2803a' }); op.position.set(72, H, -16); g.add(op);
  const opt = ink(28, 14, (c, w, h) => txt(c, p.op || 'ADD', w / 2, h / 2 + .3, 7, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .06 }), { ppu: 30 });
  opt.position.set(72, H + 9.15, -16); g.add(opt);
  const name = ink(L - 16, 22, (c, w, h) => txt(c, 'CONTROL UNIT', w / 2, h / 2 + .3, 12, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .06 }), { ppu: 30 });
  name.position.set(0, H + .12, 26); g.add(name);
  return g;
}
function update(g, p, ch) {}
