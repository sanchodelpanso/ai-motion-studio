function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 0);
  if (inn <= 0) return;
  const f = clamp(ch.flow ?? 0);
  const from = p.from || [0, 0], to = p.to || [0, 0];
  // the node sits at the link's midpoint: draw the frame-px endpoints relative to it
  const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2;
  const x0 = from[0] - mx, y0 = from[1] - my, x1 = to[0] - mx, y1 = to[1] - my;
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 0.5) return;
  const at = (t) => [lerp(x0, x1, t), lerp(y0, y1, t)];

  c.save();

  // faint dim track, drawing on from start to end with the look's white-hot head
  hudPath(c, [[x0, y0], [x1, y1]], inn, {
    col: mixHex(P.structure, P.live, 0.3), lw: 1.5, a: 0.95, bloom: 0, head: true,
  });

  const pa = clamp(inn * 3);
  const k = clamp((f - 0.86) / 0.14); // arrival phase
  if (f > 0 && f < 1) {
    const pf = Math.min(f, inn);
    const fade = 1 - eio(k);
    const t0 = Math.max(0, pf - 0.18);
    if (pf - t0 > 0.001) {
      hudPath(c, [at(t0), at(pf)], 1, { col: P.live, lw: 2.1, a: pa * fade, head: false });
    }
    const [hx, hy] = at(pf);
    if (fade > 0) {
      c.save();
      c.globalAlpha = pa * fade * 0.3; c.fillStyle = P.live;
      c.beginPath(); c.arc(hx, hy, 12, 0, Math.PI * 2); c.fill();
      c.restore();
      dot(c, hx, hy, 4, { fill: P.hot, shadow: false, a: pa * fade });
    }
  }

  // flare at the end point as it arrives, settling to a small lit node at flow = 1
  if (k > 0 && inn >= 0.999) {
    const s = Math.sin(Math.PI * Math.min(k, 1));
    const r = lerp(4, 22, eout(k));
    c.save();
    c.globalAlpha = pa * s * 0.35; c.fillStyle = P.live;
    c.beginPath(); c.arc(x1, y1, r * 0.8, 0, Math.PI * 2); c.fill();
    c.globalAlpha = pa * s; c.strokeStyle = P.hot; c.lineWidth = 1.5;
    c.shadowColor = P.live; c.shadowBlur = 12;
    c.beginPath(); c.arc(x1, y1, r, 0, Math.PI * 2); c.stroke();
    c.restore();
    dot(c, x1, y1, 3 + 2 * s, { fill: P.hot, shadow: false, a: pa * Math.max(s, k * 0.6) });
  }

  c.restore();
}
