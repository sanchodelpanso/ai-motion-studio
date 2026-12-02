// Scene 6's warning (reference 6a): the bars and the bell again; a crimson wash where the middle bars stand over the
// curve, crimson on both tails with the days that lie out there, and FAT TAILS.
const _FT = h4Far();
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), md = clamp(ch.mid || 0), tl = clamp(ch.tails || 0), lb = clamp(ch.lab || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  h4Bars(c, { grow: ch.grow === undefined ? 1 : ch.grow }); c = pdAbove(c); h4Axis(c, { title: 0 }); if (kxOn()) c = pdAbove(c);
  const curve = h4BellPts(), cy = (pct) => H4.base - N_DAYS * Q4.w * npdf((pct - MU) / SIG) / SIG * H4.hd;
  // the middle: where the real bars stand over the curve
  if (md > 0) { const over = (g) => { Q4.cnt.forEach((n, b) => { const pct = -5.5 + (b + .5) * Q4.w, top = H4.base - n * H4.hd, yc = cy(pct); if (Math.abs(pct) < 1 && top < yc - 3) g.rect(H4.x0 + b * H4.bw + 1, top - 1, H4.bw - 2, (yc - top + 1) * e(md)); }); }; c.save(); c.globalAlpha *= .2 * md; c.fillStyle = DESK.crimson; c.beginPath(); over(c); c.fill(); c.restore(); hatch(c, over, '#A01D33', { a: md, gap: 9, lw: 2.8, box: [h4X(-1), 60, 300, 420] }); }
  inkLine(c, curve, { col: '#1E469A', lw: 7.5, k: ch.curve === undefined ? 1 : clamp(ch.curve) });
  // the edges: crimson where the curve says almost nothing should be, and the days that are there
  if (tl > 0) for (const s of [-1, 1]) {
    const x0 = h4X(s * 2.55), x1 = h4X(s * 5.3), l = Math.min(x0, x1), w = Math.abs(x1 - x0);
    const shape = (g) => { g.moveTo(x0, H4.base); g.quadraticCurveTo(x0 + s * 20, H4.base - 150 * e(tl), x0 + s * 120, H4.base - 128 * e(tl)); g.lineTo(x0 + s * 210, H4.base - 108 * e(tl)); g.lineTo(x0 + s * 260, H4.base - 84 * e(tl)); g.lineTo(x1 - s * 50, H4.base - 62 * e(tl)); g.quadraticCurveTo(x1 + s * 6, H4.base - 44 * e(tl), x1, H4.base); g.closePath(); };
    hatch(c, shape, '#A01D33', { a: .8 * tl, gap: 12, lw: 2.4, ang: s > 0 ? Math.PI / 4 : -Math.PI / 4, box: [l, H4.base - 160, w, 160], edge: 2.6 });
  }
  if (tl > 0) for (const d of _FT) ball3(c, d.x, H4.base - 10 - d.lv * 16, 7.5 * e(tl), 'crimson', { a: tl, shadow: false });
  // how many more than the bell allows; and the arithmetic, checked
  { const ex = clamp(ch.extra || 0); if (ex > 0) { let n = 0; Q4.cnt.forEach((v, b) => { const pct = -5.5 + (b + .5) * Q4.w, q = N_DAYS * Q4.w * npdf((pct - MU) / SIG) / SIG; if (Math.abs(pct) < .5) n += Math.max(0, v - q); }); caps2(c, '+' + Math.round(n * e(ex)) + ' days', 930, 150, { size: 46, w: 600, col: '#8E1A2C', a: ex }); handArrow(c, 920, 152, 846, 190, ex, { col: '#8E1A2C', lw: 3.4, bend: .2, head: 15 }); } const tk = ch.check || 0; ['μ', 'σ'].forEach((t, i) => { const k = clamp(tk - i); if (k <= 0) return; const x0 = 180 + i * 150; hand(c, t, x0, 190, { size: 90, col: DESK.cobalt, a: clamp(k * 3) }); marker(c, [[x0 + 62, 160], [x0 + 80, 184], [x0 + 112, 130]], { col: DESK.cobalt, lw: 8, k: clamp(k * 2 - .6), seed: 3 + i }); }); }
  if (lb > 0) for (const s of [-1, 1]) { const m = h4X(s * 3.85); brace(c, m - 178, m + 178, H4.base - 176, { col: '#2B2824', lw: 3.5, h: 15, down: true, a: clamp(lb * 2), k: clamp(lb * 2) }); caps2(c, 'Fat tails', m, H4.base - 218, { size: 54, w: 500, align: 'center', a: clamp(lb * 2 - 1), track: 1 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
