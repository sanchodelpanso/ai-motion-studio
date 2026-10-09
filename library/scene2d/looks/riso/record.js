{
  version: 1,
  // A paper row: field names small above, values large below, separated by teal rules, on a pink shadow.
  measure(i) { const n = Math.max(1, i.params.fields.length), w = n * 200, h = 116;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2, -h / 2, w + 10, h + 10], anchors: { center: [0, 0], top: [0, -h / 2], bottom: [0, h / 2], left: [-w / 2, 0], right: [w / 2, 0] }, parts: {} }; },
  draw(c, i) {
    const f = i.params.fields, v = i.params.values, n = Math.max(1, f.length), w = n * 200, h = 116, x = -w / 2, y = -h / 2;
    c.fillStyle = P.accent; rr(c, x + 8, y + 8, w, h, 4); c.fill();
    c.fillStyle = P.bg; rr(c, x, y, w, h, 4); c.fill(); c.strokeStyle = P.ink; c.lineWidth = 3; rr(c, x, y, w, h, 4); c.stroke();
    c.textAlign = 'center';
    f.forEach((name, j) => {
      const cx = x + j * 200 + 100;
      if (j > 0) { c.lineWidth = 2; c.beginPath(); c.moveTo(x + j * 200, y + 12); c.lineTo(x + j * 200, y + h - 12); c.stroke(); }
      c.fillStyle = P.muted; c.font = FM(17, 500); c.fillText(String(name).toUpperCase(), cx, y + 38);
      c.fillStyle = P.ink; c.font = FD(36, 800); c.fillText(String(v[j] ?? ''), cx, y + 90);
    });
  }
}
