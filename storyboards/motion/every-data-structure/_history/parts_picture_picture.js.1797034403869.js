// Shared by the data-structures parts: one frame of 1600 × 900 px (1 px = 1 unit at the home shot), the ground line
// at y = 620. Every part draws on a card of the whole frame, so all of them share these coordinates.
const FW = 1600, FH = 900, GY = 620;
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
  marks: (c, m, x, y, s, o = {}) => { let px = x; for (const k of m) { if (k === 'j') P.jump(c, px + s * 0.5, y, s, o); else if (k === 'a') P.point(c, px + s * 0.5, y, s, o); else if (k === 'x') { P.point(c, px + s * 0.5, y, s, { ...o, col: 'muted' }); P.line(c, px, y + s * 0.3, px + s, y - s * 0.3, { col: 'hero', lw: s * 0.12 }); } else P.approx(c, px + s * 0.5, y, s, o); px += s * 1.25; } return px - x; },
  card: (draw, z) => { const m = DS.printFront(FW, FH, (c, w, h, st) => { if (st) draw(c, st); }, { ppu: 2, state: null }); m.position.set(0, GY - FH / 2, z ?? 0); m.userData.face = 'camera'; return m; },
  spec: (p) => { try { return JSON.parse(p.spec || '{}'); } catch (e) { return {}; } },
};

// The picture: the structure as textbooks draw it, in pencil on the paper above the strip. spec (JSON): kind + its own
// fields. It keeps to the frame's middle (x 390…1210, y 40…470).
const PIC = {
  row: (c, S) => { const n = S.names.length, w = 74, x0 = 800 - n * w / 2, y = 215; S.names.forEach((t, i) => { const hot = i === S.hot; P.box(c, x0 + i * w + 3, y, w - 6, 62, { fill: hot ? 'hero' : 'cream', lw: 2.4 }); P.txt(c, t, x0 + i * w + w / 2, y + 31, 19, { face: 'strong' }); P.txt(c, i, x0 + i * w + w / 2, y - 18, 16, { face: 'numeral', col: hot ? 'hero' : 'muted' }); }); },
};
function build(p, x) {
  const S = P.spec(p), g = new THREE.Group();
  const card = P.card((c) => { const f = PIC[S.kind]; if (f) f(c, S); }, -20);
  g.add(card); g.userData.sc = { card };
  return g;
}
function update(o, p, ch, x) { DS.reprint(o.userData.sc.card, { k: 1 }); }
