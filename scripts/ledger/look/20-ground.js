// ground(c, x, y, w, h, o = {night = 0, grid = true, pitch}): graph paper over a rectangle; night 0 cream … 1 charcoal.
function ground(c, x, y, w, h, o = {}) {
  const { night = 0, grid = true, pitch = TUNE.grid } = o;
  c.save();
  c.fillStyle = night <= 0 ? P.paper : night >= 1 ? P.night : mixc(P.paper, P.night, night); c.fillRect(x, y, w, h);
  if (grid) {
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.strokeStyle = night <= 0 ? P.grid : night >= 1 ? P.nightGrid : mixc(P.grid, P.nightGrid, night); c.lineWidth = 1.5; c.beginPath();
    const gx = Math.floor(x / pitch) * pitch, gy = Math.floor(y / pitch) * pitch;
    for (let u = gx; u <= x + w; u += pitch) { c.moveTo(u, y); c.lineTo(u, y + h); }
    for (let v = gy; v <= y + h; v += pitch) { c.moveTo(x, v); c.lineTo(x + w, v); }
    c.stroke();
  }
  c.restore();
}
// background(c, s): the page itself.
function background(c, s) { ground(c, 0, 0, W, H); }
// frame(c, x, y, w, h, o = {col, lw, p = 1, fill}): a hairline box, drawn on clockwise from its top-left corner.
function frame(c, x, y, w, h, o = {}) {
  const { col = P.ink, lw = TUNE.hair, p = 1, fill = null } = o;
  if (fill) { c.save(); c.fillStyle = fill; c.fillRect(x, y, w, h); c.restore(); }
  if (p <= 0) return;
  strokeOn(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], p, { col, lw, join: 'miter' });
}
// hrule(c, x0, x1, y, o = {col, lw, p}) and vrule(c, x, y0, y1, o): hairlines drawn on from their first end.
function hrule(c, x0, x1, y, o = {}) { strokeOn(c, [[x0, y], [x1, y]], chv(o.p, 1), { col: o.col || P.ink, lw: o.lw || TUNE.hair, dash: o.dash }); }
function vrule(c, x, y0, y1, o = {}) { strokeOn(c, [[x, y0], [x, y1]], chv(o.p, 1), { col: o.col || P.ink, lw: o.lw || TUNE.hair, dash: o.dash }); }
