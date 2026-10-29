// token in Neon HUD Glass: a number on its way between the processor and memory, the size of a memory box, so it lands
// in one exactly. ch.flash flashes it white-hot (0 and 1 at rest).
function draw(c, p, ch, x) {
  glassCell(c, 0, 0, 1, { w: 60, h: 72, text: p.text, state: 'live', flash: Math.sin(Math.PI * clamp(ch.flash)), in: clamp(ch.in) });
}
