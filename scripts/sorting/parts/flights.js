// The flight list (sorting video, scene 1; plan docs/sorting/plans/01-03-pilot.md v3): a cream card facing the viewer,
// a generic flight-search result (no airline, no booking brand): FLIGHTS, `1,000,000 results`, a `Price` sort button
// with its arrow, eight rows (route, time, price) in no order and `... 999,992 more` under them. A graphite arrow pointer
// rests on the button; a press fills it orange with one ripple and the rows snap into price order; later the rows fall
// back out of order, the card greys and a spinner turns over the list; then it folds down onto the paper.
// The baked type has no arrow or euro glyphs: the arrows are pencil strokes, the prices are in dollars.
//   in 0…1 the card shows   ptr 0…1 the pointer shows   hover 0…1 the button's graphite hatch   press 0…1 a press
//   (fills at once, one ripple ring 0.15 → 1)   on 0…1 the button stays filled   sorted 0…1 the rows in price order
//   (the rows move one after another, cheapest first)   count 0…1 the count's underline draws   frozen 0…1 greyed, the spinner shows   spin its turns   fold 0…1 folds down
const FL = {
  w: 1180, pad: 80, rowH: 66, top: 262,
  rows: [['LIS', 'BER', '07:40', 212], ['MAD', 'AMS', '09:15', 89], ['FCO', 'CDG', '06:05', 147], ['OSL', 'VIE', '13:50', 64],
    ['DUB', 'ATH', '17:25', 305], ['PRG', 'BCN', '11:10', 118], ['CPH', 'LIS', '20:35', 176], ['WAW', 'MXP', '08:45', 241]],
};
FL.h = FL.top + FL.rows.length * FL.rowH + 118;
FL.rank = FL.rows.map(r => FL.rows.filter(q => q[3] < r[3]).length);
const __fc = (v) => Math.max(0, Math.min(1, v)), __fe = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
function __flArrow(c, x0, y, x1, lw, head) {
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.moveTo(x1 - head, y - head * 0.8); c.lineTo(x1, y); c.lineTo(x1 - head, y + head * 0.8);
  c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
function build(p, x) {
  const g = new THREE.Group(), W = FL.w, H = FL.h, P = FL.pad;
  const bw = 236, bh = 64, bx = W - P - bw, by = 118;     // the button's box
  const card = DS.printFront(W, H, (c, w, h, st) => {
    if (!st) return;
    c.save(); c.translate(w / 2 + 12, h / 2 + 14); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 5, lw: 2, angle: -0.5 }); c.globalAlpha *= 0.45; KIT2D.wobRR(c, w - 34, h - 34, 22, 72, 1.2); c.fill(); c.restore();
    c.save(); c.translate(w / 2 - 6, h / 2 - 6); c.fillStyle = DS.color('cream'); KIT2D.wobRR(c, w - 30, h - 30, 22, 71, 1.2); c.fill(); c.strokeStyle = DS.color('line'); c.lineWidth = 4.2; c.stroke(); c.restore();
    const dim = 1 - 0.55 * st.frozen;
    // the header: FLIGHTS, the count, the button
    DS.captionDraw(c, 'FLIGHTS', P, P - 4, { size: 20, spacing: 5, align: 'left' });
    DS.textEm(c, '1,000,000', P, 150, 58, { face: 'numeral', align: 'left', base: 'middle', col: 'ink' });
    const cw = DS.textEmWidth('1,000,000', 58, { face: 'numeral' });
    DS.textEm(c, 'results', P + cw + 18, 156, 30, { face: 'label', align: 'left', base: 'middle', col: 'muted' });
    if (st.count > 0) KIT2D.pline(c, P - 4, 192, P - 4 + (cw + 8) * st.count, 194, 1, { lw: 3.2, seed: 31 });
    const on = Math.max(st.press > 0 ? 1 : 0, st.on) * (1 - st.frozen);
    c.save(); c.translate(bx + bw / 2, by + bh / 2);
    KIT2D.wobRR(c, bw, bh, bh / 2, 23, 0.8);
    if (on > 0) { c.save(); c.globalAlpha *= on; c.fillStyle = DS.color('ink'); c.fill(); c.restore(); }
    if (st.press > 0 && st.press < 1 && on > 0) { c.save(); c.globalAlpha *= on * (1 - Math.pow(st.press, 2)); c.fillStyle = DS.color('hero'); c.fill(); c.restore(); }
    if (st.hover > 0 && on < 1) { c.save(); c.globalAlpha *= st.hover * 0.5 * (1 - on); c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 4, lw: 1.3, angle: -0.6 }); c.fill(); c.restore(); }
    c.strokeStyle = DS.color('line'); c.lineWidth = 3; c.stroke();
    const tc = on > 0.5 ? 'cream' : 'ink';
    DS.textEm(c, 'Price', -bw / 2 + 40, 2, 32, { face: 'strong', align: 'left', base: 'middle', col: tc });
    const ax = bw / 2 - 52; c.strokeStyle = DS.color(tc); c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(ax, 16); c.lineTo(ax, -16); c.moveTo(ax - 10, -6); c.lineTo(ax, -17); c.lineTo(ax + 10, -6); c.stroke();
    c.restore();
    if (st.press > 0.15 && st.press < 1) {   // one ripple ring
      const q = (st.press - 0.15) / 0.85; c.save(); c.translate(bx + bw / 2, by + bh / 2); c.globalAlpha *= 1 - q;
      KIT2D.wobRR(c, bw + 70 * q, bh + 70 * q, (bh + 70 * q) / 2, 29, 0.6); c.strokeStyle = DS.color('hero'); c.lineWidth = 3.5; c.stroke(); c.restore();
    }
    KIT2D.pline(c, P, 224, w - P, 224, 1, { lw: 2, seed: 37 });
    // the rows: each from its place in the list's order to its place in price order
    c.save(); c.globalAlpha *= 0.35;
    for (let k = 1; k < FL.rows.length; k++) KIT2D.pline(c, P, FL.top + k * FL.rowH, w - P, FL.top + k * FL.rowH, 1, { lw: 1.2, seed: 50 + k });
    c.restore();
    c.save(); c.globalAlpha *= dim;
    FL.rows.forEach((r, i) => {
      const e = __fe(__fc((st.sorted - 0.35 * FL.rank[i] / 7) / 0.65)), y = FL.top + FL.rowH * (i + (FL.rank[i] - i) * e) + FL.rowH / 2;
      DS.textEm(c, r[0], P, y, 32, { face: 'code', align: 'left', base: 'middle', col: 'ink' });
      const a0 = P + DS.textEmWidth(r[0], 32, { face: 'code' }) + 16, a1 = a0 + 46;
      c.strokeStyle = DS.color('ink'); __flArrow(c, a0, y, a1, 2.6, 8);
      DS.textEm(c, r[1], a1 + 16, y, 32, { face: 'code', align: 'left', base: 'middle', col: 'ink' });
      DS.textEm(c, r[2], 560, y, 30, { face: 'label', align: 'left', base: 'middle', col: 'muted' });
      DS.textEm(c, '$' + r[3], w - P, y, 36, { face: 'strong', align: 'right', base: 'middle', col: 'ink' });
    });
    DS.textEm(c, '... 999,992 more', P, FL.top + FL.rows.length * FL.rowH + 50, 26, { face: 'label', align: 'left', base: 'middle', col: 'muted' });
    c.restore();
    // frozen: the spinner over the list, a graphite arc with a darker head
    if (st.frozen > 0) {
      const sx = w / 2, sy = FL.top + FL.rowH * 4, R = 78;
      c.save(); c.globalAlpha *= st.frozen;
      c.beginPath(); c.arc(sx, sy, R + 34, 0, Math.PI * 2); c.fillStyle = DS.color('cream'); c.globalAlpha *= 0.92; c.fill(); c.globalAlpha /= 0.92;
      c.beginPath(); c.arc(sx, sy, R, 0, Math.PI * 2); c.strokeStyle = DS.color('line'); c.globalAlpha *= 0.22; c.lineWidth = 12; c.stroke(); c.globalAlpha /= 0.22;
      const a = st.spin * Math.PI * 2 - Math.PI / 2;
      c.beginPath(); c.arc(sx, sy, R, a - 1.9, a); c.strokeStyle = DS.color('line'); c.lineWidth = 12; c.lineCap = 'round'; c.stroke();
      c.beginPath(); c.arc(sx, sy, R, a - 0.35, a); c.strokeStyle = DS.color('ink'); c.lineWidth = 14; c.stroke();
      c.restore();
    }
    // the pointer: a graphite arrow with a cream fill and a soft shadow, its tip on the button
    if (st.ptr > 0) {
      const gl = __fe(st.glide ?? 1), px = bx + bw - 70 - (1 - gl) * 300, py = by + bh / 2 + 4 + (1 - gl) * 360, k = 2.6 * (1 - 0.08 * Math.sin(Math.PI * Math.min(1, st.press * 3)));
      const A = [[0, 0], [0, 23], [5.5, 17.5], [9.5, 26.5], [13, 25], [9, 16], [17, 16]];
      const path = (dx, dy) => { c.beginPath(); A.forEach(([u, v], j) => c[j ? 'lineTo' : 'moveTo'](px + dx + u * k, py + dy + v * k)); c.closePath(); };
      c.save(); c.globalAlpha *= st.ptr;
      path(5, 7); c.fillStyle = DS.color('line'); c.globalAlpha *= 0.25; c.fill(); c.globalAlpha /= 0.25;
      path(0, 0); c.fillStyle = DS.color('cream'); c.fill(); c.strokeStyle = DS.color('ink'); c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
      c.restore();
    }
  }, { ppu: 1.6, state: null, solid: true });
  card.userData.face = 'camera'; card.position.y = 0;
  g.add(card); g.userData.fl = { card };
  return g;
}
function update(o, p, ch, x) {
  const F = o.userData.fl, a = __fc(ch.in ?? 1), fold = __fc(ch.fold ?? 0), fe = __fe(fold), sy = Math.max(0.02, 1 - fe * 0.98);
  F.card.visible = a > 0.01 && fold < 0.999; F.card.material.opacity = a * (1 - Math.pow(fold, 3));
  F.card.scale.set(1 - 0.15 * fe, sy, 1); F.card.position.y = -FL.h / 2 * (1 - sy);
  const r2 = (v) => +(+v).toFixed(2);
  DS.reprint(F.card, { ptr: r2(__fc(ch.ptr ?? 1)), glide: r2(__fc(ch.glide ?? 1)), hover: r2(__fc(ch.hover ?? 0)), press: r2(__fc(ch.press ?? 0)), on: r2(__fc(ch.on ?? 0)),
    sorted: +__fc(ch.sorted ?? 0).toFixed(3), count: r2(__fc(ch.count ?? 0)), frozen: r2(__fc(ch.frozen ?? 0)), spin: +(+(ch.spin ?? 0) % 1).toFixed(3) });
}
