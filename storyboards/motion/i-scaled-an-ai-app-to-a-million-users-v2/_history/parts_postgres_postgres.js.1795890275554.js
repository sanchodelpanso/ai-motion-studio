// ref: refs/image-1795875212050.png x 0–100, y 0–100
// PostgreSQL (sheet 01): three porcelain discs stacked, a teal ring between the top two and a coral ring between the
// lower two (Comment 48: no smaller stack beside it unless p.small is true). rise (0 → 1) builds the stack disc by disc out
// of the paper; lid lifts the top disc; glow warms it; hot turns it coral and glowing (overloaded); dim greys it.
function stack(r, h, n, rings, pre) {
  const g = new THREE.Group(), layers = [];
  for (let i = 0; i < n; i++) {
    const L = new THREE.Group(); L.name = `${pre}-${i + 1}`;
    const dsc = disc(r, h, mat(P.clay, { own: true }), { b: h * .2, bb: h * .18, seg: 96 }); L.add(dsc);
    if (i < n - 1 && rings[i]) { const ring = disc(r * .965, h * .26, mat(rings[i], { own: true }), { b: h * .05, bb: h * .05, seg: 96, edges: false }); ring.position.y = h * .9; ring.name = `${pre}-ring-${i + 1}`; L.add(ring); }
    L.position.y = i * h * 1.07; g.add(L); layers.push({ node: L, y0: L.position.y, h, disc: dsc.material });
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
  if (p.small === true) { const sm = stack(r * .34, h * .4, 3, [P.coral, P.teal], 'pg-small'); sm.g.position.set(r * 1.18, 0, r * .55); o.add(sm.g); k.small = sm; }
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, rise = ch.rise ?? 1, n = k.layers.length, gl = clamp01(ch.glow ?? 0), lid = clamp01(ch.lid ?? 0), hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0);
  k.layers.forEach((L, i) => {
    // each disc drops onto the one below in turn, from 60 mm up, landing with a small bounce (comment 25: weight)
    const t = clamp01((rise * (n + .8) - i) / 1.4), e = t <= 0 ? 0 : t < .62 ? Math.pow(t / .62, 2) : 1 - Math.sin((t - .62) / .38 * Math.PI) * .08 * (1 - (t - .62) / .38);
    L.node.visible = t > .001; L.node.scale.set(1, 1, 1); fadeTo(L.node, Math.max(.001, Math.min(1, t / .3)));
    L.node.position.y = L.y0 + (1 - Math.min(1, e)) * 110 + (i === n - 1 ? lid * 40 : 0);
    L.node.rotation.x = i === n - 1 ? -lid * .35 : 0;
    L.disc.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .85).lerp(new THREE.Color(P.clayDark), dim * .55);
    L.disc.emissive.set(hot > gl ? P.coral : '#fff1d6'); L.disc.emissiveIntensity = Math.max(gl * .2, hot * .22);
  });
  if (k.small) { const t = clamp01((rise - .82) / .18), e = 1 - Math.pow(1 - t, 3); k.small.g.visible = t > .001; k.small.g.scale.setScalar(Math.max(.001, e * (1 + Math.sin(t * Math.PI) * .12))); }
  k.halo.visible = false; // (no halo: the discs turn coral)
}
