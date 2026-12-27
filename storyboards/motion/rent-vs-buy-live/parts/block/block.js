// A block of small houses, one per pair of a group (params.list: a key of RVB.blocks, 1 = the buyer ahead), in rows of
// params.cols: amber where the buyer is ahead, blue where the renter is. A plate in front (params.lines). Channel on:
// the houses rise and light up one after another, 0 → 1.
function build(p) {
  const o = new THREE.Group(), L = RVB.blocks[p.list] || [], cols = p.cols ?? 12, s = p.scale ?? .55, gx = 130 * s, gz = 150 * s;
  const rows = Math.ceil(L.length / cols), w = (cols - 1) * gx, d = (rows - 1) * gz;
  const base = new THREE.Mesh(boxUV(box(w + 120 * s, 6, d + 160 * s, 0, 3, 0)), card(P.lot, 1)); base.receiveShadow = true; o.add(base);
  o.userData.hs = L.map((v, i) => { const h = house(v ? 'buy' : 'rent', { pool: false }); h.scale.setScalar(s); h.position.set(-w / 2 + (i % cols) * gx, 6, -d / 2 + Math.floor(i / cols) * gz); o.add(h); return { h, v }; });
  if (p.lines) { const pl = standing(p.pw ?? 420, p.ph ?? 120, p.lines, .2); pl.position.set(0, 0, d / 2 + 140 * s + 40); o.add(named(pl, 'label')); }
  return o;
}
function update(o, p, ch) {
  const on = ch.on ?? 1, n = o.userData.hs.length;
  o.userData.hs.forEach(({ h, v }, i) => { const k = smooth((on * (n + 8) - i) / 8); h.userData.set(k > .02 ? (v ? 1 : 2) : 5, 150, Math.max(.0001, k)); });
}
