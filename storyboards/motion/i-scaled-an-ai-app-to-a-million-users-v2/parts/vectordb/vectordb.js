// Vector Database (sheet 02): a porcelain hexagonal column, a flat face to +z, three bands round its middle, teal, coral, teal. rise
// (0 → 1) builds it up out of the paper; glow (0 → 1) warms it; scan (0 → 1) a teal light runs down its bands (a
// search through it).
function build(p) {
  const r = Number(p.r) || 76, h = Number(p.h) || 145, o = new THREE.Group(), body = new THREE.Group(); body.name = 'vectordb-body';
  // a flat face to +z (turn the node to show it to the camera), three bands with a hair of porcelain between them
  const hex = ngonPts(r, 6, 0), cm = mat(P.clay, { own: true }), y0 = h * .44, bh = h * .055, gp = 2.6;
  const foot = named(prism(hex, y0, cm, { r: 5, b: 1.2, bb: 4 }), 'vectordb-foot'); body.add(foot);
  const bands = []; let y = y0;
  [P.teal, P.coral, P.teal].forEach((c, i) => {
    const m = mat(c, { own: true }), b = prism(hex, bh, m, { r: 5, b: .8, bb: .8, edges: 'top' }); b.position.y = y; body.add(b); bands.push({ m, base: new THREE.Color(c) }); y += bh;
    if (i < 2) { const g = prism(hex, gp, cm, { r: 5, b: .5, bb: .5, edges: false }); g.position.y = y; body.add(g); y += gp; }
  });
  const head = named(prism(hex, h - y, cm, { r: 5, b: 4, bb: 1.2 }), 'vectordb-head'); head.position.y = y; body.add(head);
  const col = { material: cm };
  o.add(body); o.userData.k = { body, col: col.material, bands }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, rise = clamp01(ch.rise ?? 1), gl = clamp01(ch.glow ?? 0), sc = ch.scan ?? 0, e = rise <= 0 ? 0 : 1 - Math.pow(1 - rise, 3);
  k.body.scale.set(1, Math.max(.001, e), 1); k.body.visible = e > .01;
  k.col.emissive.set('#fff1d6'); k.col.emissiveIntensity = gl * .2;
  k.bands.forEach((b, i) => { const on = sc > 0 ? Math.max(0, 1 - Math.abs(sc * 3 - i - .5) * 1.4) : 0; b.m.emissive.set(P.tealGlow); b.m.emissiveIntensity = on * .6; });
}
