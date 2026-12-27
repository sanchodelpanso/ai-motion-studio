// A stamp pressed onto the floor in flush ink: a word in a ruled box (p.text; p.col a palette name, teal). in (0 → 1)
// it lands: larger and faint, then pressed to size. glow (0 → 1) it lights (and stays lit in the dark).
function build(p) {
  const s = String(p.text ?? 'COMMIT'), px = Number(p.px) || 26, col = P[p.col] || p.col || P.teal, w = textW(s, px, { face: 'code' }) + px * 1.5, d = px * 1.9;
  const g = new THREE.Group(); g.name = 'stamp';
  const m = floorInk(w + 8, d + 8, (c, W, H) => { c.strokeStyle = col; c.lineWidth = px * .1; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, px * .22); c.stroke(); write(c, s, W / 2, H / 2 + px * .03, px, { col, align: 'center', face: 'code' }); });
  g.add(m); g.userData.k = { m }; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, i = clamp01(ch.in), e = snap(i), gl = clamp01(ch.glow);
  k.m.visible = i > .01; k.m.scale.setScalar(1.5 - .5 * e); k.m.material.opacity = Math.min(1, i * 2.5);
  k.m.userData.dim = gl > .01 ? 0 : 1; if (gl > .01) k.m.material.color.setScalar(1 + gl * 1.5);
}
