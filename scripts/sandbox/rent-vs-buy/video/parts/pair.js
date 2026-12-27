// A pair from the run (params.hero: detroit-2006, sf-2012, dallas-today in RVB.heroes): the buyer's house and the
// renter's next door, rooms behind the big windows (a table and chairs for the owner, a sofa and lamp for the renter),
// planters, and a card in front of each with that month's own numbers (WORTH / OWES / SAVINGS; HOME LOST once it is
// gone; buying-today pairs in today's dollars). Channel m: months since the start. cards: the cards shown 0 → 1.
// dim: the lights turned down (0 → 1). Owes more than it is worth = an ember window. params.house: the Blender house
// (a GLB, blender/models/rvb-house) drawn in place of the code shell.
// world-space UVs (mm) on a model's own geometry, once (its geometry is shared between copies)
function __uvInPlace(g) {
  if (g.userData.uvMm) return; g.userData.uvMm = true;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]; uv[2 * i] = u; uv[2 * i + 1] = v; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function build(p) {
  const o = new THREE.Group(), H = RVB.heroes[p.hero || 'detroit-2006'], cut = new THREE.MeshBasicMaterial({ color: P.cut }), bulb = new THREE.MeshBasicMaterial({ color: '#fff6e0' });
  const sides = {};
  for (const [ten, x] of [['buy', -72.5], ['rent', 72.5]]) {
    const g = named(new THREE.Group(), ten); g.position.x = x; o.add(g);
    const lt = lot(); g.add(lt);
    const h = house(ten); g.add(h);
    if (p.house) {   // the house modelled in Blender (blender/models/rvb-house) in place of the code shell: same size and openings
      const body = h.children[0], shellCode = body.children[0], wallM = shellCode.material;
      body.add(named(MODELS.load(p.house, m => {
        m.traverse(x => {
          if (!x.isMesh) return;
          const n = `${x.name} ${x.parent?.name ?? ''}`;
          if (/door/.test(n)) { x.visible = false; return; }
          __uvInPlace(x.geometry);
          x.material = /core/.test(n) ? card('#b9a58a', 1) : wallM; x.castShadow = x.receiveShadow = true;
        });
        shellCode.visible = false;
      }), 'model'));
    }
    const big = HOUSE.windows[1], z = HOUSE.D / 2 - HOUSE.INSET + 5, y0 = big.y - big.h / 2;
    const bx = (w, hh, dx, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 1.2), cut); b.position.set(big.x + dx, y, z); h.children[0].add(b); };
    if (ten === 'buy') { bx(16, 1.2, 10, y0 + 10); bx(1.2, 10, 5, y0 + 5); bx(1.2, 10, 15, y0 + 5); bx(1.2, 16, -3, y0 + 8); bx(5, 1.2, -.5, y0 + 7.5); bx(5, 9, -13, y0 + 4.5); bx(1.2, 9, -13, y0 + 13); bx(7, 5, -13, y0 + 19); }
    else { bx(22, 6, 7, y0 + 5); bx(3, 11, -4, y0 + 5.5); bx(3, 11, 18, y0 + 5.5); bx(.8, 20, -13, y0 + 10); bx(7, 5, -13, y0 + 21.5); }
    for (const dx of [-10, 10]) { bx(.4, 6, dx, y0 + big.h - 3); const bl = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.8, 1.2), bulb); bl.position.set(big.x + dx, y0 + big.h - 7.2, z); h.children[0].add(bl); }
    const planter = new THREE.Mesh(boxUV(box(36, 13, 15, big.x, 6.5, HOUSE.D / 2 + 20)), card(P.wall, 1)); planter.castShadow = true; g.add(planter);
    const cardM = standing(132, 44, ['', ''], .3); cardM.position.set(0, 3, HOUSE.D / 2 + 66); g.add(named(cardM, 'card'));
    sides[ten] = { h, cardM };
  }
  for (const [dx, s] of [[-170, 1.3], [170, 1.2]]) { const t = tree(s); t.position.set(dx, 0, 55); o.add(t); }
  o.userData.sides = sides;
  return o;
}
function update(o, p, ch) {
  const H = RVB.heroes[p.hero || 'detroit-2006'], S = o.userData.sides, t = Math.max(0, Math.min(H.horizon, Math.round(ch.m ?? 0)));
  const today = H.mode === 'today', $ = v => k$(today ? v / H.cpiRel[t] : v);
  const bs = H.buy.state[t], under = bs === 1 && H.buy.owed[t] > H.buy.value[t];
  // lit: each side's light switched on (0 off → 1 on: the opening shows the split, buy then rent); dim: a job loss
  const lb = ch.litBuy ?? 1, lr = ch.litRent ?? 1, dd = 1 - .85 * (ch.dim ?? 0);
  S.buy.h.userData.set(lb < .02 ? 5 : under ? 6 : bs, Math.round(H.buy.bright[t] * dd * Math.min(1, lb)));
  S.rent.h.userData.set(lr < .02 ? 5 : H.rent.state[t], Math.round(H.rent.bright[t] * dd * Math.min(1, lr)));
  S.buy.cardM.userData.text(bs === 0 ? ['HOME LOST', `SAVINGS ${$(H.buy.savings[t])}`] : [`WORTH ${$(H.buy.value[t])}`, `OWES ${$(H.buy.owed[t])}`]);
  S.rent.cardM.userData.text(['RENTING', `SAVINGS ${$(H.rent.savings[t])}`]);
  const c = ch.cards ?? 1;
  for (const s of [S.buy, S.rent]) { s.cardM.scale.setScalar(Math.max(.0001, c)); s.cardM.visible = c > .001; }
}
