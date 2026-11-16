// Why Python is slow on its own (chapter 9, scene 35): C's 41 is a compact strip of four cells on a dark pane, C · 4
// BYTES; beside it Python's 41 is a crate, 28 BYTES on its side, its lid sliding off sideways; then the crate opens flat
// into a diagram of its paperwork (KIND int, USED BY 1, SIZE 28, VALUE 41). Under them the steps one add takes in Python
// (open both crates, read the labels, look up +, add, pack a new crate), ticked in turn, and the tally C 1 STEP ·
// PYTHON 30 STEPS.
// c 0 → 1 C's strip comes in; crate 0 → 1 the crate comes in; lid 0 → 1 its lid slides off; flat 0 → 1 the crate opens
// flat into the diagram; steps 0 → 5 the steps ticked; tally 0 → 1 the tally.
const __pcK = { PANE: '#2f3438', ON: '#2c54c6', OFF: '#060607', WOOD: '#b98d5c', WOODS: '#94703f', LID: '#c79b68', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', GRN: '#2fa266', RED: '#e0343f', CARD: '#ffffff', SIDE: '#dcd4c4' };
const __pcBITS = ['00101001', '00000000', '00000000', '00000000'];
const __pcSTEPS = ['OPEN BOTH CRATES', 'READ THE LABELS', 'LOOK UP +', 'ADD', 'PACK A NEW CRATE'];
function __pcC(v) { return Math.max(0, Math.min(1, v)); }
function __pcWn(v, a, b) { return __pcC((v - a) / (b - a)); }
function __pcE(k) { const t = __pcC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __pcDiag(c, W, H, s) {
  s = (s && typeof s === 'object') ? s : {};
  txt(c, "PYTHON'S 41", 16, 20, 14, { font: 'cond', weight: 800, col: __pcK.SOFT, base: 'middle', track: .16 });
  [['KIND', 'int'], ['USED BY', '1'], ['SIZE', '28 bytes'], ['VALUE', '41']].forEach(([k, v], i) => { const y = 48 + i * 30;
    // (2026-11-16) hi: the row being read, warm and outlined
    const hot = Math.round(s.hi ?? -1) === i; c.fillStyle = hot ? '#ffe2cc' : i === 3 ? '#fff1e6' : '#f3efe6'; c.fillRect(12, y - 12, W - 24, 24); if (hot) { c.strokeStyle = __pcK.ORA; c.lineWidth = 2; c.strokeRect(12, y - 12, W - 24, 24); }
    txt(c, k, 22, y + 1, 13, { font: 'cond', weight: 800, col: __pcK.SOFT, base: 'middle', track: .12 }); txt(c, v, W - 22, y + 1, 15, { font: 'mono', weight: 700, col: i === 3 ? __pcK.ORA : __pcK.INK, align: 'right', base: 'middle' }); });
}
function __pcSteps(c, W, H, s) {
  s = s || {}; const n = s.n || 0;
  __pcSTEPS.forEach((t, i) => { const y = 14 + i * 24, a = __pcC(n - i); c.save(); c.globalAlpha = .25 + .75 * a;
    txt(c, (i + 1) + '  ' + t, 22, y + 1, 13, { font: 'cond', weight: 800, col: __pcK.INK, base: 'middle', track: .1 });
    if (a > .5) { c.strokeStyle = __pcK.GRN; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, y); c.lineTo(8, y + 4); c.lineTo(15, y - 5); c.stroke(); }
    c.restore(); });
  if ((s.tally || 0) > .01) { c.save(); c.globalAlpha = s.tally; txt(c, 'C 1 STEP', W - 10, 34, 18, { font: 'cond', weight: 800, col: __pcK.GRN, align: 'right', base: 'middle', track: .06 }); txt(c, 'PYTHON 30 STEPS', W - 10, 66, 18, { font: 'cond', weight: 800, col: __pcK.RED, align: 'right', base: 'middle', track: .06 }); c.restore(); }
}

// fade 0 → 1: the whole part fades away together (its own materials, cloned once); applied after everything else
function __pcFade(g, U, k) {
  if (k <= .0005 && !U.fd) { g.visible = g.visible !== false; return; }
  if (!U.fd) { U.fd = true; const one = (m) => { const c = m.clone(); c.transparent = true; c.userData = { ...(c.userData || {}), op0: m.opacity ?? 1 }; return c; }; g.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
  // (each material's base: what update set this frame, or its own opacity if update left it; never the fade's own last value)
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData.op0 == null) { m.transparent = true; m.userData.op0 = 1; } const base = m.userData.fx != null && Math.abs(m.opacity - m.userData.fx) < 1e-6 ? m.userData.op0 : m.opacity; if (m.userData.fx == null || base !== m.userData.op0) m.userData.op0 = base; m.opacity = base * (1 - k); m.userData.fx = m.opacity; }); });
  if (k > .998) g.visible = false;
}
function build(p) {
  const g = new THREE.Group(), U = {};
  // C's strip, left
  U.cs = new THREE.Group(); U.cs.position.set(-200, 0, 0); g.add(U.cs);
  U.cs.add(rbox(120, 4, 30, __pcK.PANE, { r: 4 }));
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.ccells = [0, 1, 2, 3].map(j => { const m = new THREE.Mesh(cellG, mat(j === 0 ? __pcK.ON : __pcK.OFF)); m.position.set(-42 + j * 28, 4, 0); m.scale.set(1.4, 1, 1.4); U.cs.add(m); return m; });
  U.cl = ink(140, 30, (c, W, H) => txt(c, 'C · 4 BYTES', W / 2, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __pcK.INK, align: 'center', base: 'middle', track: .1 }), { ppu: 8, state: 1 }); U.cl.position.set(0, .05, 34); U.cl.material.depthWrite = false; U.cs.add(U.cl);
  // Python's crate, right: a box, its lid; the diagram it opens into
  U.cr = new THREE.Group(); U.cr.position.set(60, 0, 0); g.add(U.cr);
  U.box = rbox(150, 70, 110, __pcK.WOOD, { r: 3, side: __pcK.WOODS }); U.cr.add(U.box);
  const side = ink(140, 40, (c, W, H) => txt(c, '28 BYTES', W / 2, H / 2 + 2, 22, { font: 'cond', weight: 800, col: '#3b2a17', align: 'center', base: 'middle', track: .08 }), { ppu: 8, lit: false, state: 1 });
  side.rotation.x = Math.PI / 2; side.position.set(0, 38, 55.4); side.material.depthWrite = false; U.cr.add(side); U.side = side;
  U.lid = rbox(158, 8, 118, __pcK.LID, { r: 3, side: __pcK.WOODS }); U.lid.position.y = 70; U.cr.add(U.lid);
  const dc = card(230, 172, __pcDiag, { t: 1.4, col: __pcK.CARD, side: __pcK.SIDE, r: 3, ppu: 8, state: {} }); U.diagPrint = dc.userData.print; U.diag = new THREE.Group(); U.diag.add(dc); U.diag.position.set(90, 0, 0); g.add(U.diag);
  U.cnum = ink(60, 30, (c, W, H) => txt(c, '41', W / 2, H / 2 + 1, 20, { font: 'mono', weight: 700, col: __pcK.INK, align: 'center', base: 'middle' }), { ppu: 8, state: 1 }); U.cnum.position.set(0, .05, -30); U.cnum.material.depthWrite = false; U.cs.add(U.cnum);
  // the steps and the tally, under both
  U.steps = ink(470, 130, __pcSteps, { ppu: 8, state: {} }); U.steps.position.set(-30, .05, 168); U.steps.material.depthWrite = false; g.add(U.steps);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); [U.cl, U.steps, U.side, U.cnum].forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __pcC, W = __pcWn, E = __pcE;
  const cK = E(ch.c ?? 0), crate = E(ch.crate ?? 0), lid = E(ch.lid ?? 0), flat = E(ch.flat ?? 0), steps = Math.max(0, Math.min(5, ch.steps ?? 0)), tally = C(ch.tally ?? 0);
  U.cs.visible = cK > .002; U.cs.scale.setScalar(Math.max(.001, cK));
  // the crate: comes in, its lid slides off to the side; then sinks into its own flat diagram
  const sink = E(W(flat, 0, .6)); U.cr.visible = crate > .002 && sink < .995; U.cr.scale.set(Math.max(.001, crate), Math.max(.001, crate * (1 - sink)), Math.max(.001, crate));
  U.lid.position.set(190 * lid, 70 + 30 * Math.sin(Math.PI * lid), 0); U.lid.visible = lid < .995;
  reink(U.diagPrint, { hi: Math.round(ch.hi ?? -1) });
  const dk = E(W(flat, .4, 1)); U.diag.visible = dk > .002; U.diag.scale.setScalar(Math.max(.001, .5 + .5 * dk)); U.diag.position.y = 0;
  reink(U.steps, { n: Math.round(steps * 10) / 10, tally: Math.round(tally * 20) / 20 }); U.steps.visible = steps > .01 || tally > .01;
  __pcFade(g, g.userData, Math.max(0, Math.min(1, ch.fade ?? 0)));
}
