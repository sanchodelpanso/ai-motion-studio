// The signature sphere (cobalt; tone 'jet' for SC 01's monochrome sting): the kit's baked ceramic sphere on the floor, with
// its shadow and a faint reflection. Its place is where it touches the floor.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const tone = p.tone === 'jet' ? 'jet' : 'cobalt', r = p.r || 70, sq = Math.sin(Math.PI * clamp(ch.settle || 0)) * .012, spin = ch.spin || 0;      // (ceramic barely gives as it stops)
  c.save(); c.globalAlpha *= a; c.scale(1 + sq, 1 - sq);
  // its reflection in the floor, then the sphere with its shadow
  for (const [y0, y1, al] of [[0, .22, .05], [.22, .46, .03], [.46, .72, .014]]) { c.save(); c.beginPath(); c.rect(-r * 1.2, r * y0, r * 2.4, r * (y1 - y0)); c.clip(); c.globalAlpha *= al; c.scale(1, -1); c.translate(0, r * .04); sphere3(c, 0, 0, r, { turn: spin, tone, shadow: false }); c.restore(); }
  sphere3(c, 0, 0, r, { turn: spin, tone });
  c.restore();
}
