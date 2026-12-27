// Shared by the data-structures parts: one frame of 1600 × 900 px (1 px = 1 unit at the home shot), the ground line
// at y = 690 (the camera looks at y = 240). Every part draws on a card of the whole frame, so all of them share these coordinates.
const FW = 1600, FH = 900, GY = 690;
const P = {
  txt: (c, t, x, y, s, o = {}) => DS.textEm(c, String(t), x, y, s, { face: o.face ?? 'label', align: o.align ?? 'center', base: o.base ?? 'middle', col: o.col ?? 'ink' }),
  path: (c, o = {}) => { c.strokeStyle = DS.color(o.col ?? 'line'); c.lineWidth = o.lw ?? 2.2; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(o.dash ?? []); },
  box: (c, x, y, w, h, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; c.beginPath(); KIT2D.rr(c, x, y, w, h, o.r ?? 6); if (o.fill) { c.fillStyle = DS.color(o.fill); c.fill(); } if (o.col !== false) { P.path(c, o); c.stroke(); } c.restore(); },
  line: (c, x0, y0, x1, y1, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, o); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore(); },
  head: (c, x, y, an, o = {}) => { const s = o.hs ?? 10; c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, { ...o, dash: [] }); c.beginPath(); c.moveTo(x - s * Math.cos(an - 0.45), y - s * Math.sin(an - 0.45)); c.lineTo(x, y); c.lineTo(x - s * Math.cos(an + 0.45), y - s * Math.sin(an + 0.45)); c.stroke(); c.restore(); },
  arrow: (c, x0, y0, x1, y1, o = {}) => { P.line(c, x0, y0, x1, y1, o); P.head(c, x1, y1, Math.atan2(y1 - y0, x1 - x0), o); },
  // a leap from (x0, y0) to (x1, y1) rising by lift (falling when negative), an arrow head where it lands
  arc: (c, x0, y0, x1, y1, lift, o = {}) => { const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - lift * 2; c.save(); c.globalAlpha *= o.a ?? 1; P.path(c, o); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); c.restore(); if (o.head !== false) P.head(c, x1, y1, Math.atan2(y1 - my, x1 - mx), o); },
  dot: (c, x, y, r, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 1; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (o.fill) { c.fillStyle = DS.color(o.fill); c.fill(); } if (o.col !== false) { P.path(c, o); c.stroke(); } c.restore(); },
  hatch: (c, x, y, w, h, o = {}) => { c.save(); c.globalAlpha *= o.a ?? 0.55; c.beginPath(); c.rect(x, y, w, h); c.clip(); P.path(c, { col: o.col ?? 'muted', lw: 1.2 }); const g = o.gap ?? 9; c.beginPath(); for (let k = -h; k < w; k += g) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); } c.stroke(); c.restore(); },
  // the ≈ sign, the jump mark (a small leaping arc) and the arrow mark, drawn (the type has no such glyphs)
  approx: (c, x, y, s, o = {}) => { c.save(); P.path(c, { lw: s * 0.13, ...o }); for (const dy of [-s * 0.18, s * 0.18]) { c.beginPath(); c.moveTo(x - s * 0.42, y + dy); c.bezierCurveTo(x - s * 0.2, y + dy - s * 0.24, x + s * 0.2, y + dy + s * 0.24, x + s * 0.42, y + dy); c.stroke(); } c.restore(); },
  jump: (c, x, y, s, o = {}) => { P.arc(c, x - s * 0.45, y + s * 0.3, x + s * 0.45, y + s * 0.3, s * 0.34, { lw: s * 0.12, hs: s * 0.3, ...o }); },
  point: (c, x, y, s, o = {}) => { P.arrow(c, x - s * 0.45, y, x + s * 0.45, y, { lw: s * 0.12, hs: s * 0.3, ...o }); },
  marks: (c, m, x, y, s, o = {}) => { let px = x; for (const k of m) { if (k === 'j') P.jump(c, px + s * 0.5, y, s, o); else if (k === 'a') P.point(c, px + s * 0.5, y, s, o); else if (k === 'x') { P.point(c, px + s * 0.5, y, s, { ...o, col: 'muted' }); P.line(c, px, y + s * 0.3, px + s, y - s * 0.3, { col: 'ink', lw: s * 0.12 }); } else P.approx(c, px + s * 0.5, y, s, o); px += s * 1.25; } return px - x; },
  card: (draw, z) => { const m = DS.printFront(FW, FH, (c, w, h, st) => { if (st) draw(c, st); }, { ppu: 2, state: null }); m.position.set(0, GY - FH / 2, z ?? 0); m.userData.face = 'camera'; return m; },
  spec: (p) => { try { return JSON.parse(p.spec || '{}'); } catch (e) { return {}; } },
};

// What keeps its place all video: the box (a name typed, its answer stamped), the dial N with its place, the meter
// (time for one check against a line at 1 ms) and the board (the three marks, one chip a structure). spec (JSON):
//   box { label, name, stamp, hot, sub, list [..] }   dial { i 0…5, n, place, hot }   meter { v seconds, t, hot, label }
//   board { marks 0…3, chips [[name, marks 'j' | 'a' | 'x' (an arrow struck) | '~' …]] }
function build(p, x) {
  const S = P.spec(p), g = new THREE.Group();
  const card = P.card((c) => {
    const B = S.box, D = S.dial, M = S.meter, BD = S.board;
    if (B) {
      const bx = 60, by = 56, bw = 310, bh = 66;
      DS.captionDraw(c, B.label ?? 'sign up', bx + 2, by - 18, { size: 15 });
      P.box(c, bx, by, bw, bh, { fill: 'cream', r: 10, lw: 2.6 });
      const tw = P.txt(c, B.name ?? '', bx + 22, by + bh / 2 + 1, 28, { align: 'left', face: 'strong' });
      P.line(c, bx + 28 + tw, by + 15, bx + 28 + tw, by + bh - 15, { lw: 2.4, col: 'muted' });
      if (B.stamp) { const sw = DS.textEmWidth(B.stamp, 24) + 30, sx = bx, sy = by + bh + 14, col = B.hot ? 'hero' : 'ink'; c.save(); c.translate(sx + sw / 2, sy + 21); c.rotate(-0.045); P.box(c, -sw / 2, -21, sw, 42, { r: 7, lw: 3, col, fill: B.stamp === 'taken' && !B.hot ? 'chip' : undefined }); P.txt(c, B.stamp, 0, 1, 24, { face: 'strong', col: B.stamp === 'taken' && !B.hot ? 'cream' : col }); c.restore(); if (B.sub) P.txt(c, B.sub, sx + sw + 16, sy + 22, 21, { align: 'left', face: 'numeral', col: 'muted' }); }
      (B.list ?? []).forEach((t, i) => { const y = by + bh + 24 + i * 27; P.txt(c, t[0], bx + 22, y, 18, { align: 'left', face: i ? 'label' : 'strong' }); if (t[1]) P.txt(c, t[1], bx + bw - 14, y, 15, { align: 'right', face: 'numeral', col: 'muted' }); });
    }
    if (D) {
      const cx = 1392, cy = 160, R = 94, L = ['10', '10K', '1M', '100M', '1B', '10B'];
      c.save(); P.path(c, { lw: 2.6 }); c.beginPath(); c.arc(cx, cy, R, Math.PI, Math.PI * 2); c.stroke(); c.restore();
      L.forEach((t, i) => { const an = Math.PI + (i + 0.5) * Math.PI / 6, ca = Math.cos(an), sa = Math.sin(an), on = i === D.i; P.line(c, cx + ca * (R - 9), cy + sa * (R - 9), cx + ca * (R + 3), cy + sa * (R + 3), { lw: on ? 3.4 : 2, col: on && D.hot ? 'hero' : 'ink' }); P.txt(c, t, cx + ca * (R + 24), cy + sa * (R + 20), on ? 16 : 13, { face: on ? 'strong' : 'label', col: on ? (D.hot ? 'hero' : 'ink') : 'muted' }); });
      const an = Math.PI + ((D.i ?? 0) + 0.5) * Math.PI / 6; P.line(c, cx, cy, cx + Math.cos(an) * (R - 18), cy + Math.sin(an) * (R - 18), { lw: 4.4, col: D.hot ? 'hero' : 'ink' }); P.dot(c, cx, cy, 7, { fill: 'ink', col: false });
      P.txt(c, D.n ?? '', cx, cy + 40, 36, { face: 'numeral', col: D.hot ? 'hero' : 'ink' });
      if (D.place) DS.captionDraw(c, D.place, cx, cy + 72, { size: 15, align: 'center' });
    }
    if (M) {
      const x0 = 1250, x1 = 1534, y = 352, pos = (v) => x0 + (x1 - x0) * Math.max(0, Math.min(1, (Math.log10(v) + 9) / 9)), col = M.hot ? 'hero' : 'ink';
      DS.captionDraw(c, M.label ?? 'one check', x0, y - 44, { size: 15 });
      { const [a, b] = String(M.t ?? '').split('µ'); if (b == null) P.txt(c, a, x1, y - 43, 24, { align: 'right', face: 'strong', col }); else { const wb = P.txt(c, b, x1, y - 43, 24, { align: 'right', face: 'strong', col }), mx = x1 - wb - 17; c.save(); P.path(c, { col, lw: 2.8 }); c.beginPath(); c.moveTo(mx, y - 30); c.lineTo(mx, y - 49); c.moveTo(mx, y - 41); c.quadraticCurveTo(mx + 5, y - 34, mx + 11, y - 41); c.lineTo(mx + 11, y - 49); c.stroke(); c.restore(); P.txt(c, a.trim(), mx - 9, y - 43, 24, { align: 'right', face: 'strong', col }); } }
      P.line(c, x0, y, x1, y, { lw: 2 });
      [['ns', 1e-9], ['us', 1e-6], ['ms', 1e-3], ['s', 1]].forEach(([t, v]) => { const px = pos(v); P.line(c, px, y - 5, px, y + 5, { lw: 1.8, col: 'muted' }); if (t !== 'ms') { if (t === 'us') { P.txt(c, 's', px + 5, y + 20, 13, { col: 'muted' }); c.save(); P.path(c, { col: 'muted', lw: 1.5 }); c.beginPath(); c.moveTo(px - 8, y + 27); c.lineTo(px - 8, y + 16); c.moveTo(px - 8, y + 21); c.quadraticCurveTo(px - 5, y + 25, px - 1, y + 21); c.lineTo(px - 1, y + 16); c.stroke(); c.restore(); } else P.txt(c, t, px, y + 20, 13, { col: 'muted' }); } });
      const lx = pos(1e-3); P.line(c, lx, y - 20, lx, y + 12, { lw: 2.6, col: 'hero', dash: [5, 4] }); P.txt(c, '1 ms', lx, y + 25, 14, { face: 'strong', col: 'hero' });
      if (M.v) { P.line(c, x0, y, pos(M.v), y, { lw: 9, col }); P.dot(c, pos(M.v), y, 7, { fill: col, col: false }); }
    }
    if (BD) {
      const bx = 60, by = BD.y ?? 300;
      DS.captionDraw(c, 'built from', bx + 2, by, { size: 15 });
      ['j', 'a', '~'].forEach((k, i) => { const mx = bx + 190 + i * 48; if (i < (BD.marks ?? 0)) P.marks(c, k, mx - 13, by, 26); else P.dot(c, mx, by, 11, { col: 'muted', dash: [3, 4], lw: 1.4 }); });
      (BD.chips ?? []).forEach(([t, m], i) => { const cxx = bx + (i % 2) * 158, cy = by + 38 + Math.floor(i / 2) * 27, hot = i === BD.chips.length - 1 && BD.last !== false; const w = P.txt(c, t, cxx + 2, cy, 15, { align: 'left', face: hot ? 'strong' : 'label', col: hot ? 'ink' : 'muted' }); P.marks(c, m, cxx + w + 9, cy, 15, { col: hot ? 'ink' : 'muted' }); });
    }
  }, -30);
  g.add(card); g.userData.sc = { card };
  return g;
}
function update(o, p, ch, x) { DS.reprint(o.userData.sc.card, { k: 1 }); }
