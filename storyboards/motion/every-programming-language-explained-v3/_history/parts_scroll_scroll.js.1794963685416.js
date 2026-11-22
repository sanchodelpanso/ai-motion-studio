// A listing that grows: lines of assembly pouring down a long paper strip and shrinking as they go until they are grey
// texture, as a real program's millions of steps would. lines: a few real lines it repeats in variations; grow 0 → 1.
function build(p) {
  const lines = (Array.isArray(p.lines) && p.lines.length ? p.lines : ['LDR w1, [x0]', 'ADD w1, w1, #1', 'STR w1, [x0]', 'CMP w1, #99', 'B.NE loop', 'MOV x2, x1', 'BL draw']).map(String);
  const W = 70, L = 420, g = new THREE.Group();
  const m = ink(W, L, (c, cw, cd, s) => {
    c.fillStyle = '#fdfcf8'; c.fillRect(0, 0, cw, cd);
    let y = 6, size = 6, i = 0;
    while (y < cd * s.grow && size > .5) {
      const l = lines[i % lines.length];
      c.globalAlpha = Math.min(1, size / 3); txt(c, l, 4, y + size, size, { font: 'mono', weight: 500, col: size > 2 ? P.ink : P.inkSoft, max: cw - 8 }); c.globalAlpha = 1;
      y += size * 1.45; i++; if (i > 6) size *= .965;
    }
  }, { ppu: 8, state: { grow: 0 } });
  m.position.z = L / 2; g.add(m); g.userData = { m };
  return g;
}
function update(g, p, ch) { const k = Math.round(Math.max(0, Math.min(1, ch.grow ?? 1)) * 40) / 40; g.visible = k > 0; reink(g.userData.m, { grow: k }); }
