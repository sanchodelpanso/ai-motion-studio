// Message Queue (sheet 02): a long porcelain tray, a row of cards standing in it, coral and teal by turns (p.colors).
// count (0 → n) how many cards stand in it (they drop in at the back, one by one); shift (0 → 1) the front card lifts
// out and the rest close up; lit (0 none → n) one card glows.
function build(p) {
  const n = Number(p.n) || 11, cw = 50, ct = 7.5, ch = 56, gap = 8.5, L = n * (ct + gap) + 40, W = cw + 26, o = new THREE.Group();
  const tray = new THREE.Group(); tray.name = 'queue-tray';
  const base = slab(L, 9, W, mat(P.clay), { r: 14, b: 3, bb: 2.4 }); tray.add(base);
  // the rim: one moulded ring (a rounded outline less a rounded hole), its top edge rounded over
  const wall = 12, wh = 30, rr = (sh, w2, d2, r2) => { const x = w2 / 2, z = d2 / 2; sh.moveTo(-x + r2, -z); sh.lineTo(x - r2, -z); sh.quadraticCurveTo(x, -z, x, -z + r2); sh.lineTo(x, z - r2); sh.quadraticCurveTo(x, z, x - r2, z); sh.lineTo(-x + r2, z); sh.quadraticCurveTo(-x, z, -x, z - r2); sh.lineTo(-x, -z + r2); sh.quadraticCurveTo(-x, -z, -x + r2, -z); return sh; };
  const outer = rr(new THREE.Shape(), L - 6, W - 6, 12), hole = rr(new THREE.Path(), L - 2 * wall, W - 2 * wall, 6); outer.holes.push(hole);
  const rg = new THREE.ExtrudeGeometry(outer, { depth: wh - 6, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 4, curveSegments: 10 });
  rg.rotateX(-Math.PI / 2); rg.translate(0, 3, 0); rg.computeVertexNormals();
  const rim = new THREE.Mesh(rg, mat(P.clay)); rim.castShadow = true; rim.receiveShadow = true; rim.name = 'queue-rim'; tray.add(rim);
  o.add(tray);
  const cols = Array.isArray(p.colors) && p.colors.length ? p.colors : [P.coral, P.teal];
  const cards = [];
  for (let i = 0; i < n; i++) {
    const m = mat(cols[i % cols.length], { own: true, emissive: cols[i % cols.length], ei: .16 });
    const c = named(plate([[-cw / 2, 0], [cw / 2, 0], [cw / 2, ch], [-cw / 2, ch]], ct, m, { r: 4, b: 1.6 }), `queue-card-${i + 1}`);
    c.rotation.order = 'ZYX'; c.rotation.y = Math.PI / 2; const x0 = -L / 2 + 22 + i * (ct + gap); c.position.set(x0, 8, 0); c.rotation.z = .2;
    o.add(c); cards.push({ c, m, x0, base: new THREE.Color(cols[i % cols.length]) });
  }
  o.userData.k = { cards, step: ct + gap }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = k.cards.length, cnt = ch.count ?? n, sh = clamp01(ch.shift ?? 0), lit = Math.round(ch.lit ?? 0);
  k.cards.forEach((q, i) => {
    // the queue fills from the front (i 0, -x): card i comes when count passes i
    const inn = clamp01(cnt - i), e = inn <= 0 ? 0 : 1 - Math.pow(1 - inn, 3);
    let x = q.x0, y = 8 + (1 - e) * 60;
    if (i === 0) { y += sh * 90; x -= sh * 30; } else x -= sh * k.step;
    q.c.position.set(x, y, 0); q.c.visible = e > .01 && !(i === 0 && sh > .98);
    q.m.emissive.set(q.base); q.m.emissiveIntensity = lit === i + 1 ? .45 : .16;
  });
}
