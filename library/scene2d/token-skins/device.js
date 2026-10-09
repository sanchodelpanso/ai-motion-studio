{
  version: 1,
  // A machine: a body with its name, its zones as labelled cells (a zone's state tones it), a light for its state.
  measure(i) { const z = (i.params.zones || []).length, w = 380, h = z > 4 ? 300 : 250; return bodyMeasure(w, h, 0, { anchors: { input: [-w / 2, 0], output: [w / 2, 0] }, parts: { zone: [-w / 2 + 20, -h / 2 + 60, w - 40, h - 80], light: [w / 2 - 40, -h / 2 + 14, 26, 26] } }); },
  draw(c, i) {
    const zones = i.params.zones || [], w = 380, h = zones.length > 4 ? 300 : 250, x = -w / 2, y = -h / 2, s = stateOf(i);
    if (s === 'off') c.globalAlpha *= 0.4;
    reveal(c, i, [x, y, w, h]);
    surface(c, cc => shape(cc, x, y, w, h, T.radius + 6), { tone: s === 'failed' ? toneOf('failed') : null, highlight: i.highlight });
    caption(c, i.params.label, x + 22, y + 30, { align: 'left', size: 22, mono: false, weight: 800, max: w - 80, raw: !T.labels.brackets, col: onSurface() });
    const cols = Math.min(zones.length, zones.length > 4 ? 3 : 2) || 1, rows = Math.ceil(zones.length / cols), gw = (w - 40) / cols, gh = (h - 80) / Math.max(1, rows);
    zones.forEach((z, k) => {
      const zx = x + 20 + (k % cols) * gw, zy = y + 60 + Math.floor(k / cols) * gh, zs = partState(i, `zone[${k}]`);
      if (zs === 'dim') { c.save(); c.globalAlpha *= 0.35; }
      surface(c, cc => shape(cc, zx + 4, zy + 4, gw - 8, gh - 8), { tone: toneOf(zs) });
      caption(c, z, zx + gw / 2, zy + gh / 2, { size: 18, max: gw - 20, col: onSurface() });
      if (zs === 'dim') c.restore();
    });
    const lit = s === 'busy' ? P.accent : s === 'failed' ? P.warn : P.muted, lh = i.parts && i.parts.light ? i.parts.light.highlight : 0;
    c.fillStyle = lit; c.beginPath(); c.arc(x + w - 27, y + 27, 10 + 4 * lh, 0, Math.PI * 2); c.fill();
  }
}
