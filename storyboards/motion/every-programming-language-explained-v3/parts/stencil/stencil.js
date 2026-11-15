// The stencil (chapter 4, scene 17 "Zero-cost stencils"): a paper card List<T> lying on the paper, its T a slot (an
// outlined box) that takes a type's name, and three rows of memory it stamps out to its right: List<Video>,
// List<Comment>, List<Pixel>, each a row of raised cells on a dark strip (as the compiler's banks are), packed its own
// way: a Video six cells, a Comment four, a Pixel three, element after element with only a hairline between, no wrapper
// round them. Gold traces on the paper join the card's right edge to each row's start.
// in 0 → 1 the card slides in along the desk from beyond the frame's left edge; wire 0 → 1 its traces draw out;
// stamp 0 → 3, one row per whole step: T slides to the type's name, a signal runs along the row's trace, the row's
// label shows, its cells drop in element by element, and the slot slides back to T.
const __vtK = { INK: '#26282c', GREY: '#6f695d', ON: '#2c54c6', OFF: '#060607', PANE: '#2f3438', LED: '#ff6a3d', PAPER: '#f4efe4', SIDE: '#dcd4c4' };
const __vtCW = 230, __vtCD = 64, __vtROWX = 168, __vtCELLX = 300, __vtPITCH = 20.1, __vtHAIR = 8;
// the rows: [type, cells an element, elements, z]
const __vtROWS = [['Video', 6, 3, -52], ['Comment', 4, 4, 0], ['Pixel', 3, 6, 52]];
function __vtC(v) { return Math.max(0, Math.min(1, v)); }
function __vtWn(v, a, b) { return __vtC((v - a) / (b - a)); }
function __vtE(k) { const t = __vtC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// a deterministic bit pattern for an element's cells
function __vtBits(r, e, n) { let s = (r * 977 + e * 131 + 7) >>> 0; const out = []; for (let j = 0; j < n; j++) { s = (s * 1103515245 + 12345) >>> 0; out.push((s >>> 16) & 1); } if (!out.includes(1)) out[0] = 1; return out; }
// the card's face: List< [slot] >, the slot's word sliding like a tape (old out below, new in from above)
function __vtCardDraw(c, W, H, s) {
  s = s || {}; const y = H / 2 + 1, sz = 18;
  const w1 = txt(c, 'List<', 16, y, sz, { font: 'mono', weight: 600, col: __vtK.INK, base: 'middle' });
  const bx = 16 + w1 + 4, bw = 96, bh = 30;
  c.save(); c.strokeStyle = '#9b9384'; c.lineWidth = 1.2; rr(c, bx, H / 2 - bh / 2, bw, bh, 6); c.stroke(); rr(c, bx, H / 2 - bh / 2, bw, bh, 6); c.clip();
  const k = s.k ?? 1, put = (v, dy) => { if (v) txt(c, v, bx + bw / 2, y + dy, v === 'T' ? sz : 16, { font: 'mono', weight: 600, col: v === 'T' ? __vtK.GREY : __vtK.INK, align: 'center', base: 'middle' }); };
  if (k >= 1 || !s.prev) put(s.v || 'T', 0); else { const e = k * k * (3 - 2 * k); put(s.prev, bh * e); put(s.v, bh * e - bh); }
  c.restore();
  txt(c, '>', bx + bw + 4, y, sz, { font: 'mono', weight: 600, col: __vtK.INK, base: 'middle' });
}
// each row's label on the paper, left of its cells (a: its fade)
function __vtLabels(c, W, H, s) {
  s = s || {};
  __vtROWS.forEach(([type, , , z], i) => { const a = (s.a || [])[i] || 0; if (a <= .01) return; c.save(); c.globalAlpha = a; txt(c, `List<${type}>`, 4, H / 2 + z + 1, 15, { font: 'mono', weight: 500, col: __vtK.INK, base: 'middle' }); c.restore(); });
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
  U.cardG = new THREE.Group(); g.add(U.cardG);
  const cd = card(__vtCW, __vtCD, __vtCardDraw, { t: 1.2, col: __vtK.PAPER, side: __vtK.SIDE, r: 3, ppu: 8, state: { v: 'T' } }); U.cardG.add(cd); U.cprint = cd.userData.print;
  // the labels and the rows
  const lw = __vtCELLX - __vtROWX - 10;
  U.labels = ink(lw, 200, __vtLabels, { ppu: 8, state: {} }); U.labels.position.set(__vtROWX + lw / 2, .05, 0); U.labels.material.depthWrite = false; g.add(U.labels);
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.rows = __vtROWS.map(([, n, m, z], r) => {
    const len = m * n * __vtPITCH + (m - 1) * __vtHAIR + 8;
    const pane = rbox(len, 4, 28, __vtK.PANE, { r: 5, bevel: .6 }); pane.position.set(__vtCELLX + len / 2, 0, z); g.add(pane);
    const cells = [];
    for (let e = 0; e < m; e++) { const bits = __vtBits(r, e, n); bits.forEach((b, j) => { const mm = new THREE.Mesh(cellG, mat(b ? __vtK.ON : __vtK.OFF)); mm.position.set(__vtCELLX + 4 + __vtPITCH / 2 + (e * n + j) * __vtPITCH + e * __vtHAIR, 4, z); mm.visible = false; mm.userData.e = e; g.add(mm); cells.push(mm); }); }
    return { cells, m, pane, len };
  });
  // the traces: from the card's right edge, along the paper, to each row's first cell
  const x0 = __vtCW / 2 + .4, xb = __vtROWX - 14;
  U.wires = __vtROWS.map(([, , , z]) => __vtPath(g, [[x0, .5, 0], [xb, .5, 0], [xb, .5, z], [__vtCELLX, .5, z]], 3));
  U.rides = __vtROWS.map(([, , , z]) => __vtRide(g, [[x0, .5, 0], [xb, .5, 0], [xb, .5, z], [__vtCELLX, .5, z]]));
  U.lamp = new THREE.PointLight(__vtK.LED, 0, 80, 2); U.lamp.castShadow = false; g.add(U.lamp);
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  U.wires.flat().forEach(m => { m.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __vtC, W = __vtWn, E = __vtE;
  const inK = C(ch.in ?? 1), wire = C(ch.wire ?? 1), stamp = Math.max(0, Math.min(3, ch.stamp ?? 0));
  U.cardG.position.x = -(Number(p.slideFrom) || 900) * (1 - E(inK)); U.cardG.visible = inK > .001;
  U.wires.forEach(w => __vtDraw(w, inK > .999 ? E(wire) : 0));
  // the slot: the type of the row being stamped, sliding in, and back to T at its end
  const r = Math.min(2, Math.floor(stamp)), f = stamp - r, type = __vtROWS[r][0];
  const into = W(f, 0, .18), back = W(f, .86, 1);
  let st = { v: 'T' };
  if (stamp >= 3) st = { v: 'T' };
  else if (back > 0) st = back >= 1 ? { v: 'T' } : { v: 'T', prev: type, k: Math.round(back * 20) / 20 };
  else if (into > 0) st = into >= 1 ? { v: type } : { v: type, prev: 'T', k: Math.round(into * 20) / 20 };
  reink(U.cprint, st);
  // the labels and the cells: each row as its step runs, element by element; earlier rows stay
  const a = __vtROWS.map((_, i) => Math.round(W(stamp - i, .3, .45) * 20) / 20);
  reink(U.labels, { a });
  // each row's strip lays itself out from its left end as its row is stamped (never there empty before)
  U.rows.forEach((R, i) => { const sx = E(W(stamp - i, .2, .42)); R.pane.visible = sx > .002; R.pane.scale.x = Math.max(.001, sx); R.pane.position.x = __vtCELLX + R.len * sx / 2; });
  U.rows.forEach((R, i) => { const k = W(stamp - i, .4, .86) * R.m; R.cells.forEach(m => { const hf = C((k - m.userData.e) * 1.6); m.visible = hf > .002; if (m.visible) { const e = E(hf), s = Math.max(.001, .15 + .85 * e); m.position.y = 4 + (1 - e) * 14; m.scale.set(s, s, s); } }); });
  // the signals
  const fronts = U.rides.map((R, i) => __vtLight(R, E(W(stamp - i, .12, .4)), 1 - W(stamp - i, .42, .55)));
  const at = fronts.filter(Boolean).pop() || null;
  U.lamp.intensity = at ? (TUNE.lampIm ?? 1300) : 0; if (at) U.lamp.position.set(at[0], at[1] + 10, at[2]);
}
