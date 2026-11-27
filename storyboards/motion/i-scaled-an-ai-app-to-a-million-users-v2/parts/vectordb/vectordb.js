// Vector Database (sheet 02): a porcelain hexagonal column, three bands round its middle, teal, coral, teal. rise
// (0 → 1) builds it up out of the paper; glow (0 → 1) warms it; scan (0 → 1) a teal light runs down its bands (a
// search through it).
function build(p) {
  const r = Number(p.r) || 76, h = Number(p.h) || 170, o = new THREE.Group(), body = new THREE.Group(); body.name = 'vectordb-body';
  const hex = ngonPts(r, 6, Math.PI / 6);
  // the column in pieces stacked flush: its foot, three bands (teal, coral, teal), its head
  const cm = mat(P.clay, { own: true }), y0 = h * .4, bh = h * .05;
  const foot = named(prism(hex, y0, cm, { r: 10, b: 2, bb: 5 }), 'vectordb-foot'); body.add(foot);
  const bands = [];
  [P.teal, P.coral, P.teal].forEach((c, i) => {
    const m = mat(c, { own: true }), b = prism(hex, bh, m, { r: 10, b: 1.2, bb: 1.2, edges: 'top' }); b.position.y = y0 + i * bh; body.add(b); bands.push({ m, base: new THREE.Color(c) });
  });
  const head = named(prism(hex, h - y0 - 3 * bh, cm, { r: 10, b: 7, bb: 2 }), 'vectordb-head'); head.position.y = y0 + 3 * bh; body.add(head);
  const col = { material: cm };
  o.add(body); o.userData.k = { body, col: col.material, bands }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, rise = clamp01(ch.rise ?? 1), gl = clamp01(ch.glow ?? 0), sc = ch.scan ?? 0, e = rise <= 0 ? 0 : 1 - Math.pow(1 - rise, 3);
  k.body.scale.set(1, Math.max(.001, e), 1); k.body.visible = e > .01;
  k.col.emissive.set('#fff1d6'); k.col.emissiveIntensity = gl * .2;
  k.bands.forEach((b, i) => { const on = sc > 0 ? Math.max(0, 1 - Math.abs(sc * 3 - i - .5) * 1.4) : 0; b.m.emissive.set(P.tealGlow); b.m.emissiveIntensity = on * .6; });
}
