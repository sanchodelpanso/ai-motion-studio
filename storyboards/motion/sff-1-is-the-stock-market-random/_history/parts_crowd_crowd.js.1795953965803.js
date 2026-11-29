// Buyers and sellers: a crowd of small figures, each nudging the price left (sell) or right (buy) on its own clock (independent);
// with herd they all turn and push left together, crimson (SC 09).
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const n = p.n || 28, x0 = p.x0 || 880, x1 = p.x1 || 1500, y = p.y || 800, h = p.h || 40, rows = p.rows || 2, t = ch.time || 0, hd = eio(clamp(ch.herd || 0)), pu = eout(clamp(ch.push || 0));
  const per = Math.ceil(n / rows), dx = (x1 - x0) / per;
  c.save(); c.globalAlpha *= a;
  for (let r = 0; r < rows; r++) for (let j = 0; j < per; j++) {
    const i = r * per + j; if (i >= n) break;
    const s = .82 + .18 * (rows > 1 ? r / (rows - 1) : 1), hh = h * s, xx = x0 + (j + .5 + (r % 2 ? .35 : -.1)) * dx + (hash(7, i) - .5) * dx * .3, yy = y - (rows - 1 - r) * h * .42;
    const rate = .55 + hash(11, i) * .9, ph = hash(13, i) * 10, own = flip(500 + i * 17, Math.floor(t * rate + ph)), dir = hd > .5 ? -1 : own;
    const col = mixc(['#2F333B', '#3B3F48', '#4A4E57', '#55514A', '#625E56'][Math.floor(hash(17, i) * 5) % 5], P.crimson, hd * .8);
    figure(c, xx, yy, hh, { col, lean: -.2 * hd, arm: dir * pu, stride: hd * Math.sin(t * 9 + i) });
    if (pu > 0) { const ay = yy - hh * .62 + (hd > .5 ? hh * .08 : 0), hx = xx + dir * hh * .3, ac = hd > .5 ? P.crimson : P.stoneDark; arrow(c, hx + dir * 2, ay, hx + dir * (6 + hh * .3 * pu), ay, 1, { col: ac, lw: 2.4, head: true }); }
  }
  if (p.caption) caps(c, p.caption, (x0 + x1) / 2, y + 30, { size: 16, col: P.inkSoft, align: 'center', track: 2.5, w: 700, a: eout(clamp(ch.cap == null ? 1 : ch.cap)) });
  c.restore();
}
