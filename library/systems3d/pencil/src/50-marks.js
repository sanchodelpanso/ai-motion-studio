// ── graphite marks: v2's lines in the world ──
// A mark is drawn by v2's own code on a screen layer, at its place in the world: 'under' things (on the paper, with the
// ground line and the smudges) or 'over' them. Its points are in its own space (a mark added to a thing moves with it),
// so its line keeps v2's width and wobble at any zoom. o.p draws it on (DS.set(mark, {p}) moves it).

// DS.mark(layer, draw, state, o): a mark of its own: draw(c, m), m.at(point) → frame px, m.rect(thing) → [x, y, w, h],
// m.state. o.track: things it is drawn round (it is drawn again when they move)
DS.mark = (layer, draw, state, o = {}) => { const m = pencilMark(layer, draw, state); if (o.track) m.userData.pencilMark.track = o.track; return m; };
// DS.set(mark, patch): a mark's state changed (p, a point…): it draws again
DS.set = (mark, patch) => { const pm = mark.userData.pencilMark; if (pm) pm.state = { ...pm.state, ...patch }; return mark; };

// DS.arrow(a, b, o): a graphite arrow from a to b drawing on with p, a hand-drawn head at the end; o.bend, o.dash
// ([9, 8] for dashed), o.packet (a hero packet riding its tip), o.layer ('over')
DS.arrow = (a, b, o = {}) => DS.mark(o.layer ?? 'over', (c, m) => {
  const [ax, ay] = m.at(a), [bx, by] = m.at(b);
  KIT2D.flow(c, ax, ay, bx, by, m.state.p, { lw: o.lw ?? 2, bend: o.bend ?? 0, dash: o.dash ?? false, head: o.head ?? true, packet: o.packet ?? false, seed: o.seed ?? 9, col: DS.color('line') });
}, { p: o.p ?? 1 });
// DS.dash(a, b, o): a dashed pencil path (a route), no head; o.track shows the whole route faintly first
DS.dash = (a, b, o = {}) => DS.arrow(a, b, { dash: [9, 8], head: false, layer: 'under', ...o });
// DS.wire(points, o): a solid pencil line through points (a string, a cable), on the paper unless o.layer is 'over'
DS.wire = (points, o = {}) => DS.mark(o.layer ?? 'under', (c, m) => {
  const pts = points.map(p => m.at(p)), n = pts.length - 1, end = m.state.p * n;
  for (let i = 0; i < n && i < end; i++) KIT2D.pline(c, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.min(1, end - i), { lw: o.lw ?? T.line.mark, seed: (o.seed ?? 3) + i, wob: 0.9 });
}, { p: o.p ?? 1 });
// DS.bracket(a, b, o): a square bracket below (o.side 'down') or above two points, its arms o.arm px long on screen:
// a comparison of two things
DS.bracket = (a, b, o = {}) => DS.mark(o.layer ?? 'over', (c, m) => {
  const [ax, ay] = m.at(a), [bx, by] = m.at(b), s = o.side === 'up' ? -1 : 1, arm = (o.arm ?? 16) * s, y = Math.max(ay, by) * (s > 0 ? 1 : 0) + Math.min(ay, by) * (s > 0 ? 0 : 1) + arm;
  const p = m.state.p, lw = o.lw ?? T.line.mark;
  KIT2D.pline(c, ax, ay, ax, y, KIT2D.clamp(p * 3), { lw, seed: 11 });
  KIT2D.pline(c, ax, y, bx, y, KIT2D.clamp(p * 3 - 1), { lw, seed: 12 });
  KIT2D.pline(c, bx, y, bx, by, KIT2D.clamp(p * 3 - 2), { lw, seed: 13 });
}, { p: o.p ?? 1 });
// DS.loop(thing, o): the hand-drawn hero loop round a thing as the camera sees it, drawing on with p; o.pad
DS.loop = (thing, o = {}) => DS.mark('over', (c, m) => {
  const r = m.rect(thing); if (!r) return;
  KIT2D.focus(c, r[0] + r[2] / 2, r[1] + r[3] / 2, r[2], r[3], m.state.p, { pad: o.pad ?? 16, col: DS.color(o.col ?? 'hero'), seed: o.seed ?? 5 });
}, { p: o.p ?? 1 }, { track: [thing] });
// DS.leader(a, b, o): a graphite leader from a to b ending in a pencil dot; o.from: how far from a it starts ([w, h]
// px: a chip's half size, so it leaves from the chip's edge)
DS.leader = (a, b, o = {}) => DS.mark('over', (c, m) => {
  let [ax, ay] = m.at(a); const [bx, by] = m.at(b), dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
  if (o.from) { const kx = dx ? o.from[0] / Math.abs(dx) : Infinity, ky = dy ? o.from[1] / Math.abs(dy) : Infinity, k = Math.min(kx, ky, 1); ax += dx * k; ay += dy * k; }
  const ex = bx - dx / L * 6, ey = by - dy / L * 6, p = m.state.p;
  KIT2D.pline(c, ax, ay, ex, ey, p, { lw: 1.6, seed: o.seed ?? 23, wob: 0.6 });
  if (p >= 1) { c.fillStyle = DS.color('line'); c.beginPath(); c.arc(ex, ey, 3.5, 0, Math.PI * 2); c.fill(); }
}, { p: o.p ?? 1 });
// DS.puff(at, o): v2's pencil puff above a point at the moment p goes 0 → 1 (gone at both ends)
DS.puff = (at, o = {}) => DS.mark('over', (c, m) => { const [x, y] = m.at(at); KIT2D.puff(c, x, y, m.state.p, { r: o.r ?? 34, seed: o.seed ?? 5 }); }, { p: o.p ?? 0.4 });
// DS.squiggle(at, o): a pencil scribble from a point, o.len px long
DS.squiggle = (at, o = {}) => DS.mark('over', (c, m) => { const [x, y] = m.at(at); KIT2D.squiggle(c, x, y, o.len ?? 60, m.state.p, { seed: o.seed ?? 1 }); }, { p: o.p ?? 1 });
