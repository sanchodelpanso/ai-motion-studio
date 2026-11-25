// Drawing as an assembly line (2026-11-16 rebuild, chapter 10, scene 38): four stations on the paper, left to right.
// 1 DRAW CALL: drawPrimitives(.triangle, …) and the like button as a fan of twelve triangles; 2 VERTEX: a small program
// moves their corners to their place inside the screen's outline; 3 RASTER: the chip slices them into pixel squares,
// the covered ones marked on the screen's grid; 4 PIXEL SHADER: every pixel's colour set in the same instant.
// channels: cards 0 → 4 the stations draw out in turn; s1, s2, s3, s4 0 → 1 each station's work.
const __gpK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', SCR: '#1d2024', GRID: '#3a3e44', W: '#f2f1ee' };
function __gpC(v) { return Math.max(0, Math.min(1, v)); }
const __gpPW = 230, __gpPD = 230, __gpGAP = 60;
function __gpFan(c, cx, cy, R, k, col, fill) { for (let i = 0; i < 12; i++) { const a0 = i / 12 * Math.PI * 2, a1 = (i + 1) / 12 * Math.PI * 2, kk = __gpC(k * 12 - i); if (kk <= 0) continue; c.save(); c.globalAlpha = kk; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); c.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = col; c.lineWidth = 1.6; c.stroke(); c.restore(); } }
function build(p) {
  const g = new THREE.Group(), U = {}, TW = 4 * __gpPW + 3 * __gpGAP;
  U.print = ink(TW + 20, __gpPD + 60, (c, W, H, s) => { s = s || {}; const cards = s.cards || 0;
    const names = ['1  DRAW CALL', '2  VERTEX', '3  RASTER', '4  PIXEL SHADER'];
    for (let k = 0; k < 4; k++) { const a = __gpC(cards - k); if (a <= .01) continue; const x0 = 10 + k * (__gpPW + __gpGAP), y0 = 40;
      c.save(); c.globalAlpha = a; c.fillStyle = __gpK.CARD; rr(c, x0, y0, __gpPW, __gpPD, 8); c.fill(); c.strokeStyle = __gpK.SIDE; c.lineWidth = 1.4; rr(c, x0, y0, __gpPW, __gpPD, 8); c.stroke();
      txt(c, names[k], x0 + 4, 20, 16, { font: 'cond', weight: 800, col: __gpK.INK, base: 'middle', track: .14 });
      if (k < 3) { const ax = x0 + __gpPW + 10, ay = y0 + __gpPD / 2; c.strokeStyle = __gpK.SOFT; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + __gpGAP - 20, ay); c.lineTo(ax + __gpGAP - 28, ay - 6); c.moveTo(ax + __gpGAP - 20, ay);
        // (comment 443) the handover: a coral light runs along the arrow into the next card on its word
        { const hk = [__gpC(((s.s1 || 0) - .55) / .3), __gpC((s.s3 || 0) / .3), __gpC((s.s4 || 0) / .4)][k]; if (hk > .001 && hk < .999) { c.save(); c.fillStyle = __gpK.ORA; c.shadowColor = __gpK.ORA; c.shadowBlur = 10; c.beginPath(); c.arc(ax + (__gpGAP - 20) * hk, ay, 5, 0, 7); c.fill(); c.restore(); } } c.lineTo(ax + __gpGAP - 28, ay + 6); c.stroke(); }
      const cx = x0 + __gpPW / 2, cy = y0 + __gpPD / 2 + 14;
      // the screen outline (stations 2–4)
      const sx = x0 + 40, sy = y0 + 30, sw = __gpPW - 80, sh = __gpPD - 50;
      if (k === 0) { txt(c, 'drawPrimitives(.triangle, …)', cx, y0 + 26, 12, { font: 'mono', weight: 600, col: __gpK.INK, align: 'center', base: 'middle' }); __gpFan(c, cx, cy + 10, 62, __gpC((s.s1 || 0) / .55), __gpK.ORA, null); }
      else { c.fillStyle = __gpK.SCR; rr(c, sx, sy, sw, sh, 12); c.fill(); }
      if (k === 1) { const t = s.s2 || 0, R = 62 + (30 - 62) * t, fx = cx + (sx + sw * .62 - cx) * t, fy = (cy + 10) + (sy + sh * .55 - (cy + 10)) * t; const got = __gpC(((s.s1 || 0) - .85) / .15); if (got > .001) { c.save(); c.globalAlpha = got; __gpFan(c, fx, fy, R, 1, __gpK.ORA, null); c.restore(); }
        if (t > .001) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillStyle = __gpK.W; c.beginPath(); c.arc(fx + Math.cos(a) * R, fy + Math.sin(a) * R, 2.2, 0, 7); c.fill(); } }
      if (k >= 2) { const cols = 15, rows = 18, pw = sw / cols, ph = sh / rows, fx = sx + sw * .62, fy = sy + sh * .55, R = 30, t = k === 2 ? __gpC(((s.s3 || 0) - .45) / .55) : 1, fan3 = k === 2 ? __gpC(((s.s3 || 0) - .3) / .15) : 0, t4 = k === 3 ? (s.s4 || 0) : 0;
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const px = sx + (i + .5) * pw, py = sy + (j + .5) * ph, d = Math.hypot(px - fx, py - fy), inside = d < R, idx = j * cols + i;
          let col = __gpK.GRID; if (k === 2 && inside && idx / (cols * rows) < t) col = '#9aa0a8'; if (k === 3) col = t4 > .6 ? (inside ? __gpK.ORA : __gpK.W) : __gpK.GRID;
          c.fillStyle = col; c.fillRect(sx + i * pw + .8, sy + j * ph + .8, pw - 1.6, ph - 1.6); }
        if (k === 2 && fan3 > .001) { c.save(); c.globalAlpha = fan3; __gpFan(c, fx, fy, R, 1, __gpK.ORA, null); c.restore(); }
        if (k === 3 && t4 > .6 && t4 < .95) { c.save(); c.globalAlpha = (1 - (t4 - .6) / .35) * .7; c.fillStyle = '#ffffff'; rr(c, sx, sy, sw, sh, 12); c.fill(); c.restore(); } }
      c.restore(); }
  }, { ppu: 5, state: {} });
  U.print.position.y = .06; U.print.material.depthWrite = false; g.add(U.print);
  g.userData = U; return g;
}
function update(g, p, ch) { const U = g.userData, q = (v) => Math.round(__gpC(v) * 40) / 40; g.visible = (ch.cards ?? 4) > .01; reink(U.print, { cards: Math.round(Math.max(0, ch.cards ?? 4) * 30) / 30, s1: q(ch.s1 ?? 1), s2: q(ch.s2 ?? 1), s3: q(ch.s3 ?? 1), s4: q(ch.s4 ?? 1) }); }
