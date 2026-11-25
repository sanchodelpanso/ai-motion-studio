function build(p) {
  const g = new THREE.Group(), L = 268, H = 36, W = 138;
  g.add(rbox(L, H, W, '#86937a', { r: 2.4, bevel: .7, side: '#5f6854' }));
  const top = ink(120, 60, (c, w, h) => txt(c, 'ALU', w / 2, h / 2 + 2, 40, { col: '#26282c', align: 'center', base: 'middle' }), { ppu: 20, lit: false });
  top.position.set(-40, H + .08, -6); g.add(top);
  const win = rbox(70, 22, 3, '#1b1d20', { r: 1, bevel: .3 }); win.position.set(88, 7, W / 2 - .5); g.add(win);
  const led = ink(70, 22, (c, w, h) => { if (p.res != null && p.res !== '') txt(c, String(p.res), w / 2, h / 2 + .6, 16, { font: 'mono', weight: 600, col: '#ff6a3d', align: 'center', base: 'middle' }); }, { ppu: 30, lit: false });
  led.rotation.x = Math.PI / 2; led.position.set(88, 18, W / 2 + 1.2); g.add(led);
  return g;
}
function update(g, p, ch) {}
