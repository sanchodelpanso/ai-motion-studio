function _alClip(c, x0, x1, y0, y1, fn) {
  if (x1 <= x0) return;
  c.save();
  c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  fn();
  c.restore();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in || 0);
  if (inn <= 0) return;
  const pu = clamp(ch.pulse || 0);
  const f = Math.sin(Math.PI * pu); // 0 → 1 at 0.5 → 0

  const text = String(p.text != null ? p.text : 'Machine speed & hardware control');
  let size = 26;
  const m0 = hudMeasure(c, text, size);
  if (m0 > 480) size *= 480 / m0;
  const tw = hudMeasure(c, text, size);

  // keep strip + end ticks inside the 600 × 40 box
  const hw = Math.min(272, tw / 2 + 30), hh = 15;
  const k1 = clamp(inn / 0.3), kt = expo(k1);
  const k2 = clamp((inn - 0.3) / 0.7), kr = eio(k2);
  const ex = hw * kt;

  c.save();

  // faint glass strip
  if (kt > 0) {
    c.save();
    c.globalAlpha = 0.32 * kt + 0.15 * f;
    c.fillStyle = P.glass;
    c.fillRect(-ex, -hh, ex * 2, hh * 2);
    c.restore();
  }

  // thin rails top and bottom, opening from centre
  const railA = 0.85 * kt;
  hudPath(c, [[-ex, -hh], [ex, -hh]], 1, { col: P.structure, lw: 1, a: railA, bloom: 0, head: false });
  hudPath(c, [[-ex, hh], [ex, hh]], 1, { col: P.structure, lw: 1, a: railA, bloom: 0, head: false });

  // corner brackets
  brackets(c, 0, 0, 1, { w: ex * 2, h: hh * 2, p: k1, col: P.live, a: 0.9, len: 8, lw: 1.2 });

  // end ticks, snapping out from the centre
  const tickCol = mixHex(P.live, P.hot, f * 0.6);
  for (const s of [-1, 1]) {
    const tx = s * (ex + 8);
    hudPath(c, [[tx, -hh + 4], [tx, hh - 4]], 1, { col: tickCol, lw: 1.5, a: kt, head: false, split: f > 0.3 });
    hudPath(c, [[tx, 0], [tx + s * 7, 0]], 1, { col: tickCol, lw: 1.2, a: kt, head: false });
  }

  // type reveal behind a white-hot scan head
  if (k2 > 0) {
    const x0 = -tw / 2, rx = x0 - 6 + (tw + 12) * kr;
    const col = mixHex(P.live, P.hot, f * 0.85);
    const Y0 = -hh - 10, Y1 = hh + 10;

    _alClip(c, x0 - 20, rx, Y0, Y1, () => {
      if (f > 0.02) {
        hudText(c, text, -1.5 * f, 1, { size, col: P.fault, align: 'center', a: 0.35 * f, bloom: 0 });
        hudText(c, text, 1.5 * f, 1, { size, col: P.live, align: 'center', a: 0.35 * f, bloom: 0 });
      }
      hudText(c, text, 0, 1, { size, col, align: 'center', a: 1, bloom: 1 + f * 0.8 });
    });

    // freshly revealed type still white-hot just behind the head, cooling to cyan
    if (k2 < 1) {
      const n = 5, trail = 48;
      for (let i = 0; i < n; i++) {
        const a0 = rx - trail * (i + 1) / n, a1 = rx - trail * i / n;
        _alClip(c, a0, a1, Y0, Y1, () => {
          hudText(c, text, 0, 1, { size, col: P.hot, align: 'center', a: 0.9 * (1 - i / n), bloom: 1.2 });
        });
      }
      hudPath(c, [[rx, -hh + 2], [rx, hh - 2]], 1, { col: P.hot, lw: 1.5, a: 1, head: false, bloom: 1.5 });
    }
  }

  c.restore();
}
