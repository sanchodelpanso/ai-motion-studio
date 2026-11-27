// API Server (sheet 01; the creator's reference, comment 18): a soft porcelain pillow block, wider than deep, a small gear
// printed flat on its top in the engraving's grey (not raised). p.w, p.h, p.d its size; p.text words printed along its
// front face (+z). busy turns the gear, glow warms it from inside, hot turns it coral (overloaded), dim greys it out.
function build(p) {
  const w = Number(p.w) || 240, h = Number(p.h) || 80, d = Number(p.d) || 150;
  const o = new THREE.Group(), body = named(slab(w, h, d, mat(P.clay, { own: true }), { r: Math.min(w, d) * .22, b: h * .26, bb: h * .1 }), 'server-body');
  o.add(body);
  // the gear: an icon printed on the top, a fifth of its depth across, turned by busy (the print turns as one)
  const gs = Math.min(w, d) * .3, gearCol = new THREE.Color(P.engraveDeep);
  const gear = decal(gs, gs, (c, W, H, st) => icon(c, 'gear', 0, 0, W, { col: st.col, fill: 'rgba(0,0,0,0)', w: 1.5 }), { y: h - .2, ppu: 16, lit: false, state: { col: `#${gearCol.getHexString()}` } });
  gear.name = 'server-gear'; o.add(gear);
  if (p.text) { const s = String(p.text), lab = decalFront(w * .8, h * .5, (c, W, H) => write(c, s, W / 2, H / 2, Math.min(H * .5, W * .9 / Math.max(1, s.length) / .62), { align: 'center', col: P.ink, face: 'label' }), { y: h * .2, z: d / 2 + .05, lit: false }); lab.name = 'server-text'; o.add(lab); }
  o.userData.k = { body: body.material, gear, base: new THREE.Color(P.clay), gbase: gearCol };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, busy = ch.busy ?? 0, hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0), gl = clamp01(ch.glow ?? 0);
  k.gear.rotation.y = -busy * Math.PI * 2;
  k.body.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .8).lerp(new THREE.Color(P.clayDark), dim * .6);
  redecal(k.gear, { col: `#${k.gbase.clone().lerp(new THREE.Color(P.coralDeep), hot).getHexString()}` });
  k.body.emissive.set(hot > gl ? P.coral : '#fff1d6'); k.body.emissiveIntensity = Math.max(gl * .22, hot * .18);
}
