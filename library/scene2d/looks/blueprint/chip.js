{
  version: 1,
  // A bracketed mono annotation in cyan: [ id = 4271 ], with a dimension tick beneath.
  measure(i) { const w = textWidth(FM(26, 500), `[ ${i.params.text} ]`) + 12, h = 40;
    return { layout: [-w / 2, -h / 2, w, h], ink: [-w / 2, -h / 2, w, h + 10], anchors: { center: [0, 0], left: [-w / 2, 0], right: [w / 2, 0], top: [0, -h / 2], bottom: [0, h / 2] }, parts: {} }; },
  draw(c, i) {
    const text = `[ ${i.params.text} ]`; c.font = FM(26, 500); const w = c.measureText(text).width + 12;
    if (i.progress < 1) { c.beginPath(); c.rect(-w / 2 - 4, -30, (w + 8) * i.progress, 60); c.clip(); }
    c.fillStyle = P.accent; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 0);
    c.strokeStyle = P.muted; c.lineWidth = 1; c.beginPath(); c.moveTo(-w / 2, 18); c.lineTo(w / 2, 18); c.moveTo(-w / 2, 13); c.lineTo(-w / 2, 23); c.moveTo(w / 2, 13); c.lineTo(w / 2, 23); c.stroke();
  }
}
