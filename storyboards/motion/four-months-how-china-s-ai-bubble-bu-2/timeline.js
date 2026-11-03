// timeline: a narrow torn strip of kraft paper with a hard shadow, a hand-ruled charcoal
// baseline, a short tick at each month and the month names in small condensed charcoal caps
// evenly spaced under their ticks. "in" tears the strip on left to right in stepped frames,
// then the ticks and names land one per stop-motion frame.

const TL_L = -436, TL_R = 436, TL_TOP = -19, TL_BOT = 19, TL_BASE = -9;

function tlSeed(str) {
  let s = 17;
  for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) % 9973;
  return s;
}

// the strip outline up to xe: torn top and bottom, a ragged tear at the leading end while it tears on
function tlPath(c, xe, seed, inset, open) {
  const step = 11, n = Math.max(1, Math.ceil((xe - TL_L) / step));
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const px = Math.min(xe, TL_L + i * step);
    let py = TL_TOP + hash(seed, i) * 3.5 + inset;
    if (i % 4 === 1) py += hash(seed + 3, i) * 2;
    i ? c.lineTo(px, py) : c.moveTo(TL_L + inset * .6, py);
  }
  if (open) {
    const m = 6;
    for (let j = 1; j < m; j++) {
      const py = lerp(TL_TOP + inset, TL_BOT - inset, j / m);
      c.lineTo(xe - inset + (hash(seed + 7, j + Math.round(xe)) - .5) * 9, py);
    }
  }
  for (let i = n; i >= 0; i--) {
    const px = Math.min(xe, TL_L + i * step);
    let py = TL_BOT - hash(seed + 11, i) * 3.5 - inset;
    if (i % 5 === 2) py -= hash(seed + 13, i) * 2;
    c.lineTo(i === 0 ? TL_L + inset * .6 : px, py);
  }
  c.closePath();
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1);
  if (v <= 0) return;
  const months = String(p.text ?? '').split(/\s+/).filter(Boolean);
  const N = months.length, seed = tlSeed(String(p.text ?? '') + 'tl');

  // stepped tear-on of the strip over the first part of the channel
  const TEAR = N ? .55 : 1, FR = 8;
  const u = clamp(v / TEAR), k = v >= 1 ? 1 : Math.min(1, Math.ceil(u * FR - 1e-6) / FR);
  if (k <= 0) return;
  const open = k < 1, xe = lerp(TL_L, TL_R, k);

  c.save();
  c.rotate((p.tilt ?? -1) * Math.PI / 180);

  // hard shadow
  c.save();
  c.translate(SH, SH);
  tlPath(c, xe, seed, 0, open); c.fillStyle = P.shadow; c.fill();
  c.restore();

  // white fibre torn edge, kraft core
  tlPath(c, xe, seed, 0, open); c.fillStyle = P.card; c.fill();
  c.save();
  tlPath(c, xe, seed + 1, 2.2, open); c.fillStyle = P.kraft; c.fill(); c.clip();
  // paper fibres and grain
  c.fillStyle = P.flute; c.globalAlpha = .35;
  for (let i = 0; i < 26; i++) {
    const fx = TL_L + hash(seed + 21, i) * (TL_R - TL_L), fy = TL_TOP + 4 + hash(seed + 23, i) * (TL_BOT - TL_TOP - 8);
    c.fillRect(fx, fy, 18 + hash(seed + 25, i) * 40, 1.2);
  }
  c.globalAlpha = .22;
  c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .08 });
  c.fillRect(TL_L, TL_TOP, TL_R - TL_L, TL_BOT - TL_TOP);
  c.restore();

  // hand-ruled charcoal baseline, laid with the strip
  const bx0 = TL_L + 14, bx1 = TL_R - 14;
  const bEnd = Math.min(bx1, xe - 8);
  if (bEnd > bx0) handLine(c, [[bx0, TL_BASE], [bEnd, TL_BASE]], 1, { col: P.ink, lw: 2.6, seed: seed + 31, wob: .7 });

  // ticks and month names, one per stop-motion frame once the strip is down
  if (N) {
    const mx0 = TL_L + 46, mx1 = TL_R - 46;
    const shown = v >= 1 ? N : Math.floor(clamp((v - TEAR) / (1 - TEAR)) * N + 1e-6) + (v >= TEAR ? 1 : 0);
    const cnt = Math.min(N, shown);
    c.font = FD(13, 700);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < cnt; i++) {
      const tx = N > 1 ? lerp(mx0, mx1, i / (N - 1)) : 0;
      const fresh = v < 1 && i === cnt - 1;
      const sc = fresh ? 1.14 : 1;
      handLine(c, [[tx, TL_BASE - 1], [tx + (hash(seed + 41, i) - .5) * 1.2, TL_BASE + 7]], 1, { col: P.ink, lw: 2.2, seed: seed + 43 + i, wob: .3 });
      c.save();
      c.translate(tx, 8.5);
      c.rotate((hash(seed + 47, i) - .5) * .03);
      c.scale(sc, sc);
      c.fillStyle = P.ink;
      const str = months[i].toUpperCase();
      if ('letterSpacing' in c) c.letterSpacing = '0.6px';
      c.fillText(str, 0, 0);
      c.restore();
    }
  }

  c.restore();
}
