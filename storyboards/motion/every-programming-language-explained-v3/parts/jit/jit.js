// The hot spot compiled (2026-11-16 rebuild, chapter 7, scene 29): a speed dial lying on the paper, its needle low while
// the engine reads text, swinging high once the hot line is compiled; beside it a row of eight machine cells for this
// device's chip, stamped in one after another, MACHINE CODE under them.
// channels: on 0 → 1; stamp 0 → 1 the cells drop in; speed 0 → 1 the needle swings from SLOW to FAST.
const __jtK = { INK: '#26282c', SOFT: '#6f695d', ON: '#2c54c6', OFF: '#060607', PANE: '#2f3438', LED: '#ff6a3d', DIAL: '#f7f4ee', DIALS: '#d9d2c4' };
function __jtC(v) { return Math.max(0, Math.min(1, v)); }
function __jtE(k) { const t = __jtC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {}, bits = String(p.bits || '10110010');
  U.dial = card(150, 96, (c, W, D, s) => { s = s || {}; const cx = W / 2, cy = D - 22, R = 58, a = Math.PI * (1 - (.12 + .76 * (s.v || 0)));
    c.strokeStyle = '#d6cfbf'; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, R, Math.PI, 0); c.stroke();
    c.strokeStyle = __jtK.LED; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, R, Math.PI, Math.PI + Math.PI * (.12 + .76 * (s.v || 0))); c.stroke();
    c.strokeStyle = __jtK.INK; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * (R - 12), cy - Math.sin(a) * (R - 12)); c.stroke(); c.fillStyle = __jtK.INK; c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fill();
    txt(c, 'SLOW', cx - R, cy + 14, 11, { font: 'cond', weight: 800, col: __jtK.SOFT, align: 'center', base: 'middle', track: .14 }); txt(c, 'FAST', cx + R, cy + 14, 11, { font: 'cond', weight: 800, col: __jtK.SOFT, align: 'center', base: 'middle', track: .14 });
  }, { t: 2, col: __jtK.DIAL, side: __jtK.DIALS, r: 6, ppu: 8, state: { v: 0 } });
  U.dial.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.dial);
  const pane = rbox(176, 4, 30, __jtK.PANE, { r: 5, bevel: .6 }); pane.position.set(200, 0, 0); g.add(pane); U.pane = pane;
  const cellG = __shared('kcell', () => rbox(14, 4, 14, '#060607', { r: 2, bevel: .6 }).geometry);
  U.cells = [...bits].map((b, j) => { const m = new THREE.Mesh(cellG, mat(b === '1' ? __jtK.ON : __jtK.OFF)); m.position.set(200 - 88 + 15.5 + 20.1 * j, 4, 0); m.visible = false; g.add(m); return m; });
  U.label = ink(200, 22, (c, W, D) => txt(c, 'MACHINE CODE', W / 2, D / 2 + 1, 13, { font: 'cond', weight: 800, col: __jtK.SOFT, align: 'center', base: 'middle', track: .2 }), { ppu: 8, state: 1 });
  U.label.position.set(200, .05, 32); U.label.material.depthWrite = false; U.label.material.transparent = true; g.add(U.label);
  g.userData = U; return g;
}
function update(g, p, ch) {
  const U = g.userData, on = __jtE(ch.on ?? 1), st = __jtC(ch.stamp ?? 0), sp = __jtC(ch.speed ?? 0);
  g.visible = on > .002; U.dial.scale.setScalar(Math.max(.001, on)); U.pane.visible = on > .5;
  reink(U.dial.userData.print, { v: Math.round(__jtE(sp) * 40) / 40 });
  U.cells.forEach((m, j) => { const k = __jtC(st * 9 - j); m.visible = k > .002; if (m.visible) { const e = __jtE(k), s = Math.max(.001, .15 + .85 * e); m.position.y = 4 + (1 - e) * 14; m.scale.set(s, s, s); } });
  U.label.material.opacity = Math.round(__jtC(st * 3) * 20) / 20;
}
