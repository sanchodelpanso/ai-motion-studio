// Bytecode and its runtimes (chapter 5, scene 19 "Compile once, for an imaginary chip"). The compiler no longer ends in
// one chip's cells: out of its corner drop three uniform tiles, bytecode (iload, iadd, istore on their faces), the same
// for every chip. Two small runtimes, boards of the video's black PCB kit, dock beside the two chip families (the phone's
// and the data centre's); gold traces on the paper join the tiles to both; the same tiles land in both runtimes' slots and
// each turns them into its own chip's cells (the phone's pattern and the data centre's differ), then shows 42, ticked green.
// tiles 0 → 1 the three tiles drop into place one after another; dock 0 → 1 both runtimes slide in from the far side to
// their places (the second a little after); wire 0 → 1 the traces draw out; ride 0 → 1 a signal runs along both traces and
// the tiles land in each runtime's slots; turn 0 → 1 each runtime's cells fill (its own chip's pattern), then 42 and its
// tick, green.
const __bcK = { LT: '#e6e8ec', LTS: '#c4c9d0', LED: '#ff6a3d', GRN: '#2fbf71', PAPER: '#e0dfdb', TAPE: '#2a2c30', ON: '#2c54c6', OFF: '#060607', TILE: '#efe9dc', TILES: '#cfc6b2', INK: '#26282c' };
const __bcWORDS = ['iload', 'iadd', 'istore'];
const __bcRW = 260, __bcRD = 150, __bcPW = 236, __bcPD = 130;
// each runtime's chip: its name and its cells for the same tiles
const __bcCHIP = [{ name: 'ARM', bits: '11010001' }, { name: 'X86', bits: '10010001' }];
function __bcC(v) { return Math.max(0, Math.min(1, v)); }
function __bcWn(v, a, b) { return __bcC((v - a) / (b - a)); }
function __bcE(k) { const t = __bcC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __bcQ(v) { return Math.round(__bcC(v) * 20) / 20; }
function __bcMix(a, b, k) { const h = (x) => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * __bcC(k)).toString(16).padStart(2, '0')).join(''); }
function __bcPath(g, pts, w) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`bcpath${w}`, () => new ADD.RoundedBoxGeometry(1, .6, w, 2, Math.min(w, .6) * .45)), pinMat());
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, up, side)); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; m.userData.seg = { A, d, L, w }; g.add(m); out.push(m);
  }
  return out;
}
function __bcDraw(segs, k) { const T = segs.reduce((a, m) => a + m.userData.seg.L, 0); let u = __bcC(k) * T; for (const m of segs) { const { A, d, L, w } = m.userData.seg, f = __bcC(u / L); u -= L; m.visible = f > .002; if (!m.visible) continue; m.scale.x = f * L + w; m.position.copy(A).addScaledVector(d, f * L / 2); } }
function __bcRide(g, pts) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); lens.push(l); L += l; }
  const mt = glow(__bcK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('bcrod', () => new THREE.CylinderGeometry(1.8, 1.8, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts: pts.map(q => [q[0], q[1] + .7, q[2]]), lens, L, rods, mt };
}
function __bcLight(R, k, fade) {
  let u = __bcC(k) * R.L, at = null; R.mt.opacity = __bcC(fade);
  R.rods.forEach((m, i) => {
    const A = R.pts[i], B0 = R.pts[i + 1], l = R.lens[i];
    if (k <= 0 || fade <= .002 || u <= 0) { m.visible = false; return; }
    const f = Math.min(1, u / Math.max(1e-6, l)), B = [A[0] + (B0[0] - A[0]) * f, A[1] + (B0[1] - A[1]) * f, A[2] + (B0[2] - A[2]) * f]; u -= l;
    const d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); m.visible = d > .4;
    if (m.visible) { m.position.set(A[0], A[1], A[2]); m.scale.set(1, d, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((B[0] - A[0]) / d, (B[1] - A[1]) / d, (B[2] - A[2]) / d)); }
    at = f < 1 ? (at || B) : B0;
  });
  return k > 0 && k < 1 && fade > .002 ? at : null;
}
// a tape in a slot: a value sliding in from above, white while live
function __bcTape(c, W, H, s) {
  s = s || {}; const r = Math.min(W, H) * .2, k = s.k ?? 1, lv = s.live ?? 1;
  const face = s.grn > .01 ? __bcMix(__bcMix(__bcK.TAPE, __bcK.PAPER, lv), '#d9f2e3', s.grn) : __bcMix(__bcK.TAPE, __bcK.PAPER, lv), col = s.grn > .5 ? '#13703f' : __bcMix('#8a9098', '#1c1d20', lv);
  c.save(); rr(c, 0, 0, W, H, r); c.fillStyle = face; c.fill(); c.clip();
  const put = (v, dy) => { if (v) txt(c, v, W / 2, H / 2 + 1 + dy, s.size ?? H * .55, { font: s.font || 'mono', weight: 600, col, align: 'center', base: 'middle' }); };
  if (k >= 1) put(s.v, 0); else if (k > 0) { const e = k * k * (3 - 2 * k); put(s.v, H * e - H); }
  c.restore();
  c.save(); rr(c, 0, 0, W, H, r); c.lineWidth = Math.max(.35, H * .03); c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.restore();
}
function __bcTileDraw(word) { return (c, W, H) => txt(c, word, W / 2, H / 2 + 1, 9.5, { font: 'mono', weight: 600, col: __bcK.INK, align: 'center', base: 'middle' }); }
function __bcRunTop(name) {
  return (c, W, H, s) => {
    s = s || {};
    txt(c, 'RUNTIME', 12, 15, 15, { font: 'cond', weight: 800, col: __bcK.LT, base: 'middle', track: .16 });
    txt(c, name, W - 12, 15, 14, { font: 'cond', weight: 800, col: __bcK.LTS, align: 'right', base: 'middle', track: .1 });
    if ((s.tick || 0) > .01) { const k = s.tick, x = W - 34, y = H - 30; c.save(); c.strokeStyle = __bcK.GRN; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7 * Math.min(1, k * 2), y + 7 * Math.min(1, k * 2)); if (k > .5) { const u = (k - .5) * 2; c.moveTo(x + 7, y + 7); c.lineTo(x + 7 + 13 * u, y + 7 - 15 * u); } c.stroke(); c.restore(); }
  };
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const docks = (Array.isArray(p.docks) && p.docks.length === 2 ? p.docks : [[730, 120], [1470, 120]]).map(q => q.map(Number));
  // the tiles at the compiler's corner: uniform, a word on each face
  U.tiles = __bcWORDS.map((w, i) => { const t = new THREE.Group(); const b = rbox(40, 12, 40, __bcK.TILE, { r: 4, side: __bcK.TILES }); t.add(b); const f = ink(36, 36, __bcTileDraw(w), { ppu: 12, state: 1 }); f.position.y = 12.1; t.add(f); t.position.set(i * 48, 0, 0); g.add(t); return t; });
  U.trayPrint = ink(160, 26, (c, W, H) => txt(c, 'BYTECODE', 2, H / 2, 13, { font: 'cond', weight: 800, col: '#6f695d', base: 'middle', track: .18 }), { ppu: 8, state: 1 }); U.trayPrint.position.set(48, .05, -38); U.trayPrint.material.depthWrite = false; g.add(U.trayPrint);
  // the runtimes: a small board each, slots for the three tiles, a row of eight cells, 42
  U.runs = docks.map(([dx, dz], r) => {
    const R = new THREE.Group(); R.position.set(dx, 0, dz); g.add(R);
    const body = new THREE.Group(); R.add(body);
    body.add(pcbBoard(__bcRW, 8, __bcRD, { r: 9, tile: 180, notches: [[60, 1, 6]] }));
    const pockets = [...[0, 1, 2].map(i => ({ key: 's' + i, x: 12 + i * 70, y: 26, w: 64, h: 28, r: 6 })), { key: 'out', x: 166, y: 74, w: 56, h: 30, r: 6 }];
    const panel = pocketBox(__bcPW, 10, __bcPD, '#232428', { r: 6, side: '#18191b', depth: 4, inset: 2, pockets }); panel.position.y = 8; body.add(panel);
    const pk = {}; for (const q of pockets) pk[q.key] = pocketInk(panel, q, __bcTape, { gap: 3 });
    const top = ink(__bcPW - 4, __bcPD - 4, __bcRunTop(__bcCHIP[r].name), { ppu: 8, lit: false, state: {} }); top.position.y = 8 + 10 + .2; top.material.depthWrite = false; body.add(top);
    const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
    const cells = [...__bcCHIP[r].bits].map((b, j) => { const m = new THREE.Mesh(cellG, mat(b === '1' ? __bcK.ON : __bcK.OFF)); m.position.set(-__bcPW / 2 + 22 + j * 18, 18.4, -__bcPD / 2 + 2 + 89); m.visible = false; body.add(m); return m; });
    // (chapter 6) off: a dark strike laid across the board, its panel dimmed
    const strike = rbox(__bcRW + 40, 3, 16, '#1a1b1e', { r: 1.5, side: '#101113' }); strike.position.set(0, 21, 0); strike.rotation.y = -.42; strike.visible = false; body.add(strike);
    return { R, body, pk, top, cells, strike };
  });
  // the traces: from beside the tiles along the paper to each runtime's near edge
  const sx = 48 * 3 + 6, sz = 0;
  const pathTo = ([dx, dz]) => [[sx, .5, sz], [dx, .5, sz], [dx, .5, dz - __bcRD / 2 - 1]];
  U.wires = docks.map(d => __bcPath(g, pathTo(d), 3.2)); U.wires.flat().forEach(m => { m.castShadow = false; });
  U.rides = docks.map(d => __bcRide(g, pathTo(d)));
  U.lamp = new THREE.PointLight(__bcK.LED, 0, 90, 2); U.lamp.castShadow = false; g.add(U.lamp);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  U.wires.flat().forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __bcC, W = __bcWn, E = __bcE, Q = __bcQ;
  const tiles = C(ch.tiles ?? 1), dock = C(ch.dock ?? 1), wire = C(ch.wire ?? 1), ride = C(ch.ride ?? 0), turn = C(ch.turn ?? 0);
  // the tiles drop into place one after another (from just above, growing as they land: never popping in)
  U.tiles.forEach((t, i) => { const k = E(W(tiles, i * .25, i * .25 + .5)); t.visible = k > .002; t.position.y = (1 - k) * 30; t.scale.setScalar(Math.max(.001, .2 + .8 * k)); });
  U.trayPrint.visible = tiles > .5;
  // the runtimes slide in from the far side (beyond the frame) to their places
  U.runs.forEach((R, r) => { const k = E(W(dock, r * .2, r * .2 + .8)); R.body.position.z = -700 * (1 - k); R.R.visible = k > .001; });
  const stands = dock > .999;
  U.wires.forEach(w => __bcDraw(w, stands ? E(wire) : 0));
  // the ride, then the tiles in each runtime's slots one after another; then the cells, then 42 and the tick
  const fronts = U.rides.map(R => __bcLight(R, E(W(ride, 0, .55)), 1 - W(ride, .6, .75)));
  U.runs.forEach((R) => {
    __bcWORDS.forEach((w, i) => { const k = W(ride, .5 + i * .12, .66 + i * .12); reink(R.pk['s' + i], { v: w, k: Q(k), live: 1, size: 13 }); });
    R.cells.forEach((m, j) => { const hf = C(W(turn, 0, .6) * 9 - j); m.visible = hf > .002; if (m.visible) { const e = E(hf), s = Math.max(.001, .15 + .85 * e); m.position.y = 18.4 + (1 - e) * 12; m.scale.set(s, s, s); } });
    const v = W(turn, .6, .8), gr = W(turn, .8, 1);
    reink(R.pk.out, { v: '42', k: Q(v), live: 1, grn: Q(gr), size: 16 });
    reink(R.top, { tick: Q(W(turn, .82, 1)) });
  });
  { const off = C(ch.off ?? 0); U.runs.forEach(R => { const k = E(off); R.strike.visible = k > .01; R.strike.scale.set(Math.max(.001, k), 1, 1); R.top.material.opacity = 1 - .55 * k; R.top.material.transparent = true; }); }
  const at = fronts.filter(Boolean).pop() || null;
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) * Math.min(1, ride * 6) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}
