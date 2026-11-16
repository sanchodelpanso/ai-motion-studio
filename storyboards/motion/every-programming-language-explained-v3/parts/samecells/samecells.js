// The same cells (chapter 4, scene 16 "The blueprint evaporates" → "the exact same raw machine code"): two rows of
// eight raised cells on dark panes, as the compiler's banks are (a 1 blue, a 0 black), FROM C (what chapter 3's
// compiler wrote) and FROM C++ (what the C++ front stage led to). They lie apart, then slide together until they touch,
// and match cell for cell: a thin green outline round both, a green tick at its end.
// c, cpp 0 → 1 each row's cells drop into their places one by one; slide 0 → 1 the C++ row slides up to the C row;
// ok 0 → 1 the green outline draws round both, then the tick.
const __scK = { ON: '#2c54c6', OFF: '#060607', PANE: '#2f3438', GRN: '#2fbf71', INK: '#26282c' };
const __scPW = 172, __scPD = 30, __scGAP = 50;
function __scC(v) { return Math.max(0, Math.min(1, v)); }
function __scWn(v, a, b) { return __scC((v - a) / (b - a)); }
function __scE(k) { const t = __scC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
// the labels on the paper, left of the panes, and the green outline and tick round both once they match
function __scPrint(c, W, H, s) {
  s = s || {}; const cx = W / 2, cy = H / 2, off = s.off ?? __scGAP;
  // (2026-11-16) each label only once its row is coming (la: their fades; old takes: both shown)
  const la = s.la || [1, 1];
  c.save(); c.globalAlpha = la[0]; txt(c, 'FROM C', cx - __scPW / 2 - 12, cy - off / 2 + 1, 18, { font: 'cond', weight: 700, col: __scK.INK, align: 'right', base: 'middle', track: .1 }); c.restore();
  c.save(); c.globalAlpha = la[1]; txt(c, 'FROM C++', cx - __scPW / 2 - 12, cy + off / 2 + 1, 18, { font: 'cond', weight: 700, col: __scK.INK, align: 'right', base: 'middle', track: .1 }); c.restore();
  const ok = __scC(s.ok || 0); if (ok <= 0) return;
  // round both panes, drawn from the top-left corner clockwise, then the tick beside its right end
  const x0 = cx - __scPW / 2 - 6, y0 = cy - off / 2 - __scPD / 2 - 6, w = __scPW + 12, h = off + __scPD + 12, L = 2 * (w + h);
  // (comment 334) no box drawn round them: green is a state, said by the tick alone
  void L; c.save(); c.strokeStyle = __scK.GRN;
  const t = __scWn(ok, .3, 1);
  if (t > 0) {
    const tx = x0 + w + 10, ty = cy, pts = [[tx, ty], [tx + 9, ty + 9], [tx + 26, ty - 11]], L1 = Math.hypot(9, 9), L2 = Math.hypot(17, 20);
    let v = t * (L1 + L2); c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(...pts[0]);
    if (v <= L1) c.lineTo(tx + 9 * v / L1, ty + 9 * v / L1); else { c.lineTo(...pts[1]); v -= L1; c.lineTo(pts[1][0] + 17 * v / L2, pts[1][1] - 20 * v / L2); }
    c.stroke();
  }
  c.restore();
}
function build(p) {
  const g = new THREE.Group(), U = {}, bits = String(p.bits || '11010001').padEnd(8, '0').slice(0, 8);
  U.print = ink(__scPW + 240, __scGAP + __scPD + 80, __scPrint, { ppu: 8, state: {} }); U.print.position.y = .05; U.print.material.depthWrite = false; g.add(U.print);
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.rows = [0, 1].map(r => {
    const row = new THREE.Group(); g.add(row);
    const pane = rbox(__scPW, 4, __scPD, __scK.PANE, { r: 5, bevel: .6 }); row.add(pane);
    const cells = [...bits].map((b, j) => { const m = new THREE.Mesh(cellG, mat(b === '1' ? __scK.ON : __scK.OFF)); m.position.set(-__scPW / 2 + 15.5 + 20.1 * j, 4, 0); m.visible = false; row.add(m); return m; });
    return { row, cells, pane };
  });
  g.traverse(o => { if (o.isMesh && !o.userData.flat) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, C = __scC, W = __scWn, E = __scE;
  const fill = [C(ch.c ?? 1), C(ch.cpp ?? 0)], slide = E(ch.slide ?? 0), ok = C(ch.ok ?? 0);
  // apart by the gap, together (touching) once slid: the C row stays, the C++ row comes up to it
  const off = __scGAP - (__scGAP - __scPD - 2) * slide;
  U.rows[0].row.position.z = -__scGAP / 2; U.rows[1].row.position.z = -__scGAP / 2 + off;
  U.rows.forEach((R, r) => R.cells.forEach((m, j) => {
    const hf = C(fill[r] * 9 - j); m.visible = hf > .002;
    if (m.visible) { const e = E(hf), s = Math.max(.001, .15 + .85 * e); m.position.y = 4 + (1 - e) * 14; m.scale.set(s, s, s); }
  }));
  // the print's labels sit beside their rows: its origin is the gap's middle when apart, so shift with the slide
  U.print.position.z = -__scGAP / 2 + off / 2;
  // (2026-11-16, param grow) each row's pane lays itself out from its left end as its cells start, its label with it
  const grow = !!p.grow, la = grow ? fill.map(f => Math.round(C(f * 6) * 20) / 20) : [1, 1];
  if (grow) U.rows.forEach((R, r) => { const k = E(C(fill[r] * 6)); R.pane.visible = k > .002; R.pane.scale.x = Math.max(.001, k); R.pane.position.x = -__scPW / 2 * (1 - k); });
  reink(U.print, { off: Math.round(off * 10) / 10, ok: Math.round(ok * 60) / 60, la });
}
