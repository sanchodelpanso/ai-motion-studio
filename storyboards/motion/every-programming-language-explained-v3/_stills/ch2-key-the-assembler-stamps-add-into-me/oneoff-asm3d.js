function build(p) {
  const g = new THREE.Group();
  const SAGE = '#86937a', SAGES = '#5f6854', CREAM = '#f1e9d3', CREAMS = '#d9ccad', GOLD = '#c9a24e', GOLDS = '#a2803a', ON = '#e07a5c', OFF = '#7d8895';
  g.add(rbox(130, 14, 100, SAGE, { r: 1.4, bevel: .5, side: SAGES }));
  const word = (s, x, y, z, hot) => {
    const q = new THREE.Group(); q.position.set(x, y, z); g.add(q);
    q.add(rbox(22, 9, 14, CREAM, { r: 1.2, bevel: .4, side: CREAMS }));
    const t = ink(20, 12, (c, w, h) => txt(c, s, w / 2, h / 2 + .3, 6.4, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .06 }), { ppu: 30 });
    t.position.y = 9.06; q.add(t);
    if (hot) { const hw = 12.5, hd = 8.5, y2 = 9.6; for (const [a, b] of [[[-hw, y2, -hd], [hw, y2, -hd]], [[hw, y2, -hd], [hw, y2, hd]], [[hw, y2, hd], [-hw, y2, hd]], [[-hw, y2, hd], [-hw, y2, -hd]]]) q.add(rod(a, b, .55, P.signal)); }
  };
  const chute = rbox(28, 4, 50, SAGES, { r: 1, bevel: .3 }); chute.position.set(-48, 14, -28); g.add(chute);
  word('STR', -48, 18, -42, false); word('LDR', -48, 18, -22, false);
  const slot = rbox(30, 3, 22, '#3a3f38', { r: 1, bevel: .3 }); slot.position.set(-48, 14, 18); g.add(slot);
  word('ADD', -48, 17, 18, true);
  const rowsT = [['LDR', '01101001'], ['ADD', '10110010'], ['STR', '11000111'], ['SUB', '10011010']];
  const post = rbox(52, 46, 3, CREAM, { r: 1, bevel: .3, side: CREAMS }); post.position.set(2, 14, -30); g.add(post);
  const face = ink(50, 44, (c, w, h) => {
    c.strokeStyle = P.ink; c.lineWidth = .6; rr(c, 1, 1, w - 2, h - 2, 1); c.stroke();
    rowsT.forEach(([wd, bits], i) => {
      const y = 7 + i * 10, hot = wd === 'ADD';
      if (hot) { c.strokeStyle = '#ff6a3d'; c.lineWidth = .9; c.strokeRect(2, y - 4.5, w - 4, 9); }
      txt(c, wd, 4, y + .3, 6, { font: 'cond', weight: 800, col: hot ? '#ff6a3d' : P.ink, base: 'middle', track: .05 });
      for (let k = 0; k < 8; k++) { c.fillStyle = bits[k] === '1' ? ON : OFF; rr(c, 18 + k * 3.8, y - 1.6, 3.1, 3.2, .4); c.fill(); }
    });
  }, { ppu: 30, lit: false });
  face.rotation.x = Math.PI / 2; face.position.set(2, 14 + 23, -30 + 1.6); g.add(face);
  const sx = 42;
  const col = rbox(6, 40, 6, GOLDS, { r: .6 }); col.position.set(sx, 14, -40); g.add(col);
  const arm = rbox(6, 5, 52, GOLD, { r: .8, bevel: .3, side: GOLDS }); arm.position.set(sx, 50, -16); g.add(arm);
  const head = rbox(24, 8, 24, GOLD, { r: 1.2, bevel: .4, side: GOLDS }); head.position.set(sx, 32, 10); g.add(head);
  const rod2 = rbox(3, 10, 3, GOLDS, { r: .4 }); rod2.position.set(sx, 40, 10); g.add(rod2);
  const bits = '10110010';
  for (let k = 0; k < 8; k++) {
    const b = rbox(5, 2.6, 6, bits[k] === '1' ? ON : OFF, { r: .5, bevel: .2 });
    b.position.set(sx, 14, -14 + k * 7 + 10 - 14 + 14); g.add(b);
  }
  const bus = p.bus ?? 60;
  for (let k = 0; k < 8; k++) { const z0 = -4 + k * 7, z1 = -52.5 + k * 15; g.add(rod([sx + 4, 15.5, z0], [65, 15.5, z0], .45, P.signal)); g.add(rod([65, 15.5, z0], [65 + bus, 15.5, z1], .45, P.signal)); }
  return g;
}
function update(g, p, ch) {}
