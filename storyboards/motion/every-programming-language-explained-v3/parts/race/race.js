// Two lanes printed on the paper, each counting to a million: C's bar across at once, Python's creeping. run 0 → 1:
// the race (C finishes at once, Python reaches 2%); ride 0 → 1: Python's bar rides on top of C's and they finish almost
// together (the steering wheel).
function build(p) {
  const W = 190, D = 62, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    txt(c, 'COUNT TO 1,000,000', 6, 10, 6, { font: 'cond', weight: 800, col: P.inkSoft, track: .08 });
    const x0 = 34, L = cw - x0 - 8, lane = (y, k, col) => { c.fillStyle = '#e8e3d8'; c.fillRect(x0, y, L, 11); c.fillStyle = col; c.fillRect(x0, y, L * k, 11); };
    logo(c, 'c-logo-2', 6, 17, 22, 16); lane(19, Math.min(1, s.run * 8), P.ink);
    logo(c, 'python-logo', 6, 38, 22, 16);
    const py = s.ride > 0 ? .02 + (.96 - .02) * s.ride : .02 * s.run;
    if (s.ride > 0) { c.fillStyle = P.ink; c.fillRect(x0, 42, L * Math.min(1, s.ride * 1.02), 4); }
    lane(40 + (s.ride > 0 ? 6 : 0), py, P.signal);
    const inside = py > .8;
    txt(c, Math.round(py * 100) + '%', inside ? x0 + L * py - 2 : x0 + L * py + 3, 49 + (s.ride > 0 ? 6 : 0), 6, { font: 'sans', weight: 800, col: inside ? '#ffffff' : P.signal, align: inside ? 'right' : 'left' });
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { run: Math.round(Math.max(0, Math.min(1, ch.run ?? 1)) * 40) / 40, ride: Math.round(Math.max(0, Math.min(1, ch.ride ?? 0)) * 40) / 40 }); }
