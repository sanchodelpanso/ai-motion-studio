// Docker Image (sheet 03): a stubby porcelain shipping container, long along z, its corrugation drawn as fine lines up
// its sides and across its roof, corner posts with castings, two doors on its front end (+z) banded teal with lock
// rods, the whale on its right side (+x). open (0 → 1) the doors swing open; glow (0 → 1) it lights from inside.
function build(p) {
  const L = Number(p.L) || 165, H = 108, W = 118, o = new THREE.Group(), body = new THREE.Group(); body.name = 'container-body';
  const m = mat(P.clay, { own: true });
  const box = slab(W - 6, H - 6, L - 6, m, { r: 2.5, b: 2.5, bb: 1.5, edges: false }); box.position.y = 3; body.add(box);
  // corner posts and their castings
  const post = mat(P.clayDeep);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pz = slab(8, H - 4, 8, post, { r: 1.6, b: 1.2, bb: .8, edges: false }); pz.position.set(sx * (W / 2 - 4), 2, sz * (L / 2 - 4)); body.add(pz);
    for (const y of [0, H - 9]) { const c = slab(10, 9, 10, post, { r: 1.4, b: 1, bb: .6, edges: false }); c.position.set(sx * (W / 2 - 5), y, sz * (L / 2 - 5)); body.add(c); }
  }
  // the corrugation: fine lines up the right side (+x) and the left (-x), across the roof
  const ln = [], ribs = Math.floor((L - 26) / 9);
  for (let i = 0; i <= ribs; i++) {
    const z = -L / 2 + 13 + i * (L - 26) / ribs;
    for (const sx of [-1, 1]) ln.push(sx * (W / 2 - 2.7), 11, z, sx * (W / 2 - 2.7), H - 9, z);
    ln.push(-W / 2 + 11, H + .35, z, W / 2 - 11, H + .35, z);
  }
  body.add(edgeLines(ln, { col: '#8f8778', w: 1 }));
  // the doors on the front end, each hinged at its outer edge, two teal bands across, two lock rods
  const doors = [], dw = W / 2 - 9.5, dh = H - 20;
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.name = `container-door-${sx < 0 ? 'l' : 'r'}`; hinge.position.set(sx * (W / 2 - 9), 10, L / 2 - 2);
    const dm = mat(P.clay, { own: true }), x0 = sx < 0 ? 0 : -dw;
    const pl = plate([[0, 0], [dw, 0], [dw, dh], [0, dh]], 3, dm, { r: 1.5, b: .8, edges: false }); pl.position.set(x0, 0, 1.5); hinge.add(pl);
    for (const yy of [.3, .62]) { const band = plate([[0, 0], [dw - 3, 0], [dw - 3, dh * .15], [0, dh * .15]], 1.2, mat(P.teal), { r: .6, b: .4, edges: false }); band.position.set(x0 + 1.5, dh * yy, 3.4); hinge.add(band); }
    for (const f of [.28, .7]) { const r2 = noInk(rod([0, 3, 0], [0, dh - 3, 0], 1.1, mat(P.clayDark))); r2.position.set(x0 + dw * f, dh / 2, 4.4); hinge.add(r2); }
    body.add(hinge); doors.push({ hinge, sx });
  }
  // the whale on its right side, toward the back
  const whale = decalFront(H * .8, H * .56, (c, Wd, Hd) => icon(c, 'whale', Wd * .5 - Hd * .5, 0, Hd, { col: '#4d5754', fill: '#8fa6a2', w: 1.6 }), { y: H * .16, z: 0 });
  whale.rotation.y = Math.PI / 2; whale.position.set(W / 2 - 1.8, whale.position.y, -L * .14); body.add(whale);
  const halo = glow(P.coralGlow, (Number(p.L) || 230) * 1.6, 0); halo.position.y = 60; o.add(halo);
  o.add(body); o.userData.k = { m, doors, halo, base: m.color.clone() }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, op = clamp01(ch.open ?? 0), gl = clamp01(ch.glow ?? 0), hot = clamp01(ch.hot ?? 0);
  for (const d of k.doors) d.hinge.rotation.y = d.sx * op * 1.75;
  k.m.color.copy(k.base).lerp(new THREE.Color(P.coralSoft), hot * .85);
  k.m.emissive.set(hot > gl ? P.coral : '#fff1d6'); k.m.emissiveIntensity = Math.max(gl * .2, hot * .2);
  k.halo.material.opacity = hot * .45; k.halo.visible = hot > .01;
}
