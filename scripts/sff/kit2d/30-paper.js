// ── The page (Statistics for Finance toolkit): sunlit alabaster stock with its fibres and the soft shade of the room ──
// The references are a sheet of uncoated paper in daylight: long pale fibres, a fine tooth, and the soft diagonal shade
// of the room's frame across the upper right corner. All of it is drawn once into a picture of its own and laid down.

let _PAPER = null;
function _paperTex() {
  if (_PAPER) return _PAPER;
  const cv = _cv(W, H); if (!cv) return null;
  const g = cv.getContext('2d');
  // tooth: a fine speckle, lighter and darker by a percent or two
  for (let i = 0; i < 5200; i++) {
    const x = hash(i, 1) * W, y = hash(i, 2) * H, d = hash(i, 3);
    g.fillStyle = d < .5 ? 'rgba(120,104,80,' + (.018 + .03 * hash(i, 4)) + ')' : 'rgba(255,255,255,' + (.05 + .08 * hash(i, 4)) + ')';
    g.fillRect(x, y, 1 + hash(i, 5) * 1.6, 1 + hash(i, 6) * 1.6);
  }
  // fibres: sparse long threads, each a shallow curve, a few of them darker
  g.lineCap = 'round';
  for (let i = 0; i < 120; i++) {
    const x = hash(i, 11) * W, y = hash(i, 12) * H, a = hash(i, 13) * Math.PI * 2, l = 14 + hash(i, 14) * 46, b = (hash(i, 15) - .5) * 1.6;
    const dark = hash(i, 16) < .32;
    g.strokeStyle = dark ? 'rgba(126,110,86,' + (.09 + .12 * hash(i, 17)) + ')' : 'rgba(255,253,246,' + (.22 + .26 * hash(i, 17)) + ')';
    g.lineWidth = .6 + hash(i, 18) * .7;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + b) * l * .5, y + Math.sin(a + b) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return (_PAPER = cv);
}
// paperGrain(c, a = 1): the stock's tooth and fibres over the whole frame (screen space).
function paperGrain(c, a = 1) { const t = _paperTex(); if (!t || a <= 0) return; c.save(); c.globalAlpha *= a; c.drawImage(t, 0, 0, W, H); c.restore(); }
// sunShade(c, k = 1): daylight on the page: a lit pool at the upper left, a soft-edged wedge of the room's shade across
// the upper right corner and a fainter one over the lower left. The same in every scene. k its strength (0 none).
function sunShade(c, k = 1) {
  if (k <= 0) return;
  c.save();
  // the lit pool, upper left of centre
  const l = c.createRadialGradient(W * .34, H * .3, 60, W * .42, H * .42, W * .8);
  l.addColorStop(0, 'rgba(255,253,247,' + (.5 * k) + ')'); l.addColorStop(1, 'rgba(255,253,247,0)');
  c.fillStyle = l; c.fillRect(0, 0, W, H);
  // the room's shade: sunlight falls on the page as a wide diagonal band, with a soft-edged wedge of shade across the
  // upper right corner and a second, fainter one over the lower left. Multiplied, so the grid and fibres stay in it.
  const sh = (v) => 'rgb(' + [255 - (255 - 222) * v * k, 255 - (255 - 216) * v * k, 255 - (255 - 205) * v * k].map(Math.round).join(',') + ')';
  c.globalCompositeOperation = 'multiply';
  const g = c.createLinearGradient(W * .78 - 43, H * .31 + 55, W * .78 + 261, H * .31 - 329);
  g.addColorStop(0, sh(0)); g.addColorStop(.3, sh(.62)); g.addColorStop(1, sh(1.05));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const d = c.createLinearGradient(W * .15 + 55, H * .75 - 58, W * .15 - 226, H * .75 + 241);
  d.addColorStop(0, sh(0)); d.addColorStop(.4, sh(.42)); d.addColorStop(1, sh(.8));
  c.fillStyle = d; c.fillRect(0, 0, W, H);
  c.restore();
}
// registerMarks(c, col, a): the faint printer's marks of the references at the frame's edge (ticks and corner crosses).
function registerMarks(c, col, a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a * .5; c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
  for (const [x, y] of [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]]) { c.moveTo(x - 7, y + .5); c.lineTo(x + 7, y + .5); c.moveTo(x + .5, y - 7); c.lineTo(x + .5, y + 7); }
  for (let x = 200; x < W - 100; x += 200) { c.moveTo(x + .5, H - 22); c.lineTo(x + .5, H - 14); }
  for (let y = 150; y < H - 100; y += 150) { c.moveTo(14, y + .5); c.lineTo(22, y + .5); }
  c.stroke(); c.restore();
}
// stage(c, o = {dark = 0, grid = 1, shade = 1, marks = 0}): the whole ground in screen space. Alabaster with its grid,
// fibres and the room's shade; `dark` dissolves it to matte obsidian (the model breaks) with a faint slate grid that
// comes in late, so no grey grid flashes through the dissolve.
function stage(c, o = {}) {
  const { dark = 0, grid = 1, shade = 1, marks = 0 } = o, k = clamp(dark);
  c.fillStyle = P.paper; c.fillRect(0, 0, W, H);
  if (k < 1) {
    if (grid > 0) {
      c.save(); c.strokeStyle = P.grid; c.lineWidth = 1; c.globalAlpha = .6 * grid; c.beginPath();
      for (let x = 40; x < W; x += 80) { c.moveTo(x + .5, 0); c.lineTo(x + .5, H); }
      for (let y = 50; y < H; y += 80) { c.moveTo(0, y + .5); c.lineTo(W, y + .5); }
      c.stroke(); c.restore();
    }
    paperGrain(c, 1); sunShade(c, shade);
    if (marks > 0) registerMarks(c, P.muted, marks);
  }
  if (k > 0) {
    c.save(); c.globalAlpha = k; c.fillStyle = P.obsidian; c.fillRect(0, 0, W, H);
    const v = c.createRadialGradient(W * .5, H * .46, 100, W * .5, H * .5, W * .75);
    v.addColorStop(0, 'rgba(34,38,48,.45)'); v.addColorStop(1, 'rgba(6,8,12,.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    const gk = clamp((k - .6) / .4);
    if (grid > 0 && gk > 0) {
      c.strokeStyle = P.obsGrid; c.lineWidth = 1; c.globalAlpha = k * gk * .8 * grid; c.beginPath();
      for (let x = 40; x < W; x += 80) { c.moveTo(x + .5, 0); c.lineTo(x + .5, H); }
      for (let y = 50; y < H; y += 80) { c.moveTo(0, y + .5); c.lineTo(W, y + .5); }
      c.stroke();
    }
    c.globalAlpha = k * .14; paperGrain(c, .5);
    if (marks > 0) registerMarks(c, P.ivoryDim, marks * k);
    c.restore();
  }
}
