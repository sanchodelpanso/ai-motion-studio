// Staying put: a street of buyers' houses (params.n lots, the first params.k taken) and, as channel move counts up
// (0 → params.moves.length), a house lifts off its lot and lands on an empty lot further along: where it stood a toll
// plate drops (6% · SELLING), where it lands another (3% · BUYING), and its light dims for the costs.
function build(p) {
  const o = new THREE.Group(), n = p.n ?? 10, gx = 150, w = (n - 1) * gx;
  const st = new THREE.Mesh(boxUV(box(w + 300, 3, 170, 0, 1.5, 175)), card(P.street, 1)); st.receiveShadow = true; o.add(st);
  const X = i => -w / 2 + i * gx;
  for (let i = 0; i < n; i++) { const lt = lot(); lt.position.x = X(i); o.add(lt); }
  o.userData.hs = Array.from({ length: p.k ?? 7 }, (_, i) => { const h = house('buy'); h.position.x = X(i); o.add(named(h, `house${i}`)); return h; });
  o.userData.moves = (p.moves || [[1, 7], [4, 8], [5, 9]]).map(([a, b], j) => {
    const sell = standing(120, 52, ['−6%', 'SELLING'], .2, { name: `sell${j}` }), buy = standing(120, 52, ['−3%', 'BUYING'], .2, { name: `buy${j}` });
    sell.position.set(X(a), 3, 150); buy.position.set(X(b), 3, 150); o.add(sell, buy);
    return { a: X(a), b: X(b), h: o.userData.hs[a], sell, buy };
  });
  return o;
}
function update(o, p, ch) {
  const mv = ch.move ?? 0;
  for (const h of o.userData.hs) h.userData.set(1, 200, 1);
  o.userData.moves.forEach((m, j) => {
    const f = Math.max(0, Math.min(1, mv - j)), u = eio(f);
    m.h.position.x = m.a + (m.b - m.a) * u; m.h.position.y = Math.sin(u * Math.PI) * 160;
    m.h.userData.set(1, f > 0 ? 120 : 200, 1);
    const s1 = smooth(f * 4), s2 = smooth((f - .75) * 4);
    m.sell.scale.setScalar(Math.max(.0001, s1)); m.buy.scale.setScalar(Math.max(.0001, s2));
  });
}
