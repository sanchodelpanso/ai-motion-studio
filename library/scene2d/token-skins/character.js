{
  version: 1,
  // Someone acting: head, body, arms posed (stand, point, think, hold, wave), a face for the expression.
  measure(i) { return bodyMeasure(180, 300, i.params.label ? 36 : 0, { anchors: { hand: [80, -10] }, parts: { face: [-40, -150, 80, 80], hand: [60, -40, 40, 40] } }); },
  draw(c, i) {
    const pose = i.params.pose || 'stand', ex = i.params.expression || 'neutral';
    reveal(c, i, [-90, -150, 180, 300]);
    surface(c, cc => { shape(cc, -60, -50, 120, 170, 50); }, { highlight: i.highlight });
    surface(c, cc => { cc.beginPath(); cc.arc(0, -100, 44, 0, Math.PI * 2); }, { highlight: i.parts && i.parts.face ? i.parts.face.highlight : 0 });
    c.strokeStyle = P.ink; c.lineWidth = T.stroke + 3; c.lineCap = 'round';
    const arm = (sx, ex2, ey) => { c.beginPath(); c.moveTo(sx, -20); c.lineTo(ex2, ey); c.stroke(); };
    if (pose === 'point') { arm(55, 120, -40); arm(-55, -80, 60); } else if (pose === 'wave') { arm(55, 100, -110); arm(-55, -80, 60); }
    else if (pose === 'think') { arm(55, 30, -70); arm(-55, -80, 60); } else if (pose === 'hold') { arm(55, 95, 20); arm(-55, -95, 20); } else { arm(55, 75, 70); arm(-55, -75, 70); }
    c.fillStyle = P.ink; c.beginPath(); c.arc(-15, -106, 4, 0, Math.PI * 2); c.arc(15, -106, 4, 0, Math.PI * 2); c.fill();
    c.lineWidth = 3; c.beginPath();
    if (ex === 'happy') c.arc(0, -96, 14, 0.15 * Math.PI, 0.85 * Math.PI); else if (ex === 'upset') c.arc(0, -78, 14, 1.15 * Math.PI, 1.85 * Math.PI);
    else if (ex === 'surprised') { c.arc(0, -84, 7, 0, Math.PI * 2); } else { c.moveTo(-10, -84); c.lineTo(10, -84); }
    c.stroke();
    if (stateOf(i) === 'talking') { surface(c, cc => { shape(cc, 30, -230, 120, 64, 24); cc.moveTo(52, -166); cc.lineTo(40, -140); cc.lineTo(76, -166); }, {}); c.fillStyle = P.ink; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(64 + k * 26, -198, 6, 0, Math.PI * 2); c.fill(); } }
    if (stateOf(i) === 'thinking') { c.fillStyle = P.bg2; c.strokeStyle = P.ink; c.lineWidth = 2; for (const [dx, dy, r] of [[50, -150, 6], [66, -170, 9], [90, -196, 16]]) { c.beginPath(); c.arc(dx, dy, r, 0, Math.PI * 2); c.fill(); c.stroke(); } }
    caption(c, i.params.label, 0, 140, { size: 20 });
  }
}
