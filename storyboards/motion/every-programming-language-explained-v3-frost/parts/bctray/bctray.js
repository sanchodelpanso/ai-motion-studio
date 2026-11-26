// Bytecode, the same for every chip (2026-11-16 rebuild, chapter 5, scene 19; comments 391–393). Compiling stops halfway:
// a gold trace runs from the Java line on the card (src) to a tray on the paper, and a dashed ink path goes on from the
// tray toward the two chips, the way not taken. A signal runs out of likes++ and stops at the tray; the four tiles that one
// line compiles to (getfield likes, iconst_1, iadd, putfield likes) fill it one by one, BYTECODE under it. Runtimes,
// boards of the video's black PCB kit (RUNTIME and their chip's name), rise beside the tray; gold traces join the tray to
// each and each to its chip. The same tiles light along the trace into each runtime's slots; it turns them into its own
// chip's cells, a signal runs up its trace into the chip, then 42 and a green tick. Then small chips come up in a row,
// each with its own small runtime on a bus from the tray: the same tiles light on it, a signal runs into the chip, ticked.
// Nothing flies: every move is a signal lit along a trace; tiles fill in place.
// params: words (the tiles), runtimes [[x, z, name, bits], …], minis [[x, z, size], …], src [[x, z], …] (the trace from
// the code line to the tray), chipZ (the chips' near edge, from the node), plateZ (the small runtimes' row), busZ.
// channels: comp 0 → 1 the trace from the line draws and its signal runs to the tray; tiles 0 → 4 the tiles fill in turn;
// dock 0 → 1 the runtimes rise in place; wire 0 → 1 the traces tray → runtimes draw, 1 → 2 runtimes → chips; ride 0 → R
// the tiles light along runtime i's trace and fill its slots; turn 0 → R runtime i's cells fill, a signal runs into its
// chip, then 42 and the tick; more 0 → M small chip k rises with its runtime, the tiles light on it, it is ticked; off.
// (creator, 2026-11-19 "don't introduce this new soft yellowish colour") the tiles are the look's card, the tray its paper edge
const __btK = { TILE: P.card, TILES: P.cardSide, INK: '#26282c', SOFT: '#6f695d', BOARD: '#e9ecef', BOARDS: '#cfd4da', LT: '#2b2e33', ON: '#8fa5dd', OFF: '#f0f2f5', /* (frosted try) */ GRN: '#2fbf71', PKG: '#17181b', PKGS: '#0e0f11', LED: '#ff6a3d' };
const __btTW = 120, __btTD = 40, __btRW = 400, __btRD = 175, __btMW = 84, __btMD = 40;
function __btC(v) { return Math.max(0, Math.min(1, v)); }
function __btW(v, a, b) { return __btC((v - a) / (b - a)); }
function __btE(k) { const t = __btC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __btQ(v) { return Math.round(__btC(v) * 24) / 24; }
function __btTile(word, sc) {
  const t = card(__btTW * sc, __btTD * sc, (c, W, D) => txt(c, word, W / 2, D / 2 + 1, 15 * sc, { font: 'mono', weight: 600, col: __btK.INK, align: 'center', base: 'middle', max: W - 8 * sc }), { t: 2 * sc, col: __btK.TILE, side: __btK.TILES, r: 4 * sc, ppu: 10 / Math.max(.5, sc), state: 1 });
  t.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); return t;
}
// a flat gold trace along a polyline on the paper (drawn out to k by __btDraw)
function __btPath(g, pts, w) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`btpath${w}`, () => new ADD.RoundedBoxGeometry(1, .6, w, 2, Math.min(w, .6) * .45)), pinMat());
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, up, side)); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; m.userData.seg = { A, d, L, w }; m.visible = false; g.add(m); out.push(m);
  }
  return out;
}
// drawn from fraction a to b of its length (a > 0: its start pulled back toward its end)
function __btRange(segs, a, b) { const T = segs.reduce((q, m) => q + m.userData.seg.L, 0), u0 = __btC(a) * T, u1 = __btC(b) * T; let o = 0; for (const m of segs) { const { A, d, L, w } = m.userData.seg, s0 = Math.max(0, u0 - o), s1 = Math.min(L, u1 - o); o += L; m.visible = s1 - s0 > .2; if (!m.visible) continue; m.scale.x = s1 - s0 + w; m.position.copy(A).addScaledVector(d, (s0 + s1) / 2); } }
function __btDraw(segs, k) { const T = segs.reduce((a, m) => a + m.userData.seg.L, 0); let u = __btC(k) * T; for (const m of segs) { const { A, d, L, w } = m.userData.seg, f = __btC(u / L); u -= L; m.visible = f > .002; if (!m.visible) continue; m.scale.x = f * L + w; m.position.copy(A).addScaledVector(d, f * L / 2); } }
// a signal: a short glowing streak riding a polyline, its head returned
function __btRide(g, pts) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); lens.push(l); L += l; }
  const mt = glow(__btK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const head = new THREE.Mesh(__shared('btHead', () => new THREE.SphereGeometry(3.4, 12, 8)), mt); head.visible = false; head.userData.flat = true; head.castShadow = false; g.add(head);
  const rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('btrod', () => new THREE.CylinderGeometry(1.6, 1.6, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts: pts.map(q => [q[0], q[1] + .7, q[2]]), lens, L, rods, mt, head };
}
// the lit stretch is the last 70 units behind the head, so a signal reads as a pulse travelling, not a line staying
function __btLight(R, k, fade) {
  const on = k > 0 && fade > .002; R.mt.opacity = __btC(fade); R.head.visible = false;
  if (!on) { R.rods.forEach(m => { m.visible = false; }); return null; }
  const hu = __btC(k) * R.L, tu = Math.max(0, hu - 70); let u0 = 0, at = null;
  R.rods.forEach((m, i) => {
    const A = R.pts[i], B = R.pts[i + 1], l = R.lens[i], a = Math.max(tu, u0), b = Math.min(hu, u0 + l); u0 += l;
    if (b - a < .4) { m.visible = false; if (hu >= u0 - l && hu <= u0 + 1e-6) { const f = (hu - (u0 - l)) / Math.max(1e-6, l); at = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; } return; }
    const P = (u) => { const f = (u - (u0 - l)) / Math.max(1e-6, l); return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; };
    const pa = P(a), pb = P(b), d = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]);
    m.visible = true; m.position.set(...pa); m.scale.set(1, d, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((pb[0] - pa[0]) / d, (pb[1] - pa[1]) / d, (pb[2] - pa[2]) / d));
    if (hu >= u0 - l && hu <= u0 + 1e-6) at = pb;
  });
  if (!at) at = R.pts[R.pts.length - 1];
  R.head.visible = k < 1; R.head.position.set(...at);
  return k < 1 ? at : null;
}
// the tray's four places: two by two
function __btSlot(i) { return [(i % 2 ? 1 : -1) * (__btTW / 2 + 6), (i < 2 ? -1 : 1) * (__btTD / 2 + 5)]; }
// a runtime's slots: a row of four small places at its left half
function __btRSlot(i) { return [-__btRW / 2 + 33 + i * 34, 6]; }
function build(p) {
  const g = new THREE.Group(), U = {}, words = (Array.isArray(p.words) && p.words.length ? p.words : ['getfield likes', 'iconst_1', 'iadd', 'putfield likes']).map(String).slice(0, 4);
  U.words = words;
  const TRW = 2 * __btTW + 36, TRD = 2 * __btTD + 34, chipZ = Number(p.chipZ ?? -170), plateZ = Number(p.plateZ ?? 140), busZ = Number(p.busZ ?? 95);
  // the tray and its label
  const tray = rbox(TRW, 6, TRD, __btK.BOARD, { r: 8, side: __btK.BOARDS }); g.add(tray); U.tray = tray;   // (creator 987) a charcoal tray, so the white tiles read on it (white on white before)
  U.label = ink(200, 26, (c, W, D) => txt(c, 'BYTECODE', W / 2, D / 2 + 1, 17, { font: 'cond', weight: 800, col: __btK.SOFT, align: 'center', base: 'middle', track: .24 }), { ppu: 8, state: 1 });
  U.label.position.set(0, .05, __btTD + 40); U.label.material.depthWrite = false; U.label.material.transparent = true; g.add(U.label);
  U.tiles = words.map((wd, i) => { const t = __btTile(wd, 1), [x, z] = __btSlot(i); t.position.set(x, 6, z); t.visible = false; g.add(t); return { t, x, z }; });
  // the compile trace: from the code line to the tray's near edge
  // (a point may carry its height: on the card's face the trace lies on top of the card, then steps down to the paper)
  const src = (Array.isArray(p.src) && p.src.length > 1 ? p.src : [[154, 274, 2.6], [154, 149, 2.6], [154, 146, .6], [154, 100], [80, 100], [80, TRD / 2]]).map(q => [Number(q[0]), q[2] != null ? Number(q[2]) : .6, Number(q[1])]);
  U.comp = __btPath(g, src, 3.2); U.compR = __btRide(g, src);
  { const T = U.comp.reduce((q, m) => q + m.userData.seg.L, 0); let c0 = 0; U.comp.forEach(m => { if (m.userData.seg.A.y > 1.2) c0 += m.userData.seg.L; }); U.compCard = T > 0 ? c0 / T : 0; }
  // the runtimes
  const rts = Array.isArray(p.runtimes) ? p.runtimes : [];
  // the way not taken: a dashed ink path from the tray's far edge on toward the chips
  const xs = rts.map(r => Number(r[0])), spanX = Math.max(400, ...xs.map(Math.abs)) + 30;
  U.ghost = ink(spanX * 2, Math.abs(chipZ) + 20, (c, W, D, s) => { s = s || {}; const a = s.a || 0; if (a <= .01) return; const X = (x) => x + W / 2, Z = (z) => z - chipZ + 10, mid = (chipZ - TRD / 2) * .5 + TRD / 2 * -1 * 0 - TRD / 4;
    c.save(); c.globalAlpha = a; c.strokeStyle = __btK.SOFT; c.lineWidth = 1.6; c.setLineDash([6, 5]); c.lineCap = 'round';
    const fy = (chipZ + -TRD / 2) / 2; c.beginPath(); c.moveTo(X(0), Z(-TRD / 2 - 4)); c.lineTo(X(0), Z(fy)); c.stroke();
    xs.forEach(x => { c.beginPath(); c.moveTo(X(0), Z(fy)); c.lineTo(X(x), Z(fy)); c.lineTo(X(x), Z(chipZ + 12)); c.stroke(); c.setLineDash([]); c.fillStyle = __btK.SOFT; c.beginPath(); c.moveTo(X(x), Z(chipZ + 4)); c.lineTo(X(x) - 5, Z(chipZ + 13)); c.lineTo(X(x) + 5, Z(chipZ + 13)); c.fill(); c.setLineDash([6, 5]); });
    c.restore(); }, { ppu: 4, state: {} });
  U.ghost.position.set(0, .05, (chipZ - 10 + 10) / 2 + 0); U.ghost.position.z = chipZ - 10 + (Math.abs(chipZ) + 20) / 2; U.ghost.material.depthWrite = false; U.ghost.material.transparent = true; g.add(U.ghost);
  U.rts = rts.map(([x, z, name, bits]) => {
    x = Number(x); z = Number(z);
    const o = new THREE.Group(); o.position.set(x, 0, z); g.add(o);
    o.add(rbox(__btRW, 10, __btRD, __btK.BOARD, { r: 8, side: __btK.BOARDS }));
    // (creator 988) the runtime shows the translation itself: the four bytecode lines in, an arrow, and the same work
    // written out as its own chip's instructions (ARM's and x86's differ), typed line by line, then RUNS 42 and a tick
    const asm = /X86/i.test(String(name)) ? ['MOV  EAX, [RDI]', 'ADD  EAX, 1', 'MOV  [RDI], EAX'] : ['LDR  W1, [X0]', 'ADD  W1, W1, #1', 'STR  W1, [X0]'];
    const face = ink(__btRW - 10, __btRD - 10, (c, W, D, s) => {
      s = s || {}; txt(c, 'RUNTIME', 12, 17, 14, { font: 'cond', weight: 800, col: '#9aa0a8', base: 'middle', track: .24 }); txt(c, String(name), W - 12, 17, 18, { font: 'cond', weight: 800, col: __btK.LT, align: 'right', base: 'middle', track: .16 });
      txt(c, 'BYTECODE IN', 14, 40, 13, { font: 'cond', weight: 800, col: '#9aa0a8', base: 'middle', track: .2 });
      txt(c, String(name) + ' CODE OUT', 206, 40, 13, { font: 'cond', weight: 800, col: '#9aa0a8', base: 'middle', track: .2 });
      words.forEach((wd, j) => { const a = Math.max(0, Math.min(1, (s.r || 0) * 4 - j)); c.globalAlpha = .25 + .75 * a; txt(c, wd, 14, 66 + j * 24, 17, { font: 'mono', weight: 600, max: 150, col: a > .5 ? __btK.LT : '#6c7178', base: 'middle' }); c.globalAlpha = 1; });
      c.strokeStyle = '#9aa0a8'; c.fillStyle = '#9aa0a8'; c.lineWidth = 2; c.beginPath(); c.moveTo(170, 96); c.lineTo(188, 96); c.stroke(); c.beginPath(); c.moveTo(196, 96); c.lineTo(187, 90); c.lineTo(187, 102); c.fill();
      const f = s.f || 0; asm.forEach((ln, j) => { const a = Math.max(0, Math.min(1, f * 3 - j)); if (a <= 0) return; c.save(); c.beginPath(); c.rect(202, 66 + j * 27 - 13, 186 * a, 26); c.clip(); asmTxt(c, ln, 206, 66 + j * 27, 18, { weight: 600, light: true, base: 'middle', max: 180 }); c.restore(); });
      if ((s.v || 0) > .01) { c.globalAlpha = s.v; txt(c, 'RUNS', 206, 150, 13, { font: 'cond', weight: 800, col: '#9aa0a8', base: 'middle', track: .2 }); c.fillStyle = '#ffdcc2'; rr(c, 250, 137, 60, 26, 5); c.fill(); /* (frosted) the result on a peach tape, not a black pill */ txt(c, '42', 280, 151, 19, { font: 'mono', weight: 700, col: __btK.INK, align: 'center', base: 'middle' });
        c.strokeStyle = __btK.GRN; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(324, 150); c.lineTo(332, 158); c.lineTo(348, 140); c.stroke(); c.globalAlpha = 1; }
      if ((s.dim || 0) > .01) { c.fillStyle = `rgba(14,15,17,${.72 * s.dim})`; c.fillRect(0, 0, W, D); }
    }, { ppu: 8, lit: false, state: {} }); face.position.y = 10.1; face.material.depthWrite = false; o.add(face);
    o.traverse(m => { if (m.isMesh && !m.userData.flat) { m.castShadow = true; m.receiveShadow = true; } });
    // its copies of the tiles: small, standing in its slots, filling in place as the signal lands
    // (comment 500) each copy a blank cream slip lying flat across its pocket: the tray beside it names the opcodes
    const copies = words.map((wd, j) => { const t = card(26, 13, () => { }, { t: .8, col: __btK.TILE, side: __btK.TILES, r: 2, ppu: 10, state: 1 }); t.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); const [rx, rz] = __btRSlot(j); t.position.set(x + rx, 11, z + rz); t.visible = false; g.add(t); return t; });
    const strike = new THREE.Mesh(new THREE.BoxGeometry(__btRW * 1.02, 3, 12), mat('#0b0c0e')); strike.rotation.y = -.32; strike.position.y = 12; strike.visible = false; o.add(strike);
    // its traces: from the tray's side edge into its inner edge, and from its far edge up into its chip
    const sg = Math.sign(x) || 1, inPts = [[sg * TRW / 2, .6, 0], [x - sg * __btRW / 2, .6, 0]], upPts = [[x, .6, z - __btRD / 2], [x, .6, chipZ]];
    return { o, face, copies, x, z, strike, inW: __btPath(g, inPts, 3.2), upW: __btPath(g, upPts, 3.2), inR: __btRide(g, inPts), upR: __btRide(g, upPts) };
  });
  // the small chips, each with its small runtime on a bus from the tray, and their ticks
  const minis = Array.isArray(p.minis) ? p.minis : [];
  U.minis = minis.map(([x, z, s]) => {
    x = Number(x); z = Number(z); const S = Number(s) || 80;
    const o = new THREE.Group(); o.position.set(x, 0, z); g.add(o);
    // (creator, 2026-11-19 "make it more recognizable as chips") each a real chip: a black package with gold pins on its four sides and its family engraved
    const nm = Array.isArray(p.miniNames) ? String(p.miniNames[U.minisN = (U.minisN ?? -1) + 1] ?? '') : '';
    const pk = qfp(S * .78, S * .78, 9, Math.max(5, Math.round(S / 12)), nm, ''); o.add(pk);
    const tick = ink(30, 26, (c, W, D, st) => { st = st || {}; if (!(st.k > .01)) return; c.strokeStyle = __btK.GRN; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); const L1 = 8, L2 = 22, v = st.k * (L1 + L2); c.moveTo(4, 14); if (v < L1) c.lineTo(4 + v * .7, 14 + v * .7); else { c.lineTo(10, 20); c.lineTo(10 + (v - L1) * .7, 20 - (v - L1) * .9); } c.stroke(); }, { ppu: 10, state: {} });
    tick.position.set(S / 2 + 20, .1, 0); tick.material.depthWrite = false; o.add(tick);
    o.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; });
    // its runtime: a small black board with four slots where the same tiles light, one after another
    const pl = new THREE.Group(); pl.position.set(x, 0, plateZ); g.add(pl);
    pl.add(rbox(__btMW, 6, __btMD, __btK.BOARD, { r: 4, side: __btK.BOARDS }));
    // (creator, 2026-11-19 "what is this square with dash?") a small runtime, named: RUNTIME, and the same four bytecode slips lighting in its slots (no marks on them)
    const pf = ink(__btMW - 6, __btMD - 6, (c, W, D, st) => { st = st || {}; const n = st.n || 0;
      txt(c, 'RUNTIME', W / 2, 9, 9, { font: 'cond', weight: 800, col: '#9aa0a8', align: 'center', base: 'middle', track: .2 });
      for (let i = 0; i < 4; i++) { const x0 = 4 + i * ((W - 8) / 4), w0 = (W - 8) / 4 - 3, k = __btC(n - i); c.strokeStyle = '#4a4e55'; c.lineWidth = 1; rr(c, x0, 17, w0, D - 21, 2); c.stroke();
        if (k > .01) { c.globalAlpha = k; c.fillStyle = __btK.TILE; rr(c, x0 + 1, 18, w0 - 2, D - 23, 2); c.fill(); c.globalAlpha = 1; } } }, { ppu: 10, lit: false, state: {} });
    pf.position.y = 6.1; pf.material.depthWrite = false; pl.add(pf);
    pl.traverse(m => { if (m.isMesh && !m.userData.flat) { m.castShadow = true; m.receiveShadow = true; } });
    const sx = TRW / 2, busPts = [[sx, .6, 30], [sx + 52, .6, 30], [sx + 52, .6, busZ], [x, .6, busZ], [x, .6, plateZ - __btMD / 2]], upPts = [[x, .6, plateZ + __btMD / 2], [x, .6, z - S / 2]];
    return { o, S, tick, x, z, pl, pf, bus: __btPath(g, busPts, 2.6), up: __btPath(g, upPts, 2.6), busR: __btRide(g, busPts), upR: __btRide(g, upPts) };
  });
  U.lamp = new THREE.PointLight(__btK.LED, 0, 90, 2); U.lamp.castShadow = false; g.add(U.lamp);
  g.userData = U;
  return g;
}
function __upd_bctray(g, p, ch, x) {
  const U = g.userData, C = __btC, W = __btW, E = __btE, Q = __btQ;
  const tiles = Math.max(0, ch.tiles ?? 4), comp = C(ch.comp ?? 2), dock = C(ch.dock ?? 1), wire = Math.max(0, ch.wire ?? 2), ride = Math.max(0, ch.ride ?? 0), turn = Math.max(0, ch.turn ?? 0), more = Math.max(0, ch.more ?? 0);
  const fronts = [];
  // the compile trace draws out of the line, then its signal runs to the tray and stops there
  // (comp 1 → 2: the stretch lying on the card pulls back to the card's edge, so it never crosses the card's next page)
  const solo = E(C(ch.solo ?? 0)), keep = 1 - solo;
  const comp2 = C((ch.comp ?? 2) - 1);
  // (comment 1111, "remove wire from paper") trace: false: the tray still rises as the compile reaches it, with no trace drawn
  if (p.trace === false) { U.comp.forEach(m => { m.visible = false; }); U.compR.rods.forEach(m => { m.visible = false; }); U.compR.head.visible = false; }
  else { if (comp2 > 0) __btRange(U.comp, Math.max(E(comp2) * U.compCard, solo), 1); else __btDraw(U.comp, E(W(comp, 0, .35)));
    fronts.push(__btLight(U.compR, E(W(comp, .3, 1)), 1 - W(tiles, .4, 1.2))); }
  // the tiles fill the tray in turn, each growing in its place
  // (creator, 2026-11-19: hide the last explanation once it ends) solo 0 → 1: the tray, its tiles, the other runtimes and the small
  // chips sink back into the paper and their traces draw back; only the first runtime stays (the one the collector belongs to)
  U.tiles.forEach((T, i) => { const k = E(C(tiles - i)) * keep; T.t.visible = k > .002; T.t.scale.set(Math.max(.001, .55 + .45 * k), Math.max(.001, k), Math.max(.001, .55 + .45 * k)); T.t.position.y = 6; });
  U.label.material.opacity = Q(C(tiles - 3) * keep);
  // (2026-11-19) the empty tray never waits on the paper before the compile: it rises as the compile trace reaches it
  { const tk = E(W(comp, .2, .5)) * keep; U.tray.visible = tk > .002; U.tray.scale.set(Math.max(.001, .6 + .4 * tk), Math.max(.001, tk), Math.max(.001, .6 + .4 * tk)); }
  // the way not taken, until the runtimes take it
  reink(U.ghost, { a: Q(W(comp, .5, .9) * (1 - W(wire, 1, 1.7))) });
  U.rts.forEach((R, i) => {
    // (rising out of the paper in place, so nothing slides across what lies in front)
    const k = E(W(dock, i * .15, .85 + i * .15)) * (i ? keep : 1); R.o.visible = k > .002; R.o.position.y = -12 * (1 - k); R.o.scale.set(Math.max(.001, .6 + .4 * k), 1, Math.max(.001, .6 + .4 * k));
    __btDraw(R.inW, E(W(wire, i * .2, .8 + i * .2)) * keep); __btDraw(R.upW, E(W(wire, 1 + i * .2, 1.8 + i * .2)) * (i ? keep : 1));
    const r = C(ride - i), t = C(turn - i);
    // the tiles light along its trace and fill its slots one by one where the signal lands
    fronts.push(__btLight(R.inR, E(W(r, 0, .45)), 1 - W(r, .5, .7)));
    R.copies.forEach((cp, j) => { const kk = 0; cp.visible = false; if (cp.visible) cp.scale.set(Math.max(.001, .5 + .5 * kk), Math.max(.001, kk), Math.max(.001, .5 + .5 * kk)); });
    // it turns them into its chip's cells, then a signal runs up into the chip, then 42 and the tick
    fronts.push(__btLight(R.upR, E(W(t, .42, .8)), 1 - W(t, .82, .95)));
    const off = C(ch.off ?? 0); R.strike.visible = off > .01; R.strike.scale.x = Math.max(.01, E(off));
    reink(R.face, { r: Q(W(r, .4, .95)), f: Q(W(t, 0, .6)), v: Q(W(t, .8, 1)), dim: Q(off) });
  });
  U.minis.forEach((M, k) => {
    const NM = Math.max(1, U.minis.length), m = C(((more / NM) - k * (.48 / Math.max(1, NM - 1))) / .52), rise = E(W(m, 0, .25)) * keep;
    M.o.visible = m > .002; M.o.position.y = -14 * (1 - rise); M.o.scale.setScalar(Math.max(.001, rise));
    M.pl.visible = m > .002; M.pl.scale.setScalar(Math.max(.001, rise));
    __btDraw(M.bus, E(W(m, 0, .25)) * keep); __btDraw(M.up, E(W(m, .1, .3)) * keep); M.tick.visible = keep > .02;
    fronts.push(__btLight(M.busR, E(W(m, .25, .5)), 1 - W(m, .5, .6)));
    reink(M.pf, { n: Math.round(W(m, .48, .7) * 4 * 6) / 6 });
    fronts.push(__btLight(M.upR, E(W(m, .7, .85)), 1 - W(m, .85, .92)));
    reink(M.tick, { k: Q(W(m, .85, 1)) });
  });
  const at = fronts.find(f => f);
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}

// (creator, comment 969) the bctray as a wireframe (look's wireframe(g, k)), after its own update
function update(g, p, ch, x) { const r = __upd_bctray(g, p, ch, x); wireframe(g, ch.wireframe ?? 0, 1.4); return r; }
