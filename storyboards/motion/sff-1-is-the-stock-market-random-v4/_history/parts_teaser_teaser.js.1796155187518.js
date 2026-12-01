// The bridge to episode 2 (reference 7d): on ruled paper, a stone block up 50% from the line, a crimson block down 50%
// from there, and the hatched gap it ends below the line: −25%. EPISODE 2. At the end (`end`) all of it draws back to
// the left, and two empty cards the shape of a video come in at the right for YouTube's end screen: each opening is
// 620 × 349 of the 1600 × 900 page (38.75% of the frame's width), middles at (1210, 245) and (1210, 655); `next` the hand's note.
function _tsBlock(c, x, y0, y1, w, cols) {
  // a block of card from y0 to y1 (its point at y1), lit from the upper left, with its shade
  const up = y1 < y0, tip = 34 * (up ? -1 : 1), body = y1 - tip, z = _zoom(c);
  if (Math.abs(y1 - y0) < 6) return;
  const pth = (dx, dy) => { c.beginPath(); c.moveTo(x - w / 2 + dx, y0 + dy); c.lineTo(x + w / 2 + dx, y0 + dy); c.lineTo(x + w / 2 + dx, body + dy); c.lineTo(x + dx, y1 + dy); c.lineTo(x - w / 2 + dx, body + dy); c.closePath(); };
  c.save(); c.filter = 'blur(' + (8 * z).toFixed(1) + 'px)'; c.globalAlpha *= .42; c.fillStyle = 'rgb(58,46,30)'; pth(16, 18); c.fill(); c.restore();
  c.fillStyle = cols[3] || cols[2]; pth(11, 13); c.fill(); c.beginPath(); c.moveTo(x + w / 2, y0); c.lineTo(x + w / 2 + 11, y0 + 13); c.lineTo(x + w / 2 + 11, body + 13); c.lineTo(x + w / 2, body); c.closePath(); c.fill();
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, cols[0]); g.addColorStop(.3, cols[1]); g.addColorStop(.7, cols[1]); g.addColorStop(1, cols[2]); c.fillStyle = g; pth(0, 0); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x - w / 2, y0); c.lineTo(x - w / 2 + 10, y0); c.lineTo(x - w / 2 + 10, body); c.lineTo(x - w / 2, body); c.closePath(); c.fill();
}
const _TS_END = { x: 1210, w: 620, h: 349, ys: [245, 655] };
function _tsEnd(c, k, nx) {
  if (k <= 0) return; const E = _TS_END, dk = kxOn();
  E.ys.forEach((y, i) => {
    const q = 1 - Math.pow(1 - clamp(k * 1.5 - i * .5), 3); if (q <= 0) return; const dx = 1100 * (1 - q);
    sheet(c, E.x + dx, y, E.w + 36, E.h + 36, { lift: 13, r: 4, kx: { col: '#F7F1E2', pin: dk ? [0, -E.h / 2 - 6] : 0 } }, (g) => {
      g.fillStyle = dk ? '#D9BF97' : '#E6DBC2'; g.fillRect(-E.w / 2, -E.h / 2, E.w, E.h); if (dk && typeof kxStuff === 'function') kxStuff(g, 'cl-kraft', -E.w / 2, -E.h / 2, E.w, E.h, .55, 1);
      g.strokeStyle = 'rgba(60,48,30,.35)'; g.lineWidth = 2; g.strokeRect(-E.w / 2, -E.h / 2, E.w, E.h);
      g.strokeStyle = '#2A2620'; g.lineWidth = 6; g.lineJoin = 'round'; g.globalAlpha *= .5; g.beginPath(); g.moveTo(-24, -36); g.lineTo(40, 0); g.lineTo(-24, 36); g.closePath(); g.stroke();
    });
  });
  if (nx > 0) { const col = dk ? '#F1EADB' : '#1F1D1A'; hand(c, 'watch next', 430, 780, { size: 64, col, align: 'center', k: clamp(nx * 1.7) }); handArrow(c, 566, 776, 846, 716, clamp(nx * 2.4 - 1.4), { col, lw: 4, bend: .22, head: 18 }); }
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), bs = clamp(ch.base || 0), sw = clamp(ch.swing || 0), up = clamp(ch.up || 0), dn = clamp(ch.down || 0), gp = clamp(ch.gap || 0), ep = clamp(ch.ep || 0), Y0 = 520, U = 4.4;
  const nd = clamp(ch.end || 0), en = nd < .5 ? 4 * nd * nd * nd : 1 - Math.pow(-2 * nd + 2, 3) / 2, at2 = (x0, y0, s0, s1) => { const s = lerp(s0, s1, en); c.translate(lerp(x0, 470, en), lerp(y0, 440, en)); c.scale(s, s); };
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  if (!kxOn()) { c.save(); _tsEnd(c, nd, clamp(ch.next || 0)); c.restore(); at2(800, 470, 1, .5); c.translate(-800, -470); }
  if (kxOn()) {
    // a torn black sheet, a red one, and on them the card
    const k = clamp(bs * 1.6), kk = e(k); if (k <= 0) { c.restore(); return; }
    sheet(c, 830 + 1900 * (1 - kk), 470, 1560, 960, { lift: 14, rot: .006, kx: { torn: 'l', dark: 1 } }); c.save(); _tsEnd(c, nd, clamp(ch.next || 0)); c.restore(); at2(858, 470, .9, .5); c.translate(-800, -462); sheet(c, 820 + 2100 * (1 - kk), 470, 1400, 800, { lift: 12, rot: .02, kx: { col: '#B6333C' } });
    sheet(c, 800 + 2300 * (1 - kk), 462, 1380, 800, { lift: 14, rot: -.008, kx: { col: '#F7F1E2', clip: [600, -396, .12, 1.5] } }, (g) => { g.fillStyle = 'rgba(206,172,124,' + (.75 * ep).toFixed(2) + ')'; g.fillRect(-690, -400, 1380, 108); });
  }
  c.save(); c.globalAlpha *= .55 * bs; c.strokeStyle = DESK.gridInk; c.lineWidth = 1; c.beginPath(); for (let gy = 140; gy <= 800; gy += 72) { c.moveTo(150, gy + .5); c.lineTo(1450, gy + .5); } c.stroke(); c.restore();
  c.save(); c.strokeStyle = '#211E1A'; c.lineWidth = 3; c.beginPath(); c.moveTo(150, Y0); c.lineTo(150 + 1300 * e(bs), Y0); c.stroke(); c.restore();
  // ordinary swings, up and down, and where they leave you: a little lower each time
  if (sw > 0) { const pts = [[170, Y0]]; for (let i = 1; i <= 42; i++) pts.push([170 + i * 30, Y0 + (i % 2 ? -46 : 30) * (.7 + .5 * hash(i, 71)) + i * 2.6]); inkLine(c, pts, { col: '#2B2824', lw: 4.2, k: sw, a: 1 - clamp(up * 2.5) }); const q = pts[Math.round(42 * sw)]; c.save(); c.globalAlpha *= (1 - clamp(up * 2.5)); c.fillStyle = DESK.crimson; c.beginPath(); c.arc(q[0], q[1], 9, 0, Math.PI * 2); c.fill(); c.restore(); }
  const top = Y0 - 50 * U, end = top + 75 * U;
  // the gap under the line where the round trip ends
  if (gp > 0) { c.save(); c.globalAlpha *= gp; c.beginPath(); c.rect(690, Y0, 440 * e(gp), end - Y0); c.clip(); c.strokeStyle = DESK.crimson; c.lineWidth = 2; c.beginPath(); for (let h = -140; h < 560; h += 14) { c.moveTo(690 + h, end); c.lineTo(690 + h + (end - Y0), Y0); } c.stroke(); c.restore();
    c.save(); c.globalAlpha *= gp; c.strokeStyle = DESK.crimson; c.lineWidth = 2; c.strokeRect(690, Y0, 440 * e(gp), end - Y0); c.restore();
    brace(c, 690, 1130, end + 16, { col: DESK.crimson, lw: 4, h: 16, a: gp, k: gp }); c.save(); c.globalAlpha *= clamp(gp * 2 - 1); c.font = SERIF(84, 600); c.fillStyle = DESK.crimson; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('−25%', 910, end + 112); c.restore(); }
  // the blocks of card, standing off the page: up 50 from the line, then down half of what that made
  if (up > 0) { const h = 50 * U * e(up); block3(c, 'up', 520, Y0 - h / 2, 170, Math.max(1, h), 44, '#2450A6'); c.save(); c.globalAlpha *= clamp(up * 2 - 1); c.font = SERIF(92, 600); c.fillStyle = DESK.cobalt; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+50%', 520, top - 70); c.restore(); }
  if (dn > 0) { c.save(); c.globalAlpha *= clamp(dn * 3); c.strokeStyle = '#6A5D47'; c.lineWidth = 2; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(606, top); c.lineTo(1250, top); c.stroke(); c.restore();
    const h = 75 * U * e(dn); block3(c, 'down', 1250, top + h / 2, 170, Math.max(1, h), 44, '#AC243C'); c.save(); c.globalAlpha *= clamp(dn * 2 - 1); c.font = SERIF(92, 600); c.fillStyle = DESK.crimson; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('−50%', 1250, end + 100); c.restore(); }
  // and again every year: the gap, smaller steps down
  { const tx = clamp(ch.tax || 0); if (tx > 0) for (let i = 0; i < 4; i++) { const k = clamp(tx * 4 - i); if (k <= 0) continue; const x0 = 200 + i * 62, y0 = Y0 + 8 + i * 46; block3(c, 'tax' + i, x0, y0 + 23, 54, 40 * e(k) + 1, 18, '#AC243C', { a: k }); } }
  if (ep > 0) { c.save(); c.globalAlpha *= ep; c.font = SERIF(72, 700); c.fillStyle = '#2A2620'; c.textAlign = 'center'; c.textBaseline = 'middle'; try { c.letterSpacing = '4px'; } catch (er) {} c.fillText('EPISODE 2', kxOn() ? 800 : 894, kxOn() ? 116 : 420); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
