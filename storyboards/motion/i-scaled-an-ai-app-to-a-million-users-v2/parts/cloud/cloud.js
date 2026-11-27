// Cloud Platform (sheet 03): a thick porcelain tray with a raised rim, CLOUD raised on its two sides that face the
// viewer, small blocks standing on it (machines, a cluster, a disk). fill (0 → 1) brings the blocks up; glow (0 → 1)
// lights the tray.
function trayGeo(w, h, d, rim, floor, r, b) {
  // the outline round, its profile [offset in, y, nx, ny]: up the outside, over the rim, down the inside to the floor
  const prof = [], n = 5, f = 4;
  for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + Math.PI / 2 * k / n; prof.push([-b + b * Math.cos(a), b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  for (let k = 0; k <= n; k++) { const a = Math.PI / 2 * k / n; prof.push([-b + b * Math.cos(a), h - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const top = prof.length + Math.round(n / 2);
  for (let k = 0; k <= n; k++) { const a = Math.PI / 2 + Math.PI / 2 * k / n; prof.push([-rim + b + b * Math.cos(a), h - b + b * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 * k / n; prof.push([-rim - f + f * Math.cos(a), floor + f + f * Math.sin(a), -Math.cos(a), -Math.sin(a)]); }
  const g = sweepGeo(rrectPts(w, d, r, 10), prof, { edges: 'top', rings: [top] });
  return g;
}
function build(p) {
  const w = Number(p.w) || 270, d = Number(p.d) || 200, h = 46, rim = 16, floor = 30, o = new THREE.Group();
  const tm = mat(P.clay, { own: true });
  const tray = new THREE.Mesh(trayGeo(w, h, d, rim, floor, 26, 6), tm); tray.castShadow = tray.receiveShadow = true; tray.name = 'cloud-tray';
  tray.add(edgeLines(tray.geometry.userData.lines)); o.add(tray);
  const word = String(p.text ?? 'CLOUD');
  // the word raised on the two sides the viewer sees, with a thin drawn rim round each letter (the ink pass would
  // clog letters this small)
  const px = 24, side = (rot) => {
    const g = new THREE.Group(), e = emboss(word, px, 2.6, mat(P.clay), { face: 'strong', align: 'center' });
    e.rotation.x = Math.PI / 2; g.add(e);
    const rim = decalFront(textW(word, px, { face: 'strong' }) + px, px * 1.6, (c, W, H) => writeOutline(c, word, W / 2, H / 2, px, { align: 'center', face: 'strong', col: P.line, lw: .9 }), { y: -px * .8, z: 2.7 });
    rim.material.depthTest = true; g.add(rim); g.rotation.y = rot; return g;
  };
  const f = side(0); f.position.set(0, h * .5, d / 2 + .1); o.add(f);
  const r2 = side(Math.PI / 2); r2.position.set(w / 2 + .1, h * .5, 0); o.add(r2);
  // what runs on it: a few small blocks
  const stuff = new THREE.Group(); stuff.name = 'cloud-stuff';
  const blocks = [[-70, -30, 26, 26], [-36, -46, 22, 30], [-64, 12, 20, 20], [40, -40, 18, 18], [62, -46, 18, 14], [52, -14, 16, 16], [76, -10, 14, 14], [10, 30, 22, 22], [36, 36, 16, 16]];
  blocks.forEach(([x, z, s2, hh], i) => { const b = i % 4 === 1 ? disc(s2 * .55, hh, mat(P.clay), { b: 2, bb: 1 }) : slab(s2, hh, s2, mat(P.clay), { r: 3, b: 2.2, bb: 1 }); b.position.set(x, floor, z); stuff.add(b); });
  const tri = disc(13, 12, mat(P.clayDeep), { b: 2.4, bb: 1 }); tri.position.set(-22, floor, 40); stuff.add(tri);
  o.add(stuff); o.userData.k = { tm, stuff }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, f = clamp01(ch.fill ?? 1), gl = clamp01(ch.glow ?? 0);
  k.stuff.children.forEach((b, i) => { const t = clamp01(f * (k.stuff.children.length + 2) - i), e = 1 - Math.pow(1 - t, 3); b.scale.set(1, Math.max(.001, e), 1); b.visible = t > .01; });
  k.tm.emissive.set('#fff1d6'); k.tm.emissiveIntensity = gl * .2;
}
