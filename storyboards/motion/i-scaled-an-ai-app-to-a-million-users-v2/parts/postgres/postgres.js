// PostgreSQL (sheet 01; comment 48): three porcelain discs stacked, a teal recessed ring between the top two and a
// coral recessed ring between the lower two (no smaller stack beside it). rise (0 → 1) builds the stack disc by disc out
// of the paper; lid lifts the top disc; glow warms it; hot turns it coral and glowing (overloaded); dim greys it.
function stack(r, h, n, rings, pre) {
  const g = new THREE.Group(), layers = [], gap = h * .3, step = h + gap;
  for (let i = 0; i < n; i++) {
    const L = new THREE.Group(); L.name = `${pre}-${i + 1}`;
    const dsc = disc(r, h, mat(P.clay, { own: true }), { b: h * .13, bb: h * .11, seg: 96, rings: [1] }); L.add(dsc);
    if (i < n - 1 && rings[i]) {
      const ring = disc(r * .935, gap + 4, mat(rings[i], { own: true }), { b: 1.2, bb: 1.2, seg: 96, rings: [1] });
      ring.position.y = h - 2; ring.name = `${pre}-ring-${i + 1}`; L.add(ring);
    }
    L.position.y = i * step; g.add(L); layers.push({ node: L, y0: L.position.y, h, disc: dsc });
  }
  return { g, layers };
}
function build(p) {
  const r = Number(p.r) || 70, h = Number(p.h) || 37, o = new THREE.Group();
  const big = stack(r, h, 3, [P.coral, P.teal], 'pg');
  o.add(big.g);
  const k = { layers: big.layers, base: new THREE.Color(P.clay) };
  const halo = glow(P.coralGlow, r * 4.2, 0); halo.position.y = h * 1.6; o.add(halo); k.halo = halo;
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, rise = ch.rise ?? 1, n = k.layers.length, gl = clamp01(ch.glow ?? 0), lid = clamp01(ch.lid ?? 0), hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0);
  k.layers.forEach((L, i) => {
    const t = clamp01((rise * (n + .8) - i) / 1.4), e = t <= 0 ? 0 : t < .62 ? Math.pow(t / .62, 2) : 1 - Math.sin((t - .62) / .38 * Math.PI) * .08 * (1 - (t - .62) / .38);
    L.node.visible = t > .001; L.node.scale.set(1, 1, 1); fadeTo(L.node, Math.max(.001, Math.min(1, t / .3)));
    L.node.position.y = L.y0 + (1 - Math.min(1, e)) * 110 + (i === n - 1 ? lid * 40 : 0);
    L.node.rotation.x = i === n - 1 ? -lid * .35 : 0;
    // the disc's material as it is now: fadeTo gives each mesh its own copy, so the one kept at build is not the one drawn
    const dm = L.disc.material;
    dm.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .85).lerp(new THREE.Color(P.clayDark), dim * .55);
    dm.emissive.set(hot > gl ? P.coral : '#fff1d6'); dm.emissiveIntensity = Math.max(gl * .2, hot * .22);
  });
  k.halo.visible = false;
}
