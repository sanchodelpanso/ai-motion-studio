{
  version: 1,
  // A construction-line figure: circle head with crosshairs, a trapezoid torso, the face as a single drafted stroke
  // (not a part of its own: a face highlight falls back to the whole figure).
  measure(i) {
    return { layout: [-56, -110, 112, 220 + (i.params.label ? 36 : 0)], ink: [-62, -116, 124, 268],
      anchors: { center: [0, 0], top: [0, -110], bottom: [0, 110], left: [-56, 10], right: [56, 10] }, parts: {} };
  },
  draw(c, i) {
    if (i.progress < 1) { c.beginPath(); c.rect(-90, -140, 180, 320 * i.progress); c.clip(); }
    const mood = i.state.mix < 0.5 ? i.state.from : i.state.to;
    c.strokeStyle = mood === 'upset' ? P.warn : P.ink; c.lineWidth = 2 + 2 * i.highlight;
    c.beginPath(); c.arc(0, -70, 32, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = P.muted; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(-44, -70); c.lineTo(44, -70); c.moveTo(0, -112); c.lineTo(0, -28); c.stroke(); c.setLineDash([]);
    c.strokeStyle = mood === 'upset' ? P.warn : P.ink; c.lineWidth = 2 + 2 * i.highlight;
    c.beginPath(); c.moveTo(-30, -24); c.lineTo(30, -24); c.lineTo(52, 110); c.lineTo(-52, 110); c.closePath(); c.stroke();
    c.lineWidth = 2; c.beginPath();
    if (mood === 'happy') c.arc(0, -64, 13, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood === 'upset') c.arc(0, -48, 13, 1.15 * Math.PI, 1.85 * Math.PI);
    else { c.moveTo(-10, -56); c.lineTo(10, -56); }
    c.stroke();
    if (i.params.label) { c.fillStyle = P.accent; c.font = FM(17, 400); c.textAlign = 'center'; c.fillText(`[ ${String(i.params.label).toUpperCase()} ]`, 0, 140); }
  }
}
