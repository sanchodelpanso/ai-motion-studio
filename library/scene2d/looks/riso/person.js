{
  version: 1,
  // A flat print figure: round head, shoulders as one shape, a face that shows the state.
  measure(i) {
    return { layout: [-60, -110, 120, 220 + (i.params.label ? 40 : 0)], ink: [-60, -110, 132, 270],
      anchors: { center: [0, 0], top: [0, -110], bottom: [0, 110], left: [-60, 10], right: [60, 10] }, parts: { face: [-34, -104, 68, 68] } };
  },
  draw(c, i) {
    const mood = i.state.mix < 0.5 ? i.state.from : i.state.to;
    c.save(); c.translate(10, 9); c.fillStyle = texture('halftone', { col: P.ink, gap: 7, density: 0.45 });
    c.beginPath(); c.arc(0, -70, 34, 0, Math.PI * 2); c.fill(); rr(c, -58, -26, 116, 136, 40); c.fill(); c.restore();
    c.fillStyle = mood === 'upset' ? P.accent : P.bg2; c.strokeStyle = P.ink; c.lineWidth = 3 + 3 * i.highlight;
    rr(c, -58, -26, 116, 136, 40); c.fill(); c.stroke();
    c.fillStyle = P.bg2; c.beginPath(); c.arc(0, -70, 34, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = P.ink; c.beginPath(); c.arc(-12, -74, 3.5, 0, Math.PI * 2); c.arc(12, -74, 3.5, 0, Math.PI * 2); c.fill();
    c.lineWidth = 3; c.beginPath();
    if (mood === 'happy') c.arc(0, -64, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood === 'upset') c.arc(0, -50, 12, 1.15 * Math.PI, 1.85 * Math.PI);
    else if (mood === 'waiting') { c.moveTo(-9, -58); c.lineTo(9, -58); }
    else c.arc(0, -66, 9, 0.2 * Math.PI, 0.8 * Math.PI);
    c.stroke();
    const face = i.parts.face ? i.parts.face.highlight : 0;
    if (face > 0) { c.strokeStyle = P.accent; c.lineWidth = 5; c.beginPath(); c.arc(0, -70, 34 + 10 * face, 0, Math.PI * 2); c.stroke(); }
    if (i.params.label) { c.fillStyle = P.ink; c.font = FM(21, 500); c.textAlign = 'center'; c.fillText(String(i.params.label).toUpperCase(), 0, 146); }
  }
}
