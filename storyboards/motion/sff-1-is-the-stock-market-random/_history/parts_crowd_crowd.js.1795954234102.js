// Buyers and sellers: a crowd of small figures on a ledge, each nudging the price left (sell) or right (buy) on its own clock
// (independent). A steel price ball over them takes their taps one by one, carrying the running total, then drops into its
// tube: one market day. With herd they all turn and push left together, crimson (SC 09).
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const n = p.n || 28, x0 = p.x0 || 880, x1 = p.x1 || 1500, y = p.y || 800, h = p.h || 40, rows = p.rows || 2, t = ch.time || 0, hd = eio(clamp(ch.herd || 0)), pu = eout(clamp(ch.push || 0));
  const per = Math.ceil(n / rows), dx = (x1 - x0) / per, taps = Array.isArray(p.taps) ? p.taps : [], tn = Math.max(0, Math.min(taps.length, ch.taps || 0)), tj = Math.floor(tn), tf = tn - tj;
  const ax0 = p.ax0 || 1191, apx = p.apx || 60.9, by = p.ballY || (y - h * 2.2), tapper = j => (j * 7 + 3) % n;
  c.save(); c.globalAlpha *= a;
  if (p.ledge) rule(c, x0 - 20, y + 2, x1 + 20, y + 2, { col: '#CFC8BB', lw: 2 });
  const pos = [];
  for (let r = 0; r < rows; r++) for (let j = 0; j < per; j++) {
    const i = r * per + j; if (i >= n) break;
    const s = .82 + .18 * (rows > 1 ? r / (rows - 1) : 1), hh = h * s, xx = x0 + (j + .5 + (r % 2 ? .35 : -.1)) * dx + (hash(7, i) - .5) * dx * .3, yy = y - (rows - 1 - r) * h * .42;
    pos[i] = [xx, yy, hh];
    const rate = .55 + hash(11, i) * .9, ph = hash(13, i) * 10, own = flip(500 + i * 17, Math.floor(t * rate + ph)), dir = hd > .5 ? -1 : own;
    // the one tapping the price ball now
    const tapping = tj < taps.length && tn > 0 && tapper(tj) === i && tf > 0, tdir = tapping ? Math.sign(taps[tj]) : 0;
    const col = mixc(['#2F333B', '#3B3F48', '#4A4E57', '#55514A', '#625E56'][Math.floor(hash(17, i) * 5) % 5], P.crimson, hd * .8);
    figure(c, xx, yy, hh, { col, lean: -.2 * hd, arm: tapping ? tdir : dir * pu, stride: hd * Math.sin(t * 9 + i) });
    if (pu > 0 && !tapping) { const ay = yy - hh * .62 + (hd > .5 ? hh * .08 : 0), hx = xx + dir * hh * .3, ac = hd > .5 ? P.crimson : P.stoneDark; arrow(c, hx + dir * 2, ay, hx + dir * (6 + hh * .3 * pu), ay, 1, { col: ac, lw: 2.4, head: true }); }
  }
  // the price ball: tapped one push at a time, carrying its running total; then it drops into its tube
  const ba = eout(clamp(ch.ball || 0)), dp = clamp(ch.drop || 0);
  if (ba > 0 && taps.length) {
    let sum = 0; for (let j = 0; j < tj; j++) sum += taps[j];
    const cur = tj < taps.length ? taps[tj] * eio(tf) : 0, bxx = ax0 + apx * (sum + cur) * (p.gain || 1), byy = lerp(by, p.landY || by + 140, dp * dp);
    if (tj < taps.length && tf > 0 && tf < .8) { const d = Math.sign(taps[tj]); arrow(c, bxx - d * 30, byy, bxx - d * 14, byy, 1, { col: d > 0 ? P.cobalt : P.stoneDark, lw: 2.4, head: true }); num(c, (taps[tj] > 0 ? '+' : '−') + Math.abs(taps[tj]).toFixed(2), bxx - d * 34, byy - 18, { size: 16, col: d > 0 ? P.cobalt : P.stoneDark, align: d > 0 ? 'right' : 'left', w: 600, a: 1 - tf }); }
    ball(c, bxx, byy, 11, 'stone', ba, false);
    const tot = sum + (tj < taps.length ? taps[tj] * (tf > .5 ? 1 : 0) : 0);
    num(c, sgn(tot, 2), bxx, byy - 26, { size: 22, col: P.ink, align: 'center', w: 600, a: ba * (1 - clamp(dp * 3)) });
    caps(c, 'One market day', ax0, by - 58, { size: 15, col: P.muted, align: 'center', track: 2.5, w: 700, a: ba * (1 - clamp(dp * 3)) });
  }
  if (p.caption) caps(c, p.caption, (x0 + x1) / 2, p.capY || y + 30, { size: 16, col: P.inkSoft, align: 'center', track: 2.5, w: 700, a: eout(clamp(ch.cap == null ? 1 : ch.cap)) });
  c.restore();
}
