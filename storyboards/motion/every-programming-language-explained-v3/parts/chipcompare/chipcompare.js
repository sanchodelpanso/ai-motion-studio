// Two chip families side by side, a comparison table in the infographic manner (the second processor stays a
// drawing): two columns under two real logos, each with its caption (YOUR PHONE, MOST SERVERS), the same word above
// both, and under it each family's eight cells for it, which do not match. slide 0 → 1: the phone's rows slide across
// into the second column; noise over 0.5: they read as noise there, the column framed red; ok over 0.5: each column's own cells green and 42 under
// both (both chips ran the same idea, each in its own patterns).
function build(p) {
  const L = Array.isArray(p.left) && p.left.length === 3 ? p.left : ['arm-logo', 'YOUR PHONE', '10001011'], R = Array.isArray(p.right) && p.right.length === 3 ? p.right : ['intel-logo', 'MOST SERVERS', '01001000'], word = String(p.word || 'ADD');
  const W = 150, D = 86, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    c.fillStyle = '#e3ded2'; c.fillRect(cw / 2 - .3, 6, .6, cd - 12);
    txt(c, word, cw / 2, 12, 8, { font: 'mono', weight: 500, col: P.ink, align: 'center' });
    [[L, 0], [R, cw / 2]].forEach(([[lg, cap, bits], x0], col) => {
      logo(c, lg, x0 + 10, 17, cw / 2 - 20, 18);
      txt(c, cap, x0 + cw / 4, 44, 5.4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center', track: .08 });
      for (let k = 0; k < 8; k++) { c.fillStyle = bits[k] === '1' ? P.ink : '#dcd9d1'; rr(c, x0 + cw / 4 - 30 + k * 7.6, 52, 6, 6, .8); c.fill(); }
    });
    if (s.ok) { [[L, 0], [R, cw / 2]].forEach(([[, , ], x0], col) => { const bits = col ? R[2] : L[2]; for (let k = 0; k < 8; k++) { c.fillStyle = bits[k] === '1' ? P.right : '#dcd9d1'; rr(c, x0 + cw / 4 - 30 + k * 7.6, 52, 6, 6, .8); c.fill(); } txt(c, '42', x0 + cw / 4, 78, 9, { font: 'sans', weight: 800, col: P.right, align: 'center' }); }); }
    if (s.slide > 0 && !s.ok) {
      const x = cw / 4 + s.slide * cw / 2, bits = L[2];
      for (let k = 0; k < 8; k++) { c.fillStyle = bits[k] === '1' ? (s.noise ? P.wrong : P.signal) : '#ece7dc'; rr(c, x - 30 + k * 7.6, 66, 6, 6, .8); c.fill(); }
      if (s.noise) { c.strokeStyle = P.wrong; c.lineWidth = 1; rr(c, cw / 2 + 4, 48, cw / 2 - 8, 26, 2); c.stroke(); txt(c, 'NOISE', cw * .75, 82, 5.4, { font: 'cond', weight: 800, col: P.wrong, align: 'center', track: .1 }); }
    }
  };
  const m = card(W, D, draw, { ppu: 16, state: {} }); g.add(m);
  g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { slide: Math.round(Math.max(0, Math.min(1, ch.slide ?? 0)) * 30) / 30, noise: (ch.noise ?? 0) > .5, ok: (ch.ok ?? 0) > .5 }); }
