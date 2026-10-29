function _mrRect(cx, cy, w, h) {
  const W2 = w / 2, H2 = h / 2;
  return [[cx - W2, cy - H2], [cx + W2, cy - H2], [cx + W2, cy + H2], [cx - W2, cy + H2]];
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0);
  if (inn <= 0) return;

  const N = 16, CW = 50, CH = 64, GAP = 6, TOT = N * CW + (N - 1) * GAP;
  const defVals = ["0","0","0","0","0","0","0","5","0","0","0","0","0","0","0","0"];
  const vals0 = Array.isArray(p.values) ? p.values : defVals;
  const writes = Array.isArray(p.writes) ? p.writes : [[3, "7"], [12, "12"]];
  const reads = Array.isArray(p.reads) ? p.reads : [3, 7];

  // vertical placement: cells at the top of the box, address labels beneath
  const boxTop = (Array.isArray(p.box) && typeof p.box[1] === 'number') ? p.box[1] : -32;
  const cy = boxTop + CH / 2;
  const ly = cy + CH / 2 + 20;

  const scan = clamp(ch.scan ?? 0);
  const wN = Math.max(0, ch.writes ?? 0);
  const rd = eio(clamp(ch.read ?? 0));

  // per-cell value / state / flash
  const vals = [], state = [], flash = [];
  for (let i = 0; i < N; i++) {
    const v = vals0[i] != null ? String(vals0[i]) : '0';
    vals.push(v); state.push(v !== '0' ? 'live' : 'dim'); flash.push(0);
  }
  writes.forEach((wr, j) => {
    if (!Array.isArray(wr)) return;
    const idx = wr[0] | 0;
    if (idx < 0 || idx >= N) return;
    const f = clamp(wN - j);
    if (f <= 0) return;
    if (f >= 0.5) { vals[idx] = String(wr[1]); state[idx] = 'live'; }
    if (f < 1) flash[idx] = Math.max(flash[idx], Math.sin(Math.PI * f));
  });

  const sx = lerp(-TOT / 2 - 30, TOT / 2 + 30, scan);
  const scanOn = scan > 0 && scan < 1;

  c.save();
  for (let i = 0; i < N; i++) {
    const cx = -TOT / 2 + CW / 2 + i * (CW + GAP);
    const d = Math.abs(i - 7.5);
    const start = (d - 0.5) / 7 * 0.55;
    const pk = clamp((inn - start) / 0.45);
    if (pk <= 0) continue;

    const fl = flash[i];
    glassCell(c, cx, cy, 1, { w: CW, h: CH, text: vals[i], state: state[i], flash: fl * 0.9, in: pk });

    const pts = _mrRect(cx, cy, CW, CH);

    // write flash: white-hot edge
    if (fl > 0) hudPath(c, pts, 1, { col: P.hot, a: fl, lw: 1.5, closed: true, head: false, bloom: 1.8, split: fl > 0.6 });

    // read: near white-hot edges, stronger bloom
    if (rd > 0 && reads.indexOf(i) >= 0) {
      const col = mixHex(P.live, P.hot, 0.8 * rd);
      c.save(); c.globalAlpha = 0.18 * rd * pk; c.fillStyle = P.live; c.shadowColor = P.live; c.shadowBlur = 30 * rd;
      c.fillRect(cx - CW / 2, cy - CH / 2, CW, CH); c.restore();
      hudPath(c, pts, 1, { col, a: rd * pk, lw: 1.5 + 0.5 * rd, closed: true, head: false, bloom: 1 + 1.5 * rd, split: rd > 0.7 });
      hudText(c, vals[i], cx, cy, { size: 18, col: mixHex(P.live, P.hot, 0.7 * rd), align: 'center', a: rd * clamp(pk * 2 - 1), bloom: 1 + rd });
    }

    // scan: brighten edges as the sweep passes
    if (scanOn) {
      const e = clamp(1 - Math.abs(cx - sx) / 48);
      if (e > 0) hudPath(c, pts, 1, { col: mixHex(P.live, P.hot, e), a: e * pk, lw: 1.5, closed: true, head: false, bloom: 1 + e });
    }

    // address label fades up just after its cell
    const la = clamp((pk - 0.5) / 0.5);
    if (la > 0) {
      const lab = '0x' + i.toString(16).toUpperCase().padStart(2, '0');
      hudText(c, lab, cx, ly, { size: 11, col: P.muted, align: 'center', a: la * 0.6, bloom: 0.3 });
    }
  }

  // the sweep itself
  if (scanOn) {
    const ea = clamp(scan / 0.06) * clamp((1 - scan) / 0.06);
    hudPath(c, [[sx, cy - CH / 2 - 8], [sx, cy + CH / 2 + 8]], 1, { col: P.hot, a: ea * inn, lw: 1.5, head: false, bloom: 1.6, split: true });
    c.save();
    c.globalAlpha = 0.12 * ea * inn; c.fillStyle = P.live;
    c.fillRect(sx - 14, cy - CH / 2, 14, CH);
    c.restore();
  }
  c.restore();
}
