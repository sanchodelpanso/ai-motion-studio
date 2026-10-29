// market-share-card in Prompt Paper: SC01's side card and the flag on it (lines 264–344 as drawn, unchanged).
// Draws: a flat US flag with red and white stripes and an ink canton of star dots
function usFlag(c, x, y, sc = 1, o = {}) {
  const a = o.a ?? 1;
  if (a <= 0 || sc <= 0) return;
  const w = 176, h = 96;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(sc, sc);
  c.save();
  rr(c, -w / 2, -h / 2, w, h, 6); c.clip();
  c.fillStyle = P.card; c.fillRect(-w / 2, -h / 2, w, h);
  // Note 3: the stripes in colour, not black and white
  c.fillStyle = P.shock;
  for (let i = 0; i < 13; i += 2) c.fillRect(-w / 2, -h / 2 + i * h / 13, w, h / 13);
  c.fillStyle = P.ink; c.fillRect(-w / 2, -h / 2, 74, h * 7 / 13);
  c.fillStyle = P.ind;
  for (let r = 0; r < 4; r++) for (let j = 0; j < 6; j++) {
    c.beginPath(); c.arc(-w / 2 + 9 + j * 11.5 + (r % 2) * 5, -h / 2 + 8 + r * 11.5, 2.2, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  rr(c, -w / 2, -h / 2, w, h, 6); c.strokeStyle = P.hair; c.lineWidth = 1.25; c.stroke();
  c.restore();
}


// Draws: the side card comparing Nvidia's loss with the whole US market, its pie of all US stocks with one thin red slice
// for Nvidia's one-day loss (o.slice draws the slice on, o.loss its line)
function marketShareCard(c, x, y, sc = 1, o = {}) {
  // the pie, the card's own part
  function stockPie(c, x, y, sc = 1, o = {}) {
    const a = o.a ?? 1, slice = clamp(o.slice ?? 1);
    if (a <= 0 || sc <= 0) return;
    const R = 92, A0 = -0.62, A1 = A0 + Math.PI * 2 * (o.share ?? .01);
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(sc, sc);
    c.strokeStyle = P.hair; c.lineWidth = 1.25;
    c.beginPath(); c.arc(0, 0, R + 12, 0, Math.PI * 2); c.stroke();
    c.fillStyle = P.soft; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.dim; c.stroke();
    if (slice > 0) {
      const r = R * eio(clamp(slice / .6));
      c.fillStyle = P.shock;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, A0, A1); c.closePath(); c.fill();
      c.strokeStyle = P.shock; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(r * Math.cos(A0), r * Math.sin(A0)); c.stroke();
      const pq = seg(slice, .6, 1);
      if (pq > 0) {
        const am = (A0 + A1) / 2, ex = 106, ey = -78;
        const sx = R * Math.cos(am), sy = R * Math.sin(am);
        c.lineWidth = 1.25;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(lerp(sx, ex, eio(pq)), lerp(sy, ey, eio(pq))); c.stroke();
        chip(c, o.label ?? '≈1%', 137, -86, { kind: 'shock', size: 18, bold: true, a: clamp(pq * 1.6) });
      }
    }
    c.fillStyle = P.ink; c.beginPath(); c.arc(0, 0, 4, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  const inn = clamp(o.in ?? 1);
  if (inn <= 0 || sc <= 0) return;
  const loss = clamp(o.loss ?? 1);
  c.save(); c.translate(x, y); c.scale(sc, sc);
  card(c, 0, 0, 400, 540, {
    in: inn, a: o.a,
    draw: (c, w, h) => {
      c.save();
      c.fillStyle = P.muted; c.font = FM(18, 400); c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('vs the whole market', -164, -208);
      c.strokeStyle = P.hair; c.lineWidth = 1.25;
      c.beginPath(); c.moveTo(-164, -165); c.lineTo(164, -165); c.stroke();
      usFlag(c, 0, -87, 1);
      stockPie(c, 0, 82, 1, { slice: o.slice });
      c.textAlign = 'center';
      c.fillStyle = P.ink; c.font = FM(18, 500);
      c.fillText('all US stocks ≈ $60T', 0, 218);
      if (loss > 0) {
        c.globalAlpha *= loss;
        c.fillStyle = P.shock;
        c.fillText('Nvidia\'s 1-day loss ≈ 1%', 0, 244);
      }
      c.restore();
    }
  });
  c.restore();
}

function draw(c, p, ch, x) {
  marketShareCard(c, 0, 0, 1, ch);
}
