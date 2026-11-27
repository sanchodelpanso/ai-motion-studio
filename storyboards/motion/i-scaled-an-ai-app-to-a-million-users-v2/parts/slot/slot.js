// A place to come (the creator's comment 24, 2026-11-27: "1, 2, 3 placeholders as dashed boxes on paper, cause until all 3
// are filled 2 and 3 take visual attention"): a dashed rounded outline printed on the paper the size of the piece that
// will stand there, its number pale inside. p.w, p.d its size (mm), p.r its corners, p.n its number. in (0 → 1) the
// dashes draw round and the number fades in; fill (0 → 1) it fades away as the piece arrives.
function build(p) {
  const w = Number(p.w) || 150, d = Number(p.d) || 150, r = Math.min(Number(p.r) || 18, w / 2, d / 2), n = String(p.n ?? ''), m = 6;
  const loop = rrectPts(w, d, r, 8).map(([x, z]) => [x + w / 2 + m, z + d / 2 + m]);
  const lens = [0]; for (let i = 1; i <= loop.length; i++) { const a = loop[i - 1], b = loop[i % loop.length]; lens.push(lens[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const o = new THREE.Group();
  const print = decal(w + 2 * m, d + 2 * m, (c, W, H, st) => {
    const upto = lens.at(-1) * st.in;
    c.strokeStyle = P.inkFaint; c.lineWidth = 2.6; c.setLineDash([10, 8]); c.lineCap = 'round';
    c.beginPath(); c.moveTo(loop[0][0], loop[0][1]);
    for (let i = 1; i <= loop.length; i++) { const b = loop[i % loop.length]; if (lens[i] <= upto) c.lineTo(b[0], b[1]); else { const a = loop[i - 1], u = (upto - lens[i - 1]) / Math.max(1e-6, lens[i] - lens[i - 1]); if (u > 0) c.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); break; } }
    c.stroke(); c.setLineDash([]);
    if (n && st.in > .3) { c.globalAlpha = Math.min(1, (st.in - .3) / .5) * .9; write(c, n, W / 2, H / 2, Math.min(w, d) * .26, { align: 'center', col: P.inkFaint, face: 'strong' }); c.globalAlpha = 1; }
  }, { ppu: 8, state: { in: 1 } });
  print.name = 'slot'; o.add(print); o.userData.k = { print }; return o;
}
function update(o, p, ch) {
  const k = o.userData.k, inn = clamp01(ch.in ?? 1), fl = clamp01(ch.fill ?? 0);
  redecal(k.print, { in: Math.round(inn * 60) / 60 }); fadeTo(k.print, Math.max(.001, 1 - fl)); k.print.visible = inn > .01 && fl < .99;
}
