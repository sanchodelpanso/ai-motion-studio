// Redis Cache (sheet 02): a porcelain board like a memory module, small chips and printed marks on it, and a yellow
// sticky note lying across it, "60s TTL" (p.note) in marker, its corner curling. note (0 → 1) the note lands on it;
// ttl (0 → 1) the note fades as its time runs out; hit (0 → 1) a teal flash: the answer came from here.
function build(p) {
  const w = 230, t = 16, d = 130, o = new THREE.Group();
  const board = named(slab(w, t, d, mat(P.clay, { own: true }), { r: 8, b: 3, bb: 2 }), 'redis-board'); o.add(board);
  // a low raised deck on it, as the sheet's module has
  const deck = slab(w - 22, 3, d - 22, mat(P.clay), { r: 5, b: 1.2, bb: .8, edges: 'top' }); deck.position.y = t; o.add(deck);
  const print = decal(w - 26, d - 26, (c, W, H) => {
    c.strokeStyle = P.inkSoft; c.lineWidth = .6; c.fillStyle = P.inkSoft;
    // a bar code and its number along the front edge, pads and small text in the corners, screw holes
    for (let i = 0; i < 26; i++) { const x = 10 + i * 3.1; c.lineWidth = i % 3 ? .5 : 1.1; c.beginPath(); c.moveTo(x, H - 16); c.lineTo(x, H - 6); c.stroke(); }
    c.lineWidth = .6; for (const [x, y] of [[8, 10], [20, 10], [8, 20], [20, 20]]) { c.strokeRect(x, y, 8, 6); }
    write(c, 'REDIS', W - 44, H - 10, 3.6, { col: P.inkSoft });
    for (const [x, y] of [[W - 30, 12], [W - 22, 12], [W - 30, 20], [W - 22, 20]]) { c.strokeRect(x, y, 6, 5); }
    for (const [x, y] of [[4, 4], [W - 4, 4], [4, H - 4], [W - 4, H - 4]]) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.stroke(); }
  }, { y: t + 3, ppu: 10 });
  o.add(print);
  const nm = new THREE.Group(); nm.name = 'redis-note';
  const nw = 150, nd = 118;
  // the note: a thin sheet, its far left corner curling up off the board
  const ng = new THREE.PlaneGeometry(nw, nd, 24, 20); ng.rotateX(-Math.PI / 2);
  const pa = ng.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), u = ((-x / nw) + (-z / nd)) - .55; pa.setY(i, u > 0 ? u * u * 70 : 0); }
  ng.computeVertexNormals();
  const sm = mat(P.note, { own: true, side: THREE.DoubleSide }), sheet = new THREE.Mesh(ng, sm); sheet.castShadow = true; sheet.receiveShadow = true; nm.add(sheet);
  const under = new THREE.Mesh(ng, mat('#d9bd76', { side: THREE.BackSide })); under.position.y = -.4; nm.add(under);
  const txt = decal(nw * .7, nd * .7, (c, W, H) => { c.save(); c.translate(W / 2, H / 2); c.rotate(-.1); write(c, String(p.note ?? '60s'), 0, -H * .17, H * .27, { align: 'center', col: '#2b2622', face: 'code' }); write(c, String(p.note2 ?? 'TTL'), 0, H * .23, H * .25, { align: 'center', col: '#2b2622', face: 'code' }); c.restore(); }, { y: .3, ppu: 10 });
  txt.position.set(nw * .06, txt.position.y, nd * .08); nm.add(txt);
  nm.position.set(-6, t + 3.4, -14); nm.rotation.y = .2; o.add(nm);
  const halo = glow(P.tealGlow, 260, 0); halo.position.y = 40; o.add(halo);
  o.userData.k = { nm, sheet: sm, txt, board: board.material, halo, y0: nm.position.y }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = clamp01(ch.note ?? 1), ttl = clamp01(ch.ttl ?? 0), hit = clamp01(ch.hit ?? 0), e = n <= 0 ? 0 : 1 - Math.pow(1 - n, 3);
  k.nm.visible = e > .01; k.nm.position.y = k.y0 + (1 - e) * 120; k.nm.rotation.z = (1 - e) * .5;
  fadeTo(k.nm, Math.max(.001, e * (1 - ttl * .9)));
  k.board.emissive.set(P.tealGlow); k.board.emissiveIntensity = hit * .25;
  k.halo.material.opacity = hit * .45; k.halo.visible = hit > .01;
}
