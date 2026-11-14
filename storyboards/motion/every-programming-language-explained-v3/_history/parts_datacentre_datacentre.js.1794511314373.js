// ref: img-mwdcdwdc-9406 x 40–95, y 30–78
// The data centre, far away: blueprint line work printed straight on the graph paper (never an object: no card, no
// fill, no lift, no shadow), as the reference draws its side views. DATA CENTRE in small capitals above a thin rule
// with dimension-style end ticks; under it a row of rack cabinets in outline, each a column of units (a thin line
// per unit, a handle, a status dot on every third) on two small feet; the antenna's dotted line arrives at its left
// edge. lit 0 → 1: one rack's status light wakes orange (where the like is), the rest stay ink.
function build(p) {
  const w = Number(p.w) || 120, d = Number(p.d) || 80, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.lineCap = 'butt';
    txt(c, 'DATA CENTRE', cw / 2, 11, 8, { font: 'cond', weight: 700, col: P.ink, track: .12, align: 'center' });
    // the rule under the title, ticked at both ends like a dimension line
    c.strokeStyle = P.ink; c.lineWidth = .5;
    c.beginPath(); c.moveTo(2, 15.5); c.lineTo(cw - 2, 15.5); c.stroke();
    c.lineWidth = .7;
    c.beginPath(); c.moveTo(2, 12.5); c.lineTo(2, 18.5); c.moveTo(cw - 2, 12.5); c.lineTo(cw - 2, 18.5); c.stroke();
    // the racks
    const n = 6, gap = 3, top = 23, rh = cd - top - 4, rw = (cw - 8 - (n - 1) * gap) / n, units = 9, uh = (rh - 4) / units;
    for (let i = 0; i < n; i++) {
      const x = 4 + i * (rw + gap);
      c.strokeStyle = P.ink; c.lineWidth = .7; rr(c, x, top, rw, rh, .8); c.stroke();
      c.lineWidth = .5;
      c.beginPath(); c.moveTo(x + 1.5, top + rh); c.lineTo(x + 1.5, top + rh + 1.6); c.moveTo(x + rw - 1.5, top + rh); c.lineTo(x + rw - 1.5, top + rh + 1.6); c.stroke();
      for (let k = 0; k < units; k++) {
        const y = top + 2 + k * uh;
        c.strokeStyle = P.ink; c.lineWidth = .35;
        c.beginPath(); c.moveTo(x + 2, y + uh); c.lineTo(x + rw - 2, y + uh); c.stroke();
        c.beginPath(); c.moveTo(x + 3, y + uh * .5); c.lineTo(x + rw * .55, y + uh * .5); c.stroke();
        if (k % 3 === 1) {
          const on = s.lit && i === 1 && k === 4;
          c.fillStyle = on ? P.signal : P.ink; c.beginPath(); c.arc(x + rw - 3.2, y + uh * .5, on ? 1 : .55, 0, Math.PI * 2); c.fill();
        }
      }
    }
  };
  const m = ink(w, d, draw, { ppu: 16, state: { lit: false } }); m.position.y = .04; g.add(m);
  g.userData = { m };
  return g;
}
function update(g, p, ch) { reink(g.userData.m, { lit: (ch.lit ?? 0) > .5 }); }
