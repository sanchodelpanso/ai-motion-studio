// PostgreSQL (sheet 01): three porcelain discs stacked, a teal ring between the top two and a coral ring between the
// lower two, and a small stack of three beside it (p.small false: none). rise (0 → 1) builds the stack disc by disc out
// of the paper; lid lifts the top disc; glow warms it; hot turns it coral and glowing (overloaded); dim greys it.
function stack(r, h, n, rings, pre) {
  const g = new THREE.Group(), layers = [];
  for (let i = 0; i < n; i++) {
    const L = new THREE.Group(); L.name = `${pre}-${i + 1}`;
    const dsc = disc(r, h, mat(P.clay, { own: true }), { b: h * .2, bb: h * .18, seg: 96 }); L.add(dsc);
    if (i < n - 1 && rings[i]) { const ring = disc(r * .95, h * .5, mat(rings[i], { own: true }), { b: h * .12, bb: h * .12, seg: 96, edges: false }); ring.position.y = h * .8; ring.name = `${pre}-ring-${i + 1}`; L.add(ring); }
    L.position.y = i * h * 1.1; g.add(L); layers.push({ node: L, y0: L.position.y, h, disc: dsc.material });
  }
  return { g, layers };
}
function build(p) {
  const r = Number(p.r) || 70, h = Number(p.h) || 44, o = new THREE.Group();
  const big = stack(r, h, 3, [P.coral, P.teal], 'pg');
  o.add(big.g);
  const k = { layers: big.layers, small: null, base: new THREE.Color(P.clay) };
  // hot: a coral halo on the paper round it (the read storm)
  const halo = glow(P.coralGlow, r * 4.2, 0); halo.position.y = h * 1.6; o.add(halo); k.halo = halo;
  if (p.small !== false) { const sm = stack(r * .34, h * .4, 3, [P.coral, P.teal], 'pg-small'); sm.g.position.set(r * 1.18, 0, r * .55); o.add(sm.g); k.small = sm; }
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, rise = ch.rise ?? 1, n = k.layers.length, gl = clamp01(ch.glow ?? 0), lid = clamp01(ch.lid ?? 0), hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0);
  k.layers.forEach((L, i) => {
    const t = clamp01((rise * (n + .6) - i) / 1.6), e = t <= 0 ? 0 : 1 - Math.pow(1 - t, 3);
    L.node.visible = e > .01; L.node.scale.set(1, Math.max(.001, e), 1);
    L.node.position.y = L.y0 * Math.min(1, rise * 1.2 + .0001) + (i === n - 1 ? lid * 40 : 0);
    L.node.rotation.x = i === n - 1 ? -lid * .35 : 0;
    L.disc.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .85).lerp(new THREE.Color(P.clayDark), dim * .55);
    L.disc.emissive.set(hot > gl ? P.coral : '#fff1d6'); L.disc.emissiveIntensity = Math.max(gl * .2, hot * .22);
  });
  if (k.small) k.small.g.visible = rise > .6;
  k.halo.material.opacity = hot * .5; k.halo.visible = hot > .01;
}
