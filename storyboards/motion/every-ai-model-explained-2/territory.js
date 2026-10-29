// territory in Prompt Paper: the style's territory(), a plot of the map that lights up.
function draw(c, p, ch, x) {
  territory(c, 0, 0, p.w, p.h, { kind: p.kind, in: ch.in, lit: ch.lit, a: ch.a });
}
