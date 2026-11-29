// Our reasoning as a chain of four slips: the pushes are independent → they add up → a bell → its width σ = 0.92%.
// The arithmetic links tick in cobalt; the first link, the assumption, turns crimson.
const _chX = [270, 623, 976, 1329], _chW = 280, _chH = 100, _chY = 450;
function draw(c, p, ch, x) {
  const n = ch.in || 0, out = 1 - eio(clamp(ch.out || 0)); if (n <= 0 || out <= 0) return;
  const ink = P.ink, mut = P.muted, cob = P.cobalt, cr = P.crimson, bad = eout(clamp(ch.bad || 0)), tk = ch.tick || 0;
  const L = [['The pushes are', 'Independent'], ['So they', 'Add up'], ['Into', 'A bell'], ['Its width', 'σ = 0.92%']];
  c.save(); c.globalAlpha *= out;
  L.forEach(([top, word], i) => {
    const a = eout(clamp(n - i)); if (a <= 0) return; const cx = _chX[i], y = _chY + (1 - a) * 18;
    c.save(); c.globalAlpha *= a;
    slip(c, cx, y, _chW, _chH, {});
    if (i === 0 && bad > 0) { c.save(); c.globalAlpha *= bad; c.strokeStyle = cr; c.lineWidth = 2.6; c.strokeRect(cx - _chW / 2 + 1, y - _chH / 2 + 1, _chW - 2, _chH - 2); c.restore(); }
    caps(c, top, cx, y - 18, { size: 15, col: mut, align: 'center', track: 2.5, w: 700 });
    const wc = i === 0 ? mixc(ink, cr, bad) : ink;
    if (i === 3) num(c, word, cx, y + 16, { size: 30, col: wc, align: 'center', w: 600 }); else caps(c, word, cx, y + 16, { size: 26, col: wc, align: 'center', track: 3, w: 800 });
    // a cobalt tick on each link of the arithmetic
    const t = i > 0 ? eout(clamp(tk - (i - 1))) : 0;
    if (t > 0) { const tx = cx + _chW / 2 - 30, ty = y - _chH / 2 + 22; c.save(); c.strokeStyle = cob; c.lineWidth = 3.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(tx - 9, ty); c.lineTo(tx - 3, ty + 7 * Math.min(1, t * 2)); if (t > .5) c.lineTo(tx - 3 + 13 * (t - .5) * 2, ty + 7 - 15 * (t - .5) * 2); c.stroke(); c.restore(); }
    c.restore();
    if (i < 3) { const ar = clamp(n - i - 1); if (ar > 0) arrow(c, cx + _chW / 2 + 12, _chY, _chX[i + 1] - _chW / 2 - 12, _chY, ar, { col: mut, lw: 2.4, head: true }); }
  });
  c.restore();
}
