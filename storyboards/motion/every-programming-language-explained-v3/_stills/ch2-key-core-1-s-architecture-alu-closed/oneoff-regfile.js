function build(p) {
  const g = new THREE.Group();
  const rows = p.rows || [['R0', '00000000'], ['R1', '10110010'], ['R2', '00000001'], ['R3', '01100100']];
  const N = rows.length, RX = 14, W = 170, H = 24, L = N * RX + 12, hot = p.hot ?? 1, dst = p.dst ?? 0;
  const ON = '#e07a5c', OFF = '#7d8895';
  const body = rbox(L, H, W, '#2f3337', { r: 1.6, bevel: .5, side: '#24272a' }); body.position.z = 12; g.add(body);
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
    rows.forEach(([n], i) => txt(c, n, 6 + RX / 2 + i * RX, h / 2 + .4, 6.5, { font: 'mono', weight: 600, col: (i === hot || i === dst) ? '#ff6a3d' : '#e9e4d8', align: 'center', base: 'middle' }));
  }, { ppu: 30, lit: false });
  face.rotation.x = Math.PI / 2; face.position.set(0, H / 2, 12 + W / 2 + .08); g.add(face);
  const name = ink(L - 4, 22, (c, w, h) => txt(c, 'REGISTERS', w / 2, h / 2 + .3, 10, { font: 'cond', weight: 800, col: '#e9e4d8', align: 'center', base: 'middle', track: .04 }), { ppu: 30, lit: false });
  name.position.set(0, H + .12, 78); g.add(name);
  const hx = x0 + hot * RX, y = H + 4.2, a = hx - 6.5, b = hx + 6.5, z0 = -61, z1 = 61;
  for (const [u, v] of [[[a, y, z0], [b, y, z0]], [[b, y, z0], [b, y, z1]], [[b, y, z1], [a, y, z1]], [[a, y, z1], [a, y, z0]]]) g.add(rod(u, v, .7, P.signal));
  const bus = p.bus ?? 30;
  for (let k = 0; k < 8; k++) { const z = -52.5 + k * 15; g.add(rod([L / 2, H * .55, z], [L / 2 + bus, H * .55, z], .55, P.signal)); }
  return g;
}
function update(g, p, ch) {}
