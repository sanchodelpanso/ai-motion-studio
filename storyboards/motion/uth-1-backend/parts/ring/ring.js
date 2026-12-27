// A countdown ring in flush floor ink (p.r its radius, p.col), words in its middle (p.text, lines split by "|").
// run (0 → 1) the ring is drawn round; glow lights it (it then shows in the dark).
function build(p) {
  const R = Number(p.r) || 70, px = Number(p.px) || 16, col = P[p.col] || p.col || P.teal, lines = String(p.text ?? '').split('|').filter(Boolean), S = R * 2 + R * .3, g = new THREE.Group(); g.name = 'ring';
  const m = (p.stand ? standInk : floorInk)(S, S, (c, W, H, st) => {
    const run = st ? st.r : 0, lit = st && st.g; c.lineWidth = R * .085; c.lineCap = 'butt'; c.strokeStyle = lit ? '#3a444c' : P.gridMajor; c.beginPath(); c.arc(W / 2, H / 2, R, 0, 6.2832); c.stroke();
    if (run > .002) { c.strokeStyle = lit ? P.tealGlow : col; c.beginPath(); c.arc(W / 2, H / 2, R, -Math.PI / 2, -Math.PI / 2 + 6.2832 * run); c.stroke(); }
    lines.forEach((t, i) => write(c, t, W / 2, H / 2 + (i - (lines.length - 1) / 2) * px * 1.7, i ? px * .68 : px, { align: 'center', col: lit ? '#DFF7F3' : i ? P.inkSoft : P.ink }));
  }, { state: { r: 0, g: 0 }, ppu: 6 });
  g.add(m); g.userData.m = m; return g;
}
function update(g, p, ch) { const m = g.userData.m, gl = clamp01(ch.glow); redecal(m, { r: Math.round(clamp01(ch.run) * 120) / 120, g: gl > .3 ? 1 : 0 }); m.userData.dim = gl > .3 ? 0 : 1; if (gl > .3) m.material.color.setScalar(1 + gl * .5); }
