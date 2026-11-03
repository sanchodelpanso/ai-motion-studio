function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1); if (v <= 0) return;
  const seed = Math.floor(p.seed ?? 1), post = clamp(p.post ?? 1);
  const txt = String(p.text ?? 'WALL ST').toUpperCase().trim();

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames
  let dx = 0, dy = 0, s = 1, a = 1;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7));
    if (f < 4) { const k = (f + 1) / 4; dy = -48 * (1 - k); s = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { s = .96; dy = 4; }
    else { dx = f === 5 ? -4 : 3; dy = f === 5 ? 1 : -1; }
  }
  const rot = (-3 + (hash(seed, 7) - .5) * 1.4) * Math.PI / 180;

  // geometry
  const PW = 272, PH = 96, PX = -20, PY = -164;
  const QX = 131, QW = 18, qTop = -214, qBot = qTop + 432 * post;

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy); c.rotate(rot); c.scale(s, s);

  // ---- post ----
  const postPath = (grow) => {
    c.beginPath();
    const l = QX - QW / 2 - grow, r = QX + QW / 2 + grow, t = qTop - grow;
    c.moveTo(l, t); c.lineTo(r, t);
    const n = Math.max(2, Math.round((qBot - qTop) / 20));
    for (let i = 1; i <= n; i++) c.lineTo(r + (hash(seed * 5 + 1, i) - .5) * 1.5, lerp(t, qBot, i / n));
    const m = 5;
    for (let i = 0; i <= m; i++) {
      const xx = lerp(r, l, i / m);
      c.lineTo(xx, qBot + grow * 1.6 - hash(seed * 5 + 2, i) * 9);
    }
    for (let i = n; i >= 1; i--) c.lineTo(l + (hash(seed * 5 + 3, i) - .5) * 1.5, lerp(t, qBot, i / n));
    c.closePath();
  };
  if (post > 0.01 && qBot - qTop > 12) {
    c.save(); c.translate(SH, SH); postPath(2.5); c.fillStyle = P.shadow; c.fill(); c.restore();
    postPath(2.5); c.fillStyle = P.card; c.fill();
    postPath(0); c.fillStyle = P.muted; c.fill();
    c.save(); postPath(0); c.clip();
    c.fillStyle = P.ink; c.globalAlpha *= .35; c.fillRect(QX + QW / 2 - 5, qTop, 5, qBot - qTop);
    if (typeof texture === 'function') {
      c.globalAlpha = a * .2; c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
      c.fillRect(QX - QW, qTop - 5, QW * 2, qBot - qTop + 10);
    }
    c.restore();
    c.fillStyle = P.ink; c.fillRect(QX - QW / 2 - 3, qTop - 4, QW + 6, 8);
  }

  // ---- plate ----
  const outer = () => tornRectPath(c, PW + 9, PH + 9, seed * 3, 3.5, 11);
  const inner = () => tornRectPath(c, PW, PH, seed * 3 + 1, 2.5, 13);
  c.save(); c.translate(PX + SH, PY + SH); outer(); c.fillStyle = P.shadow; c.fill(); c.restore();
  c.save();
  c.translate(PX, PY);
  outer(); c.fillStyle = P.card; c.fill();
  inner(); c.fillStyle = P.ink; c.fill();
  c.save();
  inner(); c.clip();
  // halftone screen over the black (print, never gloss)
  const g = 7;
  c.fillStyle = P.bg; c.globalAlpha *= .13; c.beginPath();
  for (let r = 0; r * g < PH + g; r++) for (let q = 0; q * g < PW + g; q++) {
    const px = -PW / 2 + q * g + (r % 2 ? g / 2 : 0), py = -PH / 2 + r * g;
    c.moveTo(px + 1.1, py); c.arc(px, py, 1.1, 0, Math.PI * 2);
  }
  c.fill();
  c.globalAlpha = a;
  // halftone photo panel at the right end (the exchange facade)
  const px0 = PW / 2 - 66, px1 = PW / 2 - 6, py0 = -PH / 2 + 6, py1 = PH / 2 - 6, gp = 5;
  c.fillStyle = P.bg; c.beginPath();
  for (let yy = py0; yy <= py1; yy += gp) for (let xx = px0 + ((yy / gp) % 2 ? gp / 2 : 0); xx <= px1; xx += gp) {
    const u = (xx - px0) / (px1 - px0), w2 = (yy - py0) / (py1 - py0);
    let k;
    if (w2 < .18) k = .75;
    else if (w2 < .26) k = .2;
    else if (w2 > .85) k = .35 + hash(Math.floor(xx), Math.floor(yy)) * .3;
    else k = (u * 6 % 1) < .45 ? .7 : .15;
    const rad = gp * .5 * Math.sqrt(k);
    if (rad > .4) { c.moveTo(xx + rad, yy); c.arc(xx, yy, rad, 0, Math.PI * 2); }
  }
  c.fill();
  // fibre texture
  if (typeof texture === 'function') {
    c.globalAlpha = a * .18; c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
    c.fillRect(-PW / 2, -PH / 2, PW, PH);
  }
  c.restore();

  // street name: big word + smaller suffix
  const words = txt.split(/\s+/);
  let main = txt, suf = '';
  if (words.length > 1) { suf = words.pop(); main = words.join(' '); }
  let big = 70, small = 32;
  c.font = FD(big, 700);
  let mw = c.measureText(main).width;
  c.font = FD(small, 700);
  let sw = suf ? c.measureText(suf).width + 12 : 0;
  const avail = PW - 66 - 30, f = Math.min(1, avail / (mw + sw));
  big *= f; small *= f; mw *= f; sw *= f;
  c.fillStyle = P.ind; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const tx = -PW / 2 + 16, base = big * .36 + 4;
  c.font = FD(big, 700); c.fillText(main, tx, base);
  if (suf) { c.font = FD(small, 700); c.fillText(suf, tx + mw + 12 * f, base - big * .32); }
  c.restore();

  // ---- bracket clamp ----
  const bx0 = PX + PW / 2 - 6, bx1 = QX + QW / 2 + 4;
  c.fillStyle = P.shadow;
  c.fillRect(bx0 + SH, PY - PH / 2 - 2 + SH, 14, PH + 4);
  c.fillStyle = P.ink;
  c.fillRect(bx0, PY - PH / 2 - 2, 14, PH + 4);
  [PY - PH / 2 + 8, PY + PH / 2 - 18].forEach((yy, i) => {
    c.fillStyle = P.shadow; c.fillRect(bx0 + SH, yy + SH, bx1 - bx0, 10);
    c.fillStyle = P.ink; c.fillRect(bx0, yy, bx1 - bx0, 10);
    c.fillStyle = P.dim;
    c.beginPath(); c.arc(bx0 + 7, yy + 5, 2.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(bx1 - 4, yy + 5, 2, 0, Math.PI * 2); c.fill();
  });

  c.restore();
}
