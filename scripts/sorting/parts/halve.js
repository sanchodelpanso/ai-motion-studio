// The halving bar (sorting video, chapter 13): every possibility as one long bar facing the viewer; each yes-or-no
// question cuts it down the middle, one half fades away and the kept half stretches back to the bar's width (so the
// bar always shows what is left); a count of the questions and what is left under it. As a price strip (params.strip
// 1) the bar is a sorted list of rows, as binary search halves a sorted million.
//   params: of (the starting count, digits), unit (orders, flights), cuts (how many halvings to one), label (the
//   caption over the bar), strip (0 | 1), w (1000), h (110)
//   in 0…1     the bar and its caption show            cut 0…cuts   halvings done (fractional: the cut under way)
//   meter 0…1  the questions count                     left 0…1     what is left, under the bar
const __hv = (v) => Math.max(0, Math.min(1, v)), __hve = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const __hside = (k) => ((k * 2654435761) >>> 0) % 2;
function __hleft(of, k) {
  let r = BigInt(String(of || '1')) / (2n ** BigInt(k)); if (r < 1n) r = 1n;
  const s = r.toString(); if (s.length <= 9) return [Number(s).toLocaleString('en-US'), ''];
  return [`${s[0]}.${s[1]} × 10`, String(s.length - 1)];
}
function build(p, x) {
  const g = new THREE.Group(), W = p.w || 1000, Hb = p.h || 110, PAD = 24, CW = W + 2 * PAD + 260, CH = Hb + 190;
  const card = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    const x0 = PAD, y0 = 62, k = Math.floor(st.cut), f = st.cut - k, cuts = p.cuts || 118, done = k >= cuts;
    c.save(); c.globalAlpha *= st.in;
    if (p.label) DS.captionDraw(c, p.label, x0, 26, { size: 15, spacing: 2 });
    // the bar: the kept half (stretching back to full width) and the half going (fading, sliding away)
    const side = __hside(k), cutP = done ? 0 : __hv(f / 0.4), go = done ? 0 : __hve(__hv((f - 0.4) / 0.6));
    const keepX = side === 0 ? x0 : x0 + W / 2 * (1 - go), keepW = W / 2 + W / 2 * go, gone = done || go <= 0 ? null : [side === 0 ? x0 + W / 2 + W / 2 * go : x0 - W / 2 * go, W / 2, 1 - go];
    const bar = (bx, bw, a, seed) => {
      c.save(); c.globalAlpha *= a; c.beginPath(); KIT2D.rr(c, bx, y0, Math.max(2, bw), Hb, 8);
      c.fillStyle = DS.color('rest'); c.fill(); c.save(); c.clip(); c.globalAlpha *= 0.35; c.fillStyle = KIT2D.tx('hatch', { col: DS.color('line'), gap: 4, lw: 1, angle: -0.6 }); c.fillRect(bx, y0, bw, Hb);
      if (p.strip) { c.globalAlpha = a * 0.55; c.strokeStyle = DS.color('line'); c.lineWidth = 1; for (let q = 0; q < 40; q++) { const yy = y0 + 10 + q * 12; if (yy > y0 + Hb - 6) break; c.beginPath(); c.moveTo(bx + 8, yy); c.lineTo(bx + bw - 8, yy); c.stroke(); } }
      c.restore(); c.strokeStyle = DS.color('line'); c.lineWidth = 2; c.stroke(); c.restore();
    };
    c.save(); c.beginPath(); c.rect(x0 - 4, y0 - 14, W + 8, Hb + 28); c.clip();
    if (gone) bar(gone[0], gone[1], Math.pow(gone[2], 2) * 0.85, 2);
    bar(done ? x0 : (go > 0 ? keepX : x0), done ? W : (go > 0 ? keepW : W), 1, 1);
    if (!done && cutP > 0 && go <= 0) { c.strokeStyle = DS.color('hero'); c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + W / 2, y0 - 10); c.lineTo(x0 + W / 2, y0 - 10 + (Hb + 20) * cutP); c.stroke(); }
    c.restore();
    // the count and what is left
    const asked = Math.min(cuts, k + (f >= 0.4 ? 1 : 0));
    if (st.meter > 0.01) { c.globalAlpha = st.in * st.meter; DS.textEm(c, String(asked), x0 + W + 40, y0 + Hb * 0.45, 64, { face: 'numeral', align: 'left', base: 'middle', col: done ? 'hero' : 'ink' }); DS.captionDraw(c, 'questions', x0 + W + 42, y0 + Hb * 0.45 + 46, { size: 13, spacing: 2 }); }
    if (st.left > 0.01) {
      c.globalAlpha = st.in * st.left; const [m, e] = __hleft(p.of, asked), y = y0 + Hb + 44, f2 = { face: 'numeral', align: 'left', base: 'middle', col: 'ink' };
      let xx = x0; DS.textEm(c, m, xx, y, 40, f2); xx += DS.textEmWidth(m, 40, { face: 'numeral' }) + 2;
      if (e) { DS.textEm(c, e, xx, y - 16, 24, f2); xx += DS.textEmWidth(e, 24, { face: 'numeral' }) + 6; }
      const unit = asked >= cuts || (!e && m === '1') ? String(p.unit || 'orders').replace(/s$/, '') : (p.unit || 'orders');
      DS.textEm(c, `${unit} left`, xx + 12, y + 4, 26, { face: 'code', align: 'left', base: 'middle', col: 'muted' });
    }
    c.restore();
  }, { ppu: 2, state: null });
  card.position.set((260) / 2 - 0, CH / 2, 0); card.userData.face = 'camera'; g.add(card);
  g.userData.hv = { card };
  return g;
}
function update(o, p, ch, x) {
  const C = o.userData.hv.card, a = __hv(ch.in ?? 1); C.visible = a > 0.01;
  DS.reprint(C, { in: +a.toFixed(2), cut: +Math.max(0, Math.min(p.cuts || 118, ch.cut ?? 0)).toFixed(3), meter: +__hv(ch.meter ?? 1).toFixed(2), left: +__hv(ch.left ?? 1).toFixed(2) });
}
