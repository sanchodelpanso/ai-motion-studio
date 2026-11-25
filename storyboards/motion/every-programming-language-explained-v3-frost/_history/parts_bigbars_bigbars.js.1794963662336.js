// Two bars with big numerals (chapter 6, scene 27 "Android, Linux, and Windows now write their most sensitive new parts
// in Rust"): two blocks standing on the paper, 2019 in red and 2024 in green, their heights the share of Android's
// vulnerabilities that are memory-safety bugs (76% → 24%), each numeral large on its bar's front; under them the years and
// MEMORY-SAFETY SHARE OF / ANDROID VULNERABILITIES beside the Android logo; apart below, a row of tags (Android, Linux,
// Windows: the systems writing new parts in Rust). grow 0 → 1 the 2019 bar rises (to .5), then the 2024 bar; logos 0 → 3
// the tags come in one by one; on 1 → 0 the bars go.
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
  // under the bars: the years, then what they measure beside the Android logo (two lines); apart below, the systems
  // that write new parts in Rust, each a tag (logo + name in a thin rounded box) coming in on its name
  const sub = String(p.sub ?? 'MEMORY-SAFETY SHARE OF\nANDROID VULNERABILITIES').split('\n'), sys = Array.isArray(p.systems) && p.systems.length ? p.systems : [['android-logo', 'ANDROID'], ['linux-logo', 'LINUX'], ['windows-logo', '']];
  U.print = ink(460, 128, (c, W, H, s) => {
    const xa = W / 2 - (__bbW + __bbGAP) / 2, xb = W / 2 + (__bbW + __bbGAP) / 2;
    txt(c, String(p.from ?? '2019'), xa, 16, 16, { font: 'cond', weight: 800, col: __bbK.INK, align: 'center', base: 'middle', track: .08 });
    txt(c, String(p.to ?? '2024'), xb, 16, 16, { font: 'cond', weight: 800, col: __bbK.INK, align: 'center', base: 'middle', track: .08 });
    c.font = '800 15px "Roboto Condensed"'; const tw = Math.max(...sub.map(t => t.length)) * 8.4, lx = W / 2 - (tw + 38) / 2;
    logo(c, 'android-logo', lx, 38, 28, 28);
    sub.forEach((t, i) => txt(c, t, lx + 38, 44 + i * 18 - (sub.length - 1) * 0, 15, { font: 'cond', weight: 800, col: __bbK.INK, base: 'middle', track: .1 }));
    const k = s?.logos ?? 0, tags = sys.map(([lg, nm]) => ({ lg, nm, w: nm ? 46 + nm.length * 10.5 : 112 })), gap = 14, tot = tags.reduce((a, t) => a + t.w, 0) + gap * (tags.length - 1);
    let x = W / 2 - tot / 2 - 40; const y = 86;
    tags.forEach((t, i) => { const a = __bbC(k - i); if (a > .01) { c.save(); c.globalAlpha = a; c.fillStyle = '#f7f3ea'; c.strokeStyle = __bbK.INK; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x, y, t.w, 36, 7); c.fill(); c.stroke();
        if (t.nm) { logo(c, t.lg, x + 8, y + 5, 26, 26); txt(c, t.nm, x + 40, y + 19, 15, { font: 'cond', weight: 800, col: __bbK.INK, base: 'middle', track: .1 }); } else logo(c, t.lg, x + 6, y + 7, t.w - 12, 22);
        c.restore(); }
      x += t.w + gap; });
  }, { ppu: 8, state: {} });
  U.print.position.set(0, .05, __bbW / 2 + 8 + 64); U.print.material.depthWrite = false; g.add(U.print);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  U.print.castShadow = false; U.bars.forEach(B => { B.n.castShadow = false; });
  g.userData = U;
  return g;
}
function update(g, p, ch) {
  const U = g.userData, k = __bbC(ch.grow ?? 1), on = __bbC(ch.on ?? 1);
  const lg = __bbC((ch.logos ?? 3) / 3);
  g.visible = on > .002 && (k > .002 || lg > .002);
  const s = [__bbE(k / .5), __bbE((k - .5) / .5)];
  U.bars.forEach((B, i) => { B.o.visible = s[i] > .002; B.o.scale.set(1, Math.max(.001, s[i]), 1); B.n.visible = s[i] > .6; reink(B.n, { n: Math.round(U.v[i]) }); });
  reink(U.print, { logos: Math.round(Math.max(0, Math.min(3, ch.logos ?? 3)) * 20) / 20 });
}
