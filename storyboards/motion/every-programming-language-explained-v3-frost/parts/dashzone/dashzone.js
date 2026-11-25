// A dashed zone printed flat on the paper around a group of parts, its name in capitals just inside its bottom-left corner (the top is often under a part), and a
// dashed line drawn corner to corner through it: "with no runtime" (chapter 6, creator 2026-11-19: show the runtime in a
// dashed box and cross it with a dashed line). params: w, d (its size on the paper), label (its name), size (type, 22), col (palette key, '' ink), r (corner radius: a rounded frame that fades in).
// channels: on 0 → 1 the dashed outline draws round from the top-left corner, the name with it; cross 0 → 1 the dashed
// line draws through it from the top-left corner to the bottom-right.
function __dzC(v) { return Math.max(0, Math.min(1, v)); }
function build(p) {
  const g = new THREE.Group(), W = Number(p.w) || 600, D = Number(p.d) || 400, size = Number(p.size) || 22, label = String(p.label ?? 'RUNTIME'), col = P[p.col] || P.ink, rad = Number(p.r) || 0;
  const m = ink(W + 8, D + 8, (c, cw, cd, s) => {
    s = s || {}; const on = s.on || 0, cr = s.cross || 0, x0 = 4, z0 = 4, x1 = cw - 4, z1 = cd - 4, per = 2 * (x1 - x0 + z1 - z0);
    c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round'; c.setLineDash([16, 11]);
    if (on > .005) { // the outline round from the top-left corner: top, right, bottom, left
      if (rad > 0) { c.globalAlpha = __dzC(on * 1.5); c.beginPath(); c.roundRect(x0, z0, x1 - x0, z1 - z0, rad); c.stroke(); c.globalAlpha = 1; } // (creator 2026-11-19) a small rounded frame, fading in
      else { let left = per * on; c.beginPath(); c.moveTo(x0, z0);
      const seg = [[x1, z0], [x1, z1], [x0, z1], [x0, z0]]; let px = x0, pz = z0;
      for (const [qx, qz] of seg) { const L = Math.hypot(qx - px, qz - pz); if (left <= 0) break; const k = Math.min(1, left / L); c.lineTo(px + (qx - px) * k, pz + (qz - pz) * k); left -= L; px = qx; pz = qz; }
      c.stroke(); }
      c.setLineDash([]); c.globalAlpha = __dzC(on * 3);
      if (label) txt(c, label, x0 + 16, z1 - size * .85, size, { font: 'cond', weight: 800, col: col, base: 'middle', track: .18 }); c.globalAlpha = 1;
    }
    if (cr > .005) { c.setLineDash([16, 11]); c.lineWidth = 3.4; c.beginPath(); c.moveTo(x0, z0); c.lineTo(x0 + (x1 - x0) * cr, z0 + (z1 - z0) * cr); c.stroke(); }
  }, { ppu: Math.min(4, 4096 / Math.max(W, D)), state: { on: 0, cross: 0 }, lit: false });
  m.material.depthWrite = false; m.renderOrder = 4; m.position.y = .6; g.add(m);
  g.userData = { m };
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __dzC(ch.on ?? 1), cross = __dzC(ch.cross ?? 0);
  g.visible = on > .002;
  reink(U.m, { on: Math.round(on * 40) / 40, cross: Math.round(cross * 40) / 40 });
}
