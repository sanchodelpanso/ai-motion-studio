// value-chart in Prompt Paper: the look's shared marketValueChart (uses value-chart), and the calendar it picks the
// date from, which SC01's code defined beside it (lines 226–261 as drawn, unchanged). Its options become params and channels.
// Draws: a month calendar page with one day being picked
function calendarMonth(c, x, y, sc = 1, o = {}) {
  const inn = clamp(o.in ?? 1), a = o.a ?? 1;
  if (inn <= 0 || a <= 0 || sc <= 0) return;
  const month = o.month ?? 'January 2025', start = o.start ?? 2, days = o.days ?? 31;
  const sel = o.sel ?? 27, pick = clamp(o.pick ?? 1);
  c.save(); c.translate(x, y); c.scale(sc, sc);
  card(c, 0, 0, 340, 310, {
    in: inn, a, r: 18, lift: .6,
    draw: (c, w, h) => {
      c.textBaseline = 'middle';
      c.fillStyle = P.ink; c.font = FD(22, 700); c.textAlign = 'left';
      c.fillText(month, -w / 2 + 28, -h / 2 + 34);
      c.fillStyle = P.muted; c.font = FM(18, 400); c.textAlign = 'right';
      c.fillText('‹  ›', w / 2 - 26, -h / 2 + 34);
      const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      c.font = FM(14, 400); c.textAlign = 'center';
      WD.forEach((t, i) => c.fillText(t, -120 + i * 40, -h / 2 + 76));
      const y0 = -h / 2 + 116;
      for (let dd = 1; dd <= days; dd++) {
        const idx = start + dd - 1, col = idx % 7, row = Math.floor(idx / 7);
        const cx = -120 + col * 40, cy = y0 + row * 40;
        c.font = FM(16, 500);
        if (dd === sel && pick > 0) {
          c.fillStyle = P.ink; c.beginPath(); c.arc(cx, cy, 17 * eout(pick), 0, Math.PI * 2); c.fill();
          c.save(); c.globalAlpha *= 1 - pick; c.fillStyle = P.ink; c.fillText(String(dd), cx, cy + 1); c.restore();
          c.save(); c.globalAlpha *= pick; c.fillStyle = P.ind; c.fillText(String(dd), cx, cy + 1); c.restore();
        } else {
          c.fillStyle = col >= 5 ? P.muted : P.ink;
          c.fillText(String(dd), cx, cy + 1);
        }
      }
    }
  });
  c.restore();
}

function draw(c, p, ch, x) {
  marketValueChart(c, 0, 0, 1, { ...p, ...ch });
}
