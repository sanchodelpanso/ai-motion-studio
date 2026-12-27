function draw(c, s, d) {
  // Counter right-aligned to x=1500 between y=225 and 375
  HUD.text(c, 'VS HUBBLE IR CAMERA', 1500, 212, 22, { col: P.cyanSoft, w: 700, align: 'right', sp: 1.4 });
  HUD.text(c, '×200 SKY', 1500, 322, 104, { col: P.cyanWhite, w: 800, align: 'right', glow: P.cyan, blur: 14 });

  // Callout pointing to Hubble's amber 1x square
  const hp = HUD.at([600, 2350, 100 + 1.5 * 800]) || [420, 460];
  HUD.glass(c, 110, 120, 360, 88, { k: 1, col: P.amber, arm: 14 });
  HUD.text(c, 'HUBBLE WFC3', 132, 160, 32, { col: P.white, w: 700, align: 'left', sp: 1.1 });
  HUD.text(c, '1× FIELD OF VIEW', 132, 192, 22, { col: P.amberSoft, w: 600, align: 'left', sp: 1.0 });
  c.save();
  c.strokeStyle = P.amber; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(290, 208); c.lineTo(290, hp[1]); c.lineTo(hp[0], hp[1]); c.stroke();
  c.fillStyle = P.amber; c.beginPath(); c.arc(hp[0], hp[1], 5, 0, Math.PI * 2); c.fill();
  c.restore();

  // Roman footprint label bottom-left
  HUD.glass(c, 110, 710, 420, 88, { k: 1, col: P.cyan, arm: 14 });
  HUD.text(c, 'ROMAN WIDE-FIELD', 132, 750, 32, { col: P.white, w: 700, align: 'left', sp: 1.1 });
  HUD.text(c, '18-DETECTOR FOOTPRINT', 132, 782, 22, { col: P.cyanSoft, w: 600, align: 'left', sp: 1.0 });
}