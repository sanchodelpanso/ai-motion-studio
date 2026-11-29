// Almost whatever the pushes are: three odd shapes of push (flat, lopsided, two-humped), each arrowing into the same bell.
const _FUN = [[1, 1, 1, 1, 1, 1], [5, 3.2, 2, 1.2, .7, .4], [3, 1.2, .5, .5, 1.2, 3]];
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const cx = p.x || 740, y0 = p.y || 150, bw = 72, gap = 18, tot = 3 * bw + 2 * gap, cob = P.cobalt, ar = clamp(ch.arrows || 0), bl = eout(clamp(ch.bell || 0));
  c.save(); c.globalAlpha *= a;
  _FUN.forEach((sh, i) => {
    const sa = clamp(a * 3 - i), x0 = cx - tot / 2 + i * (bw + gap), mx = Math.max(...sh); if (sa <= 0) return;
    c.save(); c.globalAlpha *= sa;
    sh.forEach((v, j) => { const w = bw / 6, hh = 38 * v / mx; c.fillStyle = P.cobaltPale; c.fillRect(x0 + j * w + 1, y0 + 40 - hh, w - 2, hh); c.strokeStyle = cob; c.lineWidth = 1.2; c.strokeRect(x0 + j * w + 1.5, y0 + 40.5 - hh, w - 3, hh - 1); });
    rule(c, x0, y0 + 41, x0 + bw, y0 + 41, { col: P.muted, lw: 1 });
    c.restore();
    const ap = clamp(ar * 1.4 - i * .2); if (ap > 0) arrow(c, x0 + bw / 2, y0 + 50, lerp(x0 + bw / 2, cx, .75), y0 + 50 + 44 * ap, 1, { col: P.stoneDark, lw: 2, head: ap > .9 });
  });
  if (bl > 0) {
    const by = y0 + 158, hw = 70;
    c.save(); c.globalAlpha *= bl; c.beginPath(); for (let u = -1; u <= 1.0001; u += .02) { const X = cx + u * hw, Y = by - 52 * Math.exp(-u * u * 7); u === -1 ? c.moveTo(X, Y) : c.lineTo(X, Y); } c.lineTo(cx + hw, by); c.lineTo(cx - hw, by); c.closePath();
    c.fillStyle = P.cobaltPale; c.fill(); c.strokeStyle = cob; c.lineWidth = 2.6; c.stroke(); c.restore();
    caps(c, p.caption || 'Almost any pushes · the same bell', cx, by + 24, { size: 14, col: P.inkSoft, align: 'center', track: 2.5, w: 700, a: bl });
  }
  c.restore();
}
