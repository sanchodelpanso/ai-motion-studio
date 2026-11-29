// Over the Dow's pile, in the pile's own coordinates (key the node like the histogram): THE DOW · 1977–87, σ = 0.92% A DAY, ≈ 14.6% A YEAR.
function draw(c, p, ch, x) {
  const cob = P.cobalt, ink = P.ink;
  caps(c, 'The Dow · 1977–87', 800, 110, { size: 34, col: ink, align: 'center', track: 3, w: 700, a: eout(clamp(ch.title || 0)) });
  num(c, 'σ = 0.92% a day', 800, 172, { size: 44, col: cob, align: 'center', w: 600, a: eout(clamp(ch.day || 0)) });
  num(c, '≈ 14.6% a year', 800, 228, { size: 40, col: cob, align: 'center', w: 500, a: eout(clamp(ch.year || 0)) });
}
