function ribbonPill(c, text, x, y, a) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha *= a;
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, 34);
  g.addColorStop(0, rgba(P.now, .35)); g.addColorStop(1, rgba(P.now, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, 34, 0, Math.PI * 2); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.font = FM(18, 500); c.textAlign = 'center'; c.textBaseline = 'middle';
  const t = String(text), tw = c.measureText(t).width + 22;
  c.beginPath(); rr(c, x - tw / 2, y - 15, tw, 30, 15);
  c.fillStyle = P.now; c.fill();
  c.strokeStyle = mix(P.now, P.shadow, .35); c.lineWidth = 1.5; c.stroke();
  c.fillStyle = P.ind; c.fillText(t, x, y + 1);
  c.restore();
}

function draw(c, p, ch, x) {
  const a = clamp(ch.in ?? 0);
  if (a <= 0) return;
  const paths = (p.paths ?? []).filter(pts => Array.isArray(pts) && pts.length >= 2);
  if (!paths.length) return;
  const values = p.values ?? [];
  const result = p.result == null ? '' : String(p.result);
  const run = clamp(ch.run ?? 0);
  const merging = result !== '' && paths.length > 1;
  const m = merging ? eio(clamp((run - .86) / .14)) : 0;

  c.save();
  c.globalAlpha *= a;
  const heads = [];
  for (const pts of paths) {
    const s = pts[0], e = pts[pts.length - 1], via = pts.slice(1, -1);
    let head = s;
    if (run > 0) {
      // the faded trail left behind
      flow(c, s[0], s[1], e[0], e[1], run, { via, head: 'none', a: .38, w: 2.4 });
      // the bright stretch near the head
      head = flow(c, s[0], s[1], e[0], e[1], run, { via, trail: .3, head: 'dot', w: 3 });
    }
    heads.push(head);
  }
  // pills riding each head, merging into one at the shared end
  heads.forEach((h, i) => {
    const v = values[i];
    if (v == null || String(v) === '') return;
    ribbonPill(c, v, h[0], h[1], 1 - m);
  });
  if (m > 0) {
    const e = paths[0][paths[0].length - 1];
    ribbonPill(c, result, e[0], e[1], m);
  }
  c.restore();
}
