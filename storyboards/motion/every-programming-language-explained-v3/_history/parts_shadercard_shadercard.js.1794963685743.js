// A shader card (chapter 10, scene 38 "you write the math for one pixel … no loop at all"): a white code card, SHADER ·
// METAL / CUDA at its head, four lines of code for one pixel in large mono, NO LOOP struck under them.
// on 0 → 1 the card slides in from the left; lines 0 → 4 the lines appear in turn; none 0 → 1 NO LOOP, struck.
const __scdK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6b6f74', ORA: '#ff6a3d', RED: '#e0343f' };
const __scdL = ['fn pixel(p) {', '  let d = dist(p, thumb);', '  return d < r ? ORANGE : WHITE;', '}'];
function __scdC(v) { return Math.max(0, Math.min(1, v)); }
function __scdE(k) { const t = __scdC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {};
  U.body = new THREE.Group(); g.add(U.body);
  const cd = card(380, 210, (c, W, H, s) => { s = s || {};
    txt(c, 'SHADER', 18, 22, 14, { font: 'cond', weight: 800, col: __scdK.ORA, base: 'middle', track: .16 }); txt(c, 'METAL · CUDA', W - 18, 22, 13, { font: 'cond', weight: 800, col: __scdK.SOFT, align: 'right', base: 'middle', track: .12 });
    __scdL.forEach((l, i) => { const a = __scdC((s.lines || 0) - i); if (a <= .01) return; c.save(); c.globalAlpha = a; txt(c, l, 18, 58 + i * 30, 15, { font: 'mono', weight: 600, col: __scdK.INK, base: 'middle' }); c.restore(); });
    if ((s.none || 0) > .01) { c.save(); c.globalAlpha = s.none; const w = txt(c, 'NO LOOP', 18, H - 18, 14, { font: 'cond', weight: 800, col: __scdK.SOFT, base: 'middle', track: .14 }); c.fillStyle = __scdK.RED; c.fillRect(16, H - 19, w + 4, 2.4); c.restore(); }
  }, { t: 1.4, col: __scdK.CARD, side: __scdK.SIDE, r: 3, ppu: 8, state: {} });
  U.body.add(cd); U.print = cd.userData.print;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __scdE(ch.on ?? 1); g.visible = on > .002; U.body.position.x = -600 * (1 - on);
  reink(U.print, { lines: Math.round(Math.max(0, ch.lines ?? 4) * 20) / 20, none: Math.round(__scdC(ch.none ?? 0) * 20) / 20 });
}
