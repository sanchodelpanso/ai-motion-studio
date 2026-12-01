// Scene 6's warning (reference 6a): the bars and the bell again; a crimson wash where the middle bars stand over the
// curve, crimson on both tails with the days that lie out there, and FAT TAILS.
const _FT = (() => { const days = []; RET.forEach((r, j) => { if (Math.abs((r - MU) / SIG) > 3) days.push({ r }); }); days.sort((a, b) => a.r - b.r); let lx = -1e9, lv = 0; for (const d of days) { const px = 800 + d.r * 150; lv = px - lx < 19 ? lv + 1 : 0; d.lv = lv; lx = px; } return days; })();
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), md = clamp(ch.mid || 0), tl = clamp(ch.tails || 0), lb = clamp(ch.lab || 0);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  h4Bars(c, { grow: ch.grow === undefined ? 1 : ch.grow }); c = pdAbove(c); h4Axis(c, { title: 0 });
  const curve = h4BellPts(), cy = (pct) => H4.base - N_DAYS * Q4.w * npdf((pct - MU) / SIG) / SIG * H4.hd;
  // the middle: where the real bars stand over the curve
  if (md > 0) wash(c, (g) => { Q4.cnt.forEach((n, b) => { const pct = -5.5 + (b + .5) * Q4.w, top = H4.base - n * H4.hd, yc = cy(pct); if (Math.abs(pct) < 1 && top < yc - 3) g.rect(H4.x0 + b * H4.bw + 1, top - 2, H4.bw - 2, (yc - top + 2) * e(md)); }); }, DESK.crimson, { a: .78 * md, seed: 5, box: [h4X(-1), 100, 300, 400], streak: false });
  inkLine(c, curve, { col: '#1E469A', lw: 7.5, k: ch.curve === undefined ? 1 : clamp(ch.curve) });
  // the edges: crimson where the curve says almost nothing should be, and the days that are there
  if (tl > 0) for (const s of [-1, 1]) {
    const x0 = h4X(s * 2.55), x1 = h4X(s * 5.3), l = Math.min(x0, x1), w = Math.abs(x1 - x0);
    wash(c, (g) => { g.moveTo(x0, H4.base); g.quadraticCurveTo(x0 + s * 20, H4.base - 150 * e(tl), x0 + s * 120, H4.base - 128 * e(tl)); g.lineTo(x0 + s * 210, H4.base - 108 * e(tl)); g.lineTo(x0 + s * 260, H4.base - 84 * e(tl)); g.lineTo(x1 - s * 50, H4.base - 62 * e(tl)); g.quadraticCurveTo(x1 + s * 6, H4.base - 44 * e(tl), x1, H4.base); g.closePath(); }, '#A01D33', { a: .74 * tl, seed: s > 0 ? 11 : 14, box: [l, H4.base - 160, w, 160], streak: false });
  }
  if (tl > 0) for (const d of _FT) ball3(c, h4X(d.r), H4.base - 12 - d.lv * 19, 9 * e(tl), 'crimson', { a: tl, shadow: false });
  if (lb > 0) for (const s of [-1, 1]) { const m = h4X(s * 3.9); brace(c, m - 200, m + 200, H4.base - 176, { col: '#2B2824', lw: 3.5, h: 15, down: true, a: lb, k: lb }); caps2(c, 'Fat tails', m, H4.base - 218, { size: 54, w: 500, align: 'center', a: lb, track: 1 }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
