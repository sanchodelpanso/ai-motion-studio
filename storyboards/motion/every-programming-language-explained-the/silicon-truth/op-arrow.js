// op-arrow in Neon HUD Glass: an instruction's arrows, from where its data comes from to where it goes, with the
// instruction's name in a bracketed readout beside them. p.paths are [x0, y0, x1, y1] and p.label [x, y], frame px
// from its origin. Entering draws the arrows on; leaving draws them back.
function draw(c, p, ch, x) {
  const inn = clamp(ch.in);
  if (inn <= 0) return;
  for (const [x0, y0, x1, y1] of p.paths) flow(c, x0, y0, x1, y1, eout(inn));
  readout(c, p.label[0], p.label[1], 1, { text: p.op, size: 22, a: clamp(inn * 2 - .6) });
}
