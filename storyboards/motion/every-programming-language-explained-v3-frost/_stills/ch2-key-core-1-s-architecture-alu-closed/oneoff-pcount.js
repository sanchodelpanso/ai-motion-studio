function build(p) {
  const g = new THREE.Group(), L = 70, H = 26, W = 28;
  g.add(rbox(L, H, W, '#2f3337', { r: 1.4, bevel: .5, side: '#24272a' }));
  const disp = ink(54, 17, (c, w, h) => { c.fillStyle = '#17191b'; c.fillRect(0, 0, w, h); txt(c, String(p.n ?? 41), w / 2, h / 2 + .5, 12, { font: 'mono', weight: 600, col: '#ff6a3d', align: 'center', base: 'middle' }); }, { ppu: 30, lit: false });
  disp.rotation.x = Math.PI / 2; disp.position.set(0, H / 2, W / 2 + .08); g.add(disp);
  const name = ink(L - 4, W - 4, (c, w, h) => { txt(c, 'PROGRAM', w / 2, h * .32, 7.5, { font: 'cond', weight: 800, col: '#e9e4d8', align: 'center', base: 'middle', track: .05 }); txt(c, 'COUNTER', w / 2, h * .7, 7.5, { font: 'cond', weight: 800, col: '#e9e4d8', align: 'center', base: 'middle', track: .05 }); }, { ppu: 30, lit: false });
  name.position.set(0, H + .12, 0); g.add(name);
  return g;
}
function update(g, p, ch) {}
