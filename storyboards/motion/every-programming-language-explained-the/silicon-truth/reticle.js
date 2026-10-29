// reticle in Neon HUD Glass: the look's targeting reticle round its origin, turning slowly on the ambient clock.
function draw(c, p, ch, x) {
  reticle(c, 0, 0, 1, { r: p.r, in: clamp(ch.in), t: x.t });
}
