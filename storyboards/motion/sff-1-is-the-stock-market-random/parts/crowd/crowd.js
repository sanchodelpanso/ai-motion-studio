// Buyers and sellers: a crowd of small lit figurines, each nudging the price left (sell) or right (buy) on its own clock
// (independent). Over them a rail of one day's return (−1% … +1%) carries a steel price ball: figurines reach up and tap it
// one push at a time, a notch per push, the running total riding on it; then it rolls off the rail and drops into its tube:
// one market day. With herd they all turn and push left together, crimson (SC 09).
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const n = p.n || 12, x0 = p.x0 || 160, x1 = p.x1 || 760, y = p.y || 780, h = p.h || 150, rows = p.rows || 2, t = ch.time || 0, hd = eio(clamp(ch.herd || 0)), pu = eout(clamp(ch.push || 0));
  const per = Math.ceil(n / rows), dx = (x1 - x0) / per, taps = Array.isArray(p.taps) ? p.taps : [], tn = Math.max(0, Math.min(taps.length, ch.taps || 0)), tj = Math.floor(tn), tf = tn - tj;
  const rx0 = p.railX0 || x0, rx1 = p.railX1 || x1, ry = p.railY || y - h * 1.45, rc = p.railC || (rx0 + rx1) / 2, rpx = p.railPx || (rx1 - rx0) / 2.4, tapper = j => (j * 5 + 2) % n;
  c.save(); c.globalAlpha *= a;
  // the rail: one day's return, a notch every tenth of a percent
  const ri = eout(clamp(ch.railIn || 0));
  if (ri > 0) {
    c.save(); c.globalAlpha *= ri; rule(c, rx0, ry + 12, rx1, ry + 12, { col: P.stoneDark, lw: 3 });
    for (let q = -10; q <= 10; q++) { const v = q / 10, xx = rc + v * rpx; if (xx < rx0 - 1 || xx > rx1 + 1) continue; const big = q % 5 === 0; rule(c, xx, ry + 12, xx, ry + (big ? 24 : 18), { col: P.stoneDark, lw: big ? 1.6 : 1 }); if (big) num(c, q === 0 ? '0%' : sgn(v, 1), xx, ry + 40, { size: 16, col: P.muted, align: 'center' }); }
    caps(c, 'One market day', rc, ry - 62, { size: 16, col: P.muted, align: 'center', track: 2.5, w: 700 });
    c.restore();
  }
  // the figurines, back row first
  let tapAt = null;
  for (let r = 0; r < rows; r++) for (let j = 0; j < per; j++) {
    const i = r * per + j; if (i >= n) break;
    const s = .84 + .16 * (rows > 1 ? r / (rows - 1) : 1), hh = h * s, xx = x0 + (j + .5 + (r % 2 ? .3 : -.15)) * dx + (hash(7, i) - .5) * dx * .25, yy = y - (rows - 1 - r) * h * .3;
    const rate = .55 + hash(11, i) * .9, ph = hash(13, i) * 10, own = flip(500 + i * 17, Math.floor(t * rate + ph)), dir = hd > .5 ? -1 : own;
    const tapping = tj < taps.length && tn > 0 && tapper(tj) === i && tf > 0 && tf < .9, ind = clamp(ch.indep || 0), pair = (i + Math.floor(n / 2)) % n, beat = (t * rate + ph) % 1, upNow = ind > 0 && beat < .42 ? (i < n / 2 ? 1 : -1) * (flip(900 + Math.min(i, pair) * 7, Math.floor(t * .7)) || 1) : 0;
    const col = mixc(['#3B3F48', '#4A4E57', '#5A5650', '#6A665E', '#46505E'][Math.floor(hash(17, i) * 5) % 5], P.crimson, hd * .75);
    if (tapping) tapAt = [xx, yy - hh * .78];
    figure(c, xx, yy, hh, { col, lean: -.2 * hd, arm: tapping || ind > 0 ? 0 : dir * pu, up: tapping ? Math.sign(taps[tj]) : upNow, stride: hd * Math.sin(t * 9 + i), head: hd > .5 ? 'crimson' : 'ivory' });
    if (pu > 0 && !tapping && !(ind > 0)) { const ay = yy - hh * .6, hx = xx + dir * hh * .36, ac = hd > .5 ? P.crimson : P.stoneDark; arrow(c, hx + dir * 3, ay, hx + dir * (8 + hh * .18 * pu), ay, 1, { col: ac, lw: 2.6, head: true }); }
  }
  // the price ball: on the rail while tapped; then it rolls off and drops into its tube
  const ba = eout(clamp(ch.ball || 0)), rl = eio(clamp(ch.roll || 0)), dp = clamp(ch.drop || 0);
  if (ba > 0 && taps.length) {
    let sum = 0; for (let j = 0; j < tj; j++) sum += taps[j];
    const cur = tj < taps.length ? taps[tj] * eio(clamp(tf * 1.4)) : 0, bxR = rc + rpx * (sum + cur), byR = ry, tx = p.tx || bxR, ty = p.ty || ry;
    let bx = bxR, by = byR;
    if (rl > 0) { bx = lerp(bxR, tx, rl); by = lerp(byR, ty - 60, rl) - 90 * Math.sin(Math.PI * rl); }
    if (dp > 0) { bx = tx; by = lerp(ty - 60, ty, dp * dp); }
    if (tj < taps.length && tf > 0 && tf < .85 && rl <= 0) { const d = Math.sign(taps[tj]); arrow(c, bx - d * 44, by, bx - d * 18, by, 1, { col: d > 0 ? P.cobalt : P.stoneDark, lw: 3, head: true }); num(c, (taps[tj] > 0 ? '+' : '−') + Math.abs(taps[tj]).toFixed(2), bx - d * 48, by - 20, { size: 20, col: d > 0 ? P.cobalt : P.stoneDark, align: d > 0 ? 'right' : 'left', w: 600, a: 1 - tf }); }
    // the push on its way: a dashed line from the figurine that hops to the ball it nudges
    if (tapAt && tf > 0 && tf < .9 && rl <= 0) { const d = Math.sign(taps[tj]), w = Math.sin(Math.PI * tf / .9); c.save(); c.globalAlpha *= .85 * w; c.strokeStyle = d > 0 ? P.cobalt : P.stoneDark; c.lineWidth = 2.2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(tapAt[0], tapAt[1]); c.lineTo(bx - d * 16, by + 14); c.stroke(); c.restore(); }
    ball(c, bx, by, 14, 'stone', ba, rl <= 0 && dp <= 0);
    const tot = sum + (tj < taps.length && tf > .5 ? taps[tj] : 0);
    num(c, sgn(tot, 2), bx, by - 34, { size: 26, col: P.ink, align: 'center', w: 600, a: ba * (1 - clamp(dp * 2)) });
  }
  // in the independent beat, a second day's ball wanders near 0 on the rail: the pushes mostly cancel
  const b2 = eout(clamp(ch.ball2 || 0));
  if (b2 > 0) { const v = .07 * Math.sin(t * 2.3 + 1) * Math.cos(t * 1.1), bx2 = rc + rpx * v; ball(c, bx2, ry, 14, 'stone', b2, true); num(c, sgn(v, 2), bx2, ry - 34, { size: 26, col: P.ink, align: 'center', w: 600, a: b2 }); }
  if (p.caption) caps(c, p.caption, (x0 + x1) / 2, p.capY || y + 30, { size: 16, col: P.inkSoft, align: 'center', track: 2.5, w: 700, a: eout(clamp(ch.cap == null ? 1 : ch.cap)) });
  c.restore();
}
