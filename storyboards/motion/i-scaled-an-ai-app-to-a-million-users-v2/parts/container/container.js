// Docker Image (sheet 03): a shipping container in porcelain, long along z, its sides and roof ribbed, corner posts,
// two teal doors on its front end (+z) and the whale on its right side (+x). open (0 → 1) the doors swing open; glow
// (0 → 1) it lights from inside.
function build(p) {
  const L = Number(p.L) || 230, H = 108, W = 108, o = new THREE.Group(), body = new THREE.Group(); body.name = 'container-body';
  const m = mat(P.clay, { own: true });
  const box = slab(W - 8, H - 8, L - 8, m, { r: 3, b: 3, bb: 2 }); box.position.y = 4; body.add(box);
  // ribs down both long sides and across the roof
  const ribM = mat(P.clay), n = Math.floor((L - 34) / 16);
  for (let i = 0; i < n; i++) {
    const z = -L / 2 + 17 + i * 16 + 8;
    for (const sx of [-1, 1]) { const r = slab(3, H - 22, 5, ribM, { r: 1.4, b: .9, bb: .9, edges: false }); r.position.set(sx * (W / 2 - 3.2), 11, z); body.add(r); }
    const roof = slab(W - 22, 3, 5, ribM, { r: 1.6, b: 1, bb: .6, edges: false }); roof.position.set(0, H - 4.6, z); body.add(roof);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const post = slab(9, H, 9, mat(P.clayDeep), { r: 1.8, b: 1.6, bb: 1 }); post.position.set(sx * (W / 2 - 4.5), 0, sz * (L / 2 - 4.5)); body.add(post); }
  // the doors on the front end, each hinged at its outer edge
  const doors = [], dw = W / 2 - 9.5, dh = H - 18;
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.name = `container-door-${sx < 0 ? 'l' : 'r'}`; hinge.position.set(sx * (W / 2 - 9), 9, L / 2 - 1);
    // the door light like the box, a teal band across it (as the sheet's)
    const dm = mat(P.clay, { own: true });
    const pl = plate([[0, 0], [dw, 0], [dw, dh], [0, dh]], 4, dm, { r: 2, b: 1.2 }); pl.position.set(sx < 0 ? 0 : -dw, 0, 2); hinge.add(pl);
    for (const yy of [.2, .58]) { const band = plate([[0, 0], [dw - 4, 0], [dw - 4, dh * .16], [0, dh * .16]], 1.6, mat(P.teal), { r: 1, b: .5 }); band.position.set((sx < 0 ? 2 : -dw + 2), dh * yy, 4.6); hinge.add(band); }
    for (const f of [.3, .72]) { const rod2 = rod([0, 4, 0], [0, dh - 4, 0], 1.6, mat(P.clayDeep)); rod2.position.set((sx < 0 ? 1 : -1) * dw * f, dh / 2, 6.2); hinge.add(rod2); }
    body.add(hinge); doors.push({ hinge, sx });
  }
  // the whale on its right side, over the ribs
  const whale = decalFront(L * .5, H * .62, (c, Wd, Hd) => icon(c, 'whale', Wd * .5 - Hd * .5, 0, Hd, { col: P.line, fill: '#c9c0ae', w: 2.2 }), { y: H * .18, z: 0 });
  whale.rotation.y = Math.PI / 2; whale.position.x = W / 2 + .4; whale.position.z = -L * .1; body.add(whale);
  o.add(body); o.userData.k = { m, doors }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, op = clamp01(ch.open ?? 0), gl = clamp01(ch.glow ?? 0);
  for (const d of k.doors) d.hinge.rotation.y = d.sx * op * 1.75;
  k.m.emissive.set('#fff1d6'); k.m.emissiveIntensity = gl * .2;
}
