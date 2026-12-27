function draw(c, s, d, x) {
  const EV = [
    // Beat 1: 2012 NRO -> NASA transfer (0 - 9.7 s)
    { kind: 'figure', t0: 0.25, t1: 4.5, text: '2012', label: 'NRO TRANSFER', col: 'cyan', px: 88, lpx: 28, at: [1500, 118], anchor: 'tr', stamp: true },
    { kind: 'tag', t0: 1.4, t1: 5.5, name: 'NRO', value: '2 SPARE TELESCOPES', col: 'old', px: 34, vpx: 26, at: [110, 128] },
    { kind: 'tag', t0: 4.7, t1: 9.5, name: 'NASA', value: '2.4 m OPTICS', col: 'cyan', px: 34, vpx: 26, at: [1490, 128], align: 'right' },
    { kind: 'tag', t0: 7.4, t1: 9.6, name: '#1 · SELECTED', value: 'BECOMES ROMAN', col: 'cyan', px: 34, vpx: 26, near: { id: 'ota-a', p: [0, 1300, 0] }, place: 'above', gap: 22, to: { id: 'ota-a', p: [0, 750, 0] } },

    // Beat 2: Polishing table (9.7 - 12.1 s)
    { kind: 'tag', t0: 9.8, t1: 12.1, name: 'POLISHING TABLE', value: 'L3HARRIS · REWORK', col: 'cyan', px: 34, vpx: 26, at: [1490, 748], align: 'right' },

    // Beat 3: Roman built around the mirror (12.1 - 15.7 s)
    { kind: 'tag', t0: 12.3, t1: 14.8, name: 'MIRROR', value: '2.4 m PRIMARY', col: 'cyan', px: 34, vpx: 26, at: [110, 748] },
    { kind: 'tag', t0: 13.0, t1: 15.7, name: 'ROMAN SPACE TELESCOPE', value: 'BUILT AROUND NRO MIRROR', col: 'cyan', px: 34, vpx: 26, at: [110, 124] },

    // Beat 4: x200 Sky Footprint (15.7 - 19.0 s)
    { kind: 'figure', t0: 15.8, t1: 19.0, text: '×#', unit: 'SKY', label: 'VS HUBBLE IR', col: 'cyan', px: 104, lpx: 28, at: [1500, 225], anchor: 'tr', roll: [15.9, 17.1, 1, 200, 0] },
    { kind: 'tag', t0: 16.3, t1: 18.9, name: 'ROMAN FIELD', value: '18-CELL WIDE VIEW', col: 'cyan', px: 34, vpx: 26, at: [110, 128], to: { id: 'footprint', p: [-2400, 1100, 0] } },
    { kind: 'tag', t0: 16.9, t1: 18.9, name: 'HUBBLE', value: '1× FIELD', col: 'amber', px: 34, vpx: 26, at: [1490, 748], align: 'right', to: { id: 'hubbleSq', p: [0, 0, 0] } },

    // Beats 5-6: HOW goal note + 18 Detector Chips + High-Gain Link (19.0 - 24.4 s)
    { kind: 'label', t0: 19.2, t1: null, text: 'HOW', at: [230, 108], px: 28, col: 'cyan' },
    { kind: 'slot', t0: 19.4, t1: null, text: '18 CHIPS · 300 MP', at: [400, 160], w: 340, tick: 20.4 },
    { kind: 'slot', t0: 21.3, t1: null, text: '1.4 TB / DAY', at: [760, 160], w: 340, tick: 22.3 },
    { kind: 'tag', t0: 19.6, t1: null, name: '18 DETECTOR CHIPS', value: '3×6 H4RG-10 ARRAY', col: 'cyan', px: 34, vpx: 26, at: [110, 744], to: { id: 'chips', p: [0, -520, 40] } },
    { kind: 'tag', t0: 21.5, t1: null, name: 'HIGH-GAIN LINK', value: '1.4 TB / DAY → EARTH', col: 'cyan', px: 34, vpx: 26, at: [1490, 744], align: 'right', to: { id: 'earth', p: [0, -680, 0] } },
  ];

  HUD.draw(c, s, EV);

  // Beat 2 custom aerospace metrology panel: Live Mirror Curvature Profile (9.8 - 12.1 s)
  if (s >= 9.75 && s <= 12.25) {
    const fin = clamp01((s - 9.75) / 0.35);
    const fout = s > 11.85 ? 1 - clamp01((s - 11.85) / 0.35) : 1;
    const alpha = fin * fout;
    if (alpha > 0.01) {
      const bx = 110, by = 122, bw = 530, bh = 248;
      HUD.glass(c, bx, by, bw, bh, { k: ease(fin), a: alpha, col: P.cyan });
      c.save();
      c.globalAlpha = alpha;

      // Header (>= 26 px for crisp phone readability)
      HUD.text(c, 'MIRROR PROFILE', bx + 24, by + 44, 28, { w: 700, col: P.white, sp: 1.4 });
      const morph = eio(clamp01((s - 10.15) / 1.15));
      const shine = clamp01((s - 11.05) / 0.75);
      const status = shine > 0.15 ? 'RESURFACED' : 'RESHAPING';
      HUD.text(c, status, bx + bw - 24, by + 44, 26, { w: 700, col: shine > 0.15 ? P.cyanWhite : P.cyan, align: 'right', sp: 1.0 });

      // Metrology axis grid & reference ticks
      const gx0 = bx + 34, gx1 = bx + bw - 34, gy0 = by + 82, gy1 = by + 178;
      const gcx = (gx0 + gx1) / 2;
      c.strokeStyle = P.grid;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(gx0, gy1); c.lineTo(gx1, gy1);
      c.moveTo(gcx, gy0 - 6); c.lineTo(gcx, gy1 + 4);
      for (let t = 0; t <= 4; t++) {
        const tx = gx0 + (gx1 - gx0) * (t / 4);
        c.moveTo(tx, gy1 - 5); c.lineTo(tx, gy1 + 5);
      }
      c.stroke();

      // Dashed old NRO spy-orbit steep parabola
      c.save();
      c.strokeStyle = P.old;
      c.lineWidth = 2.4;
      c.setLineDash([7, 6]);
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const u = (i / 48) * 2 - 1;
        const px = gx0 + (i / 48) * (gx1 - gx0);
        const py = gy1 - 12 - (1 - u * u) * 78;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
      c.restore();

      // Solid cyan reshaped Roman wide-field curve
      c.save();
      c.strokeStyle = P.cyan;
      c.lineWidth = 3.4;
      c.shadowColor = P.cyan;
      c.shadowBlur = 10;
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const u = (i / 48) * 2 - 1;
        const px = gx0 + (i / 48) * (gx1 - gx0);
        const yOld = gy1 - 12 - (1 - u * u) * 78;
        const yNew = gy1 - 12 - (1 - u * u) * 36;
        const py = yOld + (yNew - yOld) * morph;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();

      // Animated laser-interferometer probe dot sweeping across the curve
      const scanU = ((s - 9.9) * 1.1) % 1;
      const su = scanU * 2 - 1;
      const sx = gx0 + scanU * (gx1 - gx0);
      const syOld = gy1 - 12 - (1 - su * su) * 78;
      const syNew = gy1 - 12 - (1 - su * su) * 36;
      const sy = syOld + (syNew - syOld) * morph;
      c.fillStyle = P.cyanWhite;
      c.beginPath(); c.arc(sx, sy, 6, 0, Math.PI * 2); c.fill();
      c.restore();

      // Resurfaced specular sheen sweep across the curve
      if (shine > 0 && shine < 1) {
        const shx = gx0 + shine * (gx1 - gx0);
        const grad = c.createLinearGradient(shx - 50, 0, shx + 50, 0);
        grad.addColorStop(0, 'rgba(207,243,255,0)');
        grad.addColorStop(0.5, 'rgba(207,243,255,0.45)');
        grad.addColorStop(1, 'rgba(207,243,255,0)');
        c.fillStyle = grad;
        c.fillRect(gx0, gy0 - 4, gx1 - gx0, gy1 - gy0 + 8);
      }

      // Footer legend (>= 26 px)
      HUD.text(c, 'SPY CURVE  →  WIDE-FIELD', bx + 24, by + bh - 22, 26, { w: 600, col: P.cyanSoft, sp: 0.8 });
      c.restore();
    }
  }
}