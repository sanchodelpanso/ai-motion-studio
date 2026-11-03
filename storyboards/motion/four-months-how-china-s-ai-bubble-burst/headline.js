// ---- headline: a torn newsprint scrap, condensed black caps over ruled grey body columns ----

function hlSplit(c, words) {
  // balance two lines: choose the break that minimises the longer line
  let best = 1, bw = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = c.measureText(words.slice(0, i).join(' ')).width, b = c.measureText(words.slice(i).join(' ')).width;
    const m = Math.max(a, b);
    if (m < bw) { bw = m; best = i; }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0); if (v <= 0) return;
  const seed = Math.floor(p.seed ?? 1);
  const txt = String(p.text ?? '').toUpperCase().trim();

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames
  let dx = 0, dy = 0, s = 1, a = 1;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7));
    if (f < 4) { const k = (f + 1) / 4; dy = -48 * (1 - k); s = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { s = .96; dy = 4; }
    else { dx = f === 5 ? -4 : 3; dy = f === 5 ? 1 : -1; }
  }
  const sgn = (((seed % 3) + 3) % 3) === 2 ? 1 : -1;
  const rot = sgn * (1.8 + hash(seed, 3) * 1.2) * Math.PI / 180;

  // geometry (box 420 × 130)
  const OW = 420, OH = 130, IW = 410, IH = 120, pad = 16;
  const outer = () => tornRectPath(c, OW, OH, seed * 3, 5, 11);
  const inner = () => tornRectPath(c, IW, IH, seed * 3 + 1, 3, 13);

  c.save();
  c.globalAlpha *= a;

  // hard shadow, screen-space down-right
  c.save();
  c.translate(dx + SH, dy + SH); c.rotate(rot); c.scale(s, s);
  outer(); c.fillStyle = P.shadow; c.fill();
  c.restore();

  c.translate(dx, dy); c.rotate(rot); c.scale(s, s);

  // lighter fibre core at the torn edge, then the off-white newsprint
  outer(); c.fillStyle = P.card; c.fill();
  inner(); c.fillStyle = P.bg; c.fill();

  c.save();
  inner(); c.clip();
  if (typeof texture === 'function') {
    c.globalAlpha = a * .22;
    c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
    c.fillRect(-IW / 2, -IH / 2, IW, IH);
    c.globalAlpha = a;
  }

  const L = -IW / 2 + pad, R = IW / 2 - pad, T = -IH / 2, avail = R - L;

  // page rules above the headline
  c.fillStyle = P.ink;
  c.fillRect(L, T + 11, avail, 3);
  c.fillRect(L, T + 17, avail, 1.2);

  // fit the headline: one line if it reads big enough, else two balanced lines
  let lines = txt ? [txt] : [], size = 50;
  if (txt) {
    c.font = FD(100, 700);
    const tw = c.measureText(txt).width / 100;
    size = Math.min(50, avail / Math.max(tw, .01));
    const words = txt.split(/\s+/);
    if (size < 30 && words.length > 1) {
      lines = hlSplit(c, words);
      const lw = Math.max(...lines.map(l => c.measureText(l).width)) / 100;
      size = Math.min(30, avail / Math.max(lw, .01));
    }
  }
  const lh = size * 1.0, hTop = T + 25;
  c.font = FD(size, 700);
  c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'middle';
  lines.forEach((ln, i) => c.fillText(ln, L, hTop + lh * (i + .5) + size * .04));

  // ruled columns of grey body lines
  const by = hTop + lh * Math.max(1, lines.length) + 6;
  const cols = 2, cg = 16, cw = (avail - cg * (cols - 1)) / cols;
  c.globalAlpha = a * .5; c.fillStyle = P.muted;
  for (let k = 0; k < cols; k++) {
    for (let r = 0; by + r * 10 + 4 < IH / 2 - 6; r++) {
      c.fillRect(L + k * (cw + cg), by + r * 10, hash(seed + k, r) < .18 ? cw * .55 : cw, 4);
    }
  }
  // thin column rule
  c.globalAlpha = a * .35;
  c.fillRect(L + cw + cg / 2 - .5, by - 2, 1, IH / 2 - by - 4);
  c.restore();

  c.restore();
}
