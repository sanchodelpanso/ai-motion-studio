// Scene 2 (the-spy-mirror@v2) — Decomposed HUD overlay in Deep Space HUD
function draw(c, s, d) {
  const EV = [
    // Beat 1: 2012, NRO -> NASA transfer of two spare telescopes
    {
      kind: 'figure', t0: 0.35, t1: 4.5,
      text: '2012', label: 'NRO TRANSFER',
      at: [1504, 104], anchor: 'tr', px: 88, lpx: 28,
      col: 'cyan', stamp: true, tt: 0.45,
    },
    {
      kind: 'tag', t0: 1.0, t1: 5.5,
      name: 'NRO', value: 'NATIONAL RECONNAISSANCE OFFICE',
      px: 34, vpx: 24, col: 'old',
      at: [110, 110],
      to: { id: 'ota-a', p: [0, 1200, 0] },
    },
    {
      kind: 'label', t0: 1.3, t1: 5.8,
      text: 'NRO STORAGE · 2 SPARE TELESCOPES',
      at: [520, 800], px: 22, col: 'old', align: 'center',
    },
    {
      kind: 'tag', t0: 4.7, t1: 9.5,
      name: 'NASA', value: 'ACQUIRES 2.4 m OPTICS',
      px: 34, vpx: 22, col: 'cyan',
      at: [1490, 110], align: 'right',
      to: { id: 'roman-m', p: [0, 900, 0] },
    },
    {
      kind: 'tag', t0: 7.4, t1: 9.5,
      name: '#1 · SELECTED', value: 'BECOMES ROMAN',
      px: 26, vpx: 22, col: 'cyan',
      near: { id: 'ota-a', p: [0, 1350, 0] }, place: 'above', gap: 24,
      to: { id: 'ota-a', p: [0, 1000, 0] },
    },
    {
      kind: 'tag', t0: 7.4, t1: 9.1,
      name: '#2 · STORED', value: 'UNUSED',
      px: 24, vpx: 22, col: 'old',
      near: { id: 'ota-b', p: [0, 1350, 0] }, place: 'above', gap: 24,
      to: { id: 'ota-b', p: [0, 900, 0] },
    },

    // Beat 2: Polishing table & L3Harris tag (paired with custom Mirror Profile HUD below)
    {
      kind: 'tag', t0: 10.0, t1: 12.15,
      name: 'POLISHING TABLE', value: 'L3HARRIS · OPTICS REWORK',
      px: 30, vpx: 22, col: 'cyan',
      at: [1490, 710], align: 'right',
      to: { id: 'pol-base', p: [900, 350, 0] },
    },

    // Beat 3: Roman built around the 2.4 m mirror
    {
      kind: 'tag', t0: 12.3, t1: 14.6,
      name: 'MIRROR', value: '2.4 m PRIMARY',
      px: 32, vpx: 22, col: 'cyan',
      at: [110, 150],
      to: { id: 'roman-m', p: [0, 0, 0] },
    },
    {
      kind: 'tag', t0: 13.0, t1: 15.65,
      name: 'ROMAN SPACE TELESCOPE', value: 'BUILT AROUND NRO MIRROR',
      px: 32, vpx: 22, col: 'cyan',
      at: [1490, 110], align: 'right',
      to: { id: 'roman', p: [0, 800, 0] },
    },

    // Beat 4: x200 Sky Footprint vs Hubble 1x
    {
      kind: 'figure', t0: 15.65, t1: 19.3,
      text: '×#', unit: 'SKY', label: 'VS HUBBLE IR CAMERA',
      roll: [15.8, 17.2, 1, 200, 0],
      at: [1504, 225], anchor: 'tr', px: 96, lpx: 24,
      col: 'cyan',
    },
    {
      kind: 'tag', t0: 16.0, t1: 19.1,
      name: 'ROMAN FIELD', value: '18-CELL WIDE VIEW',
      px: 28, vpx: 22, col: 'cyan',
      at: [110, 110],
      to: { id: 'footprint', p: [-2400, 900, 0] },
    },
    {
      kind: 'tag', t0: 16.85, t1: 19.1,
      name: 'HUBBLE', value: '1× FIELD',
      px: 26, vpx: 22, col: 'amber',
      at: [1490, 680], align: 'right',
      to: { id: 'hubbleSq', p: [0, 0, 0] },
    },

    // Beats 5–6: Goal note (HOW) + 18 Detector Chips + High-Gain Data Link
    {
      kind: 'label', t0: 19.2, t1: 24.4,
      text: 'HOW',
      at: [230, 108], px: 24, col: 'cyan', align: 'left',
    },
    {
      kind: 'slot', t0: 19.5, t1: 24.4,
      text: '18 CHIPS · 300 MP',
      at: [400, 160], w: 340,
      lit: 20.0, tick: 20.3,
    },
    {
      kind: 'slot', t0: 21.6, t1: 24.4,
      text: '1.4 TB / DAY',
      at: [760, 160], w: 340,
      lit: 21.9, tick: 22.1,
    },
    {
      kind: 'tag', t0: 19.8, t1: 24.4,
      name: '18 DETECTOR CHIPS', value: '3×6 FOCAL PLANE',
      px: 28, vpx: 22, col: 'cyan',
      at: [110, 700],
      to: { id: 'chips', p: [0, -700, 0] },
    },
    {
      kind: 'tag', t0: 22.0, t1: 24.4,
      name: 'HIGH-GAIN LINK', value: '1.4 TB / DAY → EARTH',
      px: 28, vpx: 22, col: 'cyan',
      at: [1490, 700], align: 'right',
      to: { id: 'earth', p: [0, -520, 0] },
    },
  ];

  HUD.draw(c, s, EV);

  // Beat 2 custom HUD: Live Mirror Curvature Profile (9.95 -> 12.15 s)
  if (s >= 9.95 && s <= 12.2) {
    const fin = clamp01((s - 9.95) / 0.35);
    const fout = clamp01((12.2 - s) / 0.25);
    const a = fin * fout;
    if (a > 0.01) {
      const x = 108, y = 110, w = 440, h = 215;
      c.save();
      c.globalAlpha *= a;
      HUD.glass(c, x, y, w, h, { k: fin, col: P.cyan, arm: 16 });

      const morph = eio(clamp01((s - 10.2) / 1.05)); // "reshaped"
      const sheen = clamp01((s - 11.1) / 0.85);      // "resurfaced"
      const status = s < 11.1 ? 'RESHAPING' : 'RESURFACED';

      HUD.text(c, 'MIRROR PROFILE', x + 22, y + 38, 26, { col: P.white, w: 700, sp: 1 });
      HUD.text(c, status, x + w - 22, y + 38, 22, { col: s < 11.1 ? P.amberSoft : P.cyanWhite, w: 700, align: 'right', sp: 1.2 });

      // Graph axes
      const gx = x + 28, gy = y + 66, gw = w - 56, gh = 92;
      c.strokeStyle = P.grid;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(gx, gy + gh); c.lineTo(gx + gw, gy + gh);
      c.moveTo(gx + gw / 2, gy); c.lineTo(gx + gw / 2, gy + gh);
      c.stroke();

      // Dashed old NRO spy-orbit curve (steeper dish)
      c.save();
      c.setLineDash([7, 6]);
      c.strokeStyle = P.old;
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40, du = (u - 0.5) * 2;
        const px = gx + u * gw;
        const py = gy + 16 + (1 - du * du) * 62;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
      c.restore();

      // Active morphed Roman wide-field curve (flatter, wider optical profile)
      c.save();
      c.strokeStyle = P.cyan;
      c.lineWidth = 3.2;
      c.shadowColor = P.cyan;
      c.shadowBlur = 10;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40, du = (u - 0.5) * 2;
        const oldY = gy + 16 + (1 - du * du) * 62;
        const newY = gy + 36 + (1 - Math.pow(Math.abs(du), 2.4)) * 34;
        const py = oldY + (newY - oldY) * morph;
        const px = gx + u * gw;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
      c.restore();

      // Sweeping sheen highlight on "resurfaced"
      if (sheen > 0 && sheen < 1) {
        const sx = gx + sheen * gw;
        const grad = c.createLinearGradient(sx - 40, gy, sx + 40, gy);
        grad.addColorStop(0, 'rgba(66,200,245,0)');
        grad.addColorStop(0.5, P.cyanWhite);
        grad.addColorStop(1, 'rgba(66,200,245,0)');
        c.fillStyle = grad;
        c.globalAlpha *= 0.35;
        c.fillRect(sx - 40, gy, 80, gh);
        c.globalAlpha /= 0.35;
      }

      // Legend line (20 px)
      HUD.text(c, 'NRO SPY-ORBIT  →  ROMAN WIDE-FIELD', x + 22, y + h - 18, 22, { col: P.cyanSoft, w: 600, sp: 0.8 });
      c.restore();
    }
  }
}