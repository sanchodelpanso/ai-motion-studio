// Flush floor ink (the drafting sheet's own marks): a line of type lying along +x, or a small drafting mark (a ruler,
// a plot line, a histogram). Unlit, 1 mm above the grid, no shadow. p.stand: it stands instead (a label in the air or a
// print on a thing's face), centred on the node's height, facing +z (turn the node to face the viewer). in types it on (a mark draws on); value fills "#".
function build(p) {
  const kind = String(p.kind || 'text'), px = Number(p.px) || 22, col = P[p.col] || p.col || P.ink, face = p.face || 'code', s = String(p.text ?? '');
  const g = new THREE.Group(); g.name = 'ink';
  const widest = s.replace('#', '000,000'), tw = kind === 'text' ? textW(widest, px, { face }) : 0;
  const w = kind === 'text' ? Math.max(px, tw + px * 1.2) : Number(p.w) || 160, d = kind === 'text' ? px * 2 : kind === 'ticks' ? px * 1.2 : px * 2.4;
  const r = rng((Number(p.seed) || 1) * 977), walk = Array.from({ length: 48 }, () => r());
  const draw = (c, W, H, st) => {
    const k = st ? st.k : 1;
    if (kind === 'text') {
      const full = s.replace('#', Math.round(st ? st.v : 0).toLocaleString('en-US')), n = Math.round(full.length * k), shown = full.slice(0, n);
      const x0 = p.align === 'left' ? px * .6 : p.align === 'right' ? W - px * .6 - textW(full, px, { face }) : (W - textW(full, px, { face })) / 2;
      write(c, shown, x0, H / 2, px, { face, col, align: 'left' });
      if (st && st.s > .01) { c.strokeStyle = col; c.lineWidth = px * .09; c.beginPath(); c.moveTo(x0 - px * .2, H / 2); c.lineTo(x0 - px * .2 + (textW(full, px, { face }) + px * .4) * st.s, H / 2); c.stroke(); }
      return;
    }
    c.save(); c.beginPath(); c.rect(0, 0, W * k, H); c.clip(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(.7, px * .05);
    if (kind === 'ticks') { c.beginPath(); c.moveTo(1, H - 1); c.lineTo(W - 1, H - 1); for (let i = 0, n = Math.round(W / (px * .28)); i <= n; i++) { const x = 1 + (W - 2) * i / n; c.moveTo(x, H - 1); c.lineTo(x, H - 1 - (i % 5 ? px * .32 : px * .7)); } c.stroke(); }
    else if (kind === 'spark') { c.beginPath(); let y = H * .6; for (let i = 0; i < 48; i++) { const x = 1 + (W - 2) * i / 47; y = Math.max(H * .12, Math.min(H * .9, y + (walk[i] - .52) * H * .34)); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.globalAlpha = .5; c.beginPath(); c.moveTo(1, H - 1); c.lineTo(W - 1, H - 1); c.stroke(); }
    else { const n = Math.max(6, Math.round(W / (px * .34))), bw = (W - 2) / n; for (let i = 0; i < n; i++) { const h = H * (.15 + .8 * walk[i % 48] * (.4 + .6 * Math.sin(i / n * Math.PI))); c.fillRect(1 + i * bw + bw * .18, H - 1 - h, bw * .64, h); } }
    c.restore();
  };
  const m = (p.stand ? standInk : floorInk)(w, d, draw, { state: { k: 1, v: 0, s: 0 }, ppu: Math.min(12, 260 / px) }); if (p.stand) m.position.y = -d / 2;
  m.position.x = kind !== 'text' ? w / 2 : p.align === 'left' ? w / 2 - px * .6 : p.align === 'right' ? -w / 2 + px * .6 : 0;
  g.add(m); g.userData.k = { m, len: s.length };
  return g;
}
function update(g, p, ch) {
  const k = g.userData.k, n = Math.max(1, k.len + 7);
  redecal(k.m, { k: p.kind && p.kind !== 'text' ? Math.round(clamp01(ch.in) * 60) / 60 : Math.round(clamp01(ch.in) * n) / n, v: Math.round(ch.value), s: Math.round(clamp01(ch.strike) * 40) / 40 });
  const gl = clamp01(ch.glow); k.m.userData.dim = gl > .01 ? 0 : 1; if (gl > .01) k.m.material.color.setScalar(1 + gl * 1.4);
}
