// Auth Gate (sheet 01) and the Security Gate (the rate-limit picture): a thick porcelain arch standing across the way,
// its opening along z. p.variant auth: a key on its front, the JWT wristband hanging from a peg on its right leg.
// p.variant security: wider and taller, "Security Gate" round the top of its front, three pills across the opening
// (Auth · Authz · 5/hr). Channels: band (the wristband comes, 0 → 1), pass (the opening lights teal: let in, 0 → 1),
// deny (it lights coral: turned away, 0 → 1), pill (which pill lights, 0 none → 3), glow (warm light).
function archPts(w, h, leg, n, foot) {
  const R = w / 2, r = R - leg, cy = h - R, pts = [], rs = [];
  pts.push([-R, 0]); rs.push(foot);
  for (let i = 0; i <= n; i++) { const a = Math.PI - i / n * Math.PI; pts.push([Math.cos(a) * R, cy + Math.sin(a) * R]); rs.push(0); }
  pts.push([R, 0]); rs.push(foot); pts.push([r, 0]); rs.push(foot);
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; pts.push([Math.cos(a) * r, cy + Math.sin(a) * r]); rs.push(0); }
  pts.push([-r, 0]); rs.push(foot);
  return { pts, rs };
}
function bandTexture() {
  return shared('jwtBand', () => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const c = cv.getContext('2d'); c.scale(1024 / 113, 128 / 14);
    c.fillStyle = P.coral; c.fillRect(0, 0, 113, 14);
    c.strokeStyle = P.coralDeep; c.lineWidth = .5; c.beginPath(); c.moveTo(0, 1.4); c.lineTo(113, 1.4); c.moveTo(0, 12.6); c.lineTo(113, 12.6); c.stroke();
    for (const x of [113 * .25, 113 * .75]) write(c, 'JWT', x, 7, 5.6, { align: 'center', col: '#4a2a22' });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  });
}
// words set round the top of the arch's front (the arch's centre at cy, outer radius R, inner r, depth t)
function arcWords(s, w, R, r, cy, t, px, face) {
  const lab = decalFront(w, R * 1.02, (c, W, H) => {
    const cx = W / 2, cyy = H, rad = (R + r) / 2, tw = textW(s, px, { face }), span = tw / rad;
    let a = -Math.PI / 2 - span / 2; for (const ch of s) { const cw = textW(ch, px, { face }); a += cw / 2 / rad; c.save(); c.translate(cx + Math.cos(a) * rad, cyy + Math.sin(a) * rad); c.rotate(a + Math.PI / 2); write(c, ch, 0, 0, px, { align: 'center', col: P.ink, face }); c.restore(); a += cw / 2 / rad; }
  }, { y: cy, z: t / 2 + .05, lit: false });
  lab.name = 'gate-title'; return lab;
}
function build(p) {
  const sec = p.variant === 'security', w = Number(p.w) || (sec ? 250 : 168), h = Number(p.h) || (sec ? 310 : 236), t = Number(p.depth) || (sec ? 110 : 64), leg = sec ? 52 : 42;
  const o = new THREE.Group(), k = { arch: mat(P.clay, { own: true }), base: new THREE.Color(P.clay), pills: [] };
  const { pts, rs } = archPts(w, h, leg, 36, 2.5);
  const arch = named(plate(pts, t, k.arch, { r: rs, b: sec ? 8 : 5.5 }), 'gate-arch'); o.add(arch);
  const R = w / 2, r = R - leg, cy = h - R;
  // the light in the opening: a pane that glows teal (pass) or coral (deny)
  const inner = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI; inner.push([Math.cos(a) * r, cy + Math.sin(a) * r]); } inner.push([-r, 0], [r, 0]);
  const shp = new THREE.Shape(inner.map(([x, y]) => new THREE.Vector2(x, y)));
  const pane = new THREE.Mesh(new THREE.ShapeGeometry(shp, 24), new THREE.MeshBasicMaterial({ color: P.tealGlow, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  pane.userData.noInk = true; pane.userData.noAO = true; pane.userData.flat = true; pane.name = 'gate-pane'; o.add(pane); k.pane = pane;
  const halo = glow(P.tealGlow, w * 1.6, 0); halo.position.set(0, h * .45, 0); o.add(halo); k.halo = halo;
  const fl = pool(P.tealGlow, w * 2, 0); o.add(fl); k.pool = fl;
  if (!sec) {
    // the key on its front, high on the arch
    if (!p.text) { const key = decalFront(54, 26, (c, W, H) => icon(c, 'key', W / 2 - H * .65, H * .5 - H * .65, H * 1.3, { col: P.line, fill: '#d2cabb', w: 1.8 }), { y: cy + R - leg / 2 - 13, z: t / 2 + .05 }); key.name = 'gate-key'; o.add(key); }
    // p.text (WHO?, ALLOWED?): its words round the top of its front, as the flows print them
    else o.add(arcWords(String(p.text), w, R, r, cy, t, leg * .62, 'strong'));
    // the peg on the right leg's outer face, and the wristband hanging from it
    const peg = named(new THREE.Mesh(new THREE.TorusGeometry(5, 1.6, 10, 24, Math.PI * 1.3), mat(P.clayDeep)), 'gate-peg'); peg.position.set(R + 1, h * .5, t * .15); peg.rotation.set(0, Math.PI / 2, -.6); o.add(peg);
    const band = new THREE.Group(); band.name = 'gate-band';
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(29, 29, 20, 64, 1, true), new THREE.MeshStandardMaterial({ map: bandTexture(), roughness: .85, envMapIntensity: .3, side: THREE.FrontSide }));
    const lining = new THREE.Mesh(new THREE.CylinderGeometry(28.1, 28.1, 19.6, 64, 1, true), mat(P.teal, { side: THREE.BackSide }));
    band.add(outer, lining); band.rotation.set(.35, -.55, Math.PI / 2 - .25); band.position.set(R + 19, h * .5 - 28, t * .25); o.add(band); k.band = band;
  } else {
    // "Security Gate" round the top of its front
    o.add(arcWords(String(p.text || 'Security Gate'), w, R, r, cy, t, leg * .34, 'label'));
    // three pills across the opening: Auth (a key), Authz (a shield), 5/hr (a clock)
    // stacked down the opening from just under its crown, standing a little proud of the arch's front
    const pw = r * 1.86, ph = Math.min(r * .74, (cy + r * .55) / 3.25), gap = ph * .1, pt = 20, names = [['Auth', 'key'], ['Authz', 'shield'], ['5/hr', 'clock']];
    names.forEach(([s, ic], i) => {
      const g = new THREE.Group(); g.name = `gate-pill-${i + 1}`;
      const m = mat(P.clay, { own: true }), pl = plate([[-pw / 2, 0], [pw / 2, 0], [pw / 2, ph], [-pw / 2, ph]], pt, m, { r: ph / 2 - .5, b: 4.5 }); g.add(pl);
      const face = decalFront(pw - 10, ph - 8, (c, W, H) => { icon(c, ic, W * .07, H * .2, H * .6, { col: P.line, w: 1.5 }); write(c, s, W * .3, H / 2, H * .34, { col: P.ink, face: 'label' }); }, { y: 4, z: pt / 2 + .06 });
      g.add(face); g.position.set(0, cy + r * .5 - ph - i * (ph + gap), t / 2 - pt / 2 + 6); o.add(g); k.pills.push(m);
    });
  }
  o.userData.k = k; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, pass = clamp01(ch.pass ?? 0), deny = clamp01(ch.deny ?? 0), gl = clamp01(ch.glow ?? 0), lit = Math.max(pass, deny);
  const col = deny > pass ? P.coralGlow : P.tealGlow;
  k.pane.material.color.set(col); k.pane.material.opacity = lit * .32; k.pane.visible = lit > .01;
  k.halo.material.color.set(col); k.halo.material.opacity = lit * .5; k.halo.visible = lit > .01;
  k.pool.material.color.set(col); k.pool.material.opacity = lit * .45; k.pool.visible = lit > .01;
  k.arch.emissive.set(deny > pass ? P.coral : '#fff1d6'); k.arch.emissiveIntensity = Math.max(gl * .2, deny * .12);
  if (k.band) { const b = clamp01(ch.band ?? 1); k.band.visible = b > .01; k.band.scale.setScalar(Math.max(.001, b)); }
  const n = Math.round(ch.pill ?? 0); k.pills.forEach((m, i) => { m.color.set(i + 1 === n ? P.tealSoft : P.clay); m.emissive.set(P.teal); m.emissiveIntensity = i + 1 === n ? .15 : 0; });
}
