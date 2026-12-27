// The code card (sorting video): a small cream card standing beside the row, an algorithm's Python in the mono face,
// the line being run washed in the hero colour (DS.codeDraw). Facing the viewer.
//   params: lines (the code, '\n' between lines), size (the code's size)
//   in 0…1 the card shows (it slides up a little as it comes)   line −1…n the line lit (−1 none; fractions fade
//   between two lines is not done: the nearest whole line)   lit 0…1 how strongly
const __cc = (v) => Math.max(0, Math.min(1, v));
function codeLines(p) { return String(p.lines || 'pass').split('\n'); }
function codeSize(p) { const s = p.size || 15, L = codeLines(p), w = Math.max(...L.map(l => DS.textEmWidth(l, s, { face: 'code' }))), top = p.title ? s * 2.4 : 0; return { s, L, top, w: w + s * 3.2, h: L.length * s * 2 + s * 2.6 + top }; }
function build(p, x) {
  const g = new THREE.Group(), z = codeSize(p);
  const card = DS.printFront(z.w, z.h, (c, w, h, st) => {
    c.save(); c.translate(w / 2, h / 2); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 6, h - 6, 10, 41, 0.6); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 1.8; c.stroke(); c.restore();
    const lit = st && st.lit > 0.01 && st.line >= 0;
    if (p.title) DS.captionDraw(c, String(p.title), z.s * 1.6, z.s * 1.9, { size: z.s * 0.8, spacing: 3, align: 'left' });
    // the lit line: a pale hero wash under it (solid orange stays on the row's columns)
    if (lit) { c.save(); c.globalAlpha *= 0.9; DS.codeDraw(c, [''], z.s * 1.6, z.top + z.s * 2.3 + z.s * 2 * st.line, { size: z.s, mark: 0, w: w - z.s * 2.4 }); c.restore(); }
    DS.codeDraw(c, z.L, z.s * 1.6, z.top + z.s * 2.3, { size: z.s, mark: -1 });
  }, { ppu: 5, state: { line: -1, lit: 0 } });
  card.userData.face = 'camera'; card.position.y = z.h / 2;
  g.add(card); g.userData.c = { card, h: z.h, n: z.L.length };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.c, a = __cc(ch.in ?? 1), e = 1 - Math.pow(1 - a, 3);
  C.card.visible = a > 0.01; C.card.material.opacity = a; C.card.position.y = C.h / 2 - 14 * (1 - e);
  const line = Math.round(ch.line ?? -1), lit = __cc(ch.lit ?? 1);
  DS.reprint(C.card, { line: line >= 0 && line < C.n ? line : -1, lit: lit > 0.5 ? 1 : 0 });
}
