{
  version: 1,
  // Lines of content on a page, screen, form or code: a title bar, then each line (highlighted, or typed on).
  measure(i) { const n = (i.params.lines || []).length, w = 440, h = Math.max(160, 70 + n * 38); return bodyMeasure(w, h, 0, { parts: { line: [-w / 2 + 20, -h / 2 + 56, w - 40, h - 70] } }); },
  draw(c, i) {
    const lines = i.params.lines || [], w = 440, h = Math.max(160, 70 + lines.length * 38), x = -w / 2, y = -h / 2, code = i.params.kind === 'code';
    reveal(c, i, [x, y, w, h]);
    surface(c, cc => shape(cc, x, y, w, h), { highlight: i.highlight, fill: code ? P.deep : P.bg2 });
    if (stateOf(i) === 'active') { c.strokeStyle = P.accent; c.lineWidth = T.stroke + 3; shape(c, x - 6, y - 6, w + 12, h + 12); c.stroke(); }
    c.strokeStyle = P.ink; c.lineWidth = Math.max(1, T.stroke - 1); c.beginPath(); c.moveTo(x, y + 44); c.lineTo(x + w, y + 44); c.stroke();
    if (i.params.kind === 'screen' || code) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + 20 + k * 18, y + 22, 5, 0, Math.PI * 2); c.stroke(); }
    caption(c, i.params.title, x + (i.params.kind === 'screen' || code ? 84 : 18), y + 23, { align: 'left', size: 18, max: w - 110, col: code ? P.bg : onSurface() });
    lines.forEach((line, k) => {
      const ly = y + 70 + k * 38, st = partState(i, `line[${k}]`), q = i.parts && i.parts[`line[${k}]`];
      // Typed: the line types on as its state turns to typed (by the state's mix), a caret at its end until done.
      const typing = q && q.state && q.state.to === 'typed' ? q.state.mix : st === 'typed' ? 1 : null;
      if (st === 'highlighted') { c.fillStyle = P.accent; c.save(); c.globalAlpha *= 0.3; c.fillRect(x + 12, ly - 16, w - 24, 32); c.restore(); }
      const text = String(line), shown = typing !== null ? text.slice(0, Math.round(text.length * typing)) : text;
      caption(c, shown, x + 22, ly, { align: 'left', size: 18, raw: true, max: w - 44, col: code ? P.bg : onSurface() });
      // A typed line keeps a mark in the margin once it is written.
      if (typing !== null) { c.fillStyle = P.accent; c.fillRect(x + 8, ly - 12, 5, 24); }
      if (typing !== null && typing < 1) { c.font = FM(18, 500); const cx = x + 22 + textWidth(FM(18, 500), shown); c.fillStyle = P.accent; c.fillRect(cx + 2, ly - 11, 3, 22); }
    });
  }
}
