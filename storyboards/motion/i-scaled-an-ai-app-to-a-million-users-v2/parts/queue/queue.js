// Message Queue (sheet 02): a long porcelain tray, a row of cards standing in it, coral and teal by turns (p.colors).
// count (0 → n) how many cards stand in it (they drop in at the back, one by one); shift (0 → 1) the front card lifts
// out and the rest close up; lit (0 none → n) one card glows.
function build(p) {
  const n = Number(p.n) || 11, cw = 56, ct = 9, ch = 70, gap = 6, L = n * (ct + gap) + 26, W = cw + 24, o = new THREE.Group();
  const tray = new THREE.Group(); tray.name = 'queue-tray';
  const base = slab(L, 8, W, mat(P.clay), { r: 10, b: 3, bb: 2 }); tray.add(base);
  const wall = 7, wh = 26;
  for (const z of [-1, 1]) { const w2 = slab(L, wh, wall, mat(P.clay), { r: 3, b: 2.6, bb: 1.5 }); w2.position.z = z * (W / 2 - wall / 2); tray.add(w2); }
  for (const x of [-1, 1]) { const w2 = slab(wall, wh, W - 2 * wall + 2, mat(P.clay), { r: 2, b: 2.6, bb: 1.5 }); w2.position.x = x * (L / 2 - wall / 2); tray.add(w2); }
  o.add(tray);
  const cols = Array.isArray(p.colors) && p.colors.length ? p.colors : [P.coral, P.teal];
  const cards = [];
  for (let i = 0; i < n; i++) {
    const m = mat(cols[i % cols.length], { own: true });
    const c = named(plate([[-cw / 2, 0], [cw / 2, 0], [cw / 2, ch], [-cw / 2, ch]], ct, m, { r: 4, b: 1.6 }), `queue-card-${i + 1}`);
    c.rotation.order = 'ZYX'; c.rotation.y = Math.PI / 2; const x0 = -L / 2 + 16 + i * (ct + gap); c.position.set(x0, 7, 0); c.rotation.z = -.12;
    o.add(c); cards.push({ c, m, x0, base: new THREE.Color(cols[i % cols.length]) });
  }
  o.userData.k = { cards, step: ct + gap }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = k.cards.length, cnt = ch.count ?? n, sh = clamp01(ch.shift ?? 0), lit = Math.round(ch.lit ?? 0);
  k.cards.forEach((q, i) => {
    // the queue fills from the front (i 0, -x): card i comes when count passes i
    const inn = clamp01(cnt - i), e = inn <= 0 ? 0 : 1 - Math.pow(1 - inn, 3);
    let x = q.x0, y = 7 + (1 - e) * 60;
    if (i === 0) { y += sh * 90; x -= sh * 30; } else x -= sh * k.step;
    q.c.position.set(x, y, 0); q.c.visible = e > .01 && !(i === 0 && sh > .98);
    q.m.emissive.set(q.base); q.m.emissiveIntensity = lit === i + 1 ? .45 : 0;
  });
}
