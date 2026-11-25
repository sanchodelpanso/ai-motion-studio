function build(p) {
  const g = new THREE.Group();
  const rows = p.rows && p.rows.length ? p.rows : [[41, '10110010']];
  const N = rows.length, RX = 14, W = 146, H = 30, L = N * RX + 12, hot = p.hot ?? 5;
  const ON = '#e07a5c', OFF = '#7d8895';
  g.add(rbox(L, H, W, '#2f3337', { r: 1.6, bevel: .5, side: '#24272a' }));
  const x0 = -L / 2 + 6 + RX / 2;
  rows.forEach(([n, bits], i) => {
    const x = x0 + i * RX;
    for (let k = 0; k < 8; k++) {
      const on = String(bits)[k] === '1';
      const b = rbox(10, 3, 12, on ? ON : OFF, { r: .8, bevel: .3 });
      b.position.set(x, H, -52.5 + k * 15); g.add(b);
    }
  });
  const face = ink(L, H - 6, (c, w, h) => {
    rows.forEach(([n], i) => {
      const x = 6 + RX / 2 + i * RX;
      txt(c, String(n), x, h / 2 + .4, 7, { font: 'mono', weight: 600, col: i === hot ? '#ff6a3d' : '#e9e4d8', align: 'center', base: 'middle' });
    });
  }, { ppu: 30, lit: false });
  face.rotation.x = Math.PI / 2; face.position.set(0, H / 2, W / 2 + .08); g.add(face);
  const hx = x0 + hot * RX;
  const slider = rbox(12, 12, 8, '#c9a24e', { r: 1, bevel: .4, side: '#a2803a' });
  slider.position.set(hx, H - 4, W / 2 + 5); g.add(slider);
  const y = H + 4.2, a = hx - 6.5, b = hx + 6.5, z0 = -61, z1 = 61;
  for (const [u, v] of [[[a, y, z0], [b, y, z0]], [[b, y, z0], [b, y, z1]], [[b, y, z1], [a, y, z1]], [[a, y, z1], [a, y, z0]]]) g.add(rod(u, v, .7, P.signal));
  const bus = p.bus ?? 36;
  for (let k = 0; k < 8; k++) {
    const z = -52.5 + k * 15;
    g.add(rod([L / 2, H * .55, z], [L / 2 + bus, H * .55, z], .55, P.signal));
  }
  return g;
}
function update(g, p, ch) {}
