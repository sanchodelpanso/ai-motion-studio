// ---------- report: the IMF Global Financial Stability Report cover, cut from paper ----------

// the IMF seal: steel-blue halftone ring and globe, charcoal meridians and ring lettering
function rpSeal(c, x, y, R, seed) {
  c.save();
  c.translate(x, y);
  // hard shadow of the printed seal is none: it is ink on the cover
  // ring disc: steel-blue halftone
  c.save();
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
  const g = 3.6;
  c.fillStyle = P.calm; c.beginPath();
  for (let yy = -R; yy <= R; yy += g) for (let xx = -R + ((Math.round((yy + R) / g)) % 2 ? g / 2 : 0); xx <= R; xx += g) {
    const d = Math.hypot(xx, yy);
    const k = d > R * .74 ? .85 : .32 + (hash(Math.floor(xx * 3) + seed, Math.floor(yy * 3)) - .5) * .12;
    const rad = g * .56 * Math.sqrt(k);
    c.moveTo(xx + rad, yy); c.arc(xx, yy, rad, 0, Math.PI * 2);
  }
  c.fill();
  c.restore();
  // ring rules
  c.strokeStyle = P.ink; c.lineWidth = 2.2;
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.6;
  c.beginPath(); c.arc(0, 0, R * .72, 0, Math.PI * 2); c.stroke();
  // globe: meridians and parallels in charcoal
  const r = R * .72;
  c.save();
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
  c.lineWidth = 1.4; c.strokeStyle = P.ink;
  [.35, .7].forEach(f => { c.beginPath(); c.ellipse(0, 0, r * f, r, 0, 0, Math.PI * 2); c.stroke(); });
  c.beginPath(); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
  [-.5, 0, .5].forEach(f => { const yy = r * f; c.beginPath(); c.moveTo(-r, yy); c.lineTo(r, yy); c.stroke(); });
  // landmass blots in charcoal halftone
  c.fillStyle = P.ink; c.beginPath();
  const lands = [[-.35, -.3, .32, .22], [.25, -.15, .28, .35], [-.1, .4, .2, .18]];
  for (let yy = -r; yy <= r; yy += 3) for (let xx = -r; xx <= r; xx += 3) {
    const inL = lands.some(([lx, ly, rx, ry]) => ((xx / r - lx) / rx) ** 2 + ((yy / r - ly) / ry) ** 2 < 1);
    if (inL) { c.moveTo(xx + 1.1, yy); c.arc(xx, yy, 1.1, 0, Math.PI * 2); }
  }
  c.fill();
  c.restore();
  // ring lettering
  const txt = 'INTERNATIONAL MONETARY FUND • ';
  c.font = FD(R * .2, 700); c.fillStyle = P.card; c.textAlign = 'center'; c.textBaseline = 'middle';
  const n = txt.length, rr2 = R * .86;
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2;
    c.save(); c.translate(Math.cos(ang) * rr2, Math.sin(ang) * rr2); c.rotate(ang + Math.PI / 2);
    c.fillText(txt[i], 0, 0); c.restore();
  }
  c.restore();
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0); if (v <= 0) return;
  const lit = clamp(ch.lit ?? 0);
  const date = String(p.date ?? 'October 2026').trim();
  const line = String(p.line ?? 'AI CORRECTION RISK').toUpperCase().trim();
  const seed = 23;

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames
  let dx = 0, dy = 0, s = 1, a = 1;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7 + 1e-6));
    if (f < 4) { const k = (f + 1) / 4; dy = -52 * (1 - k); s = lerp(1.1, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { s = .96; dy = 4; }
    else { dx = f === 5 ? -5 : 4; dy = f === 5 ? 2 : -1; }
  }
  // idle tremble: one frame in four
  let tx = 0, ty = 0, tr = 0;
  if (v >= 1) {
    const fr = Math.floor(stop12(x.t ?? 0) * 12 + 1e-6);
    if (fr % 4 === 0) { tx = (hash(fr, 3) - .5) * 1.8; ty = (hash(fr, 5) - .5) * 1.4; tr = (hash(fr, 7) - .5) * .3; }
  }
  const rot = ((p.rot ?? -2) + tr) * Math.PI / 180;

  const CW = 496, CH = 676;
  const outer = () => tornRectPath(c, CW + 10, CH + 10, seed, 3.5, 12);
  const inner = () => tornRectPath(c, CW, CH, seed + 1, 2.5, 13);

  c.save();
  c.globalAlpha *= a;
  c.translate(dx + tx, dy + ty); c.rotate(rot); c.scale(s, s);

  // hard shadow, fibre core, paper face
  c.save(); c.translate(SH, SH); outer(); c.fillStyle = P.shadow; c.fill(); c.restore();
  outer(); c.fillStyle = P.card; c.fill();
  inner(); c.fillStyle = P.bg; c.fill();

  c.save();
  inner(); c.clip();
  if (typeof texture === 'function') {
    c.globalAlpha = a * .4;
    c.fillStyle = texture('grain', { col: P.dim, size: 3, density: .16 });
    c.fillRect(-CW / 2, -CH / 2, CW, CH);
    c.globalAlpha = a;
  }
  c.restore();

  const L = -CW / 2 + 28, Rx = CW / 2 - 28, TW = Rx - L;

  // ---- top band: seal + institution name ----
  const bandY = -CH / 2 + 62;
  rpSeal(c, L + 40, bandY, 40, seed);
  c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.font = FD(22, 700);
  let nm = 'INTERNATIONAL MONETARY FUND';
  const nw = c.measureText(nm).width, avail = Rx - (L + 96);
  if (nw > avail) c.font = FD(22 * avail / nw, 700);
  c.fillText(nm, L + 96, bandY + 1);
  handLine(c, [[L, bandY + 56], [Rx, bandY + 56]], 1, { col: P.ink, lw: 3, seed: seed + 4, wob: .5 });
  handLine(c, [[L, bandY + 63], [Rx, bandY + 63]], 1, { col: P.ink, lw: 1.2, seed: seed + 5, wob: .4 });

  // ---- title ----
  const t1 = 'GLOBAL FINANCIAL', t2 = 'STABILITY REPORT';
  let ts = 74;
  c.font = FD(ts, 700);
  const tw = Math.max(c.measureText(t1).width, c.measureText(t2).width);
  ts *= Math.min(1, TW / tw);
  c.font = FD(ts, 700); c.textBaseline = 'alphabetic'; c.fillStyle = P.ink;
  const ty1 = bandY + 70 + ts * .9;
  c.fillText(t1, L, ty1);
  c.fillText(t2, L, ty1 + ts * .98);

  // ---- date line ----
  const dyl = ty1 + ts * .98 + 40;
  c.font = FD(26, 700); c.fillStyle = P.muted;
  c.fillText(date, L, dyl);

  // ---- halftone cover art ----
  const ax0 = L, ax1 = Rx, ay0 = dyl + 20, ay1 = CH / 2 - 108, aw = ax1 - ax0, ah = ay1 - ay0;
  c.save();
  c.beginPath(); c.rect(ax0, ay0, aw, ah); c.clip();
  c.fillStyle = P.card; c.fillRect(ax0, ay0, aw, ah);
  const gp = 7;
  c.fillStyle = P.ink; c.beginPath();
  for (let r = 0; r * gp <= ah + gp; r++) for (let q = 0; q * gp <= aw + gp; q++) {
    const px = ax0 + q * gp + (r % 2 ? gp / 2 : 0), py = ay0 + r * gp;
    const u = (px - ax0) / aw, w2 = (py - ay0) / ah;
    // a market ridge climbing then breaking, over a dark ground
    const ridge = .62 - .45 * Math.sin(u * Math.PI * .85) + (u > .72 ? (u - .72) * 1.6 : 0) + (hash(seed + 9, Math.floor(u * 22)) - .5) * .08;
    let k;
    if (w2 > ridge) k = .62 + (w2 - ridge) * .5 + (hash(Math.floor(px), Math.floor(py)) - .5) * .12;
    else k = .08 + w2 * .2 + ((u * 9 + w2 * 3) % 1 < .08 ? .2 : 0);
    k = clamp(k);
    const rad = gp * .56 * Math.sqrt(k);
    if (rad > .5) { c.moveTo(px + rad, py); c.arc(px, py, rad, 0, Math.PI * 2); }
  }
  c.fill();
  c.restore();
  c.strokeStyle = P.ink; c.lineWidth = 2; c.strokeRect(ax0, ay0, aw, ah);

  // ---- subtitle line + highlighter ----
  let ss = 40;
  c.font = FD(ss, 700);
  let sw = c.measureText(line).width;
  if (sw > TW - 16) { ss *= (TW - 16) / sw; c.font = FD(ss, 700); sw = c.measureText(line).width; }
  const sy = CH / 2 - 56;
  const q = lit >= 1 ? 1 : Math.floor(lit * 10 + 1e-6) / 10;
  if (q > 0) markerSweep(c, L + sw / 2 + 4, sy, sw + 22, ss * .95, q, { seed: seed + 11, tilt: -0.01 });
  c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(line, L, sy + ss * .04);

  c.restore();
}
