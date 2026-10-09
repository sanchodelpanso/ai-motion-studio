{
  version: 1,
  // Lines of content on a page, screen, form or code: a title bar, then each line (highlighted, or typed on).
  measure(i) { const n = (i.params.lines || []).length, w = 440, h = Math.max(160, 70 + n * 38); return bodyMeasure(w, h, 0, { parts: { line: [-w / 2 + 20, -h / 2 + 56, w - 40, h - 70] } }); },
  draw(c, i) {
    const lines = i.params.lines || [], w = 440, h = Math.max(160, 70 + lines.length * 38), x = -w / 2, y = -h / 2, code = i.params.kind === 'code';
    reveal(c, i, [x, y, w, h]);
    surface(c, cc => shape(cc, x, y, w, h), { highlight: i.highlight, fill: code ? P.deep : P.bg2 });
    c.strokeStyle = P.ink; c.lineWidth = Math.max(1, T.stroke - 1); c.beginPath(); c.moveTo(x, y + 44); c.lineTo(x + w, y + 44); c.stroke();
    if (i.params.kind === 'screen' || code) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + 20 + k * 18, y + 22, 5, 0, Math.PI * 2); c.stroke(); }
    caption(c, i.params.title, x + (i.params.kind === 'screen' || code ? 84 : 18), y + 23, { align: 'left', size: 18, max: w - 110, col: code ? P.bg : onSurface() });
    lines.forEach((line, k) => {
      const ly = y + 70 + k * 38, st = partState(i, `line[${k}]`), q = i.parts && i.parts[`line[${k}]`];
      if (st === 'highlighted') { c.fillStyle = P.accent; c.save(); c.globalAlpha *= 0.3; c.fillRect(x + 12, ly - 16, w - 24, 32); c.restore(); }
      const text = String(line), shown = st === 'typed' && q ? text.slice(0, Math.round(text.length * q.progress)) : text;
      caption(c, shown, x + 22, ly, { align: 'left', size: 18, raw: true, max: w - 44, col: code ? P.bg : onSurface() });
    });
  }
}
