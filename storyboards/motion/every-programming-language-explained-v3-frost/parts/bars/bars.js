// Two bars with large numerals, a before and an after (76% → 24%), and one small line under them; grow 0 → 1: the
// second bar falls to its value. a, b: the values; from, to: their labels; sub: the line; tone of the second: right.
function build(p) {
  const a = Number(p.a ?? 76), b = Number(p.b ?? 24), W = 140, D = 120, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    const base = cd - 22, H = 70, bb = a + (b - a) * s.grow;
    c.fillStyle = P.wrong; c.fillRect(18, base - H * a / 100, 40, H * a / 100);
    c.fillStyle = s.grow > .95 ? P.right : P.inkSoft; c.fillRect(80, base - H * bb / 100, 40, H * bb / 100);
    txt(c, a + '%', 38, base - H * a / 100 - 4, 15, { font: 'sans', weight: 800, col: P.wrong, align: 'center' });
    txt(c, Math.round(bb) + '%', 100, base - H * bb / 100 - 4, 15, { font: 'sans', weight: 800, col: s.grow > .95 ? P.right : P.ink, align: 'center' });
    txt(c, String(p.from ?? '2019'), 38, base + 9, 6.4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center' }); txt(c, String(p.to ?? '2024'), 100, base + 9, 6.4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center' });
    txt(c, String(p.sub ?? 'ANDROID MEMORY-SAFETY BUGS'), cw / 2, cd - 4, 6, { font: 'cond', weight: 800, col: P.ink, align: 'center', max: cw - 8 });
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { grow: Math.round(Math.max(0, Math.min(1, ch.grow ?? 1)) * 30) / 30 }); }
