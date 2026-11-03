// local:paper-patch, a one-off of SC01: the prompt bar's footprint with its shadow, cleared to flat paper (Note 1).
function draw(c, p, ch, x) {
  c.fillStyle = P.bg;
  c.fillRect(p.x, p.y, p.w, p.h);
}
