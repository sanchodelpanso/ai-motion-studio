// A meter in flush floor ink: its label over a ruled track (p.text, "#" the value; p.w the track's length). value its
// reading in percent: crimson at 80 and over (a fault), teal at 30 and under (healthy), grey between.
function build(p) {
  const w = Number(p.w) || 220, px = Number(p.px) || 20, label = String(p.text ?? 'CPU #%'), g = new THREE.Group(); g.name = 'gauge';
  const m = (p.stand ? standInk : floorInk)(w + 20, px * 3.5, (c, W, H, st) => {
    const v = st ? st.v : 0, col = v >= 80 ? P.crimson : v <= 30 ? P.teal : P.inkSoft;
    write(c, label.replace('#', String(Math.round(v))), 10, px * .95, px, { col, align: 'left' });
    c.fillStyle = P.gridMinor; c.fillRect(10, px * 2.15, w, px * .62); c.fillStyle = col; c.fillRect(10, px * 2.15, w * Math.min(100, v) / 100, px * .62);
    c.strokeStyle = P.inkFaint; c.lineWidth = 1; c.strokeRect(10, px * 2.15, w, px * .62);
  }, { state: { v: 0 }, ppu: 8 });
  m.position.x = w / 2; g.add(m); g.userData.m = m; return g;
}
function update(g, p, ch) { redecal(g.userData.m, { v: Math.round(ch.value) }); }
