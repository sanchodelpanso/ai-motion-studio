// A plot: a place a tool will land, drawn on a paper patch on the desk (review 1: ink, not pencil; dashes larger than
// the paper's dots): a dashed ink rectangle, a solid ink padlock at its top-right corner (open: the shackle swings up
// and a sage disc with a white tick lands), and pencil words written into it (params.label). params.w, params.d (mm).
// Channels: draw (0 → 1: the patch and the dashes drawn round), open (0 → 1: the shackle swings open), done (0 → 1:
// the sage disc with a white tick), label (0 → 1: the words written).
function build(p) {
  const W = Number(p.w) || 420, D = Number(p.d) || 300, label = String(p.label || '');
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    const d = s?.draw ?? 0, op = s?.open ?? 0, lb = s?.label ?? 0, dn = s?.done ?? 0; if (d <= 0) return;
    // (2026-11-20, the creator's comment 36 blueprint picture) a blueprint square: long, slightly uneven hand dashes in
    // graphite straight on the paper; channel solid closes the dashes into one thin pencil line (the clay stands on it)
    if (p.bare) {
      const sol = DS.clamp01(s?.solid ?? 0), pts = COL.rrect(10, 10, w - 20, h - 20, 2, 6);
      c.save(); if (sol < .999) c.setLineDash([15 + sol * 20, 8.5 * (1 - sol)]);
      COL.reveal(c, [pts], d, (cc, q) => COL.inkStroke(cc, q, { w: 2.1 - sol * .5, col: `rgba(50,46,42,${.74 - sol * .14})` })); c.restore(); return;
    }
    // (comment 35 and its picture) the tool's place: thin hand dashes on the paper (no patch), a padlock drawn in line,
    // light grey inside, the words in hand capitals under it, inside the square
    if (p.centred) {
      const pts = COL.rrect(12, 12, w - 24, h - 24, 3, 6);
      c.save(); c.setLineDash([16, 10]); COL.reveal(c, [pts], d, (cc, q) => COL.inkStroke(cc, q, { w: 2.6, col: 'rgba(40,36,32,.85)' })); c.restore();
      if (d < .98) return;
      const lx = w / 2, ly = h * .2, bw = w * .26, bh = bw * .78, sw = bw * .62;
      c.save(); c.translate(lx, ly + bw * .55);
      c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(38,34,31,.9)'; c.lineWidth = bw * .07;
      // the shackle swings open about its right foot
      c.save(); c.translate(sw / 2, 0); c.rotate(-op * .75); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -bh * .42); c.arc(-sw / 2, -bh * .42, sw / 2, 0, Math.PI, true); c.lineTo(-sw, 0); c.stroke(); c.restore();
      c.fillStyle = 'rgba(206,203,197,.95)'; DS.rr(c, -bw / 2, 0, bw, bh, bw * .14); c.fill(); c.stroke();
      c.fillStyle = 'rgba(38,34,31,.9)'; c.beginPath(); c.arc(0, bh * .42, bw * .085, 0, 6.283); c.fill(); c.fillRect(-bw * .035, bh * .42, bw * .07, bh * .3);
      c.restore();
      if (lb > 0 && label) { const n = Math.round(lb * label.length), parts = label.split(' '), lp = Math.min(h * .13, (w - 70) / Math.max(1, ...parts.map(q => DS.textWidth(q, 1, { font: 'pen' })))); let acc = 0; parts.forEach((q, i) => { const shown = q.slice(0, Math.max(0, n - acc)); acc += q.length + 1; DS.text(c, shown, w / 2 - DS.textWidth(q, lp, { font: 'pen' }) / 2, h * (.68 + i * .15), lp, { font: 'pen', col: 'rgba(36,32,29,.94)', base: 'middle' }); }); }
      if (dn > 0) { const a = Math.min(1, dn), cx = lx + bw * .7, cy = ly + bw * .3; c.save(); c.globalAlpha = a; c.fillStyle = '#86a77a'; c.beginPath(); c.arc(cx, cy, 24, 0, 6.283); c.fill(); COL.inkStroke(c, [[cx - 11, cy + 1], [cx - 3, cy + 9], [cx + 12, cy - 8]], { w: 5, col: '#fbfaf6' }); c.restore(); }
      return;
    }
    c.fillStyle = p.centred ? `rgba(214,219,226,${Math.min(1, d * 3)})` : `rgba(247,245,240,${Math.min(1, d * 3)})`; c.fillRect(0, 0, w, h);
    const pts = COL.rrect(14, 14, w - 28, h - 28, 14, 6);
    c.save(); c.setLineDash([30, 20]); COL.reveal(c, [pts], d, (cc, q) => COL.inkStroke(cc, q, { w: 5, col: 'rgba(42,38,34,.6)' })); c.restore();
    // (frames) the words below the padlock's corner, never under it
    if (lb > 0 && label && p.centred) { const n = Math.round(lb * label.length), parts = label.split(' '), lp = Math.min(h * .14, (w - 60) / Math.max(1, ...parts.map(q => DS.textWidth(q, 1, { font: 'pen' })))); let acc = 0; parts.forEach((q, i) => { const shown = q.slice(0, Math.max(0, n - acc)); acc += q.length + 1; DS.text(c, shown, w / 2 - DS.textWidth(q, lp, { font: 'pen' }) / 2, h * (.66 + i * .17), lp, { font: 'pen', col: 'rgba(40,36,33,.92)', base: 'middle' }); }); }
    else if (lb > 0 && label) { const n = Math.round(lb * label.length), lp = Math.min(36, (w - 70) / Math.max(1, DS.textWidth(label, 1, { font: 'inter' }))); DS.text(c, label.slice(0, n), 36, h * .66, lp, { font: 'inter', col: 'rgba(78,72,66,.9)', base: 'middle' }); }
    if (d < .98) return;
    // the padlock: a solid ink body with a cream keyhole, its shackle swinging open
    const lx = p.centred ? w / 2 + 20 : w - 70, ly = p.centred ? h * .06 : 44, bw = 64, bh = 54;
    c.save(); c.translate(lx, ly + 50);
    c.strokeStyle = '#2a2622'; c.lineWidth = 9; c.lineCap = 'round';
    c.save(); c.translate(bw / 2 - 12, 0); c.rotate(-op * .8); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22); c.arc(-20, -22, 20, 0, Math.PI, true); c.lineTo(-40, 0); c.stroke(); c.restore();
    c.fillStyle = '#2a2622'; DS.rr(c, -bw / 2, 0, bw, bh, 8); c.fill();
    c.fillStyle = '#f2ede2'; c.beginPath(); c.arc(0, bh * .42, 7, 0, 6.283); c.fill(); c.fillRect(-3, bh * .42, 6, 16);
    c.restore();
    if (dn > 0) { const a = Math.min(1, dn), cx = lx + 56, cy = ly + 28; c.save(); c.globalAlpha = a; c.fillStyle = '#86a77a'; c.beginPath(); c.arc(cx, cy, 30, 0, 6.283); c.fill(); COL.inkStroke(c, [[cx - 14, cy + 1], [cx - 4, cy + 11], [cx + 15, cy - 10]], { w: 6, col: '#fbfaf6' }); c.restore(); }
  };
  const piece = VOX.piece(W, D, draw, { color: '#f7f5f0', ppu: 3, t: .4, lift: .2, state: { draw: 0, open: 0, label: 0, done: 0, solid: 0 } });
  // the patch's body only once drawn (its print starts clear)
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') { m.castShadow = !p.bare && !p.centred; m.visible = false; } });
  const o = new THREE.Group(); o.add(DS.named(piece, 'plot'));
  o.userData.k = { print: piece.userData.print, piece };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, d = DS.clamp01(ch.draw ?? 0);
  k.piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.visible = !p.bare && !p.centred && d > .35; });
  DS.reprint(k.print, { draw: Math.round(d * 30) / 30, open: Math.round(DS.clamp01(ch.open ?? 0) * 20) / 20, label: Math.round(DS.clamp01(ch.label ?? 0) * 24) / 24, done: Math.round(DS.clamp01(ch.done ?? 0) * 20) / 20, solid: Math.round(DS.clamp01(ch.solid ?? 0) * 20) / 20 });
}
