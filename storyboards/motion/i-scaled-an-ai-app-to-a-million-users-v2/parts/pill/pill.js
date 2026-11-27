// A pill (sheet 03's Chapter pill; the sheets' "PART 1 OF 3"; the experiment's "10 → 1,000,000 USERS"): a capsule of
// porcelain lying on the paper, coloured (p.color, teal), its words along it (p.text). p.stand: standing facing +z as a
// header's tag (p.tilt back by the camera's pitch to face it), drawn without the dark ink rim. in (0 → 1) it comes up;
// glow (0 → 1) it lights.
function build(p) {
  const s = String(p.text ?? 'Chapter'), px = Number(p.px) || 13, col = String(p.color || P.teal);
  const tw = textW(s, px, { face: p.face || 'code' }), w = Math.max(px * 4, tw + px * 2.4), d = px * 2.6, h = px * .9, o = new THREE.Group(), body = new THREE.Group(); body.name = 'pill';
  const m = mat(col, { own: true }); body.add(slab(w, h, d, m, { r: d / 2 - .1, b: h * .42, bb: h * .3 }));
  const ink = String(p.ink || (new THREE.Color(col).getHSL({}).l > .62 ? P.ink : '#f7f3ea'));
  const t = decal(w, d, (c, W, H) => write(c, s, W / 2, H / 2, px, { align: 'center', col: ink, face: p.face || 'code' }), { y: h, ppu: 10 }); body.add(t);
  if (p.stand) {
    // its top turned to face +z, its foot on the paper; a soft rim in its own deeper colour instead of the ink
    body.rotation.x = Math.PI / 2; body.position.y = d / 2; m.emissive.set(col); m.emissiveIntensity = .22; body.traverse(c => { if (c.isMesh && !c.userData.print) c.userData.noInk = true; if (c.isLine2) c.material.color.set(new THREE.Color(col).multiplyScalar(.78)); });
    const g = new THREE.Group(); g.add(body); if (Number(p.tilt)) g.rotation.x = -Number(p.tilt) * Math.PI / 180; o.add(g);
  } else o.add(body);
  // p.top: drawn over everything (the status tag held to the frame: figures never walk through it)
  if (p.top) o.traverse(c => { if (c.isMesh || c.isLine2) { c.material.depthTest = false; c.renderOrder = c.userData.print ? 31 : 30; } });
  o.userData.k = { body, m, col }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), gl = clamp01(ch.glow ?? 0), e = inn <= 0 ? 0 : 1 - Math.pow(1 - inn, 3);
  k.body.scale.setScalar(Math.max(.001, e)); k.body.visible = e > .01; k.m.emissive.set(k.col); k.m.emissiveIntensity = (p.stand ? .22 : 0) + gl * .35;
}
