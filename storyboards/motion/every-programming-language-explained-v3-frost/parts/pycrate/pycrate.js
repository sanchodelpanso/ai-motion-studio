// Why Python is slow on its own (chapter 9, scene 35): C's 41 is a compact strip of four cells on a dark pane, C · 4
// BYTES; beside it Python's 41 is a crate, 28 BYTES on its side, its lid sliding off sideways; then the crate opens flat
// into a diagram of its paperwork (KIND int, USED BY 1, SIZE 28, VALUE 41). Under them the steps one add takes in Python
// (open both crates, read the labels, look up +, add, pack a new crate), ticked in turn, and the tally C 1 STEP ·
// PYTHON 50 STEPS.
// c 0 → 1 C's strip comes in; crate 0 → 1 the crate comes in; lid 0 → 1 its lid slides off; flat 0 → 1 the crate opens
// flat into the diagram; steps 0 → 5 the steps ticked; tally 0 → 1 the tally.
const __pcK = { PANE: P.caseSide, ON: P.blue, OFF: '#bfc5cc', WOOD: '#eceef1', WOODS: '#cdd2d8', LID: '#f4f5f7', /* (frosted) a white frosted crate, not cardboard: tan read as yellow */ INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, GRN: P.right, RED: P.wrong, CARD: P.crease, SIDE: P.paperEdge };
const __pcBITS = ['00101001', '00000000', '00000000', '00000000'];
// (comments 434, 435) the four steps the voice names, each with its count of machine steps (illustrative), summing to 50 (was 30)
// (comment 811) they sum to 50, so the 1 : 50 of the list is the 1 : 50 of the race before it
const __pcSTEPS = [['UNPACK BOTH CRATES', 12], ['READ THE PAPERWORK', 10], ['LOOK UP +', 16], ['PACK A NEW CRATE', 12]];
function __pcC(v) { return Math.max(0, Math.min(1, v)); }
function __pcWn(v, a, b) { return __pcC((v - a) / (b - a)); }
function __pcE(k) { const t = __pcC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __pcDiag(c, W, H, s) {
  s = (s && typeof s === 'object') ? s : {};
  txt(c, "PYTHON'S 41", 16, 20, 14, { font: 'cond', weight: 800, col: __pcK.SOFT, base: 'middle', track: .16 });
  [['KIND', 'int'], ['USED BY', '1'], ['SIZE', '28 bytes'], ['VALUE', '41']].forEach(([k, v], i) => { const y = 48 + i * 30;
    // (2026-11-16) hi: the row being read, warm and outlined
    const hot = Math.round(s.hi ?? -1) === i; c.fillStyle = i === 3 ? '#fff1e6' : P.paperHi; c.fillRect(12, y - 12, W - 24, 24); if (hot) { c.strokeStyle = __pcK.INK; c.lineWidth = 1.4; c.beginPath(); c.roundRect(9, y - 14, W - 18, 28, 4); c.stroke(); } // (comment 531) the field read: a thin ink outline, no fill
    txt(c, k, 22, y + 1, 13, { font: 'cond', weight: 800, col: __pcK.SOFT, base: 'middle', track: .12 }); txt(c, v, W - 22, y + 1, 15, { font: 'mono', weight: 700, col: i === 3 ? __pcK.ORA : __pcK.INK, align: 'right', base: 'middle' }); });
}
function __pcSteps(c, W, H, s) {
  s = s || {}; const n = s.n || 0, tn = s.turn || 0, sweep = tn > 0 && tn < s.tmax ? (tn % 1) * 4 : -1;
  // the header: EVERY TURN ×n, counting up forward while the steps run again (never un-ticked)
  if (n > .01) { txt(c, 'TURN', 22, 12, 13, { font: 'cond', weight: 800, col: __pcK.SOFT, base: 'middle', track: .14 });
    txt(c, '×' + (1 + Math.floor(tn)), 64, 12, 15, { font: 'mono', weight: 700, col: __pcK.INK, base: 'middle' });
    txt(c, 'MACHINE STEPS', 300, 12, 11, { font: 'cond', weight: 800, col: __pcK.SOFT, align: 'right', base: 'middle', track: .12 }); }
  __pcSTEPS.forEach(([t, k], i) => { const y = 38 + i * 24, a = __pcC(n - i); c.save(); c.globalAlpha = .25 + .75 * a;
    txt(c, (i + 1) + '  ' + t, 22, y + 1, 13, { font: 'cond', weight: 800, col: __pcK.INK, base: 'middle', track: .1 });
    txt(c, String(k), 300, y + 1, 14, { font: 'mono', weight: 700, col: __pcK.SOFT, align: 'right', base: 'middle' });
    if (a > .5) { c.strokeStyle = __pcK.GRN; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, y); c.lineTo(8, y + 4); c.lineTo(15, y - 5); c.stroke(); }
    c.restore();
    // the step running now, on a later turn: a small coral dot left of its tick
    if (sweep >= 0 && Math.floor(sweep) === i) { c.fillStyle = __pcK.ORA; c.beginPath(); c.arc(312, y, 4, 0, 7); c.fill(); } });
  // the sum comes from the list: a rule under the counts, = 50, then the tally against C's one add
  const tl = s.tally || 0;
  if (tl > .01) { c.save(); c.globalAlpha = tl; c.strokeStyle = __pcK.INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(262, 126); c.lineTo(304, 126); c.stroke();
    txt(c, '50', 300, 140, 15, { font: 'mono', weight: 700, col: __pcK.RED, align: 'right', base: 'middle' });
    txt(c, 'C', W - 10, 52, 13, { font: 'cond', weight: 800, col: __pcK.SOFT, align: 'right', base: 'middle', track: .14 });
    txt(c, '1 ADD', W - 10, 74, 20, { font: 'cond', weight: 800, col: __pcK.GRN, align: 'right', base: 'middle', track: .06 });
    txt(c, 'PYTHON', W - 10, 102, 13, { font: 'cond', weight: 800, col: __pcK.SOFT, align: 'right', base: 'middle', track: .14 });
    txt(c, '≈50 STEPS', W - 10, 124, 20, { font: 'cond', weight: 800, col: __pcK.RED, align: 'right', base: 'middle', track: .06 }); c.restore(); }
}
// (comment 434) a crate's paperwork sheet, lying on its open top: KIND and VALUE, KIND ringed when it is read
function __pcSheet(c, W, H, s) {
  s = s || {};
  [['KIND', 'int'], ['VALUE', String(s.v ?? '41')]].forEach(([k, v], i) => { const y = 22 + i * 30, hk = i === 0 ? (s.k || 0) : 0;
    c.fillStyle = P.paperHi; c.fillRect(6, y - 12, W - 12, 24); if (hk > 0) { c.save(); c.globalAlpha = hk; c.strokeStyle = __pcK.INK; c.lineWidth = 1.4; c.beginPath(); c.roundRect(3.5, y - 14, W - 7, 28, 4); c.stroke(); c.restore(); }
    txt(c, k, 12, y + 1, 13, { font: 'cond', weight: 800, col: __pcK.SOFT, base: 'middle', track: .12 });
    txt(c, v, W - 12, y + 1, 17, { font: 'mono', weight: 700, col: i ? __pcK.ORA : __pcK.INK, align: 'right', base: 'middle' }); });
}
// (comment 434) how Python adds: a small table looked up by the kinds, its int row ringed
function __pcTable(c, W, H, s) {
  // (creator 1046) hierarchy: HOW TO + set as a heading, the types in cobalt, and once looked up the int + int row in
  // full ink with its result green while the others step back
  s = s || {}; const r = s.r || 0;
  txt(c, 'HOW TO  +', 12, 18, 18, { font: 'cond', weight: 800, col: __pcK.INK, base: 'middle', track: .12 });
  [['int', 'int', 'add'], ['str', 'str', 'join'], ['list', 'list', 'join']].forEach(([a, b, v], i) => { const y = 46 + i * 26, me = i === 0, k = me ? r : 0, dim = me ? 1 : 1 - .6 * r;
    c.save(); c.globalAlpha = dim; c.fillStyle = P.paperHi; c.fillRect(6, y - 11, W - 12, 22);
    if (k > 0) { c.save(); c.globalAlpha = k; c.fillStyle = '#e6f4ea'; c.fillRect(6, y - 11, W - 12, 22); c.strokeStyle = '#2f9e62'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(3.5, y - 13, W - 7, 26, 4); c.stroke(); c.restore(); }
    let x = 12; x += txt(c, a, x, y + 1, 16, { font: 'mono', weight: 700, col: '#4f78d8', base: 'middle' }); x += txt(c, ' + ', x, y + 1, 16, { font: 'mono', weight: 700, col: __pcK.SOFT, base: 'middle' }); txt(c, b, x, y + 1, 16, { font: 'mono', weight: 700, col: '#4f78d8', base: 'middle' });
    txt(c, '→ ' + v, W - 12, y + 1, 16, { font: 'mono', weight: 800, col: k > .5 ? '#2f9e62' : __pcK.INK, align: 'right', base: 'middle' }); c.restore(); });
}
// one crate, built the same for each: the box, 28 BYTES on its front, the paperwork sheet on its top, the lid over it;
// a big value on the lid when given (the new crate's 42)
function __pcCrate(v, top) {
  const o = new THREE.Group(), box = rbox(150, 70, 110, __pcK.WOOD, { r: 3, side: __pcK.WOODS }); o.add(box);
  const side = ink(140, 40, (c, W, H) => txt(c, '28 BYTES', W / 2, H / 2 + 2, 22, { font: 'cond', weight: 800, col: '#3f454d', align: 'center', base: 'middle', track: .08 }), { ppu: 8, lit: false, state: 1 });
  side.rotation.x = Math.PI / 2; side.position.set(0, 38, 55.4); side.material.depthWrite = false; side.castShadow = false; o.add(side);
  const sh = card(132, 70, __pcSheet, { t: 1, col: __pcK.CARD, side: __pcK.SIDE, r: 2, ppu: 10, state: { v, k: false } }); sh.position.y = 70.2; o.add(sh);
  const lid = rbox(158, 8, 118, __pcK.LID, { r: 3, side: __pcK.WOODS }); lid.position.y = 70; o.add(lid);
  if (top) { const t = ink(120, 70, (c, W, H) => txt(c, top, W / 2, H / 2 + 2, 44, { font: 'mono', weight: 700, col: '#3f454d', align: 'center', base: 'middle' }), { ppu: 8, state: 1 }); t.position.y = 8.1; t.material.depthWrite = false; t.castShadow = false; lid.add(t); }
  return { o, box, side, lid, sh, shP: sh.userData.print, v };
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
  U.cs = new THREE.Group(); U.cs.position.set(-290, 0, 0); g.add(U.cs);
  U.cs.add(rbox(120, 4, 30, __pcK.PANE, { r: 4 }));
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.ccells = [0, 1, 2, 3].map(j => { const m = glassify(new THREE.Mesh(cellG, mat(j === 0 ? __pcK.ON : __pcK.OFF))); m.position.set(-42 + j * 28, 4, 0); m.scale.set(1.4, 1, 1.4); U.cs.add(m); return m; });
  U.cl = ink(140, 30, (c, W, H) => txt(c, 'C · 4 BYTES', W / 2, H / 2 + 1, 15, { font: 'cond', weight: 800, col: __pcK.INK, align: 'center', base: 'middle', track: .1 }), { ppu: 8, state: 1 }); U.cl.position.set(0, .05, 34); U.cl.material.depthWrite = false; U.cs.add(U.cl);
  // Python's crate, right: a box, its lid; the diagram it opens into
  U.cr = new THREE.Group(); U.cr.position.set(-110, 0, 0); g.add(U.cr);
  { const A = __pcCrate('41'); U.cr.add(A.o); U.A = A; U.box = A.box; U.side = A.side; U.lid = A.lid; }
  // (comment 434) the crate holding the 1 being added, and the brand-new crate 42 packed at the end: both slide in from
  // the right, whole, and stay
  U.B = __pcCrate('1'); g.add(U.B.o); U.N = __pcCrate('42', '42'); g.add(U.N.o);
  U.tab = card(250, 112, __pcTable, { t: 1.2, col: __pcK.CARD, side: __pcK.SIDE, r: 3, ppu: 10, state: {} }); U.tabP = U.tab.userData.print; g.add(U.tab);
  const dc = card(230, 172, __pcDiag, { t: 1.4, col: __pcK.CARD, side: __pcK.SIDE, r: 3, ppu: 8, state: {} }); U.diagPrint = dc.userData.print; U.diag = new THREE.Group(); U.diag.add(dc); U.diag.position.set(-80, 0, 0); g.add(U.diag);
  // (comment 434) C's number on a tape: on cadd 41 slides out below and 42 in from above (a translate), in one blink
  U.cnum = ink(60, 30, (c, W, H, s) => { const k = (s && s.k) || 0; c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    txt(c, '41', W / 2, H / 2 + 1 + k * H, 20, { font: 'mono', weight: 700, col: __pcK.INK, align: 'center', base: 'middle' });
    txt(c, '42', W / 2, H / 2 + 1 - (1 - k) * H, 20, { font: 'mono', weight: 700, col: __pcK.INK, align: 'center', base: 'middle' }); c.restore(); }, { ppu: 8, state: { k: 0 } }); U.cnum.position.set(0, .05, -30); U.cnum.material.depthWrite = false; U.cs.add(U.cnum);
  // the steps and the tally, under both
  // (creator 1044) one 0 → 1: the +1 comes to both: a +1 chip drops into C's four bytes, another to where Python's crate of 1 lands
  U.ones = [[-290, 0], [80, 0]].map(([x, z]) => { const o = card(56, 34, (c, W, H) => txt(c, '+1', W / 2, H / 2 + 2, 24, { font: 'mono', weight: 800, col: P.signal, align: 'center', base: 'middle' }), { t: 3, col: P.card, side: P.paperEdge, r: 4, ppu: 8, state: 1 }); o.position.set(x, 0, z - 10); o.visible = false; g.add(o); return o; });
  U.steps = ink(470, 150, __pcSteps, { ppu: 8, state: {} }); U.steps.position.set(-40, .05, 205); U.steps.scale.setScalar(1.3); U.steps.material.depthWrite = false; g.add(U.steps);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); [U.cl, U.steps, U.side, U.cnum].forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __pcC, W = __pcWn, E = __pcE;
  const cK = E(ch.c ?? 0), crate = E(ch.crate ?? 0), lid = E(ch.lid ?? 0), flat = E(ch.flat ?? 0), steps = Math.max(0, Math.min(4, ch.steps ?? 0)), tally = C(ch.tally ?? 0);
  U.cs.visible = cK > .002; U.cs.scale.setScalar(Math.max(.001, cK));
  // the crate: comes in, its lid slides off to the side; then sinks into its own flat diagram
  const sink = E(W(flat, 0, .6)); U.cr.visible = crate > .002 && sink < .995; U.cr.scale.set(Math.max(.001, crate), Math.max(.001, crate * (1 - sink)), Math.max(.001, crate));
  U.lid.position.set(190 * lid, 70 + 30 * Math.sin(Math.PI * lid), 0); U.lid.visible = lid < .995;
  // (comment 434) the add, step by step: B slides in (b), its lid slides off and both sheets lift (open), both KIND rows
  // ring (kind), the table slides in (look) and its int row rings (plus), the new crate 42 slides in (pack)
  const bk = E(ch.b ?? 0), op = E(ch.open ?? 0), kd = Math.round(C(ch.kind ?? 0) * 12) / 12, lk = E(ch.look ?? 0), pl = Math.round(C(ch.plus ?? 0) * 12) / 12, pk = E(ch.pack ?? 0);
  U.B.o.position.set(80 + 620 * (1 - bk), 0, 0); U.B.o.visible = bk > .002;
  U.B.lid.position.set(190 * op, 70 + 30 * Math.sin(Math.PI * op), 0); U.B.lid.visible = op < .995;
  [U.A, U.B].forEach(K => { K.sh.position.y = 70.2; K.sh.scale.setScalar(1);   /* (creator 1045) the sheets stay on the crates' tops, never hovering */ reink(K.shP, { v: K.v, k: kd }); });
  U.N.o.position.set(270 + 520 * (1 - pk), 0, 0); U.N.o.visible = pk > .002;
  // (comment 536; creator 1045) the table lies flat on the paper, clear above the new crate
  U.tab.position.set(250 + 520 * (1 - lk), 2, -215); U.tab.rotation.x = 0; U.tab.scale.setScalar(1.6); U.tab.visible = lk > .002; reink(U.tabP, { r: pl });
  { const one = C(ch.one ?? 0); U.ones.forEach((o, i) => { const k = W(one, i * .35, i * .35 + .6); o.visible = k > .002 && k < .995; o.position.y = 12 + 90 * (1 - E(Math.min(1, k / .7))); o.scale.setScalar(Math.max(.001, 1 - E(W(k, .75, 1)))); }); }
  // C's add: 41 → 42 on its tape in one blink, the cell flashing as it is written
  const ca = C(ch.cadd ?? 0); reink(U.cnum, { k: Math.round(E(ca) * 24) / 24 }); U.ccells[0].scale.y = 1 + 1.2 * Math.sin(Math.PI * ca);
  reink(U.diagPrint, { hi: Math.round(ch.hi ?? -1) });
  const dk = E(W(flat, .4, 1)); U.diag.visible = dk > .002; U.diag.scale.setScalar(Math.max(.001, .5 + .5 * dk)); U.diag.position.y = 0;
  reink(U.steps, { n: Math.round(steps * 10) / 10, tally: Math.round(tally * 20) / 20, turn: Math.round(Math.max(0, ch.turn ?? 0) * 24) / 24, tmax: 6 }); U.steps.visible = steps > .01 || tally > .01;
  __pcFade(g, g.userData, Math.max(0, Math.min(1, ch.fade ?? 0)));
}
