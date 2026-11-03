// A block of standard cells (cells level, 1 unit = 1 µm): rows of cells on silicon (cells of different widths in teal shades, a few cream and lavender), cream power rails between the rows, and above them two layers of metal (orange lines across, cream lines along); in raises the cells in a wave from the left, metal lifts the metal layers apart above the cells.
function build(p) {
  const w = p.w || 200, d = p.d || 160, rows = p.rows || 12, r = rng(p.seed || 4), g = new THREE.Group();
  g.add(silicon(w + 10, d + 10, 3));
  const rh = d / rows, cells = [];
  for (let j = 0; j < rows; j++) {
    let x = -w / 2;
    while (x < w / 2 - 3) {
      const cw = Math.min(w / 2 - x, 3 + Math.floor(r() * 5) * 2.5), q = r();
      const c = box(cw - .6, 1.5 + r() * 2.5, rh * .7, q < .1 ? P.cream : q < .18 ? P.lavender : q < .6 ? P.siliconTop : P.oxide);
      at(c, x + cw / 2, 3, -d / 2 + (j + .5) * rh); g.add(c); cells.push(c); x += cw;
    }
  }
  const rails = lines(rows + 1, w, .8, .6, rh, P.cream); rails.position.y = 3; g.add(rails);
  const m1 = new THREE.Group(); m1.add(lines(Math.floor(w / 9), d, 1.6, .8, 9, P.metal, true)); m1.position.y = 9; g.add(m1);
  const m2 = new THREE.Group(); m2.add(lines(Math.floor(d / 16), w, 2.6, .9, 16, P.metal2)); m2.position.y = 13; g.add(m2);
  const vias = []; for (let i = 0; i < 160; i++) vias.push([(r() - .5) * w, (r() - .5) * d]);
  const v1 = posts(vias, .6, 6, P.grey); v1.position.y = 3; g.add(v1);
  g.userData = { cells, m1, m2, v1, w };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  u.cells.forEach(c => rise(c, ch.in * 1.6 - (c.position.x + u.w / 2) / u.w * .6));
  const on = ch.in >= 1;
  u.m1.visible = u.m2.visible = u.v1.visible = on;
  lift(u.m1, ch.metal, 22, 9); lift(u.m2, ch.metal, 44, 13); u.v1.scale.y = 1 + (ch.metal || 0) * 3;
}
