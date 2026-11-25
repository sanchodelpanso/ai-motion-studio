// Drawing as an assembly line (2026-11-16, rebuilt by the creator's comments of 2026-11-19): three screens in a row on the
// paper, the same shape as the display beside them (a dark pane, no card around it), each with its title, an arrow to the
// next; the last arrow runs into the display itself (the instance sits on the display's centre: the row is laid out to
// its left), which is station 4, the pixel shader, its title over it.
// 1 DRAW CALL: drawPrimitives(.triangle, …) and the like button's thumb as a handful of triangles, drawn one by one;
// 2 VERTEX SHADER: a small program places their corners, one white dot at a time, then the edges join them;
// 3 RASTER: the chip slices the triangles into the screen's pixel squares, the covered ones filled in scan order.
// params: cols, rows, pitch (the display's grid, so the screens match it), tap [u, v] and size (the thumb, as the display's).
// channels: cards 0 → 4 the stations draw out in turn (4: the arrow and title over the display); s1, s2, s3, s4 0 → 1 each
// station's work (s4: the light runs along the last arrow into the display).
const __gpK = { PANE: '#eceef1', PANES: '#cfd4da', OFF: '#d5d9de', /* (frosted try) */ INK: P.ink, SOFT: P.inkSoft, ORA: P.signal, W: '#f2f1ee', CELL: P.memorySide };
const __gpHand = [[-.22, -.02], [-.06, -.12], [0, -.40], [.06, -.50], [.16, -.46], [.18, -.32], [.13, -.10], [.42, -.10], [.50, -.03], [.46, .08], [.48, .19], [.44, .31], [.40, .45], [.30, .50], [-.22, .50]];
const __gpCuff = [[-.50, -.04], [-.30, -.04], [-.30, .50], [-.50, .50]];
const __gpFanC = [.12, .18];
function __gpIn(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function __gpC(v) { return Math.max(0, Math.min(1, v)); }
// the triangles: a fan over the hand from inside its palm, and the cuff as two
function __gpTris() { const t = []; for (let i = 0; i < __gpHand.length; i++) t.push([__gpFanC, __gpHand[i], __gpHand[(i + 1) % __gpHand.length]]); t.push([__gpCuff[0], __gpCuff[1], __gpCuff[2]], [__gpCuff[0], __gpCuff[2], __gpCuff[3]]); return t; }
function build(p) {
  const g = new THREE.Group(), U = {}, cols = Number(p.cols) || 60, rows = Number(p.rows) || 30, PT = Number(p.pitch) || 8;
  const W = cols * PT, D = rows * PT, SW = W + 24, SD = D + 24, GAP = 130, STEP = SW + GAP;
  const tap = (Array.isArray(p.tap) ? p.tap : [.5, .5]).map(Number), S = Number(p.size) || .7;
  const tris = __gpTris(), verts = [...__gpHand, ...__gpCuff], toC = (q) => [tap[0] * W + q[0] * S * D, tap[1] * D + q[1] * S * D];
  const inside = (i, j) => { const x = ((i + .5) * PT - tap[0] * W) / (S * D), y = ((j + .5) * PT - tap[1] * D) / (S * D); return __gpIn(__gpHand, x, y) || __gpIn(__gpCuff, x, y); };
  const cells = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (inside(i, j)) cells.push([i, j]);
  const names = ['1  DRAW CALL', '2  VERTEX SHADER', '3  RASTER', '4  PIXEL SHADER'];
  U.st = [];
  for (let k = 0; k < 3; k++) {
    const st = new THREE.Group(); st.position.x = -(3 - k) * STEP; g.add(st);
    const pane = rbox(SW, 6, SD, __gpK.PANE, { r: 8, side: __gpK.PANES }); pane.castShadow = true; pane.receiveShadow = true; st.add(pane);
    const scr = ink(W, D, (c, cw, cd, s) => { s = s || {}; c.fillStyle = __gpK.OFF; c.fillRect(0, 0, cw, cd);
      const tri = (q, col, lw, a) => { c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); const A = toC(q[0]), B = toC(q[1]), C = toC(q[2]); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.closePath(); c.stroke(); c.restore(); };
      if (k === 0) { const v = s.v || 0; txt(c, 'drawPrimitives(.triangle, …)', 14, 22, 17, { font: 'mono', weight: 600, col: __gpK.W, base: 'middle' });
        tris.forEach((q, i) => { const a = __gpC(v * tris.length - i); if (a > .01) tri(q, __gpK.ORA, 2.4, a); }); }
      if (k === 1) { const v = s.v || 0, dots = __gpC(v / .65), edges = __gpC((v - .65) / .25);
        if (edges > .01) tris.forEach((q, i) => { const a = __gpC(edges * tris.length - i); if (a > .01) tri(q, __gpK.W, 1.4, a * .8); });
        verts.forEach((q, i) => { const a = __gpC(dots * verts.length - i); if (a <= .01) return; const P0 = toC(q); if (a < 1) { c.save(); c.globalAlpha = 1 - a; c.strokeStyle = __gpK.ORA; c.lineWidth = 2; c.beginPath(); c.arc(P0[0], P0[1], 4 + 14 * a, 0, 7); c.stroke(); c.restore(); }
          c.fillStyle = __gpK.W; c.beginPath(); c.arc(P0[0], P0[1], 4.6, 0, 7); c.fill(); }); }
      if (k === 2) { const v = s.v || 0, out = __gpC(v / .2) * (1 - __gpC((v - .85) / .15) * .6), fill = __gpC((v - .2) / .65);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(i * PT + .6, j * PT + .6, PT - 1.2, PT - 1.2); }
        const n = Math.floor(fill * cells.length); c.fillStyle = __gpK.CELL; for (let m = 0; m < n; m++) { const q = cells[m]; c.fillRect(q[0] * PT + .8, q[1] * PT + .8, PT - 1.6, PT - 1.6); }
        if (out > .01) tris.forEach(q => tri(q, __gpK.ORA, 2, out)); }
    }, { ppu: 5, state: { v: 0 } });
    scr.position.y = 6.1; scr.material.depthWrite = false; st.add(scr);
    U.st.push({ g: st, scr });
  }
  // titles and arrows, flat on the paper
  const TW = 3 * STEP + SW + 40, TD = SD + 120, ox = TW - 20 - SW / 2, oz = 60 + SD / 2; // the display's centre on the print
  U.print = ink(TW, TD, (c, cw, cd, s) => { s = s || {}; const cards = s.cards || 0;
    for (let k = 0; k < 4; k++) { const a = __gpC(cards - k); if (a <= .01) continue; const cx = ox - (3 - k) * STEP; c.save(); c.globalAlpha = a;
      txt(c, names[k], cx - SW / 2 + 4, oz - SD / 2 - 24, 24, { font: 'cond', weight: 800, col: __gpK.INK, base: 'middle', track: .14 });
      if (k > 0) { const ax = cx - SW / 2 - GAP + 14, ay = oz, L = GAP - 28; c.strokeStyle = __gpK.SOFT; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + L, ay); c.moveTo(ax + L - 10, ay - 8); c.lineTo(ax + L, ay); c.lineTo(ax + L - 10, ay + 8); c.stroke();
        // (comment 443) the handover: a coral light runs along the arrow into the next screen on its word
        const hk = [0, __gpC(((s.s1 || 0) - .75) / .25), __gpC(((s.s2 || 0) - .9) / .1), __gpC((s.s4 || 0) / .6)][k];
        if (hk > .001 && hk < .999) { c.save(); c.fillStyle = __gpK.ORA; c.shadowColor = __gpK.ORA; c.shadowBlur = 12; c.beginPath(); c.arc(ax + L * hk, ay, 7, 0, 7); c.fill(); c.restore(); } }
      c.restore(); }
  }, { ppu: 4, state: {} });
  U.print.position.set(-(ox - TW / 2), .06, -(oz - TD / 2)); U.print.material.depthWrite = false; g.add(U.print);
  g.userData = U; return g;
}
function update(g, p, ch) {
  const U = g.userData, q = (v) => Math.round(__gpC(v) * 40) / 40, cards = Math.max(0, ch.cards ?? 4);
  g.visible = cards > .01;
  U.st.forEach((st, k) => { const a = __gpC(cards - k), e = a * a * (3 - 2 * a); st.g.visible = a > .01; st.g.scale.set(.6 + .4 * e, 1, .6 + .4 * e); st.g.position.y = -10 * (1 - e);
    reink(st.scr, { v: q([ch.s1 ?? 1, ch.s2 ?? 1, ch.s3 ?? 1][k]) }); });
  reink(U.print, { cards: Math.round(cards * 30) / 30, s1: q(ch.s1 ?? 1), s2: q(ch.s2 ?? 1), s4: q(ch.s4 ?? 1) });
}
