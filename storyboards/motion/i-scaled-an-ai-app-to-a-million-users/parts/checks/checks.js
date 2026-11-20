// A short checklist written in ink on the desk paper: lines, each with a box that ticks. params.lines, params.px
// (mm, letter size), params.w, params.d (mm). Channels n (lines written, 0 → count), t (boxes ticked, 0 → count).
function build(p) {
  const lines = Array.isArray(p.lines) ? p.lines.map(String) : [], px = Number(p.px) || 30, W = Number(p.w) || 360, D = Number(p.d) || lines.length * px * 1.7 + 20;
  const print = DS.print(W, D, (c, w, h, s) => {
    c.clearRect(0, 0, w, h); const n = s?.n ?? 0, t = s?.t ?? 0, step = (h - 20) / Math.max(1, lines.length);
    lines.forEach((ln, i) => {
      const a = DS.clamp01(n - i); if (a <= 0) return;
      const y = 10 + step * (i + .5), bx = 8, bs = px * .9;
      c.save(); c.strokeStyle = 'rgba(42,38,34,.85)'; c.lineWidth = 2.2; c.strokeRect(bx, y - bs / 2, bs, bs);
      const k = Math.round(a * ln.length); DS.text(c, ln.slice(0, k), bx + bs + 14, y, px, { font: 'pen', col: '#2a2622', base: 'middle' });   // (style-rules.md §0: the pen hand, never Caveat)
      const tk = DS.clamp01(t - i); if (tk > 0) COL.reveal(c, [[[bx + bs * .15, y], [bx + bs * .42, y + bs * .32], [bx + bs * 1.05, y - bs * .55]]], tk, (cc, q) => COL.inkStroke(cc, q, { w: 4.5, col: '#4f6b44' }));
      c.restore();
    });
  }, { ppu: 4, y: 0, lit: false, state: { n: -1, t: 0 } });
  print.renderOrder = 2;
  // (style-rules.md §3) standing, facing the camera, its bottom edge on the paper
  const st = (p.stand ?? 52) * Math.PI / 180, pv = new THREE.Group(); pv.add(print); print.position.y = 0; pv.rotation.x = st; pv.position.y = Math.sin(st) * D / 2 + .3;
  const o = new THREE.Group(); o.add(DS.named(pv, 'checks')); o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { n: Math.round((ch.n ?? 0) * 20) / 20, t: Math.round((ch.t ?? 0) * 20) / 20 }); }
