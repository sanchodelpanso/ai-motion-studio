// mark in Neon HUD Glass: corner brackets snapping onto a target (p.kind 'live'), or the look's amber focus on the one
// thing selected (p.kind 'select'), p.w × p.h round its origin.
function draw(c, p, ch, x) {
  const k = clamp(ch.in);
  if (k <= 0) return;
  if (p.kind === 'select') focus(c, 0, 0, p.w, p.h, k);
  else brackets(c, 0, 0, 1, { w: p.w, h: p.h, p: k, len: 14 });
}
