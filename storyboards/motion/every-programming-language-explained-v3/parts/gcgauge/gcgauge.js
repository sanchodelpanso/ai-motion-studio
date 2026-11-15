// The managed price in memory (chapter 5, scene 22 "The price is time, and extra memory"): a two-bar gauge standing on
// the paper beside the memory, built as blocks like the memory's own: PROGRAM, a sage block (the colour of the memory's
// PROGRAM rows), and PROGRAM + RUNTIME, the same sage block with a block of the runtime's black PCB on top, about twice
// as tall. Their names lie on the paper in front of them, MEMORY USED under the names.
// grow 0 → 1 both sage blocks rise together, then the runtime's block rises on the second (never popping in).
const __ggK = { SAGE: '#efe9dc', SAGES: '#d6cdb8', RUN: '#2a2d32', RUNS: '#1d2024', INK: '#26282c', SOFT: '#6b6f74' };
const __ggW = 54, __ggH = 78, __ggGAP = 46;
function __ggC(v) { return Math.max(0, Math.min(1, v)); }
function __ggE(k) { const t = __ggC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function __ggPrint(c, W, H) {
  const xa = W / 2 - (__ggW + __ggGAP) / 2, xb = W / 2 + (__ggW + __ggGAP) / 2, y = 22;
  txt(c, 'PROGRAM', xa, y, 15, { font: 'cond', weight: 800, col: __ggK.INK, align: 'center', base: 'middle', track: .1 });
  txt(c, 'PROGRAM', xb, y, 15, { font: 'cond', weight: 800, col: __ggK.INK, align: 'center', base: 'middle', track: .1 });
  txt(c, '+ RUNTIME', xb, y + 19, 15, { font: 'cond', weight: 800, col: __ggK.INK, align: 'center', base: 'middle', track: .1 });
  txt(c, 'MEMORY USED', W / 2, y + 44, 12, { font: 'cond', weight: 800, col: __ggK.SOFT, align: 'center', base: 'middle', track: .22 });
}
function build(p) {
  const g = new THREE.Group(), U = {};
  const xa = -(__ggW + __ggGAP) / 2, xb = (__ggW + __ggGAP) / 2;
  const block = (x, col, side) => { const o = new THREE.Group(); o.position.x = x; const b = rbox(__ggW, __ggH, __ggW, col, { r: 4, side }); o.add(b); g.add(o); return o; };
  U.a = block(xa, __ggK.SAGE, __ggK.SAGES); U.b = block(xb, __ggK.SAGE, __ggK.SAGES); U.r = block(xb, __ggK.RUN, __ggK.RUNS);
  // the names on the paper in front of the bars; MEMORY on the paper behind them
  U.print = ink(240, 76, __ggPrint, { ppu: 8, state: 1 }); U.print.position.set(0, .05, __ggW / 2 + 44); U.print.material.depthWrite = false; g.add(U.print);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  U.print.castShadow = false;
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, k = __ggC(ch.grow ?? 1), on = __ggC(ch.on ?? 1);
  g.visible = on > .002 && k > .002;
  const s1 = __ggE(k / .55), s2 = __ggE((k - .5) / .5);
  const put = (o, s, y0) => { o.visible = s > .002; o.scale.set(1, Math.max(.001, s), 1); o.position.y = y0; };
  put(U.a, s1, 0); put(U.b, s1, 0); put(U.r, s2, __ggH * s1 + .4);
  U.print.material.opacity = on * __ggC(k * 3); U.print.material.transparent = true;
}
