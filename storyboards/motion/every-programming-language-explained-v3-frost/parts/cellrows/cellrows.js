// A strip of machine cells (2026-11-16 rebuild; chapter 3, scene 11 "small, fast, hides nothing"): a dark pane with rows of
// eight raised cells (a 1 blue, a 0 black), as the memory's are, filling row by row; an optional name on the paper beside
// it. rows: the cells, ["10110100", …]; name: the words beside it.
// fill 0 → n rows filled (a fraction drops the next row's cells in one by one).
const __crK = { PANE: '#eceef1', PANES: '#cfd4da', ON: '#8fa5dd', OFF: '#f0f2f5', INK: '#26282c', SOFT: '#6b6f74' };
function __crC(v) { return Math.max(0, Math.min(1, v)); }
function __crE(k) { const t = __crC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, rows = (Array.isArray(p.rows) && p.rows.length ? p.rows : ['10011101', '11010001', '01011101']).map(r => String(r).padEnd(8, '0').slice(0, 8));
  const P = 18, W = 8 * P + 14, D = rows.length * P + 14;
  g.add(rbox(W, 4, D, __crK.PANE, { r: 4, side: __crK.PANES }));
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.cells = rows.map((r, i) => [...r].map((b, j) => { const m = glassify(new THREE.Mesh(cellG, mat(b === '1' ? __crK.ON : __crK.OFF))); m.position.set(-W / 2 + 7 + P / 2 + j * P, 4, -D / 2 + 7 + P / 2 + i * P); m.scale.setScalar(.85); m.visible = false; g.add(m); return m; }));
  if (p.name) { const n = ink(200, 26, (c, Wd, H) => txt(c, String(p.name), 2, H / 2 + 1, 14, { font: 'cond', weight: 800, col: __crK.SOFT, base: 'middle', track: .14 }), { ppu: 8, state: 1 }); n.position.set(W / 2 + 108, .05, 0); n.material.depthWrite = false; n.material.transparent = true; g.add(n); U.name = n; }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); if (U.name) U.name.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, fill = Math.max(0, ch.fill ?? 99), on = __crE(ch.on ?? 1);
  g.visible = on > .002; g.scale.setScalar(Math.max(.001, on));
  U.cells.forEach((row, i) => row.forEach((m, j) => { const k = __crE(__crC((fill - i) * 9 - j)); m.visible = k > .002; if (m.visible) { m.position.y = 4 + 12 * (1 - k); m.scale.setScalar(Math.max(.001, .85 * (.2 + .8 * k))); } }));
  if (U.name) U.name.material.opacity = __crC(fill);
}
