// API Server (sheet 01): a soft porcelain block, wider than deep, a gear raised on its top. busy turns the gear, glow
// warms it from inside, hot turns it coral (overloaded), dim greys it out (switched off).
function gearShape(ro, ri, teeth, hole) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, q = i % 4, r = q === 0 || q === 1 ? ro : ri;
    const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  if (hole > 0) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}
function build(p) {
  const w = Number(p.w) || 240, h = Number(p.h) || 92, d = Number(p.d) || 150;
  const o = new THREE.Group(), body = named(slab(w, h, d, mat(P.clay, { own: true }), { r: Math.min(w, d) * .2, b: h * .2, bb: h * .1 }), 'server-body');
  o.add(body);
  const gs = Math.min(w, d) * .2, g = new THREE.ExtrudeGeometry(gearShape(gs, gs * .78, 8, gs * .34), { depth: 1.2, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 2, curveSegments: 24 });
  g.rotateX(-Math.PI / 2);
  const gear = named(new THREE.Mesh(g, mat('#b9b1a2', { own: true })), 'server-gear'); gear.position.y = h - .3; gear.castShadow = false; gear.receiveShadow = true;
  o.add(gear);
  // p.text (API Server): printed along its long front face (+z), as the flows print it
  if (p.text) { const s = String(p.text), lab = decalFront(w * .8, h * .5, (c, W, H) => write(c, s, W / 2, H / 2, Math.min(H * .5, W * .9 / Math.max(1, s.length) / .62), { align: 'center', col: P.ink, face: 'label' }), { y: h * .2, z: d / 2 + .05, lit: false }); lab.name = 'server-text'; o.add(lab); }
  o.userData.k = { body: body.material, gear: gear.material, gearMesh: gear, base: new THREE.Color(P.clay), gbase: new THREE.Color('#b9b1a2') };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, busy = ch.busy ?? 0, hot = clamp01(ch.hot ?? 0), dim = clamp01(ch.dim ?? 0), gl = clamp01(ch.glow ?? 0);
  k.gearMesh.rotation.y = -busy * Math.PI * 2;
  k.body.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .8).lerp(new THREE.Color(P.clayDark), dim * .6);
  k.gear.color.copy(k.gbase).lerp(new THREE.Color(P.coralDeep), hot);
  k.body.emissive.set(hot > gl ? P.coral : '#fff1d6'); k.body.emissiveIntensity = Math.max(gl * .22, hot * .18);
}
