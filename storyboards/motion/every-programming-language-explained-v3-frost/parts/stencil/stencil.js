// The stencil (chapter 4, scene 17 "Zero-cost stencils"): a paper card List<T> lying on the paper, its T a slot (an
// outlined box) that takes a type's name, and three rows of memory it stamps out to its right: List<Video>,
// List<Comment>, List<Pixel>, each a row of raised cells on a dark strip (as the compiler's banks are), packed its own
// way: a Video six cells, a Comment four, a Pixel three, element after element with only a hairline between, no wrapper
// round them. The rows are machine code the compiler builds (comment 325): a gold trace runs from the card's right edge up
// into the compiler's bottom edge, and the rows hang off the compiler's ARM exit (the trace that feeds FROM C / FROM C++),
// one trunk down its left with a branch into each row's left end. Each row's name sits above its strip's left end, clear
// of every trace (comment 326).
// in 0 → 1 the card slides in along the desk from beyond the frame's left edge; wire 0 → 1 its traces draw out;
// stamp 0 → 3, one row per whole step: the slot slides to the type's name (T → Video → Comment → Pixel, comment 324), a
// signal runs from the card into the compiler and out of its ARM exit down to the row, the row's name shows, its cells
// drop in element by element; the slot keeps the last type.
const __vtK = { INK: P.ink, GREY: P.inkSoft, ON: P.blue, OFF: '#bfc5cc', PANE: P.caseSide, LED: P.signal, PAPER: P.paperHi, SIDE: P.paperEdge };
const __vtCW = 230, __vtCD = 64, __vtROWX = 168, __vtCELLX = 330, __vtPITCH = 20.1, __vtHAIR = 8;
// the compiler, from the stencil's place: its bottom edge (z) and its ARM exit (where it leaves the board, and its corner)
const __vtKZ = -349, __vtARM = [578, -350, -280], __vtTRUNK = 290, __vtUP = 154, __vtLBL = 30;
// the rows: [type, cells an element, elements, z]
// (comment 567) rows 92 apart, so each row's own instruction word fits under its left end, clear of the next row's name
const __vtROWS = [['Video', 6, 3, -92], ['Comment', 4, 4, 0], ['Pixel', 3, 6, 92]];
function __vtC(v) { return Math.max(0, Math.min(1, v)); }
function __vtWn(v, a, b) { return __vtC((v - a) / (b - a)); }
function __vtE(k) { const t = __vtC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// a deterministic bit pattern for an element's cells
function __vtBits(r, e, n) { let s = (r * 977 + e * 131 + 7) >>> 0; const out = []; for (let j = 0; j < n; j++) { s = (s * 1103515245 + 12345) >>> 0; out.push((s >>> 16) & 1); } if (!out.includes(1)) out[0] = 1; return out; }
// the card's face: List< [slot] >, the slot's word sliding like a tape (old out below, new in from above)
function __vtCardDraw(c, W, H, s) {
  // (creator 982) the template is a component on the board like the compiler it feeds: a charcoal block, its words in the
  // board's light ink, the slot a white tape with dark ink (a live value), as the compiler's pockets show theirs
  s = s || {}; const y = H / 2 + 1, sz = 18, LT = P.memoryInk || '#e6e9ee';
  c.fillStyle = '#eceef1'; rr(c, 0, 0, W, H, 5); c.fill(); c.strokeStyle = 'rgba(60,70,84,.25)'; c.lineWidth = 1; rr(c, .5, .5, W - 1, H - 1, 5); c.stroke(); /* (frosted) a light block, dark words */
  const w1 = txt(c, 'List<', 16, y, sz, { font: 'mono', weight: 600, col: LT, base: 'middle' });
  const bx = 16 + w1 + 4, bw = 96, bh = 30;
  c.save(); c.fillStyle = P.card; rr(c, bx, H / 2 - bh / 2, bw, bh, 6); c.fill(); rr(c, bx, H / 2 - bh / 2, bw, bh, 6); c.clip();
  const k = s.k ?? 1, put = (v, dy) => { if (v) txt(c, v, bx + bw / 2, y + dy, v === 'T' ? sz : 16, { font: 'mono', weight: 600, col: v === 'T' ? __vtK.GREY : __vtK.INK, align: 'center', base: 'middle' }); };
  if (k >= 1 || !s.prev) put(s.v || 'T', 0); else { const e = k * k * (3 - 2 * k); put(s.prev, bh * e); put(s.v, bh * e - bh); }
  c.restore();
  txt(c, '>', bx + bw + 4, y, sz, { font: 'mono', weight: 600, col: LT, base: 'middle' });
}
// each row's label on the paper, left of its cells (a: its fade)
function __vtLabels(c, W, H, s) {
  s = s || {};
  // above the strip's left end, at the size the card's own words are (read at 400 px), clear of every trace
  __vtROWS.forEach(([type, , , z], i) => { const a = (s.a || [])[i] || 0; if (a <= .01) return; c.save(); c.globalAlpha = a; txt(c, `List<${type}>`, 2, H / 2 + z - __vtLBL + 1, 20, { font: 'mono', weight: 600, col: __vtK.INK, base: 'middle' }); c.restore(); });
  // (comment 567) under each row's left end, the instruction the compiler built for that type, in the memory's PROGRAM-row
  // style (LOAD R1 0x0D): a different type, different code (a Video is six cells, a Comment four, a Pixel three)
  __vtROWS.forEach(([, n, , z], i) => { const a = (s.a || [])[i] || 0; if (a <= .01) return; c.save(); c.globalAlpha = a; txt(c, `LOAD ${n} CELLS`, 2, H / 2 + z + 29, 18, { font: 'mono', weight: 600, col: __vtK.INK, base: 'middle' }); c.restore(); });
  // (2026-11-16) a meter above each row's right end once it is stamped: EXTRA STEPS and a window reading 0 (zero cost: the
  // row is only the elements, nothing added to reach them)
  __vtROWS.forEach(([, n, m, z], i) => { const a = (s.m || [])[i] || 0; if (a <= .01) return; const len = m * n * __vtPITCH + (m - 1) * __vtHAIR + 8, y = H / 2 + z - __vtLBL + 1, bw = 26, bx = len - bw;
    c.save(); c.globalAlpha = a; c.strokeStyle = __vtK.INK; c.lineWidth = 1.4; rr(c, bx, y - 13, bw, 26, 5); c.stroke();
    txt(c, '0', bx + bw / 2, y + 1, 19, { font: 'mono', weight: 700, col: __vtK.INK, align: 'center', base: 'middle' });
    txt(c, 'EXTRA STEPS', bx - 8, y + 1, 15, { font: 'cond', weight: 700, col: __vtK.INK, align: 'right', base: 'middle', track: .1 }); c.restore(); });
}
function __vtPath(g, pts, w) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B); if (L < 1e-3) continue;
    const d = B.clone().sub(A).normalize(), side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize();
    const m = new THREE.Mesh(__shared(`vtpath${w}`, () => new ADD.RoundedBoxGeometry(1, .6, w, 2, Math.min(w, .6) * .45)), pinMat());
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, up, side)); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.set(L + w, 1, 1);
    m.castShadow = false; m.receiveShadow = true; m.userData.seg = { A, d, L, w }; g.add(m); out.push(m);
  }
  return out;
}
function __vtDraw(segs, k) { const T = segs.reduce((a, m) => a + m.userData.seg.L, 0); let u = __vtC(k) * T; for (const m of segs) { const { A, d, L, w } = m.userData.seg, f = __vtC(u / L); u -= L; m.visible = f > .002; if (!m.visible) continue; m.scale.x = f * L + w; m.position.copy(A).addScaledVector(d, f * L / 2); } }
function __vtRide(g, pts) {
  const lens = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); lens.push(l); L += l; }
  const mt = glow(__vtK.LED).clone(); mt.transparent = true; mt.depthWrite = false;
  const rods = pts.slice(1).map(() => { const m = new THREE.Mesh(__shared('vtrod', () => new THREE.CylinderGeometry(1.7, 1.7, 1, 6).translate(0, .5, 0)), mt); m.visible = false; m.userData.flat = true; m.castShadow = false; g.add(m); return m; });
  return { pts: pts.map(q => [q[0], q[1] + .7, q[2]]), lens, L, rods, mt };
}
function __vtLight(R, k, fade) {
  let u = __vtC(k) * R.L, at = null; R.mt.opacity = __vtC(fade);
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
function build(p) {
  const g = new THREE.Group(), U = {};
  // the card (its own group, to slide in)
  // (2026-11-16) where the compiler is, from the stencil's place, can be given: the card's x (cardX), the card's trace to the
  // compiler's bottom edge (up: corners [x, z]), the ARM exit's tap ([x, z where it leaves the board, z of its corner]),
  // the trunk's x and the rows' left end (cellx); the defaults are the library take's
  const cardX = Number(p.cardX ?? 0), cellx = Number(p.cellx ?? __vtCELLX), trunk = Number(p.trunk ?? __vtTRUNK), arm = Array.isArray(p.arm) && p.arm.length === 3 ? p.arm.map(Number) : __vtARM;
  U.cellx = cellx;
  U.cardG = new THREE.Group(); g.add(U.cardG); U.cardG.userData.x0 = cardX;
  const cd = card(__vtCW, __vtCD, __vtCardDraw, { t: 10, col: P.ink, side: P.boardSide || '#1d1e21', r: 5, ppu: 8, state: { v: 'T' } }); U.cardG.add(cd); U.cprint = cd.userData.print;
  // the labels and the rows
  const lw = 420;
  U.labels = ink(lw, 300, __vtLabels, { ppu: 8, state: {} }); U.labels.position.set(cellx + 2 + lw / 2, .05, 0); U.labels.material.depthWrite = false; g.add(U.labels);
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.rows = __vtROWS.map(([, n, m, z], r) => {
    const len = m * n * __vtPITCH + (m - 1) * __vtHAIR + 8;
    const pane = rbox(len, 4, 28, __vtK.PANE, { r: 5, bevel: .6 }); pane.position.set(cellx + len / 2, 0, z); g.add(pane);
    const cells = [];
    for (let e = 0; e < m; e++) { const bits = __vtBits(r, e, n); bits.forEach((b, j) => { const mm = glassify(new THREE.Mesh(cellG, mat(b ? __vtK.ON : __vtK.OFF))); mm.position.set(cellx + 4 + __vtPITCH / 2 + (e * n + j) * __vtPITCH + e * __vtHAIR, 4, z); mm.visible = false; mm.userData.e = e; mm.userData.j = e * n + j; g.add(mm); cells.push(mm); }); }
    return { cells, m, pane, len };
  });
  // the traces: from the card's right edge up into the compiler's bottom edge; from the compiler's ARM exit, a trunk down
  // to the rows, a branch into each row's first cell
  const x0 = cardX + __vtCW / 2 + .4, up = Array.isArray(p.up) && p.up.length ? p.up.map(q => [Number(q[0]), .5, Number(q[1])]) : [[x0, .5, 0], [__vtUP, .5, 0], [__vtUP, .5, __vtKZ]];
  const out = (z) => [[arm[0], .5, arm[2]], [trunk, .5, arm[2]], [trunk, .5, z], [cellx, .5, z]];
  U.wires = [__vtPath(g, up, 3), ...__vtROWS.map(([, , , z]) => __vtPath(g, out(z), 3))];
  U.rIn = __vtRide(g, up);
  U.rides = __vtROWS.map(([, , , z]) => __vtRide(g, [[arm[0], .5, arm[1]], ...out(z)]));
  U.lamp = new THREE.PointLight(__vtK.LED, 0, 80, 2); U.lamp.castShadow = false; g.add(U.lamp);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  U.wires.flat().forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __vtC, W = __vtWn, E = __vtE;
  const inK = C(ch.in ?? 1), wire = C(ch.wire ?? 1), stamp = Math.max(0, Math.min(3, ch.stamp ?? 0));
  U.cardG.position.x = (U.cardG.userData.x0 || 0) - (Number(p.slideFrom) || 900) * (1 - E(inK)); U.cardG.visible = inK > .001;
  // the trace into the compiler draws out with wire; each row's branch out of the ARM exit only as its row is stamped
  // (comment 343: never a branch ending in nothing while its row is still to come)
  U.wires.forEach((w, i) => __vtDraw(w, inK > .999 ? (i === 0 ? E(wire) : E(W(stamp - (i - 1), .04, .2))) : 0));
  // the slot: filled with the type of the row being stamped, sliding like a tape from the one before (T → Video →
  // Comment → Pixel), keeping the last
  const r = Math.min(2, Math.floor(stamp)), f = stamp >= 3 ? 1 : stamp - r, type = __vtROWS[r][0], was = r ? __vtROWS[r - 1][0] : 'T';
  // (comment 616) the slot's word slides as a tape over about a third of a second, never a one-frame swap
  const into = W(f, 0, .35);
  const st = into >= 1 ? { v: type } : into > 0 ? { v: type, prev: was, k: Math.round(into * 30) / 30 } : { v: was };
  reink(U.cprint, st);
  // the labels and the cells: each row as its step runs, element by element; earlier rows stay
  const a = __vtROWS.map((_, i) => Math.round(W(stamp - i, .3, .45) * 20) / 20);
  const meter = Math.max(0, Math.min(3, ch.meter ?? 0)), mA = __vtROWS.map((_, i) => Math.round(C(meter - i) * 20) / 20);
  reink(U.labels, { a, m: mA });
  // each row's strip lays itself out from its left end as its row is stamped (never there empty before)
  U.rows.forEach((R, i) => { const sx = E(W(stamp - i, .2, .42)); R.pane.visible = sx > .002; R.pane.scale.x = Math.max(.001, sx); R.pane.position.x = U.cellx + R.len * sx / 2; });
  // (comment 616) the cells fill one by one, left to right from the row's left end (where its branch comes in), over about half a second
  U.rows.forEach((R, i) => { const N = R.cells.length, k = W(stamp - i, .38, .9) * (N + 3); R.cells.forEach(m => { const hf = C((k - m.userData.j) / 3); m.visible = hf > .002; if (m.visible) { const e = E(hf), s = Math.max(.001, .15 + .85 * e); m.position.y = 4 + (1 - e) * 14; m.scale.set(s, s, s); } }); });
  // the signals
  // the signals: from the card into the compiler (the row being stamped), then out of its ARM exit down to the row
  const fIn = stamp < 3 ? __vtLight(U.rIn, E(W(f, .06, .2)), 1 - W(f, .22, .32)) : __vtLight(U.rIn, 0, 0);
  const fronts = [fIn, ...U.rides.map((R, i) => __vtLight(R, E(W(stamp - i, .2, .4)), 1 - W(stamp - i, .42, .55)))];
  const at = fronts.filter(Boolean).pop() || null;
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}
