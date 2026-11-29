// API Server (sheet 01; the creator's reference, comment 18): a soft porcelain pillow block, wider than deep, a small gear
// printed flat on its top in the engraving's grey (not raised). p.w, p.h, p.d its size; p.text words printed along its
// front face (+z). busy turns the gear, glow warms it from inside, hot turns it coral (overloaded), dim greys it out.
function build(p) {
  const w = Number(p.w) || 240, h = Number(p.h) || 80, d = Number(p.d) || 150;
  const o = new THREE.Group(), body = named(slab(w, h, d, mat(P.clay, { own: true }), { r: Math.min(w, d) * .14, b: .8, bb: .4 }), 'server-body');
  o.add(body);
  // three cogs standing proud of the top (the creator: extruded, three), meshing; busy turns them, each its own way
  const cogShape = (R, n) => { const sh = new THREE.Shape(), r0 = R * .78, tw = Math.PI / n * .55; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const pts = [[r0, a - Math.PI / n + tw * .2], [r0, a - tw], [R, a - tw * .7], [R, a + tw * .7], [r0, a + tw]]; pts.forEach(([r, q], j) => { const x = Math.cos(q) * r, y = Math.sin(q) * r; if (i === 0 && j === 0) sh.moveTo(x, y); else sh.lineTo(x, y); }); } sh.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, R * .3, 0, Math.PI * 2, true); sh.holes.push(hole); return sh; };
  const gearCol = new THREE.Color(P.clayDeep), gm = mat(P.clayDeep, { own: true }), cogs = [];
  const S = Math.min(w, d) * .2;
  [[S, 12, -S * .95, -S * .15, 1], [S * .7, 9, S * .62, -S * .62, -12 / 9], [S * .6, 8, S * .5, S * .85, -12 / 8]].forEach(([R, n, x, z, sp], i) => {
    const g = new THREE.Mesh(new THREE.ExtrudeGeometry(cogShape(R, n), { depth: 5, bevelEnabled: true, bevelSize: .6, bevelThickness: .6, bevelSegments: 2, curveSegments: 16 }), gm);
    g.rotation.x = -Math.PI / 2; g.castShadow = true; g.receiveShadow = true;
    const holder = new THREE.Group(); holder.position.set(x, h, z); holder.add(g); holder.name = `server-cog-${i + 1}`; o.add(holder); cogs.push({ holder, sp, ph: i === 0 ? 0 : Math.PI / n });
  });
  const gear = cogs[0].holder;
  if (p.text) { const s = String(p.text), lab = decalFront(w * .8, h * .5, (c, W, H) => write(c, s, W / 2, H / 2, Math.min(H * .5, W * .9 / Math.max(1, s.length) / .62), { align: 'center', col: P.ink, face: 'label' }), { y: h * .2, z: d / 2 + .05, lit: false }); lab.name = 'server-text'; o.add(lab); }
  o.userData.k = { body: body.material, gear, cogs, gm, base: new THREE.Color(P.clay), gbase: gearCol };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, busy = ch.busy ?? 0, hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0), gl = clamp01(ch.glow ?? 0);
  k.cogs.forEach(c => { c.holder.rotation.y = c.ph - busy * Math.PI * 2 * c.sp; });
  k.body.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .8).lerp(new THREE.Color(P.clayDark), dim * .6);
  k.gm.color.copy(k.gbase).lerp(new THREE.Color(P.coralDeep), hot);
  k.body.emissive.set(hot > gl ? P.coral : '#fff1d6'); k.body.emissiveIntensity = Math.max(gl * .22, hot * .18);
}
