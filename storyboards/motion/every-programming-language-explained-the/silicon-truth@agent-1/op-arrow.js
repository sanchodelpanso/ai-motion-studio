function draw(c, p, ch, x) {
  const inn = clamp(ch.in || 0), pu = clamp(ch.pulse || 0);
  if (inn <= 0) return;
  const label = String(p.label != null ? p.label : 'MOVE');

  // brightness: 0.35 dim → glow peak near 0.4 → rests at 0.6
  const base = lerp(0.35, 0.6, pu);
  const gl = pu <= 0 ? 0 : pu < 0.4 ? eout(pu / 0.4) : 1 - eio((pu - 0.4) / 0.6);
  const b = base + gl * (1 - base);
  const col = mixHex(P.live, P.hot, gl * 0.6);
  const bloom = lerp(0.25, 0.7, (base - 0.35) / 0.25) + gl * 1.3;
  const lw = lerp(1.1, 1.6, b);

  const LY = -70, top = -50, tip = 86, cw = 13, chH = 15;

  c.save();

  // ---- label: scans in left → right ----
  const lp = clamp(inn / 0.5);
  if (lp > 0) {
    const tw = hudMeasure(c, label, 24);
    const x0 = -tw / 2, rx = x0 - 6 + (tw + 12) * eout(lp);
    c.save();
    c.beginPath(); c.rect(x0 - 20, LY - 26, rx - x0 + 20, 52); c.clip();
    if (gl > 0.02) {
      // chromatic split on the flare
      hudText(c, label, -1.5, LY, { size: 24, col: P.fault, align: 'center', a: gl * 0.35, bloom: 0 });
      hudText(c, label, 1.5, LY, { size: 24, col: P.live, align: 'center', a: gl * 0.35, bloom: 0 });
    }
    hudText(c, label, 0, LY, { size: 24, col, align: 'center', a: b, bloom: bloom });
    c.restore();
    if (lp < 1) hudPath(c, [[rx, LY - 15], [rx, LY + 15]], 1, { col: P.hot, lw: 1.5, a: 0.9, head: false });
  }

  // ---- shaft: draws downward ----
  const sp = clamp((inn - 0.3) / 0.55);
  const shaft = [[0, top], [0, tip - 1]];
  if (sp > 0) {
    if (gl > 0.02) {
      c.save(); c.translate(-1.5, 0);
      hudPath(c, shaft, sp, { col: P.fault, lw, a: gl * 0.35, bloom: 0, head: false });
      c.translate(3, 0);
      hudPath(c, shaft, sp, { col: P.live, lw, a: gl * 0.35, bloom: 0, head: false });
      c.restore();
    }
    hudPath(c, shaft, eout(sp), { col, lw, a: b, bloom });
  }

  // ---- chevron arrowhead ----
  const ap = clamp((inn - 0.82) / 0.18);
  if (ap > 0) {
    const chev = [[-cw, tip - chH], [0, tip], [cw, tip - chH]];
    const aflare = gl;
    if (aflare > 0.02) {
      c.save(); c.translate(-1.5, 0);
      hudPath(c, chev, ap, { col: P.fault, lw, a: aflare * 0.4, bloom: 0, head: false });
      c.translate(3, 0);
      hudPath(c, chev, ap, { col: P.live, lw, a: aflare * 0.4, bloom: 0, head: false });
      c.restore();
    }
    hudPath(c, chev, ap, { col: mixHex(P.live, P.hot, aflare * 0.8), lw: lw + aflare * 0.6, a: b, bloom: bloom + aflare * 0.6, head: false });
    if (aflare > 0.02) dot(c, 0, tip, 2 + aflare * 2, { fill: P.hot, shadow: false, a: aflare * 0.9 });
  }

  // ---- pulse head travelling down the shaft ----
  if (pu > 0 && pu < 1) {
    const hp = clamp(pu / 0.45);
    if (hp < 1) {
      const hy = lerp(top, tip, eio(hp));
      const ha = clamp(hp * 8) * clamp((1 - hp) * 8 + 0.3);
      hudPath(c, [[0, Math.max(top, hy - 44)], [0, hy]], 1, { col: P.hot, lw: 2, a: ha * 0.9, bloom: 1.5, head: false });
      c.save(); c.globalAlpha = ha * 0.3; c.fillStyle = P.live;
      c.beginPath(); c.arc(0, hy, 11, 0, Math.PI * 2); c.fill(); c.restore();
      dot(c, 0, hy, 3.5, { fill: P.hot, shadow: false, a: ha });
    }
  }

  c.restore();
}
