function _chipSeg(v, a, b) { return clamp((v - a) / (b - a)); }

function _chipRect(hw, hh, ox = 0, oy = 0) {
  return [[ox - hw, oy - hh], [ox + hw, oy - hh], [ox + hw, oy + hh], [ox - hw, oy + hh]];
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0), op = clamp(ch.open ?? 0);
  if (inn <= 0) return;
  const fw = p.frameW ?? 940, fh = p.frameH ?? 150;
  const t = (x && x.t) || 0;

  // in: fade up from black while edges draw on
  const a = clamp(inn * 2.2);
  const dOut = eout(clamp(inn * 1.25));
  const dLid = eout(clamp(inn * 1.4 - 0.2));
  const dSil = eout(clamp(inn * 1.6 - 0.45));
  const pinIn = eout(clamp(inn * 1.8 - 0.8));

  // open phases
  const kPin = eio(_chipSeg(op, 0, 0.35));
  const kLid = eio(_chipSeg(op, 0.15, 0.6));
  const kSt = eio(_chipSeg(op, 0.4, 1));

  const hw = lerp(110, fw / 2, kSt), hh = lerp(110, fh / 2, kSt);
  const d = 10 * (1 - kSt); // package thickness, seen slightly from above

  c.save();

  // faint inner fill of the glass package
  c.save();
  c.globalAlpha = a * lerp(0.28, 0.08, kSt);
  c.fillStyle = P.glass;
  c.fillRect(-hw, -hh, hw * 2, hh * 2);
  c.restore();

  // front face (thickness) — dim structure
  if (d > 0.3) {
    hudPath(c, [[-hw, hh], [-hw, hh + d], [hw, hh + d], [hw, hh]], dOut,
      { col: mixHex(P.live, P.structure, 0.5), lw: 1, a: a * 0.7 * (1 - kSt), bloom: 0, head: false });
  }

  // outer edge → dim thin frame
  hudPath(c, _chipRect(hw, hh), dOut, {
    col: P.live, closed: true,
    lw: lerp(1.5, 1, kSt),
    a: a * lerp(1, 0.3, kSt),
    bloom: lerp(1, 0.35, kSt),
    split: inn >= 1 && kSt < 0.02,
  });

  // lid: splits along its vertical middle and slides apart
  const lidA = a * (1 - kLid);
  if (lidA > 0.001) {
    const L = 82, s = kLid * 140;
    const left = [[-s, -L], [-s - L, -L], [-s - L, L], [-s, L]];
    const right = [[s, -L], [s + L, -L], [s + L, L], [s, L]];
    hudPath(c, left, dLid, { col: P.live, lw: 1.2, a: lidA * 0.85, bloom: 0.7 });
    hudPath(c, right, dLid, { col: P.live, lw: 1.2, a: lidA * 0.85, bloom: 0.7 });
    if (kLid > 0.01) {
      // the seam where it parted
      hudPath(c, [[-s, -L], [-s, L]], 1, { col: P.muted, lw: 1, a: lidA * 0.6, bloom: 0.4, head: false });
      hudPath(c, [[s, -L], [s, L]], 1, { col: P.muted, lw: 1, a: lidA * 0.6, bloom: 0.4, head: false });
    }
  }

  // inner silicon square
  const silA = a * (1 - kLid);
  if (silA > 0.001 && dSil > 0) {
    const S = 48, hum = 0.9 + 0.1 * Math.sin(t * 1.6);
    c.save();
    c.globalAlpha = silA * 0.45 * dSil;
    c.fillStyle = P.glass;
    c.fillRect(-S, -S, S * 2, S * 2);
    c.globalAlpha = silA * 0.08 * hum * dSil;
    c.fillStyle = P.live;
    c.fillRect(-S + 6, -S + 6, S * 2 - 12, S * 2 - 12);
    c.restore();
    hudPath(c, _chipRect(S, S), dSil, { col: P.live, closed: true, lw: 1.5, a: silA * hum, bloom: 1 });
  }

  // pin ticks on all four sides, retracting on open
  const pl = 20 * pinIn * (1 - kPin);
  if (pl > 0.4) {
    const pa = a * (1 - kPin * 0.6);
    const n = 7, gap = 26;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * gap;
      const pins = [
        [[u, -hh], [u, -hh - pl]],
        [[u, hh + d], [u, hh + d + pl]],
        [[-hw, u], [-hw - pl, u]],
        [[hw, u], [hw + pl, u]],
      ];
      for (const pts of pins) hudPath(c, pts, 1, { col: P.live, lw: 1.2, a: pa, bloom: 0.6, head: false });
    }
  }

  c.restore();
}
