// Freeze the data and pass copies through a pipeline (chapter 7, scene 31; restaged 2026-11-16 after the review,
// comments 421–424). Left: the logos of JavaScript, Rust and Swift in a row, and set apart at their left Haskell's own
// logo with one arrow from it to the three (they borrow its idea). Under them a big memory box holding 41: a writer (an
// orange light on its lit path) reaches it and sets 42 in place; a reader (a blue light on the other path) reaches it
// right after, expecting 41, and gets 42: the box's own face turns red and blinks slowly. Freeze: a padlock closes on the
// box (it is no longer red: nothing can change it now) and a second write bounces off it. Right: the list of likes on a
// tray of numbers (3 8 5 2), frozen too (its padlock closed), heads a column of three stages stacked down the paper:
// FILTER n > 4, MAP n × 2, SUM. A fresh copy lifts off the tray and falls through: FILTER drops the 3 and the 2, MAP
// turns 8 and 5 into 16 and 10, SUM leaves one result, 26; a second copy does the same and lands on 26 beside the
// first; the tray never changes. boxOff 0 → 1: the box, its paths and the logos leave when the pipeline takes over.
// channels: logos 0 → 1 (seq: JavaScript, Rust, Swift, then Haskell and its arrow); trip 0 → 1 the box, the writer, the
// reader, the red; lock 0 → 1 the padlock closes and a write bounces off; tray 0 → 1 the frozen tray grows in; pipe 0 → 1
// the stages come up; flow 0 → 1 the first copy rides through to its result; flow2 0 → 1 the second copy, its result
// beside the first.
const __ppK = { INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, BLU: '#3d7bff', RED: P.wrong, GRN: P.right, STG: P.ink, STGS: P.board, LT: P.memoryInk, BOX: P.paper, BOXS: '#cfc6b2', METAL: '#b8bcc2', FRAME: P.trace, TRACE: P.pad };
// (comment 787) the tray is a list of taps, not likes: its values never echo the like count (41/42) beside it
// (creator, 2026-11-19 "numbers with spam red label is a bad example; use vertical blocks to show the pipeline") plain
// numbers and plain math: [3, 8, 5, 2] → FILTER n > 4 keeps 8 and 5 → MAP n × 2 makes 16 and 10 → SUM gives 26; the stages
// stacked top to bottom as blocks the copy falls through
const __ppVALS = ['3', '8', '5', '2'], __ppSPAM = [false, false, false, false], __ppKEEP = [1, 2], __ppDBL = { '8': '16', '5': '10' }, __ppSUMV = '26';
const __ppBOX = [-420, -190], __ppBW = 140, __ppBH = 64, __ppTRAY = [340, -330], __ppTW = 50, __ppTG = 8, __ppCOLX = 340, __ppSTZS = [-205, -95, 15], __ppSTX = [340, 340, 340], __ppSTZ = 15, __ppRES = [[290, 125], [390, 125]];
const __ppSTG = [['FILTER', 'n > 4'], ['MAP', 'n × 2'], ['SUM', 'a + b']];
function __ppC(v) { return Math.max(0, Math.min(1, v)); }
function __ppWn(v, a, b) { return __ppC((v - a) / (b - a)); }
function __ppE(k) { const t = __ppC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// Haskell's logo, from its own artwork (the >, the λ and the =, in its three purples), in a box w × h
function __ppHaskell(c, x, y, w, h) { const s = Math.min(w / 481.89, h / 340.16), ox = x + (w - 481.89 * s) / 2, oy = y + (h - 340.16 * s) / 2;
  const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo : c.moveTo).call(c, ox + px * s, oy + py * s)); c.closePath(); c.fill(); };
  poly('#453a62', [[0, 340.16], [113.39, 170.08], [0, 0], [85.04, 0], [198.43, 170.08], [85.04, 340.16]]);
  poly('#5e5086', [[113.39, 340.16], [226.77, 170.08], [113.39, 0], [198.43, 0], [425.2, 340.16], [340.16, 340.16], [269.29, 233.86], [198.43, 340.16]]);
  poly('#8f4e8b', [[387.4, 240.94], [349.6, 184.25], [481.89, 184.25], [481.89, 240.94]]);
  poly('#8f4e8b', [[330.71, 155.91], [292.91, 99.21], [481.89, 99.21], [481.89, 155.91]]); }
function __ppTile(v, spam, v2) { const o = new THREE.Group(); o.add(rbox(__ppTW, 6, __ppTW, P.paperHi, { r: 3, side: '#cfc6b2' }));
  const face = (val) => { const t = ink(__ppTW - 2, __ppTW - 2, (c, W, H) => txt(c, val, W / 2, H / 2 + 1, val.length > 1 ? 21 : 24, { font: 'mono', weight: 700, col: __ppK.INK, align: 'center', base: 'middle' }), { ppu: 10, lit: false, state: 1 }); t.position.y = 6.1; t.material.depthWrite = false; o.add(t); return t; };
  o.userData.f1 = face(v); if (v2) { o.userData.f2 = face(v2); o.userData.f2.visible = false; } return o; }
function __ppTrace(g, pts, col) { const m = mat(col).clone(), segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); const s = new THREE.Mesh(__shared('ppSeg', () => new THREE.BoxGeometry(1, .6, 1)), m); s.visible = false; g.add(s); segs.push({ s, a, b, l }); L += l; }
  return { segs, L, m, pts }; }
function __ppTraceDraw(tr, k) { let d = tr.L * k; tr.segs.forEach(({ s, a, b, l }) => { const q = Math.max(0, Math.min(l, d)); d -= l; s.visible = q > .5; if (!s.visible) return; const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; s.position.set(a[0] + dx * q / 2, .3, a[1] + dz * q / 2); s.scale.set(Math.abs(dx) * q + 1.6 * Math.abs(dz), .5, Math.abs(dz) * q + 1.6 * Math.abs(dx)); }); }
function __ppAt(tr, k) { let d = tr.L * __ppC(k); for (const { a, b, l } of tr.segs) { if (d <= l) { const f = l ? d / l : 0; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } d -= l; } const e = tr.pts[tr.pts.length - 1]; return [e[0], e[1]]; }
function __ppLock(sc) { const lock = new THREE.Group(); lock.add(rbox(30 * sc, 26 * sc, 12 * sc, __ppK.METAL, { r: 3, side: '#8e9399' }));
  const sh = new THREE.Mesh(new THREE.TorusGeometry(10 * sc, 2.6 * sc, 8, 20, Math.PI), mat(P.memorySide)); sh.position.set(0, 26 * sc, 0); lock.add(sh); lock.userData.sh = sh; lock.userData.sc = sc; return lock; }
function build(p) {
  const g = new THREE.Group(), U = {};
  // the logos: JavaScript, Rust, Swift in a row; Haskell's logo set apart at their left, one arrow from it to them
  // (comment 523) every language as a callout tag: its real logo and name in the thin rounded off-white box with a thin dark
  // rule, MACHINE CODE size; Haskell's tag apart at the left, one arrow from it to the three it lent its idea to
  U.logos = ink(700, 80, (c, W, H, st) => { const k = (st && st.k != null) ? st.k : 4, al = (i) => Math.max(0, Math.min(1, k - i));
    const F = 15, LG = 24, H0 = 36, wOf = (nm) => { c.save(); c.font = `800 ${F}px ${TYPE.cond}`; const tw = c.measureText(nm).width + nm.length * F * .08; c.restore(); return 12 + LG + 8 + tw + 12; };
    const tag = (x, lg, nm, a, hk) => { const w = wOf(nm); if (a <= 0) return w; c.save(); c.globalAlpha = a; const y = 22, h = H0;
      c.fillStyle = P.card; rr(c, x, y, w, h, 7); c.fill(); c.strokeStyle = __ppK.INK; c.lineWidth = 1.4; rr(c, x, y, w, h, 7); c.stroke();
      if (hk) __ppHaskell(c, x + 10, y + 8, 28, 20); else logo(c, lg, x + 12, y + 6, LG, LG);
      txt(c, nm, x + 12 + LG + 8, y + h / 2 + 1, F, { font: 'cond', weight: 800, col: __ppK.INK, base: 'middle', track: .08 }); c.restore(); return w; };
    const L3 = [['javascript-logo', 'JAVASCRIPT'], ['rust-logo', 'RUST'], ['swift-logo', 'SWIFT']], hw = wOf('HASKELL'), GAP = 10, AR = 56;
    const tot = hw + AR + L3.reduce((a, [, nm]) => a + wOf(nm) + GAP, -GAP), hx = (W - tot) / 2, x0 = hx + hw + AR; let x = x0;
    L3.forEach(([lg, nm], i) => { x += tag(x, lg, nm, al(i), false) + GAP; });
    const hk = Math.max(0, Math.min(1, (k - 3) * 2)), ar = Math.max(0, Math.min(1, (k - 3.5) * 2));
    tag(hx, '', 'HASKELL', hk, true);
    if (ar > 0) { c.save(); c.strokeStyle = __ppK.INK; c.fillStyle = __ppK.INK; c.lineWidth = 2.2; c.lineCap = 'round'; const a0 = hx + hw + 8, a1 = a0 + (x0 - 10 - a0) * ar; c.beginPath(); c.moveTo(a0, 40); c.lineTo(a1, 40); c.stroke(); if (ar > .6) { c.globalAlpha = (ar - .6) / .4; c.beginPath(); c.moveTo(a1 + 3, 40); c.lineTo(a1 - 8, 34); c.lineTo(a1 - 8, 46); c.closePath(); c.fill(); }
      c.globalAlpha = ar; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, 64); c.lineTo(x0, 68); c.lineTo(x - GAP, 68); c.lineTo(x - GAP, 64); c.stroke(); c.restore(); }
  }, { ppu: 8, state: {} });
  U.logos.position.set(-480, .05, -360); U.logos.material.depthWrite = false; U.logos.material.transparent = true; g.add(U.logos);
  // the memory box: big, its value on its top face (a tape that rolls 41 → 42), its face red and blinking when wrong
  U.box = new THREE.Group(); U.box.position.set(__ppBOX[0], 0, __ppBOX[1]); g.add(U.box);
  U.boxM = mat(__ppK.BOX).clone(); const bx = rbox(__ppBW, __ppBH, __ppBW, __ppK.BOX, { r: 8, side: __ppK.BOXS }); bx.material = U.boxM; U.box.add(bx);
  U.boxV = ink(__ppBW - 16, __ppBW - 16, (c, W, H, s) => { s = s || {}; const f = s.f || 0, red = s.red || 0; c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
      if (red > .01) { c.globalAlpha = red; c.fillStyle = __ppK.RED; rr(c, 2, 2, W - 4, H - 4, 8); c.fill(); c.globalAlpha = 1; }
      const col = red > .5 ? '#ffffff' : __ppK.INK; txt(c, '41', W / 2, H / 2 + 2 - f * H, 60, { font: 'mono', weight: 700, col, align: 'center', base: 'middle' }); txt(c, '42', W / 2, H / 2 + 2 + (1 - f) * H, 60, { font: 'mono', weight: 700, col, align: 'center', base: 'middle' }); c.restore(); },
    { ppu: 6, lit: false, state: { f: 0, red: 0 } });
  U.boxV.position.y = __ppBH + .2; U.boxV.material.depthWrite = false; U.box.add(U.boxV);
  U.boxLock = __ppLock(1.5); U.boxLock.position.set(0, 14, __ppBW / 2 + 9); U.box.add(U.boxLock);
  // the paths: the writer's and the reader's, flat traces on the paper into the box's left face
  const lx = __ppBOX[0] - __ppBW / 2 - 4;
  // (comment 521) both paths the same thin flat pale-gold trace of the PCB kit; a coral signal runs on the one acting now
  U.trA = __ppTrace(g, [[lx - 300, __ppBOX[1] - 36], [lx, __ppBOX[1] - 36]], '#d3b56e');
  U.trB = __ppTrace(g, [[lx - 300, __ppBOX[1] + 40], [lx, __ppBOX[1] + 40]], '#d3b56e');
  const dotG = __shared('ppRun', () => new THREE.SphereGeometry(9, 18, 12));
  U.r1 = new THREE.Mesh(dotG, glow(__ppK.ORA)); U.r1.userData.flat = true; g.add(U.r1);
  U.r3 = new THREE.Mesh(dotG, glow(__ppK.ORA)); U.r3.userData.flat = true; g.add(U.r3);
  U.r2m = glow(__ppK.ORA).clone(); U.r2 = new THREE.Mesh(dotG, U.r2m); U.r2.userData.flat = true; g.add(U.r2);
  U.cross = ink(36, 36, (c, W, H) => { c.strokeStyle = __ppK.RED; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(7, 7); c.lineTo(W - 7, H - 7); c.moveTo(W - 7, 7); c.lineTo(7, H - 7); c.stroke(); }, { ppu: 10, lit: false, state: 1 });
  U.cross.material.depthWrite = false; U.cross.material.transparent = true; g.add(U.cross);
  U.spark = new THREE.Mesh(__shared('ppSpark', () => new THREE.RingGeometry(8, 10.5, 28).rotateY(Math.PI / 2)), new THREE.MeshBasicMaterial({ color: P.crease, transparent: true, depthWrite: false })); U.spark.userData.flat = true; U.spark.visible = false; g.add(U.spark);
  // the tray of numbers, frozen (its padlock closed), at the column's head
  U.tray = new THREE.Group(); U.tray.position.set(__ppTRAY[0], 0, __ppTRAY[1]); g.add(U.tray);
  const NV = __ppVALS.length, TWd = NV * __ppTW + (NV - 1) * __ppTG + 20; U.tray.add(rbox(TWd, 4, __ppTW + 18, __ppK.FRAME, { r: 5, side: P.ink }));
  const tileX = (j, n) => (j - (n - 1) / 2) * (__ppTW + __ppTG);
  U.cells = __ppVALS.map((v, j) => { const m = __ppTile(v, false); m.position.set(tileX(j, NV), 4, 0); U.tray.add(m); return m; });
  U.trayLock = __ppLock(1); U.trayLock.position.set(TWd / 2 + 18, 0, 0); U.tray.add(U.trayLock);
  // the stages: three dark blocks stacked down the column, each with its name and its rule
  U.stages = __ppSTG.map(([w, rule], i) => { const o = new THREE.Group(); o.position.set(__ppCOLX, 0, __ppSTZS[i]); o.add(rbox(270, 14, 62, __ppK.STG, { r: 6, side: __ppK.STGS }));
    const t = ink(266, 58, (c, W, H) => { txt(c, w, 16, H / 2 + 1, 16, { font: 'cond', weight: 800, col: __ppK.LT, base: 'middle', track: .16 }); txt(c, rule, W - 16, H / 2 + 1, 17, { font: 'mono', weight: 700, col: __ppK.LT, align: 'right', base: 'middle' }); }, { ppu: 8, lit: false, state: 1 }); t.position.y = 14.2; t.material.depthWrite = false; o.add(t); g.add(o); return o; });
  // small arrows down the column between the blocks
  U.arrows = ink(40, 400, (c, W, H) => { c.fillStyle = __ppK.SOFT; for (const z of [__ppSTZS[0] - 55, __ppSTZS[1] - 55, __ppSTZS[2] - 55, __ppSTZS[2] + 55]) { const y = z - (__ppTRAY[1] - 40); c.beginPath(); c.moveTo(W / 2 - 8, y - 6); c.lineTo(W / 2 + 8, y - 6); c.lineTo(W / 2, y + 6); c.fill(); } }, { ppu: 8, state: 1 });
  U.arrows.position.set(__ppCOLX - 160, .05, __ppTRAY[1] - 40 + 200); U.arrows.material.depthWrite = false; U.arrows.material.transparent = true; g.add(U.arrows);
  // two copies riding down, and their two results
  U.copies = [0, 1].map(() => __ppVALS.map((v, j) => { const m = __ppTile(v, false, __ppDBL[v]); m.visible = false; g.add(m); return m; }));
  U.res = __ppRES.map(() => { const o = new THREE.Group(); o.add(rbox(74, 8, 42, P.paperHi, { r: 3, side: P.paperEdge })); const t = ink(72, 40, (c, W, H) => txt(c, __ppSUMV, W / 2, H / 2 + 1, 26, { font: 'mono', weight: 700, col: __ppK.GRN, align: 'center', base: 'middle' }), { ppu: 10, lit: false, state: 1 }); t.position.y = 8.1; t.material.depthWrite = false; o.add(t); o.visible = false; g.add(o); return o; });
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  [U.logos, U.cross, U.arrows].forEach(m => { m.castShadow = false; });
  U.tileX = tileX;
  g.userData = U;
  return g;
}
// a copy's ride down the column: lift off the tray, onto FILTER (the small ones drop off to the side, the rest close up),
// onto MAP (each value flips to its double), onto SUM (they merge into one), the result comes down to its place
function __ppRide(U, tiles, res, k, resAt) {
  const C = __ppC, W = __ppWn, E = __ppE, [tx, tz] = __ppTRAY, Z = __ppSTZS, NV = __ppVALS.length;
  const lift = E(W(k, 0, .08)), toF = E(W(k, .08, .22)), drop = W(k, .24, .38), close = E(W(k, .34, .42)), toM = E(W(k, .42, .54)), flip = W(k, .56, .66), toS = E(W(k, .68, .78)), merge = E(W(k, .78, .88));
  const cz = tz + (Z[0] - tz) * toF + (Z[1] - Z[0]) * toM + (Z[2] - Z[1]) * toS, top = 6 + 14;
  tiles.forEach((m, j) => { const keep = __ppKEEP.indexOf(j);
    const xs = keep >= 0 ? U.tileX(j, NV) + (U.tileX(keep, 2) - U.tileX(j, NV)) * close : U.tileX(j, NV);
    let x = __ppCOLX + xs * (1 - merge), y = 6 + (top + 4) * lift, z = cz, a = 1;
    if (keep < 0) { const side = xs < 0 ? -1 : 1; x = __ppCOLX + xs + side * 120 * E(drop); y = (6 + (top + 4) * lift) * (1 - E(drop)); a = 1 - drop; }
    m.visible = k > .002 && a > .02 && merge < .98; if (!m.visible) return;
    if (m.userData.f2) { const sw = flip > .5; m.userData.f1.visible = !sw; m.userData.f2.visible = sw; }
    const fy = Math.sin(Math.PI * flip);
    m.position.set(x, y + 10 * fy, z); m.scale.set(keep >= 0 ? Math.max(.001, 1 - .6 * merge) : Math.max(.001, a), 1, (keep >= 0 ? Math.max(.001, 1 - .6 * merge) : Math.max(.001, a)) * (1 - .85 * fy)); });
  const rk = E(W(k, .86, 1)); res.visible = rk > .002; res.position.set(__ppCOLX + (resAt[0] - __ppCOLX) * rk, 1 + 22 * (1 - rk), Z[2] + (resAt[1] - Z[2]) * rk); res.scale.setScalar(Math.max(.001, .5 + .5 * rk));
}
function update(g, p, ch, x) {
  const U = g.userData, C = __ppC, W = __ppWn, E = __ppE, t = Number(x?.t ?? 0);
  const on = E(ch.on ?? 1), logos = C(ch.logos ?? 0), trip = C(ch.trip ?? 0), lock = C(ch.lock ?? 0), tray = C(ch.tray ?? 0), pipe = C(ch.pipe ?? 0), flow = C(ch.flow ?? 0), flow2 = C(ch.flow2 ?? 0);
  g.visible = on > .002;
  // (creator, 2026-11-19: hide the last explanation once it ends) boxOff 0 → 1: the memory box, its paths and the logos leave
  // once the pipeline takes over
  const boff = E(C(ch.boxOff ?? 0));
  // on below 1: everything fades together (its own materials, cloned once)
  if (on < .999 || U.faded) { if (!U.faded) { U.faded = true; const one = (m) => { const c = m.clone(); c.transparent = true; c.userData = { ...(c.userData || {}), op0: m.opacity ?? 1 }; return c; };
      g.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); }); }
    g.traverse(o => { if (o.isMesh && o !== U.logos && o !== U.cross && o !== U.arrows) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.opacity = (m.userData.op0 ?? 1) * on; }); }); }
  if (p.seq) { U.logos.material.opacity = on * (1 - boff); reink(U.logos, { k: Math.round(logos * 4 * 20) / 20 }); } else { U.logos.material.opacity = logos * on; reink(U.logos, { k: 4 }); }
  // the box grows in; the writer's path lights and its light runs in, the value rolls 41 → 42; the reader's runs in after
  // it, reads 42 where it expected 41: the box's face turns red and blinks slowly, a cross by the reader
  U.box.visible = trip > .002 && boff < .995; U.box.scale.setScalar(Math.max(.001, E(W(trip, 0, .12)) * (1 - boff)));
  __ppTraceDraw(U.trA, E(W(trip, .08, .22)) * (1 - boff)); __ppTraceDraw(U.trB, E(W(trip, .3, .44)) * (1 - boff));
  const a1 = W(trip, .14, .4), a2 = W(trip, .38, .64);
  U.r1.visible = a1 > .002 && a1 < .999; if (U.r1.visible) { const q = __ppAt(U.trA, E(a1)); U.r1.position.set(q[0], 10, q[1]); U.r1.scale.setScalar(Math.min(1, a1 * 8, (1 - a1) * 8 + .25)); }
  U.r2.visible = a2 > .002 && a2 < .999; if (U.r2.visible) { const q = __ppAt(U.trB, E(a2)); U.r2.position.set(q[0], 10, q[1]); U.r2.scale.setScalar(Math.min(1, a2 * 8, (1 - a2) * 8 + .25)); }
  const roll = E(W(trip, .4, .5)), wrong = W(trip, .64, .7), frozen = E(W(lock, .05, .35));
  // the reader's signal stays coral: red is only the box's own face when it has been changed
  const blink = .7 + .3 * Math.cos(t * Math.PI * 2 / 1.6), red = Math.round(wrong * (1 - frozen) * blink * 16) / 16;
  reink(U.boxV, { f: Math.round(roll * 30) / 30, red });
  U.boxM.color.set(red > .2 ? '#e7a59f' : __ppK.BOX);
  U.cross.visible = wrong > .01 && frozen < .99; U.cross.position.set(U.trB.pts[1][0] - 46, 22, U.trB.pts[1][1] + 26); U.cross.material.opacity = wrong * (1 - frozen) * on;
  // freeze: the padlock comes down onto the box's front and closes; a second write runs in and bounces off it
  U.boxLock.visible = lock > .002; U.boxLock.position.y = 14 + 60 * (1 - E(W(lock, 0, .25))); U.boxLock.scale.setScalar(Math.max(.001, E(W(lock, 0, .15)) * 1));
  U.boxLock.userData.sh.position.y = 26 * 1.5 + 9 * (1 - E(W(lock, .2, .38)));
  const a3 = W(lock, .4, .7), back = W(lock, .7, 1);
  U.r3.visible = a3 > .002 && back < .999; if (U.r3.visible) { const q = __ppAt(U.trA, back > 0 ? 1 - .7 * E(back) : E(a3)); U.r3.position.set(q[0], 10, q[1]); U.r3.scale.setScalar(Math.max(.001, Math.min(1, a3 * 8) * (1 - back))); }
  { const sk = W(lock, .7, .86); U.spark.visible = sk > .002 && sk < .999; if (U.spark.visible) { U.spark.position.set(U.trA.pts[1][0] + 2, 12, U.trA.pts[1][1]); U.spark.scale.setScalar(1 + 1.6 * sk); U.spark.material.opacity = (1 - sk) * on; } }
  // the frozen tray grows in place
  U.tray.visible = tray > .002; U.tray.scale.setScalar(Math.max(.001, E(W(tray, 0, .6))));
  // the stages come up one after another
  U.stages.forEach((o, i) => { const k = E(W(pipe, i * .2, i * .2 + .5)); o.visible = k > .002; o.scale.set(1, Math.max(.001, k), Math.max(.001, k)); });
  U.arrows.material.opacity = W(pipe, .6, 1) * on;
  __ppRide(U, U.copies[0], U.res[0], flow, __ppRES[0]);
  __ppRide(U, U.copies[1], U.res[1], flow2, __ppRES[1]);
}
