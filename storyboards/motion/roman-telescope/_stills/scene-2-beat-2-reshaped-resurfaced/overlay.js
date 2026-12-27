function draw(c, s, d) {
  // Tag for polishing table (top-left, clear of mirror, >= 24px)
  const pt = HUD.at([5500, 620, 0]) || [680, 500];
  HUD.glass(c, 110, 120, 410, 96, { k: 1, col: P.cyan, arm: 14 });
  HUD.text(c, 'POLISHING TABLE', 132, 162, 34, { col: P.white, w: 700, align: 'left', sp: 1.2 });
  HUD.text(c, 'L3HARRIS · 2.4 m PRIMARY', 132, 198, 22, { col: P.cyanSoft, w: 600, align: 'left', sp: 1.1 });
  c.save();
  c.strokeStyle = P.cyan; c.lineWidth = 1.6; c.globalAlpha = 0.85;
  c.beginPath(); c.moveTo(520, 168); c.lineTo(590, 168); c.lineTo(pt[0] - 40, pt[1] - 30); c.stroke();
  c.fillStyle = P.cyan; c.beginPath(); c.arc(pt[0] - 40, pt[1] - 30, 4.5, 0, Math.PI * 2); c.fill();
  c.restore();

  // Live surface-curvature profile HUD on right side (x 1040..1490, y 120..410)
  const bx = 1040, by = 120, bw = 450, bh = 270;
  HUD.glass(c, bx, by, bw, bh, { k: 1, col: P.cyan, arm: 16 });
  HUD.text(c, 'MIRROR PROFILE', bx + 24, by + 44, 28, { col: P.white, w: 700, align: 'left', sp: 1.2 });
  HUD.text(c, 'RESHAPED FOR WIDE FIELD', bx + 24, by + 74, 20, { col: P.cyanSoft, w: 600, align: 'left', sp: 1.0 });

  // Optical cross-section graph
  const gx = bx + 30, gy = by + 195, gw = bw - 60;
  c.save();
  // Reference grid line
  c.strokeStyle = P.grid; c.lineWidth = 1;
  c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + gw, gy); c.stroke();
  c.beginPath(); c.moveTo(gx + gw / 2, by + 98); c.lineTo(gx + gw / 2, gy + 45); c.stroke();

  // Old NRO spy-orbit curve (dashed pale grey)
  c.strokeStyle = P.old; c.lineWidth = 2.2; c.setLineDash([7, 6]);
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1;
    const px = gx + (i / 40) * gw;
    const py = gy - 18 - (1 - u * u) * -42; // flatter/deeper curve
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.stroke();
  c.setLineDash([]);

  // New Roman wide-field curve (glowing cyan)
  c.strokeStyle = P.cyan; c.lineWidth = 3.2;
  c.shadowColor = P.cyan; c.shadowBlur = 10;
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1;
    const px = gx + (i / 40) * gw;
    const py = gy - 54 + (1 - u * u) * 76; // deeper parabolic wide-field curve
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.stroke();
  c.shadowBlur = 0;

  // Legend inside card (>= 20px)
  HUD.text(c, 'NRO ORBIT', gx, by + 246, 20, { col: P.oldSoft, w: 600, align: 'left' });
  HUD.text(c, 'ROMAN WIDE-FIELD', gx + gw, by + 246, 20, { col: P.cyanWhite, w: 700, align: 'right' });
  c.restore();
}