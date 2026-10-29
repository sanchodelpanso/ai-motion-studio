function draw(c, p, ch, x) {
  const k = clamp(ch.in ?? 0);
  if (k <= 0) return;
  const text = String(p.text ?? '7');
  const w = 44, h = 36, W2 = w / 2, H2 = h / 2;
  const t = (x && x.t) || 0;

  // phases of the single "in" curve (read forward: born; backward: absorbed)
  const grow = eout(clamp(k / 0.35));              // point of light -> full tile size
  const edge = clamp((k - 0.08) / 0.55);           // edges draw on with white-hot head
  const fillA = clamp((k - 0.1) / 0.4);            // faint glass fill
  const numA = clamp((k - 0.5) / 0.32);            // number fades up
  const flash = Math.max(0, 1 - Math.abs(k - 0.88) / 0.12); // white-hot flash, settles by 1
  const spark = 1 - clamp((k - 0.18) / 0.3);       // the point of light itself
  const hum = 0.9 + 0.1 * Math.sin(t * 2.6);       // idle glow hum (ambient only)

  c.save();

  // point of light (drawn unscaled so it stays a crisp spark)
  if (spark > 0) {
    c.save();
    c.globalAlpha = spark * 0.35;
    c.fillStyle = P.live;
    c.beginPath(); c.arc(0, 0, 4 + 8 * k, 0, Math.PI * 2); c.fill();
    c.restore();
    dot(c, 0, 0, 1.5 + 2.5 * clamp(k * 4), { fill: P.hot, shadow: false, a: spark });
  }

  const s = lerp(0.06, 1, grow);
  c.scale(s, s);

  // bloom behind the tile
  if (fillA > 0) {
    c.save();
    c.globalAlpha = fillA * 0.18 * hum;
    c.fillStyle = P.live;
    c.shadowColor = P.live; c.shadowBlur = 18;
    c.fillRect(-W2 + 4, -H2 + 4, w - 8, h - 8);
    c.restore();

    // faint glass inner fill
    c.save();
    c.globalAlpha = fillA * 0.45;
    c.fillStyle = P.glass;
    c.fillRect(-W2, -H2, w, h);
    c.restore();
  }

  // bright cyan edges drawing on
  const edgeCol = mixHex(P.live, P.hot, flash * 0.8);
  hudPath(c, [[-W2, -H2], [W2, -H2], [W2, H2], [-W2, H2]], edge,
    { col: edgeCol, lw: 1.5, a: 1, closed: true, bloom: 1.2 * hum, split: flash > 0.25 });

  // small inner corner accents once whole
  const acc = clamp((k - 0.6) / 0.3);
  if (acc > 0) {
    const l = 5, ix = W2 - 4, iy = H2 - 4;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      hudPath(c, [[sx * ix, sy * (iy - l)], [sx * ix, sy * iy], [sx * (ix - l), sy * iy]], 1,
        { col: P.muted, lw: 1, a: acc * 0.7, head: false, bloom: 0 });
    }
  }

  // the number in glowing mono type
  if (numA > 0) {
    hudText(c, text, 0, 1, { size: 18, col: mixHex(P.live, P.hot, 0.35 + flash * 0.65), align: 'center', a: numA, bloom: 1.1 * hum });
  }

  // white-hot flash
  if (flash > 0) {
    c.save();
    c.globalAlpha = flash * 0.5;
    c.fillStyle = P.hot;
    c.shadowColor = P.hot; c.shadowBlur = 22;
    c.fillRect(-W2, -H2, w, h);
    c.restore();
  }

  c.restore();
}
