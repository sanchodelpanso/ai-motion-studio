function build(p) {
  const g = new THREE.Group(), L = 122, H = 32, W = 46;
  g.add(rbox(L, H, W, '#2f3337', { r: 1.6, bevel: .5, side: '#24272a' }));
  const win = rbox(64, 2, 26, '#1b1d20', { r: 1, bevel: .3 }); win.position.set(0, H, -4); g.add(win);
  const led = ink(64, 26, (c, w, h) => txt(c, String(p.value ?? 100), w / 2, h / 2 + .6, 20, { font: 'mono', weight: 600, col: '#ff6a3d', align: 'center', base: 'middle' }), { ppu: 30, lit: false });
  led.position.set(0, H + 2.1, -4); g.add(led);
  const face = ink(L, H - 6, (c, w, h) => txt(c, 'PROGRAM COUNTER', w / 2, h / 2 + .5, 13, { col: '#f1e9d3', align: 'center', base: 'middle', max: w - 6 }), { ppu: 30, lit: false });
  face.rotation.x = Math.PI / 2; face.position.set(0, H / 2, W / 2 + .08); g.add(face);
  return g;
}
function update(g, p, ch) {}
