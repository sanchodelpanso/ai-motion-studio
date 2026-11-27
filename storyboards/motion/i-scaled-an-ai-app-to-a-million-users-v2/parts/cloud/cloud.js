// Cloud Platform (sheet 03): a thick porcelain base, CLOUD raised on its two sides that face the viewer, a platform on
// it with small clusters of blocks standing on it (machines, a cluster, disks). fill (0 → 1) brings the blocks up; glow (0 → 1)
// lights the tray.
function build(p) {
  const w = Number(p.w) || 270, d = Number(p.d) || 200, h = 44, o = new THREE.Group();
  const tm = mat(P.clay, { own: true });
  const base = named(slab(w, h, d, tm, { r: 24, b: 7, bb: 3 }), 'cloud-base'); o.add(base);
  const deck = named(slab(w - 46, 16, d - 46, tm, { r: 16, b: 5, bb: 2 }), 'cloud-deck'); deck.position.y = h; o.add(deck);
  const word = String(p.text ?? 'CLOUD');
  // the word raised on the two sides the viewer sees, with a thin drawn rim round each letter (the ink pass would
  // clog letters this small)
  const px = 30, side = (rot) => {
    const g = new THREE.Group(), e = emboss(word, px, 2.6, mat(P.clay), { face: 'strong', align: 'center' });
    e.rotation.x = Math.PI / 2; g.add(e);
    const rim = decalFront(textW(word, px, { face: 'strong' }) + px, px * 1.6, (c, W, H) => writeOutline(c, word, W / 2, H / 2, px, { align: 'center', face: 'strong', col: P.line, lw: 2 }), { y: -px * .8, z: 2.7 });
    rim.material.depthTest = true; g.add(rim); g.rotation.y = rot; return g;
  };
  const f = side(0); f.position.set(0, h * .48, d / 2 + .1); o.add(f);
  const r2 = side(Math.PI / 2); r2.position.set(w / 2 + .1, h * .48, 0); o.add(r2);
  // what runs on it, in small clusters: a stack of cubes, three balls, a ring of small blocks, a pair of drums
  const top = h + 16, stuff = new THREE.Group(); stuff.name = 'cloud-stuff';
  const put = (m, x, y, z) => { m.position.set(x, top + y, z); stuff.add(m); };
  for (const [x, z, y] of [[18, -40, 0], [42, -40, 0], [18, -16, 0], [42, -16, 0], [30, -28, 22]]) put(slab(22, 22, 22, mat(P.clay), { r: 3, b: 2, bb: 1 }), x, y, z);
  for (const [x, z, r] of [[-62, -24, 13], [-44, -30, 13], [-52, -8, 13]]) { const b = ball(r, mat(P.clay)); b.position.set(x, top + r, z); stuff.add(b); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(slab(11, 11, 11, mat(P.clay), { r: 2, b: 1.4, bb: .8 }), -40 + Math.cos(a) * 15, 0, 30 + Math.sin(a) * 15); }
  put(disc(9, 8, mat(P.clayDeep), { b: 2, bb: 1 }), -40, 0, 30);
  for (const [x, z] of [[50, 24], [74, 30]]) put(disc(11, 16, mat(P.clay), { b: 2.4, bb: 1 }), x, 0, z);
  o.add(stuff); o.userData.k = { tm, stuff }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, f = clamp01(ch.fill ?? 1), gl = clamp01(ch.glow ?? 0);
  k.stuff.children.forEach((b, i) => { const t = clamp01(f * (k.stuff.children.length + 2) - i), e = 1 - Math.pow(1 - t, 3); b.scale.set(1, Math.max(.001, e), 1); b.visible = t > .01; });
  k.tm.emissive.set('#fff1d6'); k.tm.emissiveIntensity = gl * .2;
}
