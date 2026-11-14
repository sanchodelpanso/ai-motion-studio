// The counter plate: a small raised plate by the core that says which row of memory the processor fetches next, ROW
// and the number large. row: the number (it ticks; the plate flashes orange as it does when tick is over 0.5).
function build(p) {
  const g = new THREE.Group(), w = Number(p.w) || 40, d = Number(p.d) || 22;
  const body = card(w, d, (c, cw, cd, s) => {
    c.fillStyle = s.hot ? P.signalSoft : P.card; rr(c, 0, 0, cw, cd, 2); c.fill();
    c.strokeStyle = s.hot ? P.signal : P.ink; c.lineWidth = .7; rr(c, .4, .4, cw - .8, cd - .8, 2); c.stroke();
    txt(c, String(p.label || 'ROW'), 3, 7, 5, { font: 'cond', weight: 800, col: P.inkSoft, track: .08 });
    txt(c, String(s.row), cw - 3, cd - 3, 13, { font: 'sans', weight: 800, col: s.hot ? P.signal : P.ink, align: 'right' });
  }, { ppu: 22, state: { row: 40, hot: false }, t: 1.6 });
  g.add(body); g.userData = { print: body.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { row: Math.round(ch.row ?? 40), hot: (ch.tick ?? 0) > .5 }); }
