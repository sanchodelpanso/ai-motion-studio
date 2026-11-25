function build(p) {
  const g = new THREE.Group();
  const rows = p.rows && p.rows.length ? p.rows : [[0, '00000000']];
  const N = rows.length, RX = 18, W = 146, H = p.h || 44, L = N * RX + 14, hot = p.hot ?? -1;
  const ON = '#e07a5c', OFF = '#7d8895';
  g.add(rbox(L, H, W, p.col || '#2f3337', { r: 1.6, bevel: .5, side: p.side || '#24272a' }));
  const x0 = -L / 2 + 7 + RX / 2;
  rows.forEach(([n, bits], i) => {
    const x = x0 + i * RX;
    for (let k = 0; k < 8; k++) {
      const on = String(bits)[k] === '1';
      const b = rbox(12, 3, 12, on ? ON : OFF, { r: .8, bevel: .3 });
      b.position.set(x, H, -52.5 + k * 15); g.add(b);
    }
  });
  const tc = p.text || '#f1e9d3';
  const face = ink(L, H - 4, (c, w, h) => {
    rows.forEach(([n], i) => {
      const x = 7 + RX / 2 + i * RX;
      txt(c, String(n), x, h * .27, p.num || 8, { font: 'mono', weight: 600, col: (p.ring && i === hot) ? '#ff6a3d' : tc, align: 'center', base: 'middle' });
    });
    if (p.name) txt(c, p.name, w / 2, h * .7, p.nameSize || 14, { col: tc, align: 'center', base: 'middle', max: w - 6 });
  }, { ppu: 30, lit: false });
  face.rotation.x = Math.PI / 2; face.position.set(0, H / 2, W / 2 + .08); g.add(face);
  if (hot >= 0) {
    const hx = x0 + hot * RX;
    if (p.slider) { const s = rbox(15, 7, 10, '#c9a24e', { r: 1, bevel: .4, side: '#a2803a' }); s.position.set(hx, H, W / 2 - 6); g.add(s); }
    if (p.ring) {
      const y = H + 4.2, a = hx - 8, b = hx + 8, z0 = -61, z1 = 61, col = p.ringCol || P.signal;
      for (const [u, v] of [[[a, y, z0], [b, y, z0]], [[b, y, z0], [b, y, z1]], [[b, y, z1], [a, y, z1]], [[a, y, z1], [a, y, z0]]]) g.add(rod(u, v, .8, col));
    }
  }
  return g;
}
function update(g, p, ch) {}
