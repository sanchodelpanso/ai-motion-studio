// The coin (SC 01's monochrome hook): a glossy jet coin, H or T in chalk, flipping edge-on.
function draw(c, p, ch, x) {
  const a = clamp(ch.in || 0); if (a <= 0) return;
  const seq = p.seq || '', fc = j => seq ? (j === 0 ? 'H' : seq[(j - 1) % seq.length]) : (j % 2 === 0 ? 'H' : 'T');
  const f = ch.flips || 0, k = Math.floor(f), ph = f - k, sq = Math.abs(Math.cos(Math.PI * ph)), face = fc(ph < .5 ? k : k + 1), lift = Math.sin(Math.PI * ph) * 40, R = 75;
  c.save(); c.globalAlpha *= a;
  // floor shadow
  const sh = c.createRadialGradient(0, R + 18, 4, 0, R + 18, R); sh.addColorStop(0, 'rgba(0,0,0,.3)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.scale(1, .22); c.fillStyle = sh; c.beginPath(); c.arc(0, (R + 18) / .22, R * (1 - lift / 120), 0, Math.PI * 2); c.fill(); c.restore();
  c.save(); c.translate(0, -lift); c.rotate(-.12); c.scale(1, Math.max(.06, sq) * .92);
  // rim (thickness)
  c.fillStyle = P.jet; c.beginPath(); c.ellipse(0, 10, R, R, 0, 0, Math.PI * 2); c.fill();
  const g = c.createRadialGradient(-R * .35, -R * .4, R * .1, 0, 0, R * 1.05);
  g.addColorStop(0, P.jetSoft); g.addColorStop(.45, P.jetLine); g.addColorStop(1, P.jet);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.jetSoft; c.globalAlpha *= .5; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R * .84, 0, Math.PI * 2); c.stroke();
  if (sq > .25) { c.font = SERIF(86, 700); c.globalAlpha /= .5; c.fillStyle = P.chalk; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(face, 0, 6); }
  c.restore();
  // the trail: each landed face left behind as a chip, then a blank chip for the next; NO MEMORY
  if (seq) {
    const nl = Math.min(seq.length, k), ak = eout(clamp(ch.ask || 0)), cw = 50, gp = 12, tot = seq.length + 1, x0 = -((tot * cw + (tot - 1) * gp) / 2) + cw / 2, cy = 178;
    for (let j = 0; j < tot; j++) {
      const isAsk = j === seq.length, ca = isAsk ? ak : (j < nl ? 1 : 0); if (ca <= 0) continue; const cx = x0 + j * (cw + gp);
      c.save(); c.globalAlpha *= ca;
      if (isAsk) { c.setLineDash([5, 4]); c.strokeStyle = P.stoneDark; c.lineWidth = 1.8; c.strokeRect(cx - cw / 2, cy - cw / 2, cw, cw); c.setLineDash([]); serif(c, '?', cx, cy + 2, { size: 32, col: P.stoneDark, align: 'center', w: 700 }); }
      else { c.fillStyle = P.stoneLight; c.fillRect(cx - cw / 2, cy - cw / 2, cw, cw); serif(c, seq[j], cx, cy + 2, { size: 30, col: P.stoneDark, align: 'center', w: 700 }); }
      c.restore();
    }
    caps(c, 'No memory', 0, cy + 62, { size: 22, col: P.ink, align: 'center', track: 4, w: 700, a: eout(clamp(ch.mem || 0)) });
  }
  const rl = clamp(ch.rule || 0);
  if (rl > 0) { slip(c, 0, 150, 300, 64, { a: rl }); num(c, 'H +½    T −½', 0, 151, { size: 26, col: P.ink, align: 'center', a: rl }); }
  c.restore();
}
