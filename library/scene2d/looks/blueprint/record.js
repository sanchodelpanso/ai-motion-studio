{
  version: 1,
  // A drafted table row: thin outline, dashed dividers, field names as small labels, values in cyan mono.
  measure(i) { const n = Math.max(1, i.params.fields.length), w = n * 200, h = 108;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2 - 4, -h / 2 - 4, w + 8, h + 8], anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0] }, parts: {} }; },
  draw(c, i) {
    const f = i.params.fields, v = i.params.values, n = Math.max(1, f.length), w = n * 200, h = 108, x = -w / 2, y = -h / 2;
    if (i.progress < 1) { c.beginPath(); c.rect(x - 10, y - 10, (w + 20) * i.progress, h + 20); c.clip(); }
    c.fillStyle = P.bg2; c.fillRect(x, y, w, h); c.strokeStyle = P.ink; c.lineWidth = 2; c.strokeRect(x, y, w, h);
    c.textAlign = 'center';
    f.forEach((name, j) => {
      const cx = x + j * 200 + 100;
      if (j > 0) { c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(x + j * 200, y + 8); c.lineTo(x + j * 200, y + h - 8); c.stroke(); c.setLineDash([]); }
      c.fillStyle = P.muted; c.font = FM(16, 400); c.fillText(String(name).toUpperCase(), cx, y + 36);
      c.fillStyle = P.accent; c.font = FM(30, 500); c.fillText(String(v[j] ?? ''), cx, y + 84);
    });
  }
}
