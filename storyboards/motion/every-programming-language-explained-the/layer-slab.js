function _lsSeg(v, a, b) { return clamp((v - a) / (b - a)); }

function draw(c, p, ch, x) {
  const inn = clamp(ch.in || 0);
  if (inn <= 0) return;
  const pulse = clamp(ch.pulse || 0), cover = clamp(ch.cover || 0), bp = clamp(ch.blockpulse || 0);
  const n = Math.max(0, Math.round(p.blocks || 0));

  // geometry: front face plus a thin parallelogram top face receding up and to the right
  const fx0 = -360, fx1 = 344, fy0 = -30, fy1 = 55, sk = 16, ty = -55;
  const mx = (fx0 + fx1) / 2;

  // phases of the entrance
  const kFront = eout(_lsSeg(inn, 0, 0.6));
  const kTop = eout(_lsSeg(inn, 0.45, 0.85));
  const kBr = _lsSeg(inn, 0.6, 1);
  const d = _lsSeg(inn, 0.15, 0.95);
  const oy = lerp(-12, 0, eout(d)) + 1.5 * Math.sin(Math.PI * _lsSeg(d, 0.6, 1));
  const a = clamp(inn * 3);

  const pk = Math.sin(Math.PI * pulse);
  const col = mixHex(P.live, P.hot, pk);
  const dimCol = mixHex(col, P.structure, 0.45);

  c.save();
  c.translate(0, oy);

  // faint inner fill and bloom
  c.save();
  c.globalAlpha = a * 0.22 * kFront;
  c.fillStyle = P.glass;
  c.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  c.globalAlpha = a * 0.16 * kTop;
  c.beginPath();
  c.moveTo(fx0, fy0); c.lineTo(fx1, fy0); c.lineTo(fx1 + sk, ty); c.lineTo(fx0 + sk, ty); c.closePath();
  c.fill();
  const g = c.createLinearGradient(0, fy0, 0, fy1);
  g.addColorStop(0, P.glass + '00');
  g.addColorStop(1, P.glass + '60');
  c.globalAlpha = a * kFront * (0.5 + pk * 0.5);
  c.fillStyle = g;
  c.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  c.restore();

  // top face: dimmer, thinner
  if (kTop > 0) {
    const o = { col: dimCol, lw: 1, a: a * 0.8, bloom: 0.4, head: true };
    hudPath(c, [[fx0, fy0], [fx0 + sk, ty], [mx + sk, ty]], kTop, o);
    hudPath(c, [[fx1, fy0], [fx1 + sk, ty], [mx + sk, ty]], kTop, o);
  }

  // front edges: from bottom centre outward and up
  const fo = { col, lw: 1.5, a, bloom: 1 + pk * 0.8, split: pk > 0.6 };
  hudPath(c, [[mx, fy1], [fx0, fy1], [fx0, fy0], [mx, fy0]], kFront, fo);
  hudPath(c, [[mx, fy1], [fx1, fy1], [fx1, fy0], [mx, fy0]], kFront, fo);

  // corner brackets on the front corners
  if (kBr > 0) {
    brackets(c, mx, (fy0 + fy1) / 2, 1, { w: fx1 - fx0 + 14, h: fy1 - fy0 + 14, p: kBr, col, a, len: 14, lw: 1.3 });
  }

  // large glass blocks
  if (n > 0 && (cover > 0 || (bp > 0 && bp < 1))) {
    const ix0 = fx0 + 14, ix1 = fx1 - 14, iy0 = fy0 + 10, iy1 = fy1 - 10;
    const gap = 10, bw = (ix1 - ix0 - gap * (n - 1)) / n;
    const dur = Math.min(1, 1.4 / n);
    const sp = n > 1 ? (1 - dur) / (n - 1) : 0;
    const pdur = n > 1 ? 0.5 : 1, psp = n > 1 ? 0.5 / (n - 1) : 0;
    for (let i = 0; i < n; i++) {
      const lp = _lsSeg(bp, i * psp, i * psp + pdur);
      const v = Math.sin(Math.PI * lp);
      let k = _lsSeg(cover, i * sp, i * sp + dur);
      // blocks not yet laid by cover still show as a passing ghost while the brightening runs through
      let ga = 1;
      if (k <= 0) {
        if (v <= 0.001) continue;
        k = 1; ga = v;
      }
      const s = eout(_lsSeg(k, 0, 0.7));
      const flash = (k >= 0.7 && ga === 1 && cover < 1) ? 1 - eout(_lsSeg(k, 0.7, 1)) : 0;
      const tx = ix0 + i * (bw + gap);
      const bx = lerp(ix0, tx, s), w = bw * s;
      if (w < 1) continue;
      const heat = Math.max(flash, v * 0.85, pk * 0.6);
      const bc = mixHex(P.live, P.hot, heat);
      const ba = a * ga;
      c.save();
      c.globalAlpha = ba * (0.34 + 0.25 * v + 0.2 * flash);
      c.fillStyle = P.glass;
      c.fillRect(bx, iy0, w, iy1 - iy0);
      if (heat > 0.05) {
        c.globalAlpha = ba * heat * 0.12;
        c.fillStyle = bc;
        c.fillRect(bx, iy0, w, iy1 - iy0);
      }
      c.restore();
      hudPath(c, [[bx, iy0], [bx + w, iy0], [bx + w, iy1], [bx, iy1]], 1,
        { col: bc, lw: 1.6, a: ba, closed: true, head: false, bloom: 1.1 + heat, split: heat > 0.6 });
      // leading edge glint while sliding
      if (s < 1) {
        hudPath(c, [[bx + w, iy0], [bx + w, iy1]], 1, { col: P.hot, lw: 1.5, a: ba * (1 - s), head: false });
      }
    }
  }

  c.restore();
}
