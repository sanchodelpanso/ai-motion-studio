function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0);
  if (inn <= 0) return;
  const pu = clamp(ch.pulse ?? 0);
  const text = String(p.text ?? 'C');
  const w = 150, h = 40, hw = w / 2, hh = h / 2;

  // phases of the entry
  const ep = eout(clamp(inn / 0.6));                 // edges draw on
  const ta = clamp((inn - 0.4) / 0.3);               // name fades up
  const fk = clamp((inn - 0.55) / 0.4);
  const flash = fk > 0 && fk < 1 ? Math.sin(Math.PI * fk) * (1 - fk * 0.4) : 0;
  const cool = eio(clamp((inn - 0.7) / 0.3));        // bright → faint resting
  const pb = Math.sin(Math.PI * pu);                 // soft pulse bump, 0 at both ends

  // brightness: faint (0.5) at rest, up toward 1 during entry and at pulse peak
  const entryB = lerp(1, 0.5, cool);
  const b = clamp(Math.max(entryB, 0.5 + 0.5 * pb));
  const col = mixHex(P.muted, P.live, clamp((b - 0.5) * 2 + 0.25));
  const hotCol = mixHex(col, P.hot, flash * 0.8);

  c.save();

  // faint inner glass fill
  c.save();
  c.globalAlpha = clamp(ep * 1.4) * (0.28 + 0.2 * (b - 0.5));
  c.fillStyle = P.glass;
  c.fillRect(-hw, -hh, w, h);
  if (flash > 0) {
    c.globalAlpha = flash * 0.18;
    c.fillStyle = P.hot;
    c.fillRect(-hw, -hh, w, h);
  }
  c.restore();

  // thin dim edges drawing on with a white-hot head
  const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  hudPath(c, pts, ep, { col: hotCol, lw: 1, a: b, closed: true, bloom: 0.4 + 0.5 * (b - 0.5) + flash * 0.5 });

  // name in HUD type, fitted inside the tag
  if (ta > 0) {
    let size = 22;
    const tw = hudMeasure(c, text, size);
    const maxW = w - 18;
    if (tw > maxW) size = size * maxW / tw;
    hudText(c, text, 0, 1, {
      size, col: hotCol, align: 'center',
      a: ta * clamp(b + flash * 0.5),
      bloom: 0.35 + 0.5 * (b - 0.5) + flash * 0.6,
    });
  }

  c.restore();
}
