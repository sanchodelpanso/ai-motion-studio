function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 0);
  if (k <= 0) return;
  const text = String(p.text ?? '7');
  const t = (x && x.t) || 0;

  const pk = clamp(k / 0.3);               // the white-hot point ignites
  const ek = clamp((k - 0.18) / 0.82);      // the value expands out of it
  const hum = 0.93 + 0.07 * Math.sin(t * 3.1); // idle shimmer only

  c.save();

  // white-hot ignition point, fading as the number unfolds
  const pt = pk * (1 - ek * 0.9);
  if (pt > 0) {
    const r = 3 + 10 * pk + 14 * ek;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
    g.addColorStop(0, P.hot + 'cc');
    g.addColorStop(0.35, P.live + '55');
    g.addColorStop(1, P.live + '00');
    c.save();
    c.globalAlpha = pt;
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, r * 2.2, 0, Math.PI * 2); c.fill();
    c.restore();
    dot(c, 0, 0, 1.5 + 2.5 * pk * (1 - ek), { fill: P.hot, shadow: false, a: pt });
  }

  if (ek > 0) {
    const s = lerp(0.2, 1, expo(ek));
    const col = mixHex(P.hot, P.live, eout(ek));
    const a = clamp(ek * 1.8) * hum;

    // soft bloom halo behind the value
    c.save();
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 30 * s);
    g.addColorStop(0, P.live + '38');
    g.addColorStop(1, P.live + '00');
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(-32, -28, 64, 56);
    c.restore();

    // the value: chromatic split ghost, then glowing HUD type
    c.save();
    c.scale(s, s);
    hudText(c, text, -1.4, 1, { size: 30, col: P.fault, align: 'center', a: a * 0.22, bloom: 0 });
    hudText(c, text, 1.4, 1, { size: 30, col: P.live, align: 'center', a: a * 0.22, bloom: 0 });
    hudText(c, text, 0, 1, { size: 30, col, align: 'center', a, bloom: 1.5 });
    c.restore();

    // a pair of thin corner ticks snapping in to hug it
    const tk = expo(ek), gap = (1 - tk) * 10;
    const hw = 27 + gap, hh = 22 + gap, L = 8;
    const ta = clamp(ek * 1.6 - 0.2) * hum;
    if (ta > 0) {
      hudPath(c, [[-hw, -hh + L], [-hw, -hh], [-hw + L, -hh]], 1,
        { col: P.live, lw: 1, a: ta, head: false, bloom: 0.8 });
      hudPath(c, [[hw, hh - L], [hw, hh], [hw - L, hh]], 1,
        { col: P.live, lw: 1, a: ta, head: false, bloom: 0.8 });
    }
  }

  c.restore();
}
