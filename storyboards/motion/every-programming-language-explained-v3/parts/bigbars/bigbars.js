// Two bars with big numerals (chapter 6, scene 27 "Android, Linux, and Windows now write their most sensitive new parts
// in Rust"): two blocks standing on the paper, 2019 in red and 2024 in green, their heights the share of Android's
// memory-safety bugs (76% → 24%), each numeral large on its bar's front; under them on the paper the line ANDROID
// MEMORY-SAFETY BUGS and the years; above that the logos of the three systems: Android, Linux, Windows.
// grow 0 → 1 the 2019 bar rises (to .5), then the 2024 bar rises to its height; logos 0 → 1 the logos come in.
const __bbK = { RED: '#c4323b', REDS: '#9b2730', GRN: '#2fa266', GRNS: '#23804f', INK: '#26282c', SOFT: '#6b6f74' };
const __bbW = 70, __bbU = 2.2, __bbGAP = 56;
function __bbC(v) { return Math.max(0, Math.min(1, v)); }
function __bbE(k) { const t = __bbC(k); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function build(p) {
  const g = new THREE.Group(), U = {};
  const a = Number(p.a ?? 76), b = Number(p.b ?? 24); U.v = [a, b];
  U.bars = [[a, __bbK.RED, __bbK.REDS], [b, __bbK.GRN, __bbK.GRNS]].map(([v, col, side], i) => {
    const o = new THREE.Group(); o.position.x = (i ? 1 : -1) * (__bbW + __bbGAP) / 2; g.add(o);
    const blk = rbox(__bbW, v * __bbU, __bbW, col, { r: 4, side }); o.add(blk);
    // the numeral on the bar's front face, near its top
    const n = ink(__bbW - 6, 40, (c, W, H, s) => txt(c, Math.round(s?.n ?? v) + '%', W / 2, H / 2 + 2, 30, { font: 'cond', weight: 800, col: '#fbf7ef', align: 'center', base: 'middle' }), { ppu: 10, lit: false, state: { n: v } });
    n.rotation.x = Math.PI / 2; n.position.set(0, v * __bbU - 24, __bbW / 2 + .4); n.material.depthWrite = false; o.add(n);
    return { o, n, h: v * __bbU };
  });
  U.print = ink(320, 100, (c, W, H, s) => {
    const xa = W / 2 - (__bbW + __bbGAP) / 2, xb = W / 2 + (__bbW + __bbGAP) / 2;
    txt(c, String(p.from ?? '2019'), xa, 16, 16, { font: 'cond', weight: 800, col: __bbK.INK, align: 'center', base: 'middle', track: .08 });
    txt(c, String(p.to ?? '2024'), xb, 16, 16, { font: 'cond', weight: 800, col: __bbK.INK, align: 'center', base: 'middle', track: .08 });
    txt(c, String(p.sub ?? 'ANDROID MEMORY-SAFETY BUGS'), W / 2, 44, 15, { font: 'cond', weight: 800, col: __bbK.INK, align: 'center', base: 'middle', track: .12 });
    const k = s?.logos ?? 0; if (k > .01) { c.save(); c.globalAlpha = k; logo(c, 'android-logo', W / 2 - 112, 62, 30, 30); logo(c, 'linux-logo', W / 2 - 52, 62, 30, 30); logo(c, 'windows-logo', W / 2 + 4, 66, 104, 22); c.restore(); }
  }, { ppu: 8, state: {} });
  U.print.position.set(0, .05, __bbW / 2 + 58); U.print.material.depthWrite = false; g.add(U.print);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  U.print.castShadow = false; U.bars.forEach(B => { B.n.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, k = __bbC(ch.grow ?? 1), on = __bbC(ch.on ?? 1);
  g.visible = on > .002 && k > .002;
  const s = [__bbE(k / .5), __bbE((k - .5) / .5)];
  U.bars.forEach((B, i) => { B.o.visible = s[i] > .002; B.o.scale.set(1, Math.max(.001, s[i]), 1); B.n.visible = s[i] > .6; reink(B.n, { n: Math.round(U.v[i]) }); });
  reink(U.print, { logos: Math.round(__bbC(ch.logos ?? 1) * 20) / 20 });
}
