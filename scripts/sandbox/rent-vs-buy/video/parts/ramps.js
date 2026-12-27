// Two cardboard ramps standing on the table, one behind the other: HOUSE (Detroit home prices) in front, SHARES (US
// shares, total return) behind, each a row of thin card slats, one a year 1976–2026, on a log height (a doubling is
// params.dbl mm). Channel real: 0 the spreadsheet's smooth line (the same start and end, a steady growth between), 1 the
// real year-by-year history after inflation (RVB.ramps); slats re-height one after another left to right.
function build(p) {
  const o = new THREE.Group(), R = RVB.ramps, n = R.years.length, W = p.w ?? 900, sw = W / n, dbl = p.dbl ?? 70, base = p.base ?? 60;
  const rows = [['house', 0, P.wall], ['shares', -110, '#a88d6b']];   // shares a darker card, so the two ramps tell apart
  o.userData.rows = rows.map(([k, z, col]) => {
    const v = R[k], smoothV = v.map((_, i) => Math.pow(v[n - 1] / v[0], i / (n - 1)) * v[0]);
    const h = x => base + dbl * Math.log2(x), slats = [];
    const g = new THREE.Group(); g.position.z = z; o.add(named(g, k));
    for (let i = 0; i < n; i++) { const s = new THREE.Mesh(boxUV(box(sw - 2, 1, 26, 0, .5, 0)), card(col, 1)); s.position.x = -W / 2 + (i + .5) * sw; s.castShadow = s.receiveShadow = true; g.add(named(s, `${k}${i}`)); slats.push(s); }
    const lb = standing(260, 84, [k === 'house' ? 'HOUSE' : 'SHARES'], .15); lb.position.set(k === 'house' ? -W / 2 - 150 : W / 2 + 150, 0, k === 'house' ? z + 60 : z + 160); g.add(lb);   // HOUSE at the left end, SHARES at the right
    return { slats, a: smoothV.map(h), b: v.map(h) };
  });
  const axis = new THREE.Mesh(boxUV(box(W + 40, 4, 160, 0, 2, -55)), card(P.lot, 1)); axis.receiveShadow = true; o.add(axis);
  return o;
}
function update(o, p, ch) {
  const r = ch.real ?? 0;
  for (const row of o.userData.rows) { const n = row.slats.length; row.slats.forEach((s, i) => { const k = smooth(r * 1.6 - i / n * .6); s.scale.y = Math.max(1, row.a[i] + (row.b[i] - row.a[i]) * k); }); }
}
