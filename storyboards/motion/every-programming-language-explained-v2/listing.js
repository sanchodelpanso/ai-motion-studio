// A program in Assembly laid out as a long strip of memory lying on the board, from its far end toward the camera: one
// row per instruction (its address in grey, then mnemonic and operands in white mono), and its jumps as thin arcs
// leaping from row to row above it. lines brings the rows on from the top; hot draws the first jump in amber (row 6,
// JZ 4092, to the row at 4092) and frames both its rows; jumps draws all the other jumps one after another in chalk,
// looping over and across the strip until they tangle
const MONO = '"JetBrains Mono", Menlo, monospace';
function build(p) {
  const g = new THREE.Group(), n = 40, rh = 6, W = 74, L = n * rh + 10, r = rng(41);
  const ops = ['MOV A, [4120]', 'ADD A, B', 'MUL A, [4124]', 'CMP A, 0', 'SUB B, 1', 'MOV [4128], A', 'INC C', 'LOAD B, [C]', 'STO [C], A', 'DEC D', 'MOV B, 4', 'ADD C, 8'];
  const text = [];
  for (let i = 0; i < n; i++) text.push(i === 6 ? 'JZ  4092' : i === 23 ? 'MOV A, [4136]' : r() < .22 ? `${['JMP', 'JNZ', 'JZ'][i % 3]} ${4000 + Math.floor(r() * n) * 4}` : ops[Math.floor(r() * ops.length)]);
  g.add(at(rbox(W, 1.2, L, P.part, { r: 2, side: P.partSide }), 0, 0, L / 2));
  const face = surface(W - 4, L - 4, 'listing-rows', (c, w, d) => {
    c.fillStyle = '#15181c'; c.fillRect(0, 0, w, d);
    for (let i = 0; i < n; i++) {
      const y = 7 + i * rh;
      c.font = '500 3.2px ' + MONO; c.fillStyle = '#5f6670'; c.fillText(String(4000 + i * 4), 3, y);
      c.fillStyle = i === 6 ? P.signal : '#c4c9ce'; c.fillText(text[i], 17, y);
    }
  }, 12);
  face.position.set(0, 1.25, L / 2); g.add(face);
  const cover = new THREE.Mesh(__shared('listCover', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5)), new THREE.MeshBasicMaterial({ color: '#15181c', fog: false }));
  cover.position.set(0, 1.35, 2); cover.scale.set(W - 4, 1, L - 4); cover.userData.flat = true; g.add(cover);
  const rowZ = i => 2 + 5.2 + i * rh;
  // the jumps: arcs from one row's end to another's, high in proportion to how far they leap
  const arc = (a, b, side, lift, col) => {
    const za = rowZ(a), zb = rowZ(b), x = side * (W / 2 + 2), h = 6 + Math.abs(zb - za) * lift, out = side * (8 + Math.abs(zb - za) * .12);
    const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(x, 1.5, za), new THREE.Vector3(x + out, h, za), new THREE.Vector3(x + out, h, zb), new THREE.Vector3(x, 1.5, zb));
    const geo = new THREE.TubeGeometry(curve, 48, col === 'hot' ? .5 : .32, 6), m = new THREE.Mesh(geo, col === 'hot' ? glow(P.signal) : new THREE.MeshBasicMaterial({ color: '#9aa3ac', fog: false }));
    m.userData.flat = true; m.userData.count = geo.index.count; geo.setDrawRange(0, 0); g.add(m); return m;
  };
  const hot = arc(6, 23, 1, .55, 'hot'), others = [];
  for (let k = 0; k < 34; k++) { const a = Math.floor(r() * n), b = Math.floor(r() * n); if (Math.abs(a - b) < 3) continue; others.push(arc(a, b, r() < .5 ? -1 : 1, .25 + r() * .6, 'chalk')); }
  const frames = [6, 23].map(i => { const o = outline(W - 2, rh, 1.2, { col: P.signal, y: 1.4 }); o.position.z = rowZ(i) - 1.6; o.visible = false; g.add(o); return o; });
  g.userData = { cover, L, n, rh, hot, others, frames };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, l = Math.max(0, Math.min(1, ch.lines ?? 1)), h = Math.max(0, Math.min(1, ch.hot || 0)), j = Math.max(0, Math.min(1, ch.jumps || 0));
  const shown = l * (u.L - 4);
  u.cover.visible = l < .999; u.cover.position.z = 2 + shown; u.cover.scale.z = Math.max(1e-3, u.L - 4 - shown);
  const draw = (m, k) => { m.visible = k > 0; m.geometry.setDrawRange(0, Math.floor(m.userData.count * k / 6) * 6); };
  draw(u.hot, h); u.frames.forEach(f => { f.visible = h >= .999; });
  const m = u.others.length; u.others.forEach((o, i) => draw(o, Math.max(0, Math.min(1, (j * (m + 2.5) - i) / 2.5))));
}
