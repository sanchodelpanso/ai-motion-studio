// ---------- bar: one amount as a column torn from coloured paper on a hand-ruled baseline ----------

function brSeed(s) {
  let a = 11;
  [...String(s)].forEach((chr, i) => { a = (a * 31 + chr.charCodeAt(0) * (i + 3)) % 9973; });
  return a + 1;
}

// the column outline: ragged torn long edges sampled by height above the base (so they hold still as it grows),
// a freshly torn top (topSeed), a straight foot; g grows it (the fibre core)
function brColPath(c, w, top, bot, seed, g, jag, topSeed, topJag) {
  const step = 14, x0 = -w / 2 - g, x1 = w / 2 + g;
  const n = Math.max(1, Math.ceil((bot - top) / step));
  const nt = Math.max(3, Math.round(w / 13));
  c.beginPath();
  c.moveTo(x0 + hash(seed, 0) * jag, bot + g * .4);
  for (let k = 1; k < n; k++) c.lineTo(x0 + hash(seed, k) * jag, bot - k * step);
  c.lineTo(x0 + hash(seed, n) * jag, top - g);
  for (let i = 1; i < nt; i++) {
    const yy = top - g + (hash(topSeed, i) - .35) * topJag;
    c.lineTo(lerp(x0, x1, i / nt), Math.min(bot, yy));
  }
  c.lineTo(x1 - hash(seed + 1, n) * jag, top - g);
  for (let k = n - 1; k >= 1; k--) c.lineTo(x1 - hash(seed + 1, k) * jag, bot - k * step);
  c.lineTo(x1 - hash(seed + 1, 0) * jag, bot + g * .4);
  c.closePath();
}

// marker scrawl: letters knocked off the line, uneven stroke width, ink laid twice
function brScrawl(c, str, x, y, size, seed) {
  str = String(str ?? '');
  if (!str) return;
  c.save();
  c.font = FD(size, 700);
  c.textBaseline = 'middle'; c.textAlign = 'left';
  c.lineJoin = 'round';
  const chars = [...str], ws = chars.map(chr => c.measureText(chr).width);
  const tot = ws.reduce((a, b) => a + b, 0);
  let px = x - tot / 2;
  chars.forEach((chr, i) => {
    const r = (hash(seed, i) - .5) * .16, dy = (hash(seed + 5, i) - .5) * size * .12;
    c.save();
    c.translate(px + ws[i] / 2, y + dy); c.rotate(r);
    c.fillStyle = P.ink; c.strokeStyle = P.ink;
    c.fillText(chr, -ws[i] / 2, 0);
    c.lineWidth = size * (.015 + hash(seed + 9, i) * .055);
    c.strokeText(chr, -ws[i] / 2, 0);
    c.globalAlpha *= .45;
    c.fillText(chr, -ws[i] / 2 + .8, .7);
    c.restore();
    px += ws[i];
  });
  c.restore();
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const rise = clamp(ch.rise ?? 0, 0, 1);
  const label = String(p.label ?? '').trim();
  const val = Number(p.value ?? 1) || 0, mx = Number(p.max ?? 1) || 1;
  const tone = String(p.tone ?? 'fail');
  const fore = String(p.forecast ?? 'no') === 'yes';
  const sd = brSeed(label + '|' + val + '|' + mx + '|' + tone + (fore ? '|f' : ''));

  const BASE = 260, AREA = 560, CW = 118;
  const col = tone === 'calm' ? P.calm : tone === 'ink' ? P.ink : P.fail;
  const full = clamp(val / mx, 0, 1) * AREA;
  const stub = Math.min(8, full);

  // ---- in: appear, 4 stepped slam frames, one overshoot frame, 2 shake frames ----
  let dx = 0, dy = 0, sc = 1, a = 1;
  if (vin < 1) {
    const f = Math.min(6, Math.floor(vin * 7 + 1e-6));
    if (f < 4) { const k = (f + 1) / 4; dy = -40 * (1 - k); sc = lerp(1.1, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { sc = 1.06; dy = 3; }
    else { dx = f === 5 ? -5 : 4; dy = f === 5 ? 2 : -1; }
  }

  // ---- rise: stepped 12 fps tears upward, one overshoot frame, 2 shake frames ----
  const RS = .76, NST = 8;
  let h, step, cdx = 0, cdy = 0, landing = false;
  if (rise < RS) {
    step = Math.floor(rise / RS * NST + 1e-6);
    h = stub + (full - stub) * step / NST;
  } else if (rise < 1) {
    const g = Math.min(2, Math.floor((rise - RS) / ((1 - RS) / 3) + 1e-6));
    landing = true; step = NST + 1 + g;
    if (g === 0) h = full + Math.min(18, full * .05);
    else { h = full; cdx = g === 1 ? -5 : 4; cdy = g === 1 ? 2 : -1; }
  } else { h = full; step = 99; }
  const top = BASE - Math.max(h, stub);

  // ---- tremble one frame in four while held ----
  let tx = 0, ty = 0, tr = 0;
  if (vin >= 1 && !landing && (rise <= 0 || rise >= 1)) {
    const fr = Math.floor(stop12((x && x.t) || 0) * 12 + 1e-6);
    if (fr % 4 === 0) { tx = (hash(fr, 3) - .5) * 1.8; ty = (hash(fr, 5) - .5) * 1.4; tr = (hash(fr, 7) - .5) * .3; }
  }

  const rotDeg = p.rot ?? (tone === 'fail' ? -1.5 : tone === 'calm' ? 1.5 : (hash(sd, 2) - .5) * 2.4);
  const rot = (rotDeg + tr) * Math.PI / 180;

  c.save();
  c.globalAlpha *= a;
  c.translate(dx + tx, dy + ty);
  c.translate(0, BASE); c.rotate(rot); c.scale(sc, sc); c.translate(0, -BASE);

  // ---- the column ----
  c.save();
  c.translate(cdx, cdy);
  const topSeed = sd * 3 + step * 17 + 5;
  if (fore) {
    // dashed charcoal marker outline, no fill, no shadow (it is ink)
    const L = -CW / 2, R = CW / 2;
    handLine(c, [[L, BASE], [L, top], [R, top], [R, BASE]], 1, { col: P.ink, lw: 4.5, seed: sd + 3, wob: 1.4, dash: [16, 11] });
    handLine(c, [[L + 1, BASE], [L + 1, top + 1], [R - 1, top + 1], [R - 1, BASE]], 1, { col: P.ink, lw: 2, seed: sd + 7, wob: 1.6, dash: [10, 17], a: .45 });
  } else {
    // hard shadow
    c.save(); c.translate(SH, SH);
    brColPath(c, CW, top, BASE, sd, 2.5, 5, topSeed, 9);
    c.fillStyle = P.shadow; c.fill(); c.restore();
    // white fibre core at the torn edges
    brColPath(c, CW, top, BASE, sd, 2.5, 5, topSeed, 9);
    c.fillStyle = P.card; c.fill();
    // the coloured paper face
    c.save();
    brColPath(c, CW, top, BASE, sd + 9, 0, 7, topSeed + 3, 12);
    c.fillStyle = col; c.fill();
    c.clip();
    // faint fibre texture: grain and a few long fibres
    if (typeof texture === 'function') {
      c.save();
      c.globalAlpha *= .2;
      c.fillStyle = texture('grain', { col: P.card, size: 3, density: .14 });
      c.fillRect(-CW / 2 - 6, top - 12, CW + 12, BASE - top + 16);
      c.restore();
    }
    c.strokeStyle = P.card; c.lineWidth = 1.4; c.globalAlpha *= .12;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const fx = -CW / 2 + 10 + hash(sd + 21, i) * (CW - 20);
      const fy = BASE - hash(sd + 23, i) * AREA;
      const fl = 30 + hash(sd + 25, i) * 70;
      c.moveTo(fx, fy); c.lineTo(fx + (hash(sd + 27, i) - .5) * 6, fy - fl);
    }
    c.stroke();
    c.restore();
  }
  c.restore();

  // ---- the short hand-ruled charcoal baseline ----
  if (!fore || label) {
    handLine(c, [[-84, BASE + 1], [84, BASE + 2]], 1, { col: P.ink, lw: 4.5, seed: sd + 41, wob: 1.2 });
    handLine(c, [[-78, BASE + 3], [80, BASE + 2.5]], 1, { col: P.ink, lw: 2, seed: sd + 43, wob: 1.4, a: .5 });
  }

  // ---- the foot label, scrawled in marker ----
  if (label) {
    let size = 30;
    c.save();
    c.font = FD(size, 700);
    const tw = c.measureText(label).width;
    c.restore();
    if (tw > 172) size *= 172 / tw;
    brScrawl(c, label, 0, BASE + 22, size, sd + 11);
  }

  c.restore();
}
