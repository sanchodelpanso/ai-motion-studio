function draw(c, s, d) {
  // Goal note: small title HOW with two glass slots 340 x 80 centred at x 400 and 760, y 160
  HUD.text(c, 'HOW', 230, 106, 22, { col: P.cyanSoft, w: 700, align: 'left', sp: 2.2 });

  const drawSlot = (cx, label) => {
    const x = cx - 170, y = 120, w = 340, h = 80;
    HUD.glass(c, x, y, w, h, { k: 1, col: P.cyan, arm: 12 });
    // Tick box
    c.save();
    c.strokeStyle = P.cyan; c.lineWidth = 2;
    c.strokeRect(x + 20, y + 24, 32, 32);
    c.strokeStyle = P.cyanWhite; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x + 26, y + 40); c.lineTo(x + 34, y + 48); c.lineTo(x + 48, y + 30); c.stroke();
    c.restore();
    HUD.text(c, label, x + 68, y + 50, 26, { col: P.white, w: 700, align: 'left', sp: 0.8 });
  };
  drawSlot(400, '18 CHIPS · 300 MP');
  drawSlot(760, '1.4 TB / DAY');

  // Counter right-aligned to x=1500
  HUD.text(c, 'VS HUBBLE IR CAMERA', 1500, 212, 22, { col: P.cyanSoft, w: 700, align: 'right', sp: 1.4 });
  HUD.text(c, '×200 SKY', 1500, 322, 104, { col: P.cyanWhite, w: 800, align: 'right', glow: P.cyan, blur: 14 });

  // Leader to 18-chip camera array
  const cp = HUD.at([11400, 2150, 1900]) || [1120, 560];
  HUD.glass(c, 1080, 680, 410, 88, { k: 1, col: P.cyan, arm: 14 });
  HUD.text(c, 'WIDE-FIELD CAMERA', 1102, 720, 30, { col: P.white, w: 700, align: 'left', sp: 1.0 });
  HUD.text(c, '3×6 DETECTOR ARRAY · 300 MP', 1102, 752, 20, { col: P.cyanSoft, w: 600, align: 'left', sp: 0.8 });
  c.save();
  c.strokeStyle = P.cyan; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(1285, 680); c.lineTo(cp[0], cp[1] + 80); c.stroke();
  c.fillStyle = P.cyan; c.beginPath(); c.arc(cp[0], cp[1] + 80, 4.5, 0, Math.PI * 2); c.fill();
  c.restore();
}