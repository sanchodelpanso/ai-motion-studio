function draw(c, p, ch, x) {
  const inn = clamp(ch.in || 0), hit = clamp(ch.hit || 0);
  if (inn <= 0) return;
  c.save();

  const HW = 360, HH = 40, rh = 80 / 3, bw = 60;

  // fault flash: snaps on at impact (0.3), decays back to dim cyan by 1
  const flashOn = clamp((hit - 0.27) / 0.03);
  const decay = hit < 0.3 ? 1 : Math.pow(1 - clamp((hit - 0.3) / 0.7), 1.6);
  const k = hit > 0 && hit < 1 ? flashOn * decay : 0;
  const rp = clamp((hit - 0.3) / 0.7);
  const rippleR = rp * 460, rippleAmp = hit > 0.3 && hit < 1 ? (1 - rp) : 0;
  const bump = (xm, ym) => {
    if (rippleAmp <= 0) return 0;
    const d = Math.hypot(xm, ym - HH), e = (d - rippleR) / 28;
    return Math.exp(-e * e) * rippleAmp;
  };
  const brickCol = (b) => mixHex(mixHex(P.muted, P.fault, k), P.hot, b * 0.55);

  // faint inner glass fill rising from the bottom edge
  const hgt = 80 * eout(clamp(inn / 0.8));
  if (hgt > 0.5) {
    c.save();
    c.globalAlpha = 0.22;
    c.fillStyle = P.glass;
    c.fillRect(-HW, HH - hgt, HW * 2, hgt);
    if (k > 0) {
      const g = c.createRadialGradient(0, HH, 4, 0, HH, 420);
      g.addColorStop(0, P.fault + 'aa');
      g.addColorStop(0.5, P.fault + '30');
      g.addColorStop(1, P.fault + '00');
      c.globalAlpha = k * 0.5;
      c.fillStyle = g;
      c.fillRect(-HW, HH - hgt, HW * 2, hgt);
    }
    c.restore();
  }

  // three staggered brick courses, drawn on row by row upward
  for (let i = 0; i < 3; i++) {
    const rowP = clamp((inn - i * 0.2) / 0.4);
    if (rowP <= 0) continue;
    const yb = HH - i * rh, yt = yb - rh;
    const off = i % 2 ? bw / 2 : 0;
    const js = [-HW];
    for (let xj = -HW + off + (off ? 0 : bw); xj < HW - 0.5; xj += bw) if (xj > -HW + 0.5) js.push(xj);
    js.push(HW);

    // course line (bottom of this row) as segments between joints
    for (let j = 0; j < js.length - 1; j++) {
      const xa = js[j], xb = js[j + 1];
      const sp = clamp((rowP * 720 - (xa + HW)) / (xb - xa));
      if (sp <= 0) continue;
      const b = bump((xa + xb) / 2, yb), dy = -b * 3;
      hudPath(c, [[xa, yb + dy], [xb, yb + dy]], sp, {
        col: brickCol(b), lw: i === 0 ? 1.2 : 1, a: 0.75 + b * 0.25, bloom: 0.45 + k * 0.6,
        split: k > 0.35, head: true,
      });
    }
    // vertical joints growing upward
    for (const xj of js) {
      const u = (xj + HW) / 720;
      const jp = clamp((rowP - u * 0.7) / 0.3);
      if (jp <= 0) continue;
      const b = bump(xj, (yb + yt) / 2), dy = -b * 3;
      const edge = xj === -HW || xj === HW;
      hudPath(c, [[xj, yb + dy], [xj, yt + dy]], jp, {
        col: brickCol(b), lw: 1, a: (edge ? 0.85 : 0.7) + b * 0.3, bloom: 0.4 + k * 0.6,
        split: k > 0.35, head: false,
      });
    }
  }

  // brighter top edge sweeping across with a white-hot head
  const tp = clamp((inn - 0.6) / 0.4);
  if (tp > 0) {
    hudPath(c, [[-HW, -HH], [HW, -HH]], eio(tp), {
      col: mixHex(P.live, P.fault, k), lw: 1.6, a: 1, bloom: 0.8 + k * 0.6, split: k > 0.25, head: true,
    });
  }

  // the impact packet climbing up from below into the bottom-centre
  if (hit > 0 && hit < 0.3) {
    const q = ein(hit / 0.3);
    const py = lerp(HH + 70, HH, q);
    hudPath(c, [[0, Math.min(HH + 70, py + 26)], [0, py]], 1, { col: P.live, lw: 2, a: 0.9, head: false });
    c.save();
    c.globalAlpha = 0.3;
    c.fillStyle = P.live;
    c.beginPath(); c.arc(0, py, 10, 0, Math.PI * 2); c.fill();
    c.restore();
    dot(c, 0, py, 3.5, { fill: P.hot, shadow: false, a: 1 });
  }

  // bright impact point at the centre of the bottom edge
  if (k > 0) {
    c.save();
    const g = c.createRadialGradient(0, HH, 1, 0, HH, 70);
    g.addColorStop(0, P.hot + 'ff');
    g.addColorStop(0.15, P.fault + 'cc');
    g.addColorStop(1, P.fault + '00');
    c.globalAlpha = k * 0.85;
    c.fillStyle = g;
    c.beginPath(); c.arc(0, HH, 70, 0, Math.PI * 2); c.fill();
    c.restore();
    dot(c, 0, HH, 2 + 4 * k, { fill: P.hot, shadow: false, a: clamp(k * 1.4) });
  }

  c.restore();
}
