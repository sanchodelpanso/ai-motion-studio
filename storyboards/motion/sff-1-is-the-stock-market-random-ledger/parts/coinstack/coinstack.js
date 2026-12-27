// A stack of flat coins that grows as coins land.
function draw(c, p, ch, x) {
  const a = clamp(chv(ch.in, 1)); if (a <= 0) return;
  const r = p.r || 74, tn = p.tone || 'cobalt', col = tone(tn), deep = P[tn + 'Deep'] || P.inkSoft, lite = pale(tn), ky = .32, th = r * .26, n = Math.max(0, Math.min(p.max || 8, chv(ch.n, p.max || 8))) * a;
  const full = Math.floor(n + 1e-6), part = n - full;
  c.save(); c.translate(0, 150);
  for (let i = 0; i <= full; i++) {
    const falling = i === full; if (falling && part <= 0) break;
    const drop = falling ? -420 * (1 - part) * (1 - part) : 0, sx = (hash(i, 3) - .5) * r * .12, y = -i * th + drop;
    c.save(); c.translate(sx, y); if (falling) c.globalAlpha *= clamp(part * 4);
    c.fillStyle = deep; c.beginPath(); c.ellipse(0, 0, r, r * ky, 0, 0, Math.PI * 2); c.fill(); c.fillRect(-r, -th, 2 * r, th);
    c.strokeStyle = lite; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -th * .5, r, r * ky, 0, .12, Math.PI - .12); c.stroke();
    c.fillStyle = col; c.beginPath(); c.ellipse(0, -th, r, r * ky, 0, 0, Math.PI * 2); c.fill();
    if (i >= full - 1 || falling) { c.strokeStyle = deep; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -th, r * .74, r * ky * .74, 0, 0, Math.PI * 2); c.stroke(); c.save(); c.translate(0, -th); c.scale(1, ky); put(c, p.glyph === undefined ? '€' : p.glyph, 0, r * .06, GROT(r * 1.0, 700), { col: lite, align: 'center' }); c.restore(); }
    c.restore();
  }
  c.restore();
}
// In the world: real coins lying one on another, each a little off the one below; the newest drops from above the page.
// (Seen straight down a stack is one coin with rims showing round it: give the camera a pitch to read its height.)
function build(p, x) {
  const r = p.r || 74, tn = p.tone || 'cobalt', th = r * .2, max = Math.round(p.max || 8), glyph = p.glyph === undefined ? '€' : p.glyph, g = new THREE.Group(), coins = [];
  const face = ldPrint(2 * r, 2 * r, (c) => { const col = tone(tn), deep = P[tn + 'Deep'] || P.inkSoft; c.fillStyle = col; c.fillRect(-r, -r, 2 * r, 2 * r); c.strokeStyle = deep; c.lineWidth = Math.max(2, r * .07); c.beginPath(); c.arc(0, 0, r * .76, 0, Math.PI * 2); c.stroke(); put(c, glyph, 0, r * .06, GROT(r * 1.05, 700), { col: pale(tn), align: 'center' }); });
  const rim = ldMat(P[tn + 'Deep'] || P.inkSoft);
  for (let i = 0; i < max; i++) { const d = ldDisc(r, th * .94, rim, face, face); d.rotation.y = (hash(i, 7) - .5) * .9; g.add(d); coins.push(d); }
  g.userData.stack = { coins, r, th };
  return g;
}
function update(o, p, ch, x) {
  const U = o.userData.stack, a = clamp(chv(ch.in, 1)), max = U.coins.length, n = Math.max(0, Math.min(max, chv(ch.n, max))) * a, full = Math.floor(n + 1e-6), part = n - full;
  if (a <= 0) o.visible = false;
  U.coins.forEach((d, i) => {
    const falling = i === full && part > 0; d.visible = i < full || falling;
    d.position.set((hash(i, 3) - .5) * U.r * .16, i * U.th + (falling ? 460 * (1 - part) * (1 - part) : 0), (hash(i, 5) - .5) * U.r * .16);
  });
}
