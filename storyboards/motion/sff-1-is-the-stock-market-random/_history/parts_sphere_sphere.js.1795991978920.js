// The signature sphere (cobalt; tone 'jet' for SC 01's monochrome sting): the kit's baked ceramic sphere on the floor, with
// its shadow and a faint reflection. Its place is where it touches the floor.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const tone = p.tone === 'jet' ? 'jet' : 'cobalt', r = p.r || 70, sq = Math.sin(Math.PI * clamp(ch.settle || 0)) * .04, spin = ch.spin || 0;
  c.save(); c.globalAlpha *= a; c.scale(1 + sq, 1 - sq);
  // its reflection in the floor, then the sphere with its shadow
  c.save(); c.globalAlpha *= .06; c.scale(1, -1); c.translate(0, r * .04); sphere3(c, 0, 0, r, { turn: spin, tone, shadow: false }); c.restore();
  sphere3(c, 0, 0, r, { turn: spin, tone });
  c.restore();
}
