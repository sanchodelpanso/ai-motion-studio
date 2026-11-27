// Redis Cache (sheet 02): a porcelain board like a memory module, small chips and printed marks on it, and a yellow
// sticky note lying across it, "60s TTL" (p.note) in marker, its corner curling. note (0 → 1) the note lands on it;
// ttl (0 → 1) the note fades as its time runs out; hit (0 → 1) a teal flash: the answer came from here.
function build(p) {
  const w = 230, t = 12, d = 130, o = new THREE.Group();
  const board = named(slab(w, t, d, mat(P.clay, { own: true }), { r: 10, b: 3, bb: 2 }), 'redis-board'); o.add(board);
  // chips and parts along its edges
  const parts = [[-82, 40, 26, 16], [-50, 40, 20, 16], [-22, 42, 16, 12], [70, 44, 30, 14], [92, -44, 18, 22], [-90, -42, 22, 18]];
  for (const [x, z, a, b] of parts) { const c = slab(a, 3.4, b, mat(P.clayDeep), { r: 2, b: 1, bb: .5, edges: 'top' }); c.position.set(x, t, z); o.add(c); }
  const print = decal(w - 12, d - 12, (c, W, H) => {
    c.strokeStyle = P.inkSoft; c.lineWidth = .7; c.fillStyle = P.inkSoft;
    for (let i = 0; i < 18; i++) { c.beginPath(); c.moveTo(18 + i * 4.2, H - 26); c.lineTo(18 + i * 4.2, H - 18); c.stroke(); }
    write(c, 'REDIS · 6379', 18, H - 9, 3.2, { col: P.inkSoft });
    write(c, 'IN-MEMORY', W - 60, 10, 3, { col: P.inkSoft });
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(W - 24 + (i % 3) * 5, H - 28 + Math.floor(i / 3) * 5, 1.1, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(14, 30); c.lineTo(60, 30); c.lineTo(68, 22); c.lineTo(120, 22); c.stroke();
  }, { y: t, ppu: 10 });
  o.add(print);
  const nm = new THREE.Group(); nm.name = 'redis-note';
  const nw = 138, nd = 112;
  const sheet = slab(nw, 1.4, nd, mat(P.note, { own: true }), { r: 2, b: .5, bb: .4, edges: 'top' }); nm.add(sheet);
  const txt = decal(nw - 10, nd - 10, (c, W, H) => { c.save(); c.translate(W / 2, H / 2); c.rotate(-.12); write(c, String(p.note ?? '60s'), 0, -H * .14, H * .26, { align: 'center', col: '#2b2622', font: 'mona', face: 'strong' }); write(c, String(p.note2 ?? 'TTL'), 0, H * .22, H * .2, { align: 'center', col: '#2b2622', face: 'strong' }); c.restore(); }, { y: 1.45, ppu: 10 });
  nm.add(txt);
  nm.position.set(18, t + 3.6, -4); nm.rotation.y = .28; o.add(nm);
  const halo = glow(P.tealGlow, 260, 0); halo.position.y = 40; o.add(halo);
  o.userData.k = { nm, sheet: sheet.material, txt, board: board.material, halo, y0: nm.position.y }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = clamp01(ch.note ?? 1), ttl = clamp01(ch.ttl ?? 0), hit = clamp01(ch.hit ?? 0), e = n <= 0 ? 0 : 1 - Math.pow(1 - n, 3);
  k.nm.visible = e > .01; k.nm.position.y = k.y0 + (1 - e) * 120; k.nm.rotation.z = (1 - e) * .5;
  fadeTo(k.nm, Math.max(.001, e * (1 - ttl * .9)));
  k.board.emissive.set(P.tealGlow); k.board.emissiveIntensity = hit * .25;
  k.halo.material.opacity = hit * .45; k.halo.visible = hit > .01;
}
