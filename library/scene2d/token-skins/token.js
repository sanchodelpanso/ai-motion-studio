{
  version: 1,
  // A small thing that moves: a packet, a key, a bit, a coin or a request, in the accent when active.
  measure(i) { return { layout: [-24, -24, 48, 48], ink: [-30, -30, 60, 60], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c, i) {
    const k = i.params.kind || 'packet', col = stateOf(i) === 'active' || i.highlight > 0.5 ? P.accent : P.ink;
    c.fillStyle = col; c.strokeStyle = P.ink; c.lineWidth = T.stroke;
    if (k === 'key') { c.beginPath(); c.arc(-10, 0, 12, 0, Math.PI * 2); c.fill(); c.fillRect(0, -4, 26, 8); c.fillRect(16, 4, 4, 8); c.fillRect(22, 4, 4, 6); }
    else if (k === 'bit' || k === 'coin') { c.beginPath(); c.arc(0, 0, 20, 0, Math.PI * 2); c.fill(); caption(c, i.params.label || (k === 'bit' ? '1' : '¢'), 0, 1, { size: 20, raw: true, col: P.ind }); }
    else if (k === 'request') { shape(c, -24, -16, 48, 32, 8); c.fill(); }
    else { shape(c, -18, -18, 36, 36, Math.min(T.radius, 6)); c.fill(); }
    if (i.params.label && k !== 'bit' && k !== 'coin') caption(c, i.params.label, 0, 36, { size: 15 });
  }
}
