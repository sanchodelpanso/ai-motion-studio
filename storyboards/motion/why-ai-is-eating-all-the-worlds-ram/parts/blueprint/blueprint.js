// The blueprint sheet (sheet C): a cream drawing sheet lying on the table, a fine grid, a border and a title block, and
// red dimension lines that draw themselves across what lies on it (the wafer and the record: 300 MM). params.w, d its
// size (mm); params.dims [[x0, z0, x1, z1, label], …] in mm from the sheet's middle, along x. Channels: dims (the
// dimension lines drawn, 0 → 1), grid (the grid's strength, 0 → 1).
function build(p) {
  const w = Number(p.w) || 860, d = Number(p.d) || 560, dims = Array.isArray(p.dims) ? p.dims : [];
  const draw = (c, cw, cd, s) => {
    const k = s?.k ?? 0, g = s?.g ?? 1;
    c.strokeStyle = `rgba(120,96,60,${.18 * g})`; c.lineWidth = .3;
    for (let x = 0; x <= cw; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, cd); c.stroke(); }
    for (let y = 0; y <= cd; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(cw, y); c.stroke(); }
    c.strokeStyle = `rgba(120,96,60,${.32 * g})`; c.lineWidth = .5;
    for (let x = 0; x <= cw; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, cd); c.stroke(); }
    for (let y = 0; y <= cd; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(cw, y); c.stroke(); }
    // the border and the title block (C1)
    c.strokeStyle = '#2b2620'; c.lineWidth = 1.2; c.strokeRect(14, 14, cw - 28, cd - 28);
    c.lineWidth = .7; c.strokeRect(cw - 220, cd - 62, 206, 48); c.beginPath(); c.moveTo(cw - 220, cd - 38); c.lineTo(cw - 14, cd - 38); c.moveTo(cw - 110, cd - 62); c.lineTo(cw - 110, cd - 14); c.stroke();
    DS.text(c, 'WAFER · 300 MM', cw - 214, cd - 46, 7, { face: 'code', col: '#2b2620' });
    DS.text(c, 'DRAM', cw - 104, cd - 46, 7, { face: 'code', col: '#2b2620' });
    DS.text(c, 'SHEET 1 OF 3', cw - 214, cd - 22, 6, { face: 'code', col: '#5a5046' });
    // the dimension lines, red, with ticks at their ends and the figure in the middle
    dims.forEach(([x0, z0, x1, z1, label], i) => {
      const f = Math.max(0, Math.min(1, k * dims.length - i)); if (f <= 0) return;
      const ax = cw / 2 + Number(x0), ay = cd / 2 + Number(z0), bx = cw / 2 + Number(x1), by = cd / 2 + Number(z1);
      const ex = ax + (bx - ax) * f, ey = ay + (by - ay) * f, red = DS.color('dim');
      c.strokeStyle = red; c.fillStyle = red; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();
      const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
      for (const [px, py] of f >= 1 ? [[ax, ay], [bx, by]] : [[ax, ay]]) { c.beginPath(); c.moveTo(px + nx / nl * 7, py + ny / nl * 7); c.lineTo(px - nx / nl * 7, py - ny / nl * 7); c.stroke(); }
      if (f >= 1 && label) { const mx = (ax + bx) / 2, my = (ay + by) / 2; c.save(); c.fillStyle = '#ebdbb8'; const tw = DS.textWidth(String(label), 11, { face: 'code' }) + 8; c.fillRect(mx - tw / 2, my - 9, tw, 18); c.restore(); DS.text(c, String(label), mx, my, 11, { face: 'code', col: red, align: 'center', base: 'middle' }); }
    });
  };
  const sheet = DS.sheet(w, d, draw, { ppu: 4, color: 'blueprint', seed: 23, curl: 4, state: { k: 0, g: 1 } });
  const o = new THREE.Group(); o.add(DS.named(sheet, 'blueprint'));
  o.userData.k = { print: sheet.userData.print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { k: Math.round(DS.clamp01(ch.dims ?? 0) * 200) / 200, g: Math.round(DS.clamp01(ch.grid ?? 1) * 20) / 20 }); }
