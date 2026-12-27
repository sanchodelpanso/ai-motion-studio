// the catalogue's chips over the picture: the page and the lane, bottom left; the shot, top right (v2's corners)
function draw(c, s, d, x) {
  DS.chipDraw(c, 'pencil · __THEME__', 96, 828, { star: true, align: 'left', size: 22 });
  DS.captionDraw(c, '__SHOT__', 1504, 72, { align: 'right', size: 16, spacing: 5 });
}
