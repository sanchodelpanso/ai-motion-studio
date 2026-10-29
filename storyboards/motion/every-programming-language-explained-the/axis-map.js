function _sg(v, a, b) { return clamp((v - a) / (b - a)); }

function _axGeom() {
  const ox = -296, oy = 252, xe = 300, ye = -252;
  const gx0 = ox, gy0 = oy, gx1 = 274, gy1 = -226;
  return { ox, oy, xe, ye, gx0, gy0, gx1, gy1 };
}

function _axGrid(c, G, col, a, lw, bloom, prog) {
  const cols = 6, rows = 5, cw = (G.gx1 - G.gx0) / cols, rh = (G.gy0 - G.gy1) / rows;
  for (let i = 1; i <= rows; i++) {
    const y = G.gy0 - i * rh;
    const pk = prog ? clamp((prog - (i - 1) * 0.09) / 0.5) : 1;
    hudPath(c, [[G.gx0, y], [G.gx1, y]], pk, { col, lw, a, bloom, head: false, dash: [4, 7] });
  }
  for (let j = 1; j <= cols; j++) {
    const x = G.gx0 + j * cw;
    const pk = prog ? clamp((prog - 0.12 - (j - 1) * 0.07) / 0.5) : 1;
    hudPath(c, [[x, G.gy0], [x, G.gy1]], pk, { col, lw, a, bloom, head: false, dash: [4, 7] });
  }
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in || 0);
  if (inn <= 0) return;
  const xa = clamp(ch.xaxis || 0), ya = clamp(ch.yaxis || 0);
  const xp = clamp(ch.xpulse || 0), yp = clamp(ch.ypulse || 0);
  const sw = clamp(ch.sweep || 0), pr = clamp(ch.probe || 0);
  const G = _axGeom();
  const Lx = G.xe - G.ox, Ly = G.oy - G.ye;
  const dimCol = mixHex(P.structure, P.live, 0.45);
  const gridCol = mixHex(P.structure, P.live, 0.18);
  c.save();

  // --- grid (under everything)
  const gk = _sg(inn, 0.35, 0.88);
  if (gk > 0) _axGrid(c, G, gridCol, 0.8, 0.8, 0.3, gk);

  // --- sweep
  if (sw > 0 && sw < 1 && inn >= 1) {
    const env = clamp(sw / 0.08) * clamp((1 - sw) / 0.08);
    const Wg = G.gx1 - G.gx0, Hg = G.gy0 - G.gy1, d = sw * (Wg + Hg), B = 2000;
    const pt = (u, v) => [G.gx0 + u, G.gy0 - v];
    c.save();
    c.beginPath(); c.rect(G.gx0, G.gy1, Wg, Hg); c.clip();
    const a0 = pt(d + B, -B), a1 = pt(-B, d + B);
    hudPath(c, [a0, a1], 1, { col: P.live, lw: 40, a: env * 0.05, bloom: 0, head: false });
    hudPath(c, [a0, a1], 1, { col: P.live, lw: 10, a: env * 0.1, bloom: 0, head: false });
    hudPath(c, [a0, a1], 1, { col: P.live, lw: 1.2, a: env * 0.55, bloom: 1, head: false });
    c.beginPath();
    const b = 46, q = [pt(d - b + B, -B), pt(d + b + B, -B), pt(-B, d + b + B), pt(-B, d - b + B)];
    c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) c.lineTo(q[i][0], q[i][1]); c.closePath();
    c.clip();
    _axGrid(c, G, P.live, env * 0.55, 1, 0.8, 0);
    c.restore();
  }

  // --- axes draw-on (dim)
  const axp = eout(_sg(inn, 0, 0.45));
  hudPath(c, [[G.ox, G.oy], [G.xe, G.oy]], axp, { col: dimCol, lw: 1.2, a: 1, bloom: 0.4 });
  hudPath(c, [[G.ox, G.oy], [G.ox, G.ye]], axp, { col: dimCol, lw: 1.2, a: 1, bloom: 0.4 });

  // --- lit axes
  if (xa > 0) hudPath(c, [[G.ox, G.oy], [G.xe, G.oy]], Math.min(xa, axp), { col: P.live, lw: 1.8, split: true, bloom: 1.2 });
  if (ya > 0) hudPath(c, [[G.ox, G.oy], [G.ox, G.ye]], Math.min(ya, axp), { col: P.live, lw: 1.8, split: true, bloom: 1.2 });

  // --- ticks
  const penv = (v) => clamp(v / 0.05) * clamp((1 - v) / 0.05);
  const tickSet = (vertical, lit, pulse) => {
    const L = vertical ? Ly : Lx, step = (L - 28) / 12;
    for (let i = 1; i <= 12; i++) {
      const dist = i * step, f = dist / L;
      if (axp * L < dist) continue;
      const tx = vertical ? G.ox : G.ox + dist, ty = vertical ? G.oy - dist : G.oy;
      const tl = i % 3 === 0 ? 12 : 7;
      const end = vertical ? [tx + tl, ty] : [tx, ty - tl];
      const on = lit >= f;
      const k = clamp((lit - f) / 0.07);
      const blink = on && k < 1 ? Math.sin(Math.PI * k) : 0;
      const pb = pulse > 0 && pulse < 1 ? clamp(1 - Math.abs(pulse - f) / 0.05) * penv(pulse) : 0;
      const hb = Math.max(blink, pb);
      let col = on ? P.live : dimCol;
      if (hb > 0) col = mixHex(on ? P.live : mixHex(dimCol, P.live, hb), P.hot, hb);
      hudPath(c, [[tx, ty], end], 1, {
        col, lw: on || hb > 0 ? 1.4 : 1, a: on || hb > 0 ? 1 : 0.9,
        bloom: on ? 0.8 + hb : hb, head: false,
      });
    }
  };
  tickSet(false, xa, xp);
  tickSet(true, ya, yp);

  // --- chevrons
  const chev = (vertical, lit) => {
    const sh = clamp((axp - 0.96) / 0.04);
    if (sh <= 0) return;
    const on = _sg(lit, 0.9, 0.97), fl = Math.sin(Math.PI * _sg(lit, 0.9, 1));
    let col = mixHex(dimCol, P.live, on);
    if (fl > 0) col = mixHex(col, P.hot, fl);
    const tip = vertical ? [G.ox, G.ye] : [G.xe, G.oy], l = 12, s = 7;
    const pts = vertical
      ? [[tip[0] - s, tip[1] + l], tip, [tip[0] + s, tip[1] + l]]
      : [[tip[0] - l, tip[1] - s], tip, [tip[0] - l, tip[1] + s]];
    hudPath(c, pts, 1, { col, lw: on > 0 ? 1.8 : 1.2, a: sh, bloom: 0.4 + on + fl, head: false, split: on > 0.5 });
    if (fl > 0.05) dot(c, tip[0], tip[1], 3 + fl * 2, { fill: P.hot, shadow: false, a: fl * sh });
  };
  chev(false, xa);
  chev(true, ya);

  // --- corner brackets
  const bk = _sg(inn, 0.85, 1);
  if (bk > 0) {
    brackets(c, (G.gx0 + G.gx1) / 2, (G.gy0 + G.gy1) / 2, 1, {
      w: G.gx1 - G.gx0 + 16, h: G.gy0 - G.gy1 + 16, p: bk, len: 18, lw: 1,
      col: mixHex(P.structure, P.live, 0.45), a: 0.75,
    });
  }

  // --- pulses
  const packet = (vertical, v) => {
    if (v <= 0 || v >= 1) return;
    const env = penv(v), L = vertical ? Ly : Lx;
    const at = (f) => vertical ? [G.ox, G.oy - f * L] : [G.ox + f * L, G.oy];
    const t0 = Math.max(0, v - 0.12);
    hudPath(c, [at(t0), at((t0 + v) / 2), at(v)], 1, { col: P.live, lw: 2.4, a: env, head: false, bloom: 1.4 });
    const [hx, hy] = at(v);
    c.save(); c.globalAlpha = env * 0.3; c.fillStyle = P.live;
    c.beginPath(); c.arc(hx, hy, 12, 0, Math.PI * 2); c.fill(); c.restore();
    dot(c, hx, hy, 4, { fill: P.hot, shadow: false, a: env });
  };
  packet(false, xp);
  packet(true, yp);

  // --- probe reticle
  if (pr > 0 && pr < 1) {
    const C = [(G.gx0 + G.gx1) / 2, (G.gy0 + G.gy1) / 2];
    const S = [C, [-170, 130], [130, -90], [-80, -150], [170, 95]];
    const fin = _sg(pr, 0, 0.1), fout = 1 - _sg(pr, 0.88, 1);
    let pos = S[0];
    const leg = 0.18, mv = 0.1;
    for (let i = 0; i < 4; i++) {
      const t0 = 0.1 + i * leg;
      if (pr >= t0) {
        const k = eio(_sg(pr, t0, t0 + mv));
        pos = [lerp(S[i][0], S[i + 1][0], k), lerp(S[i][1], S[i + 1][1], k)];
      }
    }
    const a = fin * fout * 0.6;
    if (a > 0) reticle(c, pos[0], pos[1], 1, { r: 18, col: P.live, a, in: fin, rot: pr * 1.2 });
  }

  c.restore();
}
