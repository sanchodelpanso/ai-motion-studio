// Bytecode, the same for every chip (2026-11-16 rebuild, chapter 5, scene 19). A tray on the paper holds the four tiles
// one line of Java compiles to (getfield likes, iconst_1, iadd, putfield likes), BYTECODE printed under it. Runtimes,
// boards of the video's black PCB kit (RUNTIME and their chip's name), slide up to their chips; copies of the same four
// tiles slide from the tray into each runtime's slots, and each turns them into its own chip's eight cells (the patterns
// differ), then 42 and a green tick. Then small chips of different sizes come up in a row and take the same tiles one
// after another, each ticked.
// params: words (the tiles), runtimes [[x, z, name, bits], …] from the node, minis [[x, z, size], …] from the node.
// channels: tiles 0 → 4 the tiles drop into the tray in turn; dock 0 → 1 the runtimes slide up to their places; ride
// 0 → R copies travel to runtime i and land in its slots; turn 0 → R runtime i's cells fill, then 42 and the tick;
// more 0 → M small chip k rises, takes the tiles, is ticked.
const __btK = { TILE: '#f4efe4', TILES: '#d6ccb8', INK: '#26282c', SOFT: '#6f695d', BOARD: '#1d1f23', BOARDS: '#121315', LT: '#e6e8ec', ON: '#2c54c6', OFF: '#060607', GRN: '#2fbf71', PKG: '#17181b', PKGS: '#0e0f11' };
const __btTW = 120, __btTD = 40, __btRW = 300, __btRD = 120;
function __btC(v) { return Math.max(0, Math.min(1, v)); }
function __btW(v, a, b) { return __btC((v - a) / (b - a)); }
function __btE(k) { const t = __btC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __btQ(v) { return Math.round(__btC(v) * 24) / 24; }
function __btTile(word, sc) {
  const t = card(__btTW * sc, __btTD * sc, (c, W, D) => txt(c, word, W / 2, D / 2 + 1, 15 * sc, { font: 'mono', weight: 600, col: __btK.INK, align: 'center', base: 'middle', max: W - 8 * sc }), { t: 2 * sc, col: __btK.TILE, side: __btK.TILES, r: 4 * sc, ppu: 10 / Math.max(.5, sc), state: 1 });
  t.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); return t;
}
// the tray's four places: two by two
function __btSlot(i) { return [(i % 2 ? 1 : -1) * (__btTW / 2 + 6), (i < 2 ? -1 : 1) * (__btTD / 2 + 5)]; }
// a runtime's slots: a row of four small places at its left half
function __btRSlot(i) { return [-__btRW / 2 + 40 + i * 34, 6]; }
function build(p) {
  const g = new THREE.Group(), U = {}, words = (Array.isArray(p.words) && p.words.length ? p.words : ['getfield likes', 'iconst_1', 'iadd', 'putfield likes']).map(String).slice(0, 4);
  U.words = words;
  // the tray and its label
  const tray = rbox(2 * __btTW + 36, 3, 2 * __btTD + 34, '#e3dccd', { r: 8, side: '#cfc6b2' }); g.add(tray);
  U.label = ink(200, 26, (c, W, D) => txt(c, 'BYTECODE', W / 2, D / 2 + 1, 17, { font: 'cond', weight: 800, col: __btK.SOFT, align: 'center', base: 'middle', track: .24 }), { ppu: 8, state: 1 });
  U.label.position.set(0, .05, __btTD + 40); U.label.material.depthWrite = false; U.label.material.transparent = true; g.add(U.label);
  U.tiles = words.map((wd, i) => { const t = __btTile(wd, 1), [x, z] = __btSlot(i); t.position.set(x, 3, z); t.visible = false; g.add(t); return { t, x, z }; });
  // the runtimes
  const rts = Array.isArray(p.runtimes) ? p.runtimes : [];
  U.rts = rts.map(([x, z, name, bits]) => {
    const o = new THREE.Group(); o.position.set(x, 0, z); g.add(o);
    o.add(rbox(__btRW, 10, __btRD, __btK.BOARD, { r: 8, side: __btK.BOARDS }));
    const face = ink(__btRW - 10, __btRD - 10, (c, W, D, s) => {
      s = s || {}; txt(c, 'RUNTIME', 12, 15, 13, { font: 'cond', weight: 800, col: '#9aa0a8', base: 'middle', track: .24 }); txt(c, String(name), W - 12, 15, 15, { font: 'cond', weight: 800, col: __btK.LT, align: 'right', base: 'middle', track: .16 });
      // the slots (four places for the tiles), the cells, 42 and the tick
      for (let i = 0; i < 4; i++) { c.strokeStyle = '#4a4e55'; c.lineWidth = 1.2; rr(c, 18 + i * 34, 40, 30, 46, 4); c.stroke(); }
      const b = String(bits || '11010001'); for (let j = 0; j < 8; j++) { const on = __btC((s.f || 0) * 8 - j); if (on <= 0) continue; c.globalAlpha = on; c.fillStyle = b[j] === '1' ? __btK.ON : '#3a3d42'; rr(c, 162 + j * 14.5, 44, 11, 11, 2); c.fill(); c.globalAlpha = 1; }
      if ((s.dim || 0) > .01) { /* (drawn last below) */ }
      if ((s.v || 0) > .01) { c.globalAlpha = s.v; c.fillStyle = __btK.LT; rr(c, 162, 64, 64, 26, 5); c.fill(); txt(c, '42', 194, 78, 18, { font: 'mono', weight: 700, col: __btK.INK, align: 'center', base: 'middle' });
        c.strokeStyle = __btK.GRN; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(240, 77); c.lineTo(248, 85); c.lineTo(264, 67); c.stroke(); c.globalAlpha = 1; }
      if ((s.dim || 0) > .01) { c.fillStyle = `rgba(14,15,17,${.72 * s.dim})`; c.fillRect(0, 0, W, D); }
    }, { ppu: 8, lit: false, state: {} }); face.position.y = 10.1; face.material.depthWrite = false; o.add(face);
    o.traverse(m => { if (m.isMesh && !m.userData.flat) { m.castShadow = true; m.receiveShadow = true; } });
    // its copies of the tiles: small, standing in its slots once landed
    const copies = words.map(wd => { const t = __btTile(wd, .27); t.rotation.y = Math.PI / 2; t.visible = false; g.add(t); return t; });
    const strike = new THREE.Mesh(new THREE.BoxGeometry(__btRW * 1.02, 3, 12), mat('#0b0c0e')); strike.rotation.y = -.32; strike.position.y = 12; strike.visible = false; o.add(strike);
    return { o, face, copies, x, z, strike };
  });
  // the small chips and their ticks
  const minis = Array.isArray(p.minis) ? p.minis : [];
  U.minis = minis.map(([x, z, s]) => {
    const o = new THREE.Group(); o.position.set(x, 0, z); g.add(o); const S = Number(s) || 80;
    const pk = rbox(S, 12, S, __btK.PKG, { r: 6, side: __btK.PKGS }); o.add(pk);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(S * .07, 16).rotateX(-Math.PI / 2), mat('#3a3d42')); dot.position.set(-S * .3, 12.1, -S * .3); o.add(dot);
    const tick = ink(30, 26, (c, W, D, st) => { st = st || {}; if (!(st.k > .01)) return; c.strokeStyle = __btK.GRN; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); const L1 = 8, L2 = 22, v = st.k * (L1 + L2); c.moveTo(4, 14); if (v < L1) c.lineTo(4 + v * .7, 14 + v * .7); else { c.lineTo(10, 20); c.lineTo(10 + (v - L1) * .7, 20 - (v - L1) * .9); } c.stroke(); }, { ppu: 10, state: {} });
    tick.position.set(S / 2 + 20, .1, 0); tick.material.depthWrite = false; o.add(tick);
    o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; });
    const copies = words.map(wd => { const t = __btTile(wd, .22); t.visible = false; g.add(t); return t; });
    return { o, S, tick, copies, x, z };
  });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __btC, W = __btW, E = __btE, Q = __btQ;
  const tiles = Math.max(0, ch.tiles ?? 4), dock = C(ch.dock ?? 1), ride = Math.max(0, ch.ride ?? 0), turn = Math.max(0, ch.turn ?? 0), more = Math.max(0, ch.more ?? 0);
  U.tiles.forEach((T, i) => { const k = C(tiles - i); T.t.visible = k > .002; T.t.position.y = 3 + (1 - E(k)) * 40; });
  U.label.material.opacity = Q(C(tiles - 3));
  // the runtimes slide up from beyond the near side to their places
  U.rts.forEach((R, i) => {
    // (rising out of the paper in place, so nothing slides across what lies in front)
    const k = E(W(dock, i * .15, .85 + i * .15)); R.o.visible = k > .002; R.o.position.y = -12 * (1 - k); R.o.scale.set(Math.max(.001, .6 + .4 * k), 1, Math.max(.001, .6 + .4 * k));
    const r = C(ride - i), t = C(turn - i);
    // the copies: from the tray's places to this runtime's slots, one after another
    R.copies.forEach((cp, j) => { const kk = E(W(r, j * .15, .55 + j * .15)); cp.visible = kk > .002; if (!cp.visible) return; const [sx, sz] = [U.tiles[j].x, U.tiles[j].z], [rx, rz] = __btRSlot(j); const tx = R.x + rx, tz = R.z + 8; cp.position.set(sx + (tx - sx) * kk, 3 + 14 * Math.sin(Math.PI * kk) + 10 * kk, sz + (tz - sz) * kk); cp.scale.setScalar(1 + (1 / .27 - 1) * 0 ); });
    const off = C(ch.off ?? 0); R.strike.visible = off > .01; R.strike.scale.x = Math.max(.01, E(off));
    reink(R.face, { f: Q(W(t, 0, .6)), v: Q(W(t, .65, 1)), dim: Q(off) });
  });
  U.minis.forEach((M, k) => {
    const m = C(more - k), rise = E(W(m, 0, .3)); M.o.visible = m > .002; M.o.position.y = -14 * (1 - rise); M.o.scale.setScalar(Math.max(.001, rise));
    M.copies.forEach((cp, j) => { const kk = E(W(m, .25 + j * .1, .6 + j * .1)); cp.visible = kk > .002 && kk < .999; if (!cp.visible) return; const sx = U.tiles[j].x, sz = U.tiles[j].z; cp.position.set(sx + (M.x - sx) * kk, 3 + 30 * Math.sin(Math.PI * kk), sz + (M.z - sz) * kk); cp.scale.setScalar(1 - .6 * kk); });
    reink(M.tick, { k: Q(W(m, .8, 1)) });
  });
}
