// After a hundred flips (keyframe 5 #1): a hundred matte balls in ten straight columns on a sheet: eighty-six turn crimson
// column by column, one is ringed in cobalt.
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return; const bl = clamp(ch.balls || 0), rd = clamp(ch.red || 0), rg = clamp(ch.ring || 0), hd = clamp(ch.head === undefined ? 1 : ch.head), lb = clamp(ch.behind || 0), l1 = clamp(ch.one || 0);
  const x0 = 470, y0 = 262, dx = 64, dy = 56;
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  sheet(c, 760, 478, 1100, 760, { lift: 15, rot: -.006, kx: { col: '#F7F3E8', torn: 'b', stack: 0 } });
  e2Slip(c, 760, 138, 620, 116, { rot: .008, lift: 12, a: hd }, (g) => e2T(g, 'AFTER 100 FLIPS', 0, 3, { size: 62, w: 700, font: 'serif', track: 1 }));
  c.save(); c.strokeStyle = 'rgba(96,88,70,.28)'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 10; i++) { c.moveTo(x0 + i * dx, y0 - 40); c.lineTo(x0 + i * dx, y0 + 9 * dy + 40); } c.stroke(); c.strokeStyle = 'rgba(30,26,20,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 - 50, y0 + 9 * dy + 42); c.lineTo(x0 + 9 * dx + 50, y0 + 9 * dy + 42); c.stroke(); c.restore();
  const d = pdAbove(c, .4);
  for (let i = 0; i < 100; i++) { const col = Math.floor(i / 10), row = i % 10, k = clamp(bl * 1.5 - col * .045 - row * .008); if (k <= 0) continue; const red = i < 86 && rd * 8.8 > col + row * .04, one = i === 99 && rg > .2; const X = x0 + col * dx, Y = y0 + (9 - row) * dy; ball3(d, X, Y - 120 * (1 - k) * (1 - k), 21, one ? 'cobalt' : red ? 'crimson' : 'stone', { lift: 40 * (1 - k) }); }
  if (lb > 0) { e2Brace(d, x0 - 62, y0 - 20, y0 + 9 * dy + 20, { left: true, col: E2.crimson, lw: 5, h: 16, k: lb, a: clamp(lb * 2) }); e2T(d, '86', x0 - 148, y0 + 4.1 * dy, { size: 92, w: 700, col: E2.crimson, font: 'serif', a: clamp(lb * 2 - .6) }); e2T(d, 'losing', x0 - 150, y0 + 5.5 * dy, { size: 42, w: 600, col: E2.crimson, a: clamp(lb * 2 - .8) }); }
  if (rg > 0) markerLoop(d, x0 + 9 * dx, y0, 40, 36, rg, { col: E2.cobalt, lw: 7, seed: 5 });
  if (l1 > 0) { handArrow(d, x0 + 9 * dx + 132, y0 + 88, x0 + 9 * dx + 46, y0 + 22, l1, { col: E2.cobalt, lw: 4.5, bend: -.12, head: 18 }); e2T(d, '1 at the', x0 + 9 * dx + 150, y0 + 116, { size: 40, w: 600, col: E2.cobalt, a: clamp(l1 * 2 - .8) }); e2T(d, 'average', x0 + 9 * dx + 150, y0 + 162, { size: 40, w: 600, col: E2.cobalt, a: clamp(l1 * 2 - .8) }); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
