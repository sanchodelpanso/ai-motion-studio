function build(p) {
  const g = new THREE.Group();
  const rows = p.rows && p.rows.length ? p.rows : [[41, '10110010']];
  const N = rows.length, RX = 14, W = 146, H = 30, L = N * RX + 12, hot = p.hot ?? -1;
  const ON = '#e07a5c', OFF = '#7d8895', RED = '#d23b2f', CREAM = '#f1e9d3', GREEN = '#3f9a5a';
  g.add(rbox(L, H, W, '#2f3337', { r: 1.6, bevel: .5, side: '#24272a' }));
  const x0 = -L / 2 + 6 + RX / 2;
  const flip = p.flip || null;
  rows.forEach(([n, bits, mark], i) => {
    const x = x0 + i * RX, lift = mark === 'new' ? (p.lift ?? 0) : 0;
    if (mark === 'new') { const t = rbox(RX - 1.5, 2, W - 10, CREAM, { r: .6, bevel: .2 }); t.position.set(x, H + lift - 1, 0); g.add(t); }
    for (let k = 0; k < 8; k++) {
      const on = String(bits)[k] === '1', bad = flip && flip[0] === i && flip[1] === k;
      const b = rbox(bad ? 11 : 10, bad ? 10 : 3, bad ? 13 : 12, bad ? RED : on ? ON : OFF, { r: .8, bevel: .3 });
      b.position.set(x, H + lift + (bad ? 3.5 : 0), -52.5 + k * 15); g.add(b);
    }
  });
  const face = ink(L, H - 6, (c, w, h) => {
    rows.forEach(([n, bits, mark], i) => {
      const x = 6 + RX / 2 + i * RX;
      const col = mark === 'bad' ? '#ff5a4a' : mark === 'ok' ? '#6fd08c' : (i === hot || mark === 'hot') ? '#ff6a3d' : mark === 'new' ? '#f1e9d3' : mark === 'dim' ? '#8a8f94' : '#e9e4d8';
      txt(c, String(n), x, h / 2 + .4, String(n).length > 2 ? 5.6 : 7, { font: 'mono', weight: 600, col, align: 'center', base: 'middle' });
    });
  }, { ppu: 30, lit: false });
  face.rotation.x = Math.PI / 2; face.position.set(0, H / 2, W / 2 + .08); g.add(face);
  if (hot >= 0) {
    const hx = x0 + hot * RX;
    const slider = rbox(12, 12, 8, '#c9a24e', { r: 1, bevel: .4, side: '#a2803a' });
    slider.position.set(hx, H - 4, W / 2 + 5); g.add(slider);
  }
  const ring = (i, col, w) => {
    const hx = x0 + i * RX, y = H + 4.2, a = hx - 6.5, b = hx + 6.5, z0 = -61, z1 = 61;
    for (const [u, v] of [[[a, y, z0], [b, y, z0]], [[b, y, z0], [b, y, z1]], [[b, y, z1], [a, y, z1]], [[a, y, z1], [a, y, z0]]]) g.add(rod(u, v, w, col));
  };
  (p.rings || []).forEach(([i, c]) => ring(i, c === 'red' ? RED : c === 'green' ? GREEN : c === 'ink' ? '#26282c' : P.signal, c === 'red' ? 1.1 : .9));
  if (flip) { const x = x0 + flip[0] * RX, z = -52.5 + flip[1] * 15, s = 11, y = H + 11; for (const [u, v] of [[[x - s, y, z - s], [x + s, y, z - s]], [[x + s, y, z - s], [x + s, y, z + s]], [[x + s, y, z + s], [x - s, y, z + s]], [[x - s, y, z + s], [x - s, y, z - s]]]) g.add(rod(u, v, 1.3, RED)); }
  const arc = (a, b, h, col, tail) => {
    const xa = x0 + a * RX, xb = x0 + b * RX, z = W / 2 - 8, y0 = H + 5, n = 36, pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n; pts.push([xa + (xb - xa) * t, y0 + 4 * h * t * (1 - t), z]); }
    for (let k = 1; k <= n; k++) g.add(rod(pts[k - 1], pts[k], 1.5, (tail && k > n * .8) ? tail : col));
    const e = pts[n], dx = Math.sign(xb - xa), hc = tail || col;
    g.add(rod(e, [e[0] - dx * 2, e[1] + 10, z + 6], 1.5, hc)); g.add(rod(e, [e[0] - dx * 6, e[1] + 9, z - 4], 1.5, hc));
  };
  (p.jumps || []).forEach(([a, b, h, col, tail]) => arc(a, b, h, col === 'red' ? RED : col === 'signal' ? P.signal : '#26282c', tail === 'red' ? RED : tail ? P.signal : null));
  const bus = p.bus ?? 0;
  if (bus > 0) for (let k = 0; k < 8; k++) {
    const z = -52.5 + k * 15, red = (p.busRed || []).includes(k);
    g.add(rod([L / 2, H * .55, z], [L / 2 + bus, H * .55, z], .55, red ? RED : P.signal));
  }
  return g;
}
function update(g, p, ch) {}
